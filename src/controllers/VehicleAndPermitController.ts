import type {
  INotificationService,
  IParkingZoneRepository,
  IPermitRepository,
  IPermitRequestRepository,
  IUserRepository,
  IVehicleRepository,
} from '../interfaces';
import {
  CampusMember,
  ParkingAdministrator,
  ParkingPermit,
  PermitRequest,
  PermitRequestStatus,
  PermitStatus,
  PermitType,
  User,
  Vehicle,
  VisitorPermit,
} from '../models';
import { type ControllerResult, fail, ok } from './types';

export interface RegisterVehicleInput {
  plateNumber: string;
  make: string;
  model: string;
  color: string;
}

export interface VehicleSearchResult {
  vehicle: Vehicle | null;
  owner: User | null;
  permits: ParkingPermit[];
}

/**
 * VehicleAndPermitController (UC05–UC13; FR2–FR5, FR13; BR1, BR2, BR3, A6)
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Depends exclusively on repository/notification abstractions.
 * - Single Responsibility Principle (SRP): Orchestrates vehicle registration, permit requests,
 *   administrator review/issuance, and permit renewal/revocation.
 */
export class VehicleAndPermitController {
  constructor(
    private readonly vehicleRepo: IVehicleRepository,
    private readonly requestRepo: IPermitRequestRepository,
    private readonly permitRepo: IPermitRepository,
    private readonly zoneRepo: IParkingZoneRepository,
    private readonly userRepo: IUserRepository,
    private readonly notificationService: INotificationService
  ) {}

