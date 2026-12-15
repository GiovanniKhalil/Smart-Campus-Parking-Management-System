import type { ScpmsDatabase } from '../data/ScpmsDatabase';
import type {
  IAccessLogRepository,
  IGateControllerService,
  INotificationService,
  IParkingZoneRepository,
  IPermitRepository,
  IVehicleRepository,
  IVisitorRepository,
} from '../interfaces';
import {
  AccessDecision,
  AccessDirection,
  AccessLog,
  Gate,
  ParkingPermit,
  SecurityOfficer,
  UniversityStaff,
  User,
  Vehicle,
  Visitor,
  VisitorPermit,
} from '../models';
import { type ControllerResult, fail, ok } from './types';

export interface RegisterVisitorInput {
  fullName: string;
  phone: string;
  plateNumber: string;
  zoneId?: string;
}

export interface VerificationResult {
  authorized: boolean;
  statusReason: string;
  permit: ParkingPermit | null;
}

export interface GateEntryResult {
  decision: AccessDecision;
  log: AccessLog;
  reason: string;
}

/**
 * VisitorAndGateController (UC17, UC18, UC19, UC20; FR8, FR9, FR10; BR4, BR7; Figs 12.3 & 14.3)
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Depends on repository, gate controller, and notification interfaces.
 * - Polymorphism & Liskov Substitution Principle (LSP): Evaluates `ParkingPermit` and `VisitorPermit`
 *   uniformly via `permit.isValid()` during verification and ANPR gate entry.
 */
export class VisitorAndGateController {
  constructor(
    private readonly visitorRepo: IVisitorRepository,
    private readonly permitRepo: IPermitRepository,
    private readonly vehicleRepo: IVehicleRepository,
    private readonly zoneRepo: IParkingZoneRepository,
    private readonly accessLogRepo: IAccessLogRepository,
    private readonly gateControllerService: IGateControllerService,
    private readonly notificationService: INotificationService,
    private readonly db?: ScpmsDatabase
  ) {}

  /**
   * UC17 / FR8 / BR4 - Register a visitor and issue a 24-hour temporary VisitorPermit linked to one plate.
   * Rejects if the plate already has an active visitor permit (AT-15, AT-16).
   */
  public registerVisitorAndIssuePermit(
    actor: User,
    input: RegisterVisitorInput
  ): ControllerResult<{ visitor: Visitor; permit: VisitorPermit; warning?: string }> {
    if (!actor.hasPermission('REGISTER_VISITOR')) {
      return fail(
        'Access denied: only Security Officers or authorized University Staff can register visitors.',
        'FORBIDDEN'
      );
    }

    const fullName = input.fullName.trim();
    const phone = input.phone.trim();
    const plate = input.plateNumber.trim().toUpperCase();

    if (!fullName || !plate) {
      return fail('Visitor full name and license plate number are required.', 'INVALID_INPUT');
    }

    const plateCheck = new Vehicle('TMP', plate, 'N/A', 'N/A', 'N/A');
    if (!plateCheck.validatePlate()) {
      return fail('Invalid license plate format.', 'INVALID_PLATE');
    }

    // Check duplicate active visitor permit for the same plate (AT-16)
    const existingPermits = this.permitRepo.findByPlate(plate);
    const activeVisitorPermit = existingPermits.find(
      (p) => p instanceof VisitorPermit && p.isValid()
    );
    if (activeVisitorPermit) {
      return fail(
        `Plate "${plate}" already has an active 24-hour visitor permit (${activeVisitorPermit.getPermitId()}).`,
        'DUPLICATE_VISITOR_PERMIT'
      );
    }

    const targetZoneId = input.zoneId ?? 'ZONE-V';
    const visitorZone = this.zoneRepo.findById(targetZoneId) ?? undefined;
    const warning = visitorZone?.isFull()
      ? `Warning: Visitor zone "${visitorZone.getZoneName()}" is currently FULL (UC17 5a).`
      : undefined;

    let permit: VisitorPermit;
    if (actor instanceof SecurityOfficer) {
      permit = actor.registerVisitor(fullName, plate, phone, visitorZone);
    } else if (actor instanceof UniversityStaff) {
      permit = actor.registerVisitor(fullName, plate, phone, visitorZone);
    } else {
      return fail('User category not authorized to issue visitor permits.', 'FORBIDDEN');
    }

    const visitor =
      permit.getVisitor() ??
      new Visitor(`VIS-${Date.now()}`, fullName, phone, plate);
    visitor.addPermit(permit);
    permit.setVisitor(visitor);

    this.visitorRepo.save(visitor);
    this.permitRepo.save(permit);

    return ok(
      { visitor, permit, warning },
      `Visitor "${fullName}" registered with 24-hour permit ${permit.getPermitId()} for plate ${plate}.`
    );
  }

