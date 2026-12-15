import type { ParkingZone } from './ParkingZone';

/**
 * ParkingSpace (Class 16 of 22 - Figure 11.1)
 *
 * Represents an individual parking bay monitored by occupancy sensors (FR7, UC16, Fig 12.5).
 * Participates in Composition with ParkingZone (ParkingZone *-- ParkingSpace: spaces cannot exist without a zone).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (spaceId, spaceNumber, isOccupied, zone) with getters/setters.
 * - Composition Integrity: Constructor requires a parent ParkingZone instance.
 */
export class ParkingSpace {
  private spaceId: string;
  private spaceNumber: number;
  private isOccupied: boolean;
  private zone: ParkingZone;

  constructor(
    spaceId: string,
    spaceNumber: number,
    zone: ParkingZone,
    isOccupied: boolean = false
  ) {
    if (!zone) {
      throw new Error('Composition violation: ParkingSpace cannot exist without a ParkingZone.');
    }
    this.spaceId = spaceId;
    this.spaceNumber = spaceNumber;
    this.zone = zone;
    this.isOccupied = isOccupied;
  }

  public getSpaceId(): string {
    return this.spaceId;
  }

  public setSpaceId(spaceId: string): void {
    this.spaceId = spaceId;
  }

  public getSpaceNumber(): number {
    return this.spaceNumber;
  }

  public setSpaceNumber(spaceNumber: number): void {
    if (spaceNumber < 1) {
      throw new Error('spaceNumber must be positive.');
    }
    this.spaceNumber = spaceNumber;
  }

  public getIsOccupied(): boolean {
    return this.isOccupied;
  }

  public setIsOccupied(isOccupied: boolean): void {
    this.isOccupied = isOccupied;
    this.zone.updateOccupancy();
  }

  public getZone(): ParkingZone {
    return this.zone;
  }

  /**
   * Marks this parking space as occupied and triggers parent zone recalculation (Fig 12.5).
   */
  public markOccupied(): void {
    this.isOccupied = true;
    this.zone.updateOccupancy();
  }

  /**
   * Marks this parking space as available and triggers parent zone recalculation (Fig 12.5).
   */
  public markAvailable(): void {
    this.isOccupied = false;
    this.zone.updateOccupancy();
  }
}
