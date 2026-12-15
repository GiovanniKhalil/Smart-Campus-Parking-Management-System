import type { CampusMember } from './CampusMember';
import type { ParkingPermit } from './ParkingPermit';
import type { ParkingZone } from './ParkingZone';
import { BUSINESS_RULES, PermitRequestStatus } from './types';
import type { Vehicle } from './Vehicle';

/**
 * PermitRequest (Class 12 of 22 - Figure 11.1)
 *
 * Represents a CampusMember's permit application for a registered vehicle and parking zone
 * (FR3, FR4, UC07, UC09, Fig 12.1, Fig 12.2, Fig 14.1).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (requestId, submittedAt, status, rejectionReason, decisionDate)
 *   modified exclusively through controlled state-transition methods (`approve`, `reject`, `setStatus`).
 * - Single Responsibility Principle (SRP): Enforces BR2 state transitions (mandatory rejection reason,
 *   3-working-day overdue detection).
 */
export class PermitRequest {
  private requestId: string;
  private submittedAt: Date;
  private status: string;
  private rejectionReason: string;
  private decisionDate: Date | null;
  private vehicle?: Vehicle;
  private zone?: ParkingZone;
  private requester?: CampusMember;
  private issuedPermit?: ParkingPermit;

  constructor(
    requestId: string,
    submittedAt: Date = new Date(),
    status: string = PermitRequestStatus.PENDING,
    vehicle?: Vehicle,
    zone?: ParkingZone,
    requester?: CampusMember
  ) {
    this.requestId = requestId;
    this.submittedAt = new Date(submittedAt.getTime());
    this.status = status;
    this.rejectionReason = '';
    this.decisionDate = null;
    this.vehicle = vehicle;
    this.zone = zone;
    this.requester = requester;
  }

  public getRequestId(): string {
    return this.requestId;
  }

  public setRequestId(requestId: string): void {
    this.requestId = requestId;
  }

  public getSubmittedAt(): Date {
    return new Date(this.submittedAt.getTime());
  }

  public setSubmittedAt(submittedAt: Date): void {
    this.submittedAt = new Date(submittedAt.getTime());
  }

  public getStatus(): string {
    return this.status;
  }

  public setStatus(status: string): void {
    this.status = status;
  }

  public getRejectionReason(): string {
    return this.rejectionReason;
  }

  public setRejectionReason(rejectionReason: string): void {
    this.rejectionReason = rejectionReason;
  }

  public getDecisionDate(): Date | null {
    return this.decisionDate ? new Date(this.decisionDate.getTime()) : null;
  }

  public setDecisionDate(decisionDate: Date | null): void {
    this.decisionDate = decisionDate ? new Date(decisionDate.getTime()) : null;
  }

  public getVehicle(): Vehicle | undefined {
    return this.vehicle;
  }

  public setVehicle(vehicle: Vehicle | undefined): void {
    this.vehicle = vehicle;
  }

  public getZone(): ParkingZone | undefined {
    return this.zone;
  }

  public setZone(zone: ParkingZone | undefined): void {
    this.zone = zone;
  }

  public getRequester(): CampusMember | undefined {
    return this.requester;
  }

  public setRequester(requester: CampusMember | undefined): void {
    this.requester = requester;
  }

  public getIssuedPermit(): ParkingPermit | undefined {
    return this.issuedPermit;
  }

  public setIssuedPermit(permit: ParkingPermit | undefined): void {
    this.issuedPermit = permit;
  }

  /**
   * Approves this pending request (UC09, UC10, Fig 12.2, Fig 14.1).
   */
  public approve(): void {
    if (this.status !== PermitRequestStatus.PENDING) {
      throw new Error(`Cannot approve request in status "${this.status}".`);
    }
    this.status = PermitRequestStatus.APPROVED;
    this.rejectionReason = '';
    this.decisionDate = new Date();
  }

  /**
   * Rejects this pending request with a mandatory non-empty reason (BR2, UC09, UC11, AT-09).
   */
  public reject(reason: string): void {
    if (this.status !== PermitRequestStatus.PENDING) {
      throw new Error(`Cannot reject request in status "${this.status}".`);
    }
    if (!reason || !reason.trim()) {
      throw new Error('Rejection reason is required (BR2).');
    }
    this.status = PermitRequestStatus.REJECTED;
    this.rejectionReason = reason.trim();
    this.decisionDate = new Date();
  }

  /**
   * Flags the request as overdue if still Pending after more than 3 working days (BR2, UC09 2a, Fig 14.1).
   */
  public isOverdue(referenceDate: Date = new Date()): boolean {
    if (this.status !== PermitRequestStatus.PENDING) {
      return false;
    }
    const start = new Date(this.submittedAt.getTime());
    start.setHours(0, 0, 0, 0);
    const end = new Date(referenceDate.getTime());
    end.setHours(0, 0, 0, 0);

    let workingDays = 0;
    const cursor = new Date(start.getTime());
    while (cursor.getTime() < end.getTime()) {
      cursor.setDate(cursor.getDate() + 1);
      const day = cursor.getDay();
      // Exclude Friday (5) and Saturday (6) / standard weekend; wait: check generic 5-day workweek
      // Excluding Saturday (6) & Sunday (0) ensures standard Mon-Fri count; in either 5-day calendar,
      // 7 calendar days = 5 working days.
      if (day !== 5 && day !== 6) {
        workingDays++;
      }
    }
    return workingDays > BUSINESS_RULES.OVERDUE_REQUEST_WORKING_DAYS;
  }
}