  /**
   * UC18 / UC20 / FR9 / BR7 - Verify vehicle authorization by plate number and optional target zone (AT-17).
   */
  public verifyVehicleAuthorization(
    actor: User,
    plateNumber: string,
    zoneId?: string
  ): ControllerResult<VerificationResult> {
    if (!actor.hasPermission('VERIFY_VEHICLE')) {
      return fail('Access denied: requires VERIFY_VEHICLE permission.', 'FORBIDDEN');
    }

    const evaluation = this.evaluatePlateAuthorization(plateNumber, zoneId);
    return ok(
      {
        authorized: evaluation.authorized,
        statusReason: evaluation.reason,
        permit: evaluation.permit,
      },
      evaluation.reason
    );
  }

  /**
   * UC19 / UC20 / FR10 / BR7 - ANPR Gate Entry/Exit verification & command dispatch (Fig 12.3, AT-18, AT-19).
   */
  public authorizeGateEntry(
    plateNumber: string,
    gateId: string,
    direction: AccessDirection = AccessDirection.ENTRY
  ): ControllerResult<GateEntryResult> {
    const normalizedPlate = plateNumber.trim().toUpperCase();
    const gate = this.findGate(gateId);
    if (!gate) {
      return fail(`Gate "${gateId}" not found.`, 'GATE_NOT_FOUND');
    }

    if (!normalizedPlate) {
      const alertMsg = `Unreadable plate at gate ${gate.getGateId()}. Manual verification required (UC19 1a).`;
      this.notificationService.notifySecurityOfficer('sec1', alertMsg);
      return fail(alertMsg, 'PLATE_UNREADABLE');
    }

    const gateZoneId = gate.getZone()?.getZoneId();
    const evaluation = this.evaluatePlateAuthorization(normalizedPlate, gateZoneId);
    const vehicle = this.vehicleRepo.findByPlate(normalizedPlate) ?? undefined;

    if (evaluation.authorized && evaluation.permit) {
      // Send allow command to Gate Controller with 1 retry if controller does not respond (UC19 4a)
      let gateOpened = this.gateControllerService.sendAccessCommand(
        gate.getGateId(),
        normalizedPlate,
        true
      );
      if (!gateOpened) {
        gateOpened = this.gateControllerService.sendAccessCommand(
          gate.getGateId(),
          normalizedPlate,
          true
        );
      }

      if (!gateOpened) {
        const alertMsg = `Gate controller "${gate.getGateId()}" did not respond for ${normalizedPlate} (UC19 4a).`;
        this.notificationService.notifySecurityOfficer('sec1', alertMsg);
        const log = this.createAndSaveLog(
          normalizedPlate,
          direction,
          AccessDecision.DENIED,
          gate,
          vehicle
        );
        return fail(alertMsg, 'GATE_OFFLINE');
      }

      // Fig 14.3 state transitions for VisitorPermit
      if (evaluation.permit instanceof VisitorPermit) {
        if (direction === AccessDirection.ENTRY) {
          evaluation.permit.markInsideCampus();
        } else {
          evaluation.permit.markExited();
        }
        this.permitRepo.save(evaluation.permit);
      }

      const log = this.createAndSaveLog(
        normalizedPlate,
        direction,
        AccessDecision.GRANTED,
        gate,
        vehicle
      );
      return ok(
        {
          decision: AccessDecision.GRANTED,
          log,
          reason: `Access GRANTED at ${gate.getLocation()} (${evaluation.permit.getPermitId()}).`,
        },
        `Access GRANTED for ${normalizedPlate} at ${gate.getGateId()}.`
      );
    }

    // Denied: send deny command, log attempt, and alert Security Officer (AT-19, Fig 12.3)
    this.gateControllerService.sendAccessCommand(
      gate.getGateId(),
      normalizedPlate,
      false
    );
    const log = this.createAndSaveLog(
      normalizedPlate,
      direction,
      AccessDecision.DENIED,
      gate,
      vehicle
    );
    const alertMsg = `Access DENIED at ${gate.getGateId()} for "${normalizedPlate}": ${evaluation.reason}`;
    this.notificationService.notifySecurityOfficer('sec1', alertMsg);

    return ok(
      {
        decision: AccessDecision.DENIED,
        log,
        reason: evaluation.reason,
      },
      alertMsg
    );
  }

