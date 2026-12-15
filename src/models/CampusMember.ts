import type { Fine } from './Fine';
import type { ParkingZone } from './ParkingZone';
import { PermitRequest } from './PermitRequest';
import type { Role } from './Role';
import { BUSINESS_RULES, PermitRequestStatus } from './types';
import { User } from './User';
import type { Vehicle } from './Vehicle';

/**
 * CampusMember (Abstract Class 3 of 22 - Figure 11.1)
 *
 * Abstract parent of Student, FacultyMember, and UniversityStaff.
 * Aggregates 0..2 Vehicles (Aggregation: CampusMember o-- Vehicle, BR1).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & Abstraction: Extends abstract `User` and remains `abstract` so only concrete
 *   campus member categories (Student, FacultyMember, UniversityStaff) can be instantiated.
 * - Encapsulation: Private/protected `MAX_VEHICLES = 2`, `vehicles`, and `permitRequests`
 *   with controlled methods enforcing BR1 and BR3.
 * - Liskov Substitution Principle (LSP): Any Student, FacultyMember, or UniversityStaff can be
 *   treated polymorphically as a CampusMember or User.
 */
export abstract class CampusMember extends User {
  public static readonly MAX_VEHICLES: number =
    BUSINESS_RULES.MAX_VEHICLES_PER_MEMBER;

  protected readonly MAX_VEHICLES: number =
    BUSINESS_RULES.MAX_VEHICLES_PER_MEMBER;
  protected vehicles: Vehicle[] = [];
  protected permitRequests: PermitRequest[] = [];
  protected managedZones: ParkingZone[] = [];

  protected constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
  }

  public getMaxVehicles(): number {
    return this.MAX_VEHICLES;
  }

  public getVehicles(): Vehicle[] {
    return [...this.vehicles];
  }

  public getPermitRequests(): PermitRequest[] {
    return [...this.permitRequests];
  }

  /**
   * Registers a vehicle for this CampusMember while enforcing BR1 (max 2 vehicles)
   * and unique plate validation (UC05, AT-04, AT-05).
   */
  public registerVehicle(vehicle: Vehicle): boolean {
    if (!vehicle.validatePlate()) {
      return false;
    }
    if (this.vehicles.length >= this.MAX_VEHICLES) {
      return false;
    }
    const normalizedPlate = vehicle.getPlateNumber().trim().toUpperCase();
    const alreadyOwned = this.vehicles.some(
      (v) => v.getPlateNumber().trim().toUpperCase() === normalizedPlate
    );
    if (alreadyOwned) {
      return false;
    }
    vehicle.setOwner(this);
    this.vehicles.push(vehicle);
    return true;
  }

  /**
   * Removes a registered vehicle from this CampusMember's in-memory collection (UC05 4b).
   */
  public removeVehicle(vehicleId: string): boolean {
    const idx = this.vehicles.findIndex((v) => v.getVehicleId() === vehicleId);
    if (idx < 0) {
      return false;
    }
    const [removed] = this.vehicles.splice(idx, 1);
    if (removed.getOwner() === this) {
      removed.setOwner(undefined);
    }
    return true;
  }

  /**
   * Submits a new Pending permit request for a registered vehicle and allowed zone
   * (FR3, UC07, Fig 12.1, AT-06, AT-07).
   */
  public submitPermitRequest(
    vehicle: Vehicle,
    zone: ParkingZone
  ): PermitRequest {
    const ownsVehicle = this.vehicles.some(
      (v) => v.getVehicleId() === vehicle.getVehicleId()
    );
    if (!ownsVehicle) {
      throw new Error('Vehicle must be registered to this campus member before requesting a permit.');
    }

    const allowedCategories = zone
      .getAllowedCategory()
      .split(',')
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean);
    const memberCat = this.getUserCategory().trim().toLowerCase();
    const isAllowed =
      allowedCategories.includes('all') ||
      allowedCategories.includes(memberCat) ||
      (memberCat === 'facultymember' && allowedCategories.includes('faculty')) ||
      (memberCat === 'universitystaff' && allowedCategories.includes('staff'));

    if (!isAllowed) {
      throw new Error(
        `Zone "${zone.getZoneName()}" is not allowed for category "${this.getUserCategory()}" (UC07 4b).`
      );
    }

    const duplicatePendingOrActive =
      vehicle.getPermitRequests().some(
        (req) =>
          req.getZone()?.getZoneId() === zone.getZoneId() &&
          req.getStatus() === PermitRequestStatus.PENDING
      ) ||
      vehicle.getPermits().some(
        (permit) =>
          permit.getZone()?.getZoneId() === zone.getZoneId() && permit.isValid()
      );

    if (duplicatePendingOrActive) {
      throw new Error(
        'Duplicate request: vehicle already has a pending or active permit for this zone (AT-07).'
      );
    }

    const requestId = `REQ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const request = new PermitRequest(
      requestId,
      new Date(),
      PermitRequestStatus.PENDING,
      vehicle,
      zone,
      this
    );
    vehicle.addPermitRequest(request);
    this.permitRequests.push(request);
    return request;
  }

  public addPermitRequest(request: PermitRequest): void {
    if (!this.permitRequests.some((r) => r.getRequestId() === request.getRequestId())) {
      this.permitRequests.push(request);
    }
  }

  /**
   * Returns the current status (Pending / Approved / Rejected) for a given requestId (UC08, Fig 12.1).
   */
  public viewPermitStatus(requestId: string): string {
    const found = this.permitRequests.find(
      (req) => req.getRequestId() === requestId
    );
    if (!found) {
      return 'Not Found';
    }
    if (
      found.getStatus() === PermitRequestStatus.REJECTED &&
      found.getRejectionReason()
    ) {
      return `${found.getStatus()} (${found.getRejectionReason()})`;
    }
    return found.getStatus();
  }

  /**
   * Returns parking zones and their live availability (UC14, Fig 12.5, AT-12).
   */
  public viewAvailability(zones: ParkingZone[] = this.managedZones): ParkingZone[] {
    return [...zones];
  }

  /**
   * Pays an Unpaid fine using the given payment method (UC23, AT-27).
   */
  public payFine(fine: Fine, method: string): boolean {
    return fine.pay(method);
  }
}
