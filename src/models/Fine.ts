import { BUSINESS_RULES, FineStatus, ViolationType } from './types';
import type { Violation } from './Violation';

/**
 * Fine (Class 21 of 22 - Figure 11.1)
 *
 * Represents a monetary penalty issued exclusively for a confirmed Violation
 * (Composition: Violation *-- Fine).
 *
 * Business Rule BR5 Fixed Amounts:
 * - No Permit: 200 EGP
 * - Wrong Zone: 100 EGP
 * - Blocking Road: 300 EGP
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (fineId, amount, issuedDate, status, violation) with getters/setters.
 * - Single Responsibility Principle (SRP): Enforces BR5 fine calculation and Unpaid -> Paid transitions (Fig 14.2).
 */
export class Fine {
  private fineId: string;
  private amount: number;
  private issuedDate: Date;
  private status: string;
  private violation: Violation;
  private paymentMethod?: string;

  constructor(
    fineId: string,
    violation: Violation,
    issuedDate: Date = new Date(),
    status: string = FineStatus.UNPAID
  ) {
    if (!violation) {
      throw new Error('Composition violation: A Fine can only exist for a confirmed Violation.');
    }
    this.fineId = fineId;
    this.violation = violation;
    this.issuedDate = new Date(issuedDate.getTime());
    this.status = status;
    this.amount = this.calculateAmount(violation.getViolationType());
  }

  public getFineId(): string {
    return this.fineId;
  }

  public setFineId(fineId: string): void {
    this.fineId = fineId;
  }

  public getAmount(): number {
    return this.amount;
  }

  public setAmount(amount: number): void {
    if (amount <= 0) {
      throw new Error('Fine amount must be positive.');
    }
    this.amount = amount;
  }

  public getIssuedDate(): Date {
    return new Date(this.issuedDate.getTime());
  }

  public setIssuedDate(issuedDate: Date): void {
    this.issuedDate = new Date(issuedDate.getTime());
  }

  public getStatus(): string {
    return this.status;
  }

  public setStatus(status: string): void {
    this.status = status;
  }

  public getViolation(): Violation {
    return this.violation;
  }

  public getPaymentMethod(): string | undefined {
    return this.paymentMethod;
  }

  /**
   * Computes the fixed fine amount in EGP by violation type per BR5 (AT-21, UC22).
   */
  public calculateAmount(violationType: string): number {
    const normalized = violationType.trim().toLowerCase().replace(/[_-]+/g, ' ');
    if (
      normalized === ViolationType.NO_PERMIT.toLowerCase() ||
      normalized === 'nopermit'
    ) {
      return BUSINESS_RULES.FINE_AMOUNTS_EGP.NO_PERMIT;
    }
    if (
      normalized === ViolationType.WRONG_ZONE.toLowerCase() ||
      normalized === 'wrongzone'
    ) {
      return BUSINESS_RULES.FINE_AMOUNTS_EGP.WRONG_ZONE;
    }
    if (
      normalized === ViolationType.BLOCKING_ROAD.toLowerCase() ||
      normalized === 'blocking a road' ||
      normalized === 'blockingroad'
    ) {
      return BUSINESS_RULES.FINE_AMOUNTS_EGP.BLOCKING_ROAD;
    }
    throw new Error(`Undefined fine amount for violation type "${violationType}" (UC22 4a).`);
  }

  /**
   * Records fine payment via the specified payment method (UC23, Fig 14.2, AT-27).
   * Note: Actual payment processing is delegated to IPaymentGateway; SCPMS records Paid/Unpaid state.
   */
  public pay(method: string): boolean {
    if (this.status === FineStatus.PAID) {
      return false;
    }
    if (!method || !method.trim()) {
      return false;
    }
    this.paymentMethod = method.trim();
    this.status = FineStatus.PAID;
    return true;
  }

  /**
   * Returns true if this fine has been paid.
   */
  public isPaid(): boolean {
    return this.status === FineStatus.PAID;
  }
}