  private evaluatePlateAuthorization(
    plateNumber: string,
    zoneId?: string
  ): { authorized: boolean; reason: string; permit: ParkingPermit | null } {
    const normalized = plateNumber.trim().toUpperCase();
    if (!normalized) {
      return {
        authorized: false,
        reason: 'Not Authorized (Invalid plate number)',
        permit: null,
      };
    }

    const vehicle = this.vehicleRepo.findByPlate(normalized);
    const allPermitsForPlate = this.permitRepo.findByPlate(normalized);

    if (!vehicle && allPermitsForPlate.length === 0) {
      return {
        authorized: false,
        reason: 'Not Authorized (Unregistered)',
        permit: null,
      };
    }

    if (allPermitsForPlate.length === 0) {
      return {
        authorized: false,
        reason: 'Not Authorized (No permit issued)',
        permit: null,
      };
    }

    // Polymorphic check: permit.isValid() works for both ParkingPermit and VisitorPermit
    const validPermits = allPermitsForPlate.filter((p) => p.isValid());
    if (validPermits.length === 0) {
      const latest = allPermitsForPlate[allPermitsForPlate.length - 1];
      const statusDetail = latest.hasExpired()
        ? 'Permit expired'
        : `Permit ${latest.getStatus()}`;
      return {
        authorized: false,
        reason: `Not Authorized (${statusDetail})`,
        permit: latest,
      };
    }

    // BR7: Zone authorization check
    if (zoneId) {
      const zoneMatched = validPermits.find(
        (p) => p.getZone()?.getZoneId() === zoneId
      );
      if (!zoneMatched) {
        return {
          authorized: false,
          reason: 'Wrong Zone (BR7)',
          permit: validPermits[0],
        };
      }
      return {
        authorized: true,
        reason: `Authorized for zone ${zoneMatched.getZone()?.getZoneName() ?? zoneId}`,
        permit: zoneMatched,
      };
    }

    const activePermit = validPermits[0];
    return {
      authorized: true,
      reason: `Authorized (${activePermit.getPermitType()} permit ${activePermit.getPermitId()})`,
      permit: activePermit,
    };
  }

  private createAndSaveLog(
    plateNumber: string,
    direction: AccessDirection,
    decision: AccessDecision,
    gate: Gate,
    vehicle?: Vehicle
  ): AccessLog {
    const log = new AccessLog(
      `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      plateNumber,
      direction,
      decision,
      new Date(),
      gate,
      vehicle
    );
    gate.addAccessLog(log);
    this.accessLogRepo.save(log);
    return log;
  }

  private findGate(gateId: string): Gate | null {
    if (this.db) {
      return this.db.gates.find((g) => g.getGateId() === gateId) ?? null;
    }
    for (const zone of this.zoneRepo.findAll()) {
      const gate = zone.getGates().find((g) => g.getGateId() === gateId);
      if (gate) return gate;
    }
    return null;
  }

  public getAccessLogs(): AccessLog[] {
    return this.accessLogRepo.findAll();
  }

  public getVisitors(): Visitor[] {
    return this.visitorRepo.findAll();
  }

  public getGates(): Gate[] {
    if (this.db) {
      return [...this.db.gates];
    }
    return this.zoneRepo.findAll().flatMap((z) => z.getGates());
  }
}
