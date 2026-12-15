import type {
  IAccessLogRepository,
  INotificationService,
  IParkingZoneRepository,
  IPaymentGateway,
  IPermitRepository,
  IReportRepository,
  IVehicleRepository,
  IViolationRepository,
} from '../interfaces';
import {
  AccessDecision,
  AccessDirection,
  Fine,
  FineStatus,
  ParkingAdministrator,
  PermitStatus,
  Report,
  ReportType,
  SecurityOfficer,
  UniversityManagement,
  User,
  Violation,
  ViolationStatus,
  VisitorPermit,
} from '../models';
import { type ControllerResult, fail, ok } from './types';

export interface RecordViolationInput {
  plateNumber: string;
  violationType: string;
  location: string;
  notes: string;
}

export interface ReportSummaryMetrics {
  reportType: string;
  from: string;
  to: string;
  totalZones: number;
  totalCapacity: number;
  totalOccupied: number;
  totalAvailable: number;
  fullZonesCount: number;
  totalPermits: number;
  activePermits: number;
  visitorPermits: number;
  expiredOrRevokedPermits: number;
  totalViolations: number;
  recordedViolations: number;
  confirmedViolations: number;
  cancelledViolations: number;
  totalPaidRevenueEgp: number;
  totalUnpaidFinesEgp: number;
  totalAccessEvents: number;
  grantedEntries: number;
  deniedEntries: number;
  peakEntryHour: string;
}

/**
 * ViolationAndReportController (UC21, UC22, UC23, UC24; FR11, FR12, FR14; BR5, BR6; Fig 12.4)
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Depends on repository, `IPaymentGateway`,
 *   and `INotificationService` interfaces (SCPMS delegates payment to external gateway per Conflict C-2).
 * - Single Responsibility Principle (SRP): Coordinates violation workflow, fixed-fine enforcement,
 *   payment confirmation, and analytical reporting.
 */
export class ViolationAndReportController {
  constructor(
    private readonly violationRepo: IViolationRepository,
    private readonly vehicleRepo: IVehicleRepository,
    private readonly permitRepo: IPermitRepository,
    private readonly zoneRepo: IParkingZoneRepository,
    private readonly accessLogRepo: IAccessLogRepository,
    private readonly reportRepo: IReportRepository,
    private readonly paymentGateway: IPaymentGateway,
    private readonly notificationService: INotificationService
  ) {}

