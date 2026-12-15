import type { Gate } from './Gate';
import { ParkingSpace } from './ParkingSpace';

/**
 * ParkingZone (Class 15 of 22 - Figure 11.1)
 *
 * Represents a campus parking zone with capacity, allowed user category,
 * composed ParkingSpaces (Composition: ParkingZone *-- ParkingSpace),
 * and aggregated Gates (Aggregation: ParkingZone o-- Gate).
 *
 * Supports FR6, FR7, FR16, UC14, UC15, UC16, AT-12, AT-13, AT-26.
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private fields (zoneId, zoneName, capacity, allowedCategory, spaces, gates)
 *   protected behind getters/setters and controlled domain operations.
 * - Composition & Aggregation: Owns ParkingSpace lifecycle via `createSpace`; aggregates Gate references.
 */
export class ParkingZone {
  private zoneId: string;
  private zoneName: string;
  private capacity: number;
  private allowedCategory: string;
  private spaces: ParkingSpace[] = [];
  private gates: Gate[] = [];
  private occupiedCount: number = 0;

  constructor(
    zoneId: string,
    zoneName: string,
    capacity: number,
    allowedCategory: string,
    occupiedCount: number = 0
  ) {
    if (capacity < 0) {
      throw new Error('Zone capacity cannot be negative.');
    }
    this.zoneId = zoneId;
    this.zoneName = zoneName;
    this.capacity = capacity;
    this.allowedCategory = allowedCategory;
    this.occupiedCount = Math.max(0, Math.min(occupiedCount, capacity));
  }

  public getZoneId(): string {
    return this.zoneId;
  }

  public setZoneId(zoneId: string): void {
    this.zoneId = zoneId;
  }

  public getZoneName(): string {
    return this.zoneName;
  }

  public setZoneName(zoneName: string): void {
    this.zoneName = zoneName;
  }

  public getCapacity(): number {
    return this.capacity;
  }

  public setCapacity(capacity: number): void {
    if (capacity < 0) {
      throw new Error('Zone capacity cannot be negative.');
    }
    this.capacity = capacity;
    this.updateOccupancy();
  }

  public getAllowedCategory(): string {
    return this.allowedCategory;
  }

  public setAllowedCategory(allowedCategory: string): void {
    this.allowedCategory = allowedCategory;
  }

  public getSpaces(): ParkingSpace[] {
    return [...this.spaces];
  }

  /**
   * Composition factory: creates a ParkingSpace owned by this ParkingZone (ParkingZone *-- ParkingSpace).
   */
  public createSpace(
    spaceId: string,
    spaceNumber: number,
    isOccupied: boolean = false
  ): ParkingSpace {
    const space = new ParkingSpace(spaceId, spaceNumber, this, isOccupied);
    this.spaces.push(space);
    this.updateOccupancy();
    return space;
  }

  public addSpace(space: ParkingSpace): void {
    if (space.getZone() !== this) {
      throw new Error('ParkingSpace belongs to a different ParkingZone.');
    }
    if (!this.spaces.some((s) => s.getSpaceId() === space.getSpaceId())) {
      this.spaces.push(space);
      this.updateOccupancy();
    }
  }

  public getGates(): Gate[] {
    return [...this.gates];
  }

  /**
   * Aggregation helper: links an existing Gate to this ParkingZone (ParkingZone o-- Gate).
   */
  public addGate(gate: Gate): void {
    if (!this.gates.some((g) => g.getGateId() === gate.getGateId())) {
      this.gates.push(gate);
      gate.setZone(this);
    }
  }

  public getOccupiedCount(): number {
    return this.occupiedCount;
  }

  public setOccupiedCount(occupiedCount: number): void {
    this.occupiedCount = Math.max(0, Math.min(occupiedCount, this.capacity));
  }

  /**
   * Calculates available parking spaces in this zone (FR6, FR16, AT-12, AT-26).
   */
  public getAvailableCount(): number {
    return Math.max(0, this.capacity - this.occupiedCount);
  }

  /**
   * Returns true when no space is free (Fig 13.5, AT-12).
   */
  public isFull(): boolean {
    return this.getAvailableCount() === 0;
  }

  /**
   * Recalculates zone occupancy from its composed ParkingSpaces (Fig 12.5, Fig 13.5).
   * If spaces are managed individually, occupiedCount reflects the count of occupied spaces.
   */
  public updateOccupancy(): void {
    if (this.spaces.length > 0) {
      const occupiedSpaces = this.spaces.filter((space) => space.getIsOccupied()).length;
      this.occupiedCount = Math.min(occupiedSpaces, this.capacity);
    } else {
      this.occupiedCount = Math.min(this.occupiedCount, this.capacity);
    }
  }
}
