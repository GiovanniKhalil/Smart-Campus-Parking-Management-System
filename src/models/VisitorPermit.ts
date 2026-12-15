import { ParkingPermit } from './ParkingPermit';
import type { ParkingZone } from './ParkingZone';
import { BUSINESS_RULES, PermitStatus, PermitType } from './types';
import type { Visitor } from './Visitor';

/**
 * VisitorPermit (Class 14 of 22 - Figure 11.1)
 *
 * Subclass of ParkingPermit representing temporary 24-hour visitor permits linked to one plate (BR4, FR8, UC17).
 * Supports State Transition Diagram Fig 14.3: Active <-> InsideCampus -> Expired / Revoked.
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance: Extends ParkingPermit, inheriting permitId, issueDate, expiryDate, status, renew, revoke.
 * - Polymorphism: Overrides `calculateExpiry()` (24 hours instead of semester/year) and `isValid()`
 *   (allows Active & InsideCampus states within the 24-hour validity window).
 * - Liskov Substitution Principle (LSP): Any gate check calling `permit.isValid()` works seamlessly
 *   on both ParkingPermit and VisitorPermit instances.
 * - Encapsulation: Private attributes (validityHours, issuedBy, plateNumber, visitor) with getters/setters.
 */
export class VisitorPermit extends ParkingPermit {
  private validityHours: number = BUSINESS_RULES.VISITOR_PERMIT_VALIDITY_HOURS;
  private issuedBy: string;
  private plateNumber: string;
  private visitor?: Visitor;

  constructor(
    permitId: string,
    issuedBy: string,
    plateNumber: string,
    issueDate: Date = new Date(),
    zone?: ParkingZone,
    visitor?: Visitor,
    validityHours: number = BUSINESS_RULES.VISITOR_PERMIT_VALIDITY_HOURS
  ) {
    const computedExpiry = new Date(
      issueDate.getTime() + validityHours * 60 * 60 * 1000
    );
    super(
      permitId,
      PermitType.TEMPORARY,
      issueDate,
      computedExpiry,
      PermitStatus.ACTIVE,
      undefined,
      zone
    );
    this.validityHours = validityHours;
    this.issuedBy = issuedBy;
    this.plateNumber = plateNumber.trim().toUpperCase();
    this.visitor = visitor;
  }

  public getValidityHours(): number {
    return this.validityHours;
  }

  public setValidityHours(validityHours: number): void {
    if (validityHours <= 0) {
      throw new Error('validityHours must be positive.');
    }
    this.validityHours = validityHours;
    this.calculateExpiry(this.issueDate);
  }

  public getIssuedBy(): string {
    return this.issuedBy;
  }

  public setIssuedBy(issuedBy: string): void {
    this.issuedBy = issuedBy;
  }

  public getPlateNumber(): string {
    return this.plateNumber;
  }

  public setPlateNumber(plateNumber: string): void {
    this.plateNumber = plateNumber.trim().toUpperCase();
  }

  public getVisitor(): Visitor | undefined {
    return this.visitor;
  }

  public setVisitor(visitor: Visitor | undefined): void {
    this.visitor = visitor;
  }

  /**
   * Checks whether current time is within the 24-hour validity window from issueDate (BR4, Fig 14.3).
   */
  public isWithinValidity(): boolean {
    const windowEndMs =
      this.issueDate.getTime() + this.validityHours * 60 * 60 * 1000;
    return Date.now() <= windowEndMs;
  }

  /**
   * Polymorphic override (BR4):
   * Visitor temporary permits expire exactly 24 hours (`validityHours`) after issueDate.
   */
  public override calculateExpiry(fromDate: Date = this.issueDate): Date {
    const expiry = new Date(
      fromDate.getTime() + this.validityHours * 60 * 60 * 1000
    );
    this.expiryDate = expiry;
    return new Date(expiry.getTime());
  }

  /**
   * Polymorphic override (BR4, Fig 14.3):
   * Valid when status is Active or InsideCampus, linked to a plate, and within 24-hour validity.
   */
  public override isValid(): boolean {
    const validStatus =
      this.status === PermitStatus.ACTIVE ||
      this.status === PermitStatus.INSIDE_CAMPUS;
    if (!validStatus || !this.plateNumber) {
      return false;
    }
    return this.isWithinValidity() && !this.hasExpired();
  }

  /**
   * State transition (Fig 14.3): Active -> InsideCampus on gate entry granted.
   */
  public markInsideCampus(): void {
    if (!this.isValid()) {
      throw new Error('Cannot mark InsideCampus: visitor permit is not valid.');
    }
    this.status = PermitStatus.INSIDE_CAMPUS;
  }

  /**
   * State transition (Fig 14.3): InsideCampus -> Active when vehicle exits within 24 hours.
   */
  public markExited(): void {
    if (this.status === PermitStatus.INSIDE_CAMPUS && this.isWithinValidity()) {
      this.status = PermitStatus.ACTIVE;
    }
  }
}
