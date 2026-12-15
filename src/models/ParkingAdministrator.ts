import type { Fine } from './Fine';
import { ParkingPermit } from './ParkingPermit';
import type { ParkingZone } from './ParkingZone';
import type { PermitRequest } from './PermitRequest';
import { Report } from './Report';
import type { Role } from './Role';
import { PermitStatus, PermitType } from './types';
import { User } from './User';
import type { Violation } from './Violation';

/**
 * ParkingAdministrator (Class 7 of 22 - Figure 11.1)
 *
 * Manages permit requests, digital permits, parking zones, violations/fines, and reports
 * (UR6, UR7, UR8, FR4–FR6, FR12, FR14, FR16, UC09–UC13, UC15, UC22, UC24).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & LSP: Extends abstract `User` and participates in RBAC checks (`hasPermission`).
 * - Encapsulation: Private `employeeId` with getter/setter.
 * - Polymorphism: Issues and manages `ParkingPermit` (and can renew/revoke any `ParkingPermit` subtype).
 */
export class ParkingAdministrator extends User {
  private employeeId: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    employeeId: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.employeeId = employeeId;
  }

  public getEmployeeId(): string {
    return this.employeeId;
  }

  public setEmployeeId(employeeId: string): void {
    this.employeeId = employeeId;
  }

  /**
   * Approves or rejects a pending PermitRequest (UC09, UC10, UC11, Fig 12.2, AT-08, AT-09).
   * Enforces BR2: rejection requires a non-empty reason.
   */
  public reviewPermitRequest(
    request: PermitRequest,
    approve: boolean,
    reason: string
  ): boolean {
    if (approve) {
      request.approve();
      return true;
    }
    request.reject(reason);
    return false;
  }

  /**
   * Issues an Active digital ParkingPermit for an Approved PermitRequest (UC12, FR5, BR3, AT-10).
   */
  public issuePermit(
    request: PermitRequest,
    permitType?: string
  ): ParkingPermit {
    const requesterCategory = request.getRequester()?.getUserCategory();
    const resolvedType =
      permitType ??
      (requesterCategory === 'FacultyMember' ||
      requesterCategory === 'UniversityStaff'
        ? PermitType.ANNUAL
        : PermitType.SEMESTER);

    const issueDate = new Date();
    const permit = new ParkingPermit(
      `PRM-${issueDate.getTime()}-${Math.floor(Math.random() * 1000)}`,
      resolvedType,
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
    return permit;
  }

  /**
   * Renews an existing ParkingPermit with a new future expiry date (UC13, AT-11).
   */
  public renewPermit(permit: ParkingPermit, newExpiry: Date): boolean {
    try {
      permit.renew(newExpiry);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Revokes an active ParkingPermit with a reason (UC13, AT-11).
   */
  public revokePermit(permit: ParkingPermit, reason: string): void {
    permit.revoke(reason);
  }

  /**
   * Triggers zone occupancy recalculation/management (FR16, UC15).
   */
  public manageZone(zone: ParkingZone): void {
    zone.updateOccupancy();
  }

  /**
   * Reviews a Recorded Violation: confirms it (creating the fixed BR5 Fine) or cancels it
   * with a mandatory reason (FR12, UC22, Fig 12.4, AT-21, AT-22).
   */
  public reviewViolation(
    violation: Violation,
    confirm: boolean,
    reason: string = 'Cancelled by administrator'
  ): Fine | null {
    if (confirm) {
      violation.confirm();
      return violation.getFine();
    }
    violation.cancel(reason);
    return null;
  }

  /**
   * Generates an analytical report for occupancy, permits, or violations (FR14, UC24, AT-24).
   */
  public generateReport(type: string, from: Date, to: Date): Report {
    const report = new Report(`RPT-${Date.now()}`, type);
    return report.generate(type, from, to);
  }

  public override getUserCategory(): string {
    return 'ParkingAdministrator';
  }
}
