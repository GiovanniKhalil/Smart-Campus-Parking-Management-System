import type { ParkingZone } from './ParkingZone';
import type { PermitRequest } from './PermitRequest';
import { BUSINESS_RULES, PermitStatus, PermitType } from './types';
import type { Vehicle } from './Vehicle';

/**
 * ParkingPermit (Class 13 of 22 - Figure 11.1)
 *
 * Base class for Hierarchy 2 (Generalization: ParkingPermit > VisitorPermit).
 * Represents regular digital parking permits (Semester / Annual per BR3).
 *
 * OOP & SOLID Principles Applied:
 * - Abstraction & Inheritance: Provides shared permit lifecycle behavior while allowing
 *   subclasses like VisitorPermit to specialize validity duration and validation rules.
 * - Polymorphism: `calculateExpiry()` and `isValid()` are overridden in `VisitorPermit`
 *   so gate verification and permit services can evaluate any `ParkingPermit` uniformly.
 * - Open/Closed Principle (OCP) & Liskov Substitution Principle (LSP): Subclasses extend
 *   expiry/validation behavior without breaking callers expecting a `ParkingPermit`.
 * - Encapsulation: Private/protected state with getters/setters and invariant checks.
 */
export class ParkingPermit {
  protected permitId: string;
  protected permitType: string;
  protected issueDate: Date;
  protected expiryDate: Date;
  protected status: string;
  protected revocationReason?: string;
  protected vehicle?: Vehicle;
  protected zone?: ParkingZone;
  protected request?: PermitRequest;

  constructor(
    permitId: string,
    permitType: string = PermitType.SEMESTER,
    issueDate: Date = new Date(),
    expiryDate?: Date,
    status: string = PermitStatus.ACTIVE,
    vehicle?: Vehicle,
    zone?: ParkingZone,
    request?: PermitRequest
  ) {
    this.permitId = permitId;
    this.permitType = permitType;
    this.issueDate = new Date(issueDate.getTime());
    this.status = status;
    this.vehicle = vehicle;
    this.zone = zone;
    this.request = request;
    this.expiryDate = expiryDate
      ? new Date(expiryDate.getTime())
      : this.computeRegularExpiry(this.issueDate, permitType);
  }

  private computeRegularExpiry(baseDate: Date, permitType: string): Date {
    const expiry = new Date(baseDate.getTime());
    const months =
      permitType.trim().toLowerCase() === PermitType.ANNUAL.toLowerCase()
        ? BUSINESS_RULES.ANNUAL_DURATION_MONTHS
        : BUSINESS_RULES.SEMESTER_DURATION_MONTHS;
    expiry.setMonth(expiry.getMonth() + months);
    return expiry;
  }

  public getPermitId(): string {
    return this.permitId;
  }

  public setPermitId(permitId: string): void {
    this.permitId = permitId;
  }

  public getPermitType(): string {
    return this.permitType;
  }

  public setPermitType(permitType: string): void {
    this.permitType = permitType;
  }

  public getIssueDate(): Date {
    return new Date(this.issueDate.getTime());
  }

  public setIssueDate(issueDate: Date): void {
    this.issueDate = new Date(issueDate.getTime());
  }

  public getExpiryDate(): Date {
    return new Date(this.expiryDate.getTime());
  }

  public setExpiryDate(expiryDate: Date): void {
    this.expiryDate = new Date(expiryDate.getTime());
  }

  public getStatus(): string {
    return this.status;
  }

  public setStatus(status: string): void {
    this.status = status;
  }

  public getRevocationReason(): string | undefined {
    return this.revocationReason;
  }

  public setRevocationReason(reason: string | undefined): void {
    this.revocationReason = reason;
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

  public getRequest(): PermitRequest | undefined {
    return this.request;
  }

  public setRequest(request: PermitRequest | undefined): void {
    this.request = request;
  }

  /**
   * Polymorphic expiry calculation (BR3):
   * Regular permits are valid for one semester (4 months) or one academic year (12 months).
   * Overridden by VisitorPermit for 24-hour validity (BR4).
   */
  public calculateExpiry(fromDate: Date = this.issueDate): Date {
    const calculated = this.computeRegularExpiry(fromDate, this.permitType);
    this.expiryDate = calculated;
    return new Date(calculated.getTime());
  }

  /**
   * Polymorphic validity check (UC20, Fig 12.3, Fig 14.1):
   * A regular permit is valid when status is Active and current time has not passed expiryDate.
   * Overridden by VisitorPermit to enforce 24-hour validity and InsideCampus state.
   */
  public isValid(): boolean {
    if (this.status !== PermitStatus.ACTIVE) {
      return false;
    }
    return !this.hasExpired();
  }

  /**
   * Renews an Active or Expired permit with a future expiry date (FR5, UC13, Fig 14.1, AT-11).
   */
  public renew(newExpiry: Date): void {
    if (this.status === PermitStatus.REVOKED) {
      throw new Error('Revoked permits cannot be renewed.');
    }
    if (newExpiry.getTime() <= Date.now()) {
      throw new Error('New expiry date must be in the future.');
    }
    this.expiryDate = new Date(newExpiry.getTime());
    this.status = PermitStatus.ACTIVE;
  }

  /**
   * Revokes the permit with a mandatory reason (FR5, UC13, Fig 14.1, AT-11).
   */
  public revoke(reason: string): void {
    if (!reason.trim()) {
      throw new Error('Revocation reason is required.');
    }
    this.revocationReason = reason.trim();
    this.status = PermitStatus.REVOKED;
  }

  /**
   * Checks whether the current date/time has passed expiryDate (Fig 14.1).
   */
  public hasExpired(): boolean {
    return Date.now() > this.expiryDate.getTime();
  }
}
