import type { VisitorPermit } from './VisitorPermit';

/**
 * Visitor (Class 19 of 22 - Figure 11.1)
 *
 * Represents a campus visitor who provides details to SecurityOfficer / authorized UniversityStaff
 * to receive a 24-hour temporary permit (Appendix A Conflict C-1, FR8, UC17).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (visitorId, fullName, phone, plateNumber, permits) with getters/setters.
 * - Single Responsibility Principle (SRP): Models visitor identity and contact/permit status checks.
 */
export class Visitor {
  private visitorId: string;
  private fullName: string;
  private phone: string;
  private plateNumber: string;
  private permits: VisitorPermit[] = [];

  constructor(
    visitorId: string,
    fullName: string,
    phone: string,
    plateNumber: string
  ) {
    this.visitorId = visitorId;
    this.fullName = fullName;
    this.phone = phone;
    this.plateNumber = plateNumber.trim().toUpperCase();
  }

  public getVisitorId(): string {
    return this.visitorId;
  }

  public setVisitorId(visitorId: string): void {
    this.visitorId = visitorId;
  }

  public getFullName(): string {
    return this.fullName;
  }

  public setFullName(fullName: string): void {
    this.fullName = fullName;
  }

  public getPhone(): string {
    return this.phone;
  }

  public setPhone(phone: string): void {
    this.phone = phone;
  }

  public getPlateNumber(): string {
    return this.plateNumber;
  }

  public setPlateNumber(plateNumber: string): void {
    this.plateNumber = plateNumber.trim().toUpperCase();
  }

  public getPermits(): VisitorPermit[] {
    return [...this.permits];
  }

  public addPermit(permit: VisitorPermit): void {
    if (!this.permits.some((p) => p.getPermitId() === permit.getPermitId())) {
      this.permits.push(permit);
    }
  }

  /**
   * Returns formatted visitor contact details.
   */
  public getContactInfo(): string {
    return `${this.fullName} (Phone: ${this.phone}, Plate: ${this.plateNumber})`;
  }

  /**
   * Checks if the visitor currently holds at least one valid active temporary permit (AT-16, UC17).
   */
  public hasActivePermit(): boolean {
    return this.permits.some((permit) => permit.isValid());
  }
}
