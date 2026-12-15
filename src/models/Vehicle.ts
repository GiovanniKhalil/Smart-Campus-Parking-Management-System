import type { CampusMember } from './CampusMember';
import type { ParkingPermit } from './ParkingPermit';
import type { PermitRequest } from './PermitRequest';

/**
 * Vehicle (Class 11 of 22 - Figure 11.1)
 *
 * Represents a vehicle registered by a CampusMember (Aggregation: CampusMember o-- Vehicle 0..2, BR1).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private attributes (vehicleId, plateNumber, make, model, color) with getters/setters.
 * - Single Responsibility Principle (SRP): Validates plate format and checks vehicle-level permit validity.
 */
export class Vehicle {
  private vehicleId: string;
  private plateNumber: string;
  private make: string;
  private model: string;
  private color: string;
  private owner?: CampusMember;
  private permits: ParkingPermit[] = [];
  private permitRequests: PermitRequest[] = [];

  constructor(
    vehicleId: string,
    plateNumber: string,
    make: string,
    model: string,
    color: string,
    owner?: CampusMember
  ) {
    this.vehicleId = vehicleId;
    this.plateNumber = plateNumber.trim().toUpperCase();
    this.make = make;
    this.model = model;
    this.color = color;
    this.owner = owner;
  }

  public getVehicleId(): string {
    return this.vehicleId;
  }

  public setVehicleId(vehicleId: string): void {
    this.vehicleId = vehicleId;
  }

  public getPlateNumber(): string {
    return this.plateNumber;
  }

  public setPlateNumber(plateNumber: string): void {
    this.plateNumber = plateNumber.trim().toUpperCase();
  }

  public getMake(): string {
    return this.make;
  }

  public setMake(make: string): void {
    this.make = make;
  }

  public getModel(): string {
    return this.model;
  }

  public setModel(model: string): void {
    this.model = model;
  }

  public getColor(): string {
    return this.color;
  }

  public setColor(color: string): void {
    this.color = color;
  }

  public getOwner(): CampusMember | undefined {
    return this.owner;
  }

  public setOwner(owner: CampusMember | undefined): void {
    this.owner = owner;
  }

  public getPermits(): ParkingPermit[] {
    return [...this.permits];
  }

  public addPermit(permit: ParkingPermit): void {
    if (!this.permits.some((p) => p.getPermitId() === permit.getPermitId())) {
      this.permits.push(permit);
    }
  }

  public getPermitRequests(): PermitRequest[] {
    return [...this.permitRequests];
  }

  public addPermitRequest(request: PermitRequest): void {
    if (
      !this.permitRequests.some(
        (r) => r.getRequestId() === request.getRequestId()
      )
    ) {
      this.permitRequests.push(request);
    }
  }

  /**
   * Finds a vehicle by normalized plate number within a vehicle collection (Figs 12.3, 12.4).
   */
  public static findByPlate(
    plateNumber: string,
    vehicles: Vehicle[] = []
  ): Vehicle | null {
    const normalized = plateNumber.trim().toUpperCase();
    return (
      vehicles.find(
        (v) => v.getPlateNumber().trim().toUpperCase() === normalized
      ) ?? null
    );
  }

  /**
   * Instance delegation for UML signature compatibility `findByPlate(plateNumber: String): Vehicle`.
   */
  public findByPlate(plateNumber: string, registry: Vehicle[] = [this]): Vehicle | null {
    return Vehicle.findByPlate(plateNumber, registry);
  }

  /**
   * Validates license plate format (alphanumeric/Arabic-Latin plate codes, 2–12 chars, A3/UC05).
   */
  public validatePlate(): boolean {
    const normalized = this.plateNumber.trim();
    return /^[A-Z0-9\u0600-\u06FF\-\s]{2,15}$/i.test(normalized);
  }

  /**
   * Returns true if this vehicle has at least one active, non-expired permit (Fig 12.3).
   */
  public hasValidPermit(): boolean {
    return this.permits.some((permit) => permit.isValid());
  }
}