  /**
   * UC21 / FR11 - SecurityOfficer records a parking violation linked to a registered vehicle (Fig 12.4, AT-20).
   */
  public recordViolation(
    actor: User,
    input: RecordViolationInput
  ): ControllerResult<Violation> {
    if (!actor.hasPermission('RECORD_VIOLATION')) {
      return fail('Access denied: requires RECORD_VIOLATION permission.', 'FORBIDDEN');
    }

    const plate = input.plateNumber.trim().toUpperCase();
    const type = input.violationType.trim();
    const location = input.location.trim() || 'Campus Parking Lot';
    const notes = input.notes.trim();

    if (!plate) {
      return fail('License plate number is required.', 'INVALID_INPUT');
    }
    if (!type) {
      return fail('Violation type selection is required (UC21 2a).', 'MISSING_VIOLATION_TYPE');
    }

    const vehicle = this.vehicleRepo.findByPlate(plate);
    if (!vehicle) {
      return fail(
        `Plate "${plate}" not found in registered vehicles. Please verify and re-enter (UC21 3a).`,
        'PLATE_NOT_FOUND'
      );
    }

    let violation: Violation;
    if (actor instanceof SecurityOfficer) {
      violation = actor.recordViolation(plate, type, notes, location, vehicle);
    } else {
      violation = new Violation(
        `VIO-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type,
        new Date(),
        location,
        ViolationStatus.RECORDED,
        notes,
        vehicle
      );
    }

    this.violationRepo.save(violation);
    this.notificationService.notifyParkingAdmin(
      `New violation ${violation.getViolationId()} (${type}) recorded for plate ${plate}.`
    );

    return ok(
      violation,
      `Violation ${violation.getViolationId()} recorded with status Recorded.`
    );
  }

  /**
   * UC22 / FR12 / BR5 / BR6 - ParkingAdministrator confirms (creating fixed BR5 Fine) or cancels a violation
   * (Fig 12.4, AT-21, AT-22).
   */
  public reviewViolation(
    actor: User,
    violationId: string,
    confirm: boolean,
    reason: string = ''
  ): ControllerResult<{ violation: Violation; fine: Fine | null }> {
    if (!actor.hasPermission('MANAGE_VIOLATIONS')) {
      return fail('Access denied: requires MANAGE_VIOLATIONS permission.', 'FORBIDDEN');
    }

    const violation = this.violationRepo.findById(violationId);
    if (!violation) {
      return fail('Violation record not found.', 'NOT_FOUND');
    }

    if (violation.getStatus() !== ViolationStatus.RECORDED) {
      return fail(
        `Violation "${violationId}" is already in status "${violation.getStatus()}".`,
        'ALREADY_REVIEWED'
      );
    }

    if (confirm) {
      try {
        let fine: Fine | null;
        if (actor instanceof ParkingAdministrator) {
          fine = actor.reviewViolation(violation, true);
        } else {
          violation.confirm();
          fine = violation.getFine();
        }
        this.violationRepo.save(violation);

        const ownerId = violation.getVehicle()?.getOwner()?.getUserId();
        if (ownerId && fine) {
          this.notificationService.notifyUser(
            ownerId,
            `Fine issued (${fine.getFineId()}): ${fine.getAmount()} EGP for "${violation.getViolationType()}". Status: Unpaid.`
          );
        }
        return ok(
          { violation, fine },
          `Violation confirmed. Fine ${fine?.getFineId()} created for ${fine?.getAmount()} EGP (Unpaid).`
        );
      } catch (err) {
        return fail(
          err instanceof Error ? err.message : 'Unable to confirm violation.',
          'CONFIRM_FAILED'
        );
      }
    }

    // Cancel requires a mandatory reason (UC22 3a, AT-22)
    if (!reason || !reason.trim()) {
      return fail('Cancellation reason is required (UC22 3a).', 'REASON_REQUIRED');
    }

    try {
      if (actor instanceof ParkingAdministrator) {
        actor.reviewViolation(violation, false, reason);
      } else {
        violation.cancel(reason);
      }
      this.violationRepo.save(violation);
      return ok(
        { violation, fine: null },
        `Violation cancelled with reason: "${violation.getCancellationReason()}".`
      );
    } catch (err) {
      return fail(
        err instanceof Error ? err.message : 'Unable to cancel violation.',
        'CANCEL_FAILED'
      );
    }
  }

  /**
   * UC23 / FR12 - Pay an Unpaid fine via the external Payment Gateway (AT-27).
   */
  public payFine(
    actor: User,
    fineId: string,
    method: string
  ): ControllerResult<Fine> {
    if (!actor.hasPermission('PAY_FINE')) {
      return fail('Access denied: requires PAY_FINE permission.', 'FORBIDDEN');
    }

    const fine = this.violationRepo.findFineById(fineId);
    if (!fine) {
      return fail('Fine record not found.', 'NOT_FOUND');
    }

    if (fine.isPaid()) {
      return fail(`Fine "${fineId}" is already Paid.`, 'ALREADY_PAID');
    }

    const owner = fine.getViolation().getVehicle()?.getOwner();
    if (owner && owner.getUserId() !== actor.getUserId()) {
      return fail('You can only pay fines issued to your own vehicles.', 'FORBIDDEN');
    }

    // Delegate payment processing to external IPaymentGateway (Conflict C-2)
    const gatewayResponse = this.paymentGateway.processPayment(
      fine.getFineId(),
      fine.getAmount(),
      method
    );

    if (!gatewayResponse.success) {
      this.notificationService.notifyUser(
        actor.getUserId(),
        `Payment declined for fine ${fine.getFineId()} (${fine.getAmount()} EGP): ${gatewayResponse.reason ?? 'Declined'}.`
      );
      return fail(
        gatewayResponse.reason ?? 'Payment declined by external Payment Gateway.',
        'PAYMENT_DECLINED'
      );
    }

    const recorded = fine.pay(method);
    if (!recorded) {
      return fail('Failed to record fine payment.', 'PAYMENT_RECORD_FAILED');
    }

    this.violationRepo.saveFine(fine);
    this.notificationService.notifyUser(
      actor.getUserId(),
      `Payment confirmed for fine ${fine.getFineId()} (${fine.getAmount()} EGP). Ref: ${gatewayResponse.transactionRef}.`
    );

    return ok(
      fine,
      `Fine ${fine.getFineId()} (${fine.getAmount()} EGP) paid successfully. Ref: ${gatewayResponse.transactionRef}`
    );
  }

  public getFinesForMember(memberId: string): Fine[] {
    return this.violationRepo.findFinesByOwner(memberId);
  }

  public getAllViolations(): Violation[] {
    return this.violationRepo.findAll();
  }

  public getAllFines(): Fine[] {
    return this.violationRepo.findAllFines();
  }

  /**
   * UC24 / FR14 - Generate occupancy, permits, and violations summary reports (AT-24).
   */
  public generateSummaryReport(
    actor: User,
    reportType: string,
    from: Date,
    to: Date
  ): ControllerResult<{ report: Report; metrics: ReportSummaryMetrics }> {
    if (!actor.hasPermission('GENERATE_REPORTS')) {
      return fail('Access denied: requires GENERATE_REPORTS permission.', 'FORBIDDEN');
    }

    if (from.getTime() > to.getTime()) {
      return fail('Invalid date range: start date cannot be after end date.', 'INVALID_DATE_RANGE');
    }

    const fromMs = from.getTime();
    const toMs = to.getTime();

    const zones = this.zoneRepo.findAll();
    const totalCapacity = zones.reduce((sum, z) => sum + z.getCapacity(), 0);
    const totalOccupied = zones.reduce((sum, z) => sum + z.getOccupiedCount(), 0);
    const totalAvailable = zones.reduce((sum, z) => sum + z.getAvailableCount(), 0);
    const fullZonesCount = zones.filter((z) => z.isFull()).length;

    const permitsInRange = this.permitRepo.findAll().filter((p) => {
      const issued = p.getIssueDate().getTime();
      return issued >= fromMs && issued <= toMs;
    });
    const activePermits = permitsInRange.filter((p) => p.isValid()).length;
    const visitorPermits = permitsInRange.filter(
      (p) => p instanceof VisitorPermit
    ).length;
    const expiredOrRevokedPermits = permitsInRange.filter(
      (p) =>
        p.getStatus() === PermitStatus.EXPIRED ||
        p.getStatus() === PermitStatus.REVOKED ||
        p.hasExpired()
    ).length;

    const violationsInRange = this.violationRepo.findAll().filter((v) => {
      const rec = v.getRecordedAt().getTime();
      return rec >= fromMs && rec <= toMs;
    });
    const recordedViolations = violationsInRange.filter(
      (v) => v.getStatus() === ViolationStatus.RECORDED
    ).length;
    const confirmedViolations = violationsInRange.filter(
      (v) => v.getStatus() === ViolationStatus.FINE_ISSUED
    ).length;
    const cancelledViolations = violationsInRange.filter(
      (v) => v.getStatus() === ViolationStatus.CANCELLED
    ).length;

    let totalPaidRevenueEgp = 0;
    let totalUnpaidFinesEgp = 0;
    for (const v of violationsInRange) {
      const fine = v.getFine();
      if (fine) {
        if (fine.getStatus() === FineStatus.PAID) {
          totalPaidRevenueEgp += fine.getAmount();
        } else {
          totalUnpaidFinesEgp += fine.getAmount();
        }
      }
    }

    const logsInRange = this.accessLogRepo.findAll().filter((l) => {
      const ts = l.getTimestamp().getTime();
      return ts >= fromMs && ts <= toMs;
    });
    const grantedEntries = logsInRange.filter(
      (l) =>
        l.getDirection() === AccessDirection.ENTRY &&
        l.getDecision() === AccessDecision.GRANTED
    ).length;
    const deniedEntries = logsInRange.filter(
      (l) => l.getDecision() === AccessDecision.DENIED
    ).length;

    // Peak hour calculation
    const hourBuckets = new Map<number, number>();
    for (const log of logsInRange) {
      const hr = log.getTimestamp().getHours();
      hourBuckets.set(hr, (hourBuckets.get(hr) ?? 0) + 1);
    }
    let peakHour = 'N/A';
    let maxHits = 0;
    for (const [hr, hits] of hourBuckets.entries()) {
      if (hits > maxHits) {
        maxHits = hits;
        peakHour = `${String(hr).padStart(2, '0')}:00 (${hits} events)`;
      }
    }

    const metrics: ReportSummaryMetrics = {
      reportType: reportType || ReportType.OCCUPANCY,
      from: from.toISOString(),
      to: to.toISOString(),
      totalZones: zones.length,
      totalCapacity,
      totalOccupied,
      totalAvailable,
      fullZonesCount,
      totalPermits: permitsInRange.length,
      activePermits,
      visitorPermits,
      expiredOrRevokedPermits,
      totalViolations: violationsInRange.length,
      recordedViolations,
      confirmedViolations,
      cancelledViolations,
      totalPaidRevenueEgp,
      totalUnpaidFinesEgp,
      totalAccessEvents: logsInRange.length,
      grantedEntries,
      deniedEntries,
      peakEntryHour: peakHour,
    };

    const report =
      actor instanceof ParkingAdministrator
        ? actor.generateReport(reportType, from, to)
        : new Report(`RPT-${Date.now()}`, reportType).generate(reportType, from, to);

    const hasNoRecords =
      reportType === ReportType.VIOLATIONS
        ? violationsInRange.length === 0
        : reportType === ReportType.PERMITS
          ? permitsInRange.length === 0
          : zones.length === 0;

    const formattedContent = [
      `=== SCPMS ${reportType.toUpperCase()} REPORT ===`,
      `Report ID: ${report.getReportId()}`,
      `Generated By: ${actor.getFullName()} (${actor.getUserCategory()})`,
      `Range: ${from.toISOString()} -> ${to.toISOString()}`,
      hasNoRecords ? 'Notice: No records found in the selected range.' : '',
      `Zones: ${metrics.totalZones} | Capacity: ${metrics.totalCapacity} | Occupied: ${metrics.totalOccupied} | Available: ${metrics.totalAvailable} | Full Zones: ${metrics.fullZonesCount}`,
      `Permits: ${metrics.totalPermits} (Active: ${metrics.activePermits}, Visitor: ${metrics.visitorPermits}, Expired/Revoked: ${metrics.expiredOrRevokedPermits})`,
      `Violations: ${metrics.totalViolations} (Recorded: ${metrics.recordedViolations}, FineIssued: ${metrics.confirmedViolations}, Cancelled: ${metrics.cancelledViolations})`,
      `Fine Revenue Collected: ${metrics.totalPaidRevenueEgp} EGP | Pending Unpaid Fines: ${metrics.totalUnpaidFinesEgp} EGP`,
      `Gate Access Events: ${metrics.totalAccessEvents} (Granted: ${metrics.grantedEntries}, Denied: ${metrics.deniedEntries}) | Peak Hour: ${metrics.peakEntryHour}`,
    ]
      .filter(Boolean)
      .join('\n');

    report.setContent(formattedContent);
    this.reportRepo.save(report);

    if (actor instanceof UniversityManagement) {
      actor.viewReport(report);
    }

    return ok({ report, metrics }, `Report ${report.getReportId()} generated.`);
  }

  public getAllReports(): Report[] {
    return this.reportRepo.findAll();
  }
}