  /**
   * UC05 - Register a vehicle for a CampusMember.
   * Enforces BR1 (strictly max 2 vehicles per member) and A6 (globally unique plate number) (AT-04, AT-05).
   */
  public registerVehicle(
    actor: User,
    input: RegisterVehicleInput
  ): ControllerResult<Vehicle> {
    if (!(actor instanceof CampusMember) || !actor.hasPermission('REGISTER_VEHICLE')) {
      return fail('Access denied: only Campus Members can register vehicles.', 'FORBIDDEN');
    }

    const plate = input.plateNumber.trim().toUpperCase();
    const make = input.make.trim();
    const model = input.model.trim();
    const color = input.color.trim();

    if (!plate || !make || !model || !color) {
      return fail('Plate number, make, model, and color are all required.', 'INVALID_INPUT');
    }

    const candidate = new Vehicle(
      `VEH-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      plate,
      make,
      model,
      color
    );

    if (!candidate.validatePlate()) {
      return fail('Invalid license plate format.', 'INVALID_PLATE');
    }

    // A6: Plate must not be registered by ANY user
    const existingPlate = this.vehicleRepo.findByPlate(plate);
    if (existingPlate) {
      return fail(
        `License plate "${plate}" is already registered in the system (A6).`,
        'DUPLICATE_PLATE'
      );
    }

    // BR1: Maximum 2 vehicles per CampusMember
    const owned = this.vehicleRepo.findByOwner(actor.getUserId());
    if (owned.length >= CampusMember.MAX_VEHICLES) {
      return fail(
        `Vehicle limit reached: maximum ${CampusMember.MAX_VEHICLES} vehicles allowed per member (BR1). Remove a vehicle first.`,
        'MAX_VEHICLES_REACHED'
      );
    }

    const registered = actor.registerVehicle(candidate);
    if (!registered) {
      return fail(
        `Unable to register vehicle. Ensure fewer than ${CampusMember.MAX_VEHICLES} vehicles and unique plate.`,
        'REGISTRATION_FAILED'
      );
    }

    this.vehicleRepo.save(candidate);
    this.userRepo.save(actor);
    return ok(candidate, `Vehicle "${plate}" registered successfully.`);
  }

  /**
   * Removes an owned vehicle (supports UC05 4b when member is at the 2-vehicle limit).
   */
  public removeVehicle(actor: User, vehicleId: string): ControllerResult<boolean> {
    if (!(actor instanceof CampusMember)) {
      return fail('Access denied.', 'FORBIDDEN');
    }
    const vehicle = this.vehicleRepo.findById(vehicleId);
    if (!vehicle || vehicle.getOwner()?.getUserId() !== actor.getUserId()) {
      return fail('Vehicle not found or not owned by you.', 'NOT_FOUND');
    }
    actor.removeVehicle(vehicleId);
    this.vehicleRepo.delete(vehicleId);
    this.userRepo.save(actor);
    return ok(true, `Vehicle "${vehicle.getPlateNumber()}" removed.`);
  }

  public getMemberVehicles(memberId: string): Vehicle[] {
    return this.vehicleRepo.findByOwner(memberId);
  }

  /**
   * UC06 / FR13 - Search for a registered vehicle or visitor plate and inspect permit info (AT-23).
   */
  public searchVehicleByPlate(
    actor: User,
    plateNumber: string
  ): ControllerResult<VehicleSearchResult> {
    if (!actor.hasPermission('SEARCH_VEHICLE')) {
      return fail('Access denied: requires SEARCH_VEHICLE permission.', 'FORBIDDEN');
    }

    const normalized = plateNumber.trim().toUpperCase();
    if (!normalized) {
      return fail('Please enter a license plate number.', 'INVALID_INPUT');
    }

    const vehicle = this.vehicleRepo.findByPlate(normalized);
    const permits = this.permitRepo.findByPlate(normalized);

    if (!vehicle && permits.length === 0) {
      return fail(`Plate "${normalized}" not found.`, 'NOT_FOUND');
    }

    const owner = vehicle?.getOwner() ?? null;
    return ok({ vehicle, owner, permits }, `Found records for plate "${normalized}".`);
  }

  /**
   * UC07 - Submit a PermitRequest for a registered vehicle and allowed zone (Fig 12.1, AT-06, AT-07).
   */
  public submitPermitRequest(
    actor: User,
    vehicleId: string,
    zoneId: string
  ): ControllerResult<PermitRequest> {
    if (!(actor instanceof CampusMember) || !actor.hasPermission('SUBMIT_PERMIT_REQUEST')) {
      return fail('Access denied: only Campus Members can submit permit requests.', 'FORBIDDEN');
    }

    const vehicle = this.vehicleRepo.findById(vehicleId);
    if (!vehicle || vehicle.getOwner()?.getUserId() !== actor.getUserId()) {
      return fail('Registered vehicle not found for this user.', 'VEHICLE_NOT_FOUND');
    }

    const zone = this.zoneRepo.findById(zoneId);
    if (!zone) {
      return fail('Selected parking zone does not exist.', 'ZONE_NOT_FOUND');
    }

    // Repository-level duplicate check (AT-07)
    const existingRequests = this.requestRepo.findByVehicleAndZone(vehicleId, zoneId);
    const hasPending = existingRequests.some(
      (r) => r.getStatus() === PermitRequestStatus.PENDING
    );
    const existingPermits = this.permitRepo.findByPlate(vehicle.getPlateNumber());
    const hasActiveForZone = existingPermits.some(
      (p) => p.getZone()?.getZoneId() === zoneId && p.isValid()
    );

    if (hasPending || hasActiveForZone) {
      return fail(
        'Duplicate request: this vehicle already has a pending request or active permit for the selected zone.',
        'DUPLICATE_REQUEST'
      );
    }

    try {
      const request = actor.submitPermitRequest(vehicle, zone);
      this.requestRepo.save(request);
      this.notificationService.notifyParkingAdmin(
        `New permit request ${request.getRequestId()} submitted by ${actor.getFullName()} for ${vehicle.getPlateNumber()} in ${zone.getZoneName()}.`
      );
      return ok(
        request,
        `Permit request ${request.getRequestId()} submitted with status Pending.`
      );
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : 'Unable to submit permit request.',
        'REQUEST_REJECTED'
      );
    }
  }

  /**
   * UC08 - View permit requests submitted by a CampusMember.
   */
  public getMemberRequests(memberId: string): PermitRequest[] {
    return this.requestRepo.findByRequester(memberId);
  }

  /**
   * UC09 - View pending permit requests (ParkingAdministrator only).
   */
  public getPendingRequests(actor: User): ControllerResult<PermitRequest[]> {
    if (!actor.hasPermission('REVIEW_PERMIT_REQUEST')) {
      return fail('Access denied: requires REVIEW_PERMIT_REQUEST permission.', 'FORBIDDEN');
    }
    return ok(
      this.requestRepo.findByStatus(PermitRequestStatus.PENDING),
      'Pending permit requests loaded.'
    );
  }

  public getAllRequests(actor: User): ControllerResult<PermitRequest[]> {
    if (!actor.hasPermission('REVIEW_PERMIT_REQUEST')) {
      return fail('Access denied: requires REVIEW_PERMIT_REQUEST permission.', 'FORBIDDEN');
    }
    return ok(this.requestRepo.findAll(), 'All permit requests loaded.');
  }

  /**
   * UC09 / UC10 / UC11 / UC12 - Approve or Reject a Pending PermitRequest (Fig 12.2, BR2, BR3, AT-08, AT-09, AT-10).
   */
  public reviewPermitRequest(
    actor: User,
    requestId: string,
    approve: boolean,
    reason: string = ''
  ): ControllerResult<{ request: PermitRequest; permit?: ParkingPermit }> {
    if (!actor.hasPermission('REVIEW_PERMIT_REQUEST')) {
      this.notificationService.notifyParkingAdmin(
        `Unauthorized permit review attempt by ${actor.getUniversityId()}.`
      );
      return fail('Access denied: requires REVIEW_PERMIT_REQUEST permission.', 'FORBIDDEN');
    }

    const request = this.requestRepo.findById(requestId);
    if (!request) {
      return fail('Permit request not found.', 'NOT_FOUND');
    }

    if (request.getStatus() !== PermitRequestStatus.PENDING) {
      return fail(
        `Request "${requestId}" has already been processed (status: ${request.getStatus()}).`,
        'ALREADY_PROCESSED'
      );
    }

    if (approve) {
      const requesterCategory = request.getRequester()?.getUserCategory();
      // BR3: Semester for Student/Staff, 1-Year (Annual) for Faculty
      const permitType =
        requesterCategory === 'FacultyMember'
          ? PermitType.ANNUAL
          : PermitType.SEMESTER;

      let permit: ParkingPermit;
      if (actor instanceof ParkingAdministrator) {
        actor.reviewPermitRequest(request, true, '');
        permit = actor.issuePermit(request, permitType);
      } else {
        request.approve();
        const issueDate = new Date();
        permit = new ParkingPermit(
          `PRM-${issueDate.getTime()}-${Math.floor(Math.random() * 1000)}`,
          permitType,
          issueDate,
          undefined,
          PermitStatus.ACTIVE,
          request.getVehicle(),
          request.getZone(),
          request
        );
        permit.calculateExpiry(issueDate);
        request.setIssuedPermit(permit);
        request.getVehicle()?.addPermit(permit);
      }

      this.requestRepo.save(request);
      this.permitRepo.save(permit);

      const requesterId = request.getRequester()?.getUserId();
      if (requesterId) {
        this.notificationService.notifyUser(
          requesterId,
          `Permit approved (${permit.getPermitType()}): ${permit.getPermitId()} valid until ${permit.getExpiryDate().toLocaleDateString()}.`
        );
      }
      return ok(
        { request, permit },
        `Request approved and ${permit.getPermitType()} permit ${permit.getPermitId()} issued.`
      );
    }

    // Rejection requires a non-empty reason (BR2, AT-09)
    if (!reason || !reason.trim()) {
      return fail('Rejection reason is required (BR2).', 'REASON_REQUIRED');
    }

    try {
      if (actor instanceof ParkingAdministrator) {
        actor.reviewPermitRequest(request, false, reason);
      } else {
        request.reject(reason);
      }
      this.requestRepo.save(request);

      const requesterId = request.getRequester()?.getUserId();
      if (requesterId) {
        this.notificationService.notifyUser(
          requesterId,
          `Permit request ${request.getRequestId()} rejected: ${request.getRejectionReason()}`
        );
      }
      return ok(
        { request },
        `Request rejected with reason: "${request.getRejectionReason()}".`
      );
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : 'Unable to reject request.',
        'REJECT_FAILED'
      );
    }
  }

  /**
   * UC13 - Renew an existing ParkingPermit with a future expiry date (AT-11).
   */
  public renewPermit(
    actor: User,
    permitId: string,
    newExpiry: Date
  ): ControllerResult<ParkingPermit> {
    if (!actor.hasPermission('RENEW_PERMIT')) {
      return fail('Access denied: requires RENEW_PERMIT permission.', 'FORBIDDEN');
    }

    const permit = this.permitRepo.findById(permitId);
    if (!permit) {
      return fail('Permit not found.', 'NOT_FOUND');
    }

    if (permit instanceof VisitorPermit) {
      return fail('Temporary visitor permits cannot be renewed past 24 hours (BR4).', 'VISITOR_PERMIT');
    }

    try {
      permit.renew(newExpiry);
      this.permitRepo.save(permit);
      const ownerId = permit.getVehicle()?.getOwner()?.getUserId();
      if (ownerId) {
        this.notificationService.notifyUser(
          ownerId,
          `Permit ${permit.getPermitId()} renewed until ${permit.getExpiryDate().toLocaleDateString()}.`
        );
      }
      return ok(permit, `Permit ${permit.getPermitId()} renewed.`);
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : 'Unable to renew permit.',
        'RENEW_FAILED'
      );
    }
  }

  /**
   * UC13 - Revoke a permit with a mandatory reason (AT-11).
   */
  public revokePermit(
    actor: User,
    permitId: string,
    reason: string
  ): ControllerResult<ParkingPermit> {
    if (!actor.hasPermission('REVOKE_PERMIT')) {
      return fail('Access denied: requires REVOKE_PERMIT permission.', 'FORBIDDEN');
    }

    const permit = this.permitRepo.findById(permitId);
    if (!permit) {
      return fail('Permit not found.', 'NOT_FOUND');
    }

    try {
      permit.revoke(reason);
      this.permitRepo.save(permit);
      const ownerId = permit.getVehicle()?.getOwner()?.getUserId();
      if (ownerId) {
        this.notificationService.notifyUser(
          ownerId,
          `Permit ${permit.getPermitId()} has been revoked. Reason: ${reason.trim()}`
        );
      }
      return ok(permit, `Permit ${permit.getPermitId()} revoked.`);
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : 'Unable to revoke permit.',
        'REVOKE_FAILED'
      );
    }
  }

  public getAllPermits(): ParkingPermit[] {
    return this.permitRepo.findAll();
  }

  public getMemberPermits(memberId: string): ParkingPermit[] {
    return this.permitRepo
      .findAll()
      .filter((p) => p.getVehicle()?.getOwner()?.getUserId() === memberId);
  }
}
