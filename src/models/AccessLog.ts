import type { Gate } from './Gate';
import type { Vehicle } from './Vehicle';

/**
 * AccessLog (Class 18 of 22 - Figure 11.1)
 *
 * Audits every gate entry/exit authorization attempt (FR9, FR10, UC19, Fig 12.3).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes with getters/setters.
 * - Single Responsibility Principle (SRP): Records immutable-style gate access audit events.
 */
export class AccessLog {
  private logId: string;
  private timestamp: Date;
  private plateNumber: string;
  private direction: string;
  private decision: string;
  private gate?: Gate;
  private vehicle?: Vehicle;

  constructor(
    logId: string,
    plateNumber: string = '',
    direction: string = 'ENTRY',
    decision: string = 'DENIED',
    timestamp: Date = new Date(),
    gate?: Gate,
    vehicle?: Vehicle
  ) {
    this.logId = logId;
    this.plateNumber = plateNumber;
    this.direction = direction;
    this.decision = decision;
    this.timestamp = new Date(timestamp.getTime());
    this.gate = gate;
    this.vehicle = vehicle;
  }

  public getLogId(): string {
    return this.logId;
  }

  public setLogId(logId: string): void {
    this.logId = logId;
  }

  public getTimestamp(): Date {
    return new Date(this.timestamp.getTime());
  }

  public setTimestamp(timestamp: Date): void {
    this.timestamp = new Date(timestamp.getTime());
  }

  public getPlateNumber(): string {
    return this.plateNumber;
  }

  public setPlateNumber(plateNumber: string): void {
    this.plateNumber = plateNumber;
  }

  public getDirection(): string {
    return this.direction;
  }

  public setDirection(direction: string): void {
    this.direction = direction;
  }

  public getDecision(): string {
    return this.decision;
  }

  public setDecision(decision: string): void {
    this.decision = decision;
  }

  public getGate(): Gate | undefined {
    return this.gate;
  }

  public setGate(gate: Gate | undefined): void {
    this.gate = gate;
  }

  public getVehicle(): Vehicle | undefined {
    return this.vehicle;
  }

  public setVehicle(vehicle: Vehicle | undefined): void {
    this.vehicle = vehicle;
  }

  /**
   * Records a gate entry or exit decision in this AccessLog (Fig 12.3).
   */
  public record(plateNumber: string, direction: string, decision: string): void {
    this.plateNumber = plateNumber.trim().toUpperCase();
    this.direction = direction;
    this.decision = decision;
    this.timestamp = new Date();
  }
}
