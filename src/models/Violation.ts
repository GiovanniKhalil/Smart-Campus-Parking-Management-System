import { Fine } from './Fine';
import type { SecurityOfficer } from './SecurityOfficer';
import { ViolationStatus } from './types';
import type { Vehicle } from './Vehicle';

/**
 * Violation (Class 20 of 22 - Figure 11.1)
 *
 * Represents a parking violation recorded by a SecurityOfficer and reviewed by a ParkingAdministrator
 * (FR11, FR12, UC21, UC22, Fig 12.4, Fig 14.2).
 * Participates in Composition with Fine (Violation *-- Fine): a Fine is created ONLY when confirmed.
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (violationId, violationType, recordedAt, location, status, notes, fine)
 *   managed through `confirm()` and `cancel(reason)`.
 * - Composition Integrity: `fine` starts as `null` and is instantiated inside `confirm()`.
 */
export class Violation {
  private violationId: string;
  private violationType: string;
  private recordedAt: Date;
  private location: string;
  private status: string;
  private notes: string;
  private fine: Fine | null = null;
  private cancellationReason: string = '';
  private vehicle?: Vehicle;
  private recordedBy?: SecurityOfficer;

  constructor(
    violationId: string,
    violationType: string,
    recordedAt: Date = new Date(),
    location: string = '',
    status: string = ViolationStatus.RECORDED,
    notes: string = '',
    vehicle?: Vehicle,
    recordedBy?: SecurityOfficer
  ) {
    this.violationId = violationId;
    this.violationType = violationType;
    this.recordedAt = new Date(recordedAt.getTime());
    this.location = location;
    this.status = status;
    this.notes = notes;
    this.vehicle = vehicle;
    this.recordedBy = recordedBy;
  }

  public getViolationId(): string {
    return this.violationId;
  }

  public setViolationId(violationId: string): void {
    this.violationId = violationId;
  }

  public getViolationType(): string {
    return this.violationType;
  }

  public setViolationType(violationType: string): void {
    this.violationType = violationType;
  }

  public getRecordedAt(): Date {
    return new Date(this.recordedAt.getTime());
  }

  public setRecordedAt(recordedAt: Date): void {
    this.recordedAt = new Date(recordedAt.getTime());
  }

  public getLocation(): string {
    return this.location;
  }

  public setLocation(location: string): void {
    this.location = location;
  }

  public getStatus(): string {
    return this.status;
  }

  public setStatus(status: string): void {
    this.status = status;
  }

  public getNotes(): string {
    return this.notes;
  }

  public setNotes(notes: string): void {
    this.notes = notes;
  }

  public getFine(): Fine | null {
    return this.fine;
  }

  public getCancellationReason(): string {
    return this.cancellationReason;
  }

  public setCancellationReason(reason: string): void {
    this.cancellationReason = reason;
  }

  /**
   * Rehydration helper used exclusively when loading persisted Violation + Fine aggregates.
   */
  public restoreFine(fine: Fine): void {
    if (this.status !== ViolationStatus.FINE_ISSUED) {
      throw new Error('Cannot attach a Fine to a Violation that is not FineIssued.');
    }
    this.fine = fine;
  }

  public getVehicle(): Vehicle | undefined {
    return this.vehicle;
  }

  public setVehicle(vehicle: Vehicle | undefined): void {
    this.vehicle = vehicle;
  }

  public getRecordedBy(): SecurityOfficer | undefined {
    return this.recordedBy;
  }

  public setRecordedBy(recordedBy: SecurityOfficer | undefined): void {
    this.recordedBy = recordedBy;
  }

  /**
   * Confirms the recorded violation (Recorded -> FineIssued) and instantiates the composed Fine
   * with its fixed BR5 amount (Fig 12.4, Fig 14.2, AT-21).
   */
  public confirm(): void {
    if (this.status !== ViolationStatus.RECORDED) {
      throw new Error(`Cannot confirm violation in status "${this.status}".`);
    }
    const fineId = `FINE-${this.violationId}`;
    this.fine = new Fine(fineId, this);
    this.status = ViolationStatus.FINE_ISSUED;
  }

  /**
   * Cancels the recorded violation (Recorded -> Cancelled) with a mandatory reason (UC22 3a, AT-22).
   * No Fine is created.
   */
  public cancel(reason: string): void {
    if (this.status !== ViolationStatus.RECORDED) {
      throw new Error(`Cannot cancel violation in status "${this.status}".`);
    }
    if (!reason || !reason.trim()) {
      throw new Error('Cancellation reason is required.');
    }
    this.cancellationReason = reason.trim();
    this.status = ViolationStatus.CANCELLED;
    this.fine = null;
  }
}
