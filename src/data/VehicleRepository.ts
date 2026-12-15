import type { IVehicleRepository } from '../interfaces';
import type { Vehicle } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * VehicleRepository (implements IVehicleRepository)
 *
 * Persists registered Vehicles in ScpmsDatabase (synced to JSON / localStorage).
 */
export class VehicleRepository implements IVehicleRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(vehicleId: string): Vehicle | null {
    return this.db.vehicles.find((v) => v.getVehicleId() === vehicleId) ?? null;
  }

  public findByPlate(plateNumber: string): Vehicle | null {
    const normalized = plateNumber.trim().toUpperCase();
    return (
      this.db.vehicles.find(
        (v) => v.getPlateNumber().trim().toUpperCase() === normalized
      ) ?? null
    );
  }

  public findByOwner(userId: string): Vehicle[] {
    return this.db.vehicles.filter((v) => v.getOwner()?.getUserId() === userId);
  }

  public findAll(): Vehicle[] {
    return [...this.db.vehicles];
  }

  public save(vehicle: Vehicle): void {
    const idx = this.db.vehicles.findIndex(
      (v) => v.getVehicleId() === vehicle.getVehicleId()
    );
    if (idx >= 0) {
      this.db.vehicles[idx] = vehicle;
    } else {
      this.db.vehicles.push(vehicle);
    }
    this.db.persist();
  }

  public delete(vehicleId: string): boolean {
    const before = this.db.vehicles.length;
    this.db.vehicles = this.db.vehicles.filter((v) => v.getVehicleId() !== vehicleId);
    if (this.db.vehicles.length !== before) {
      this.db.persist();
      return true;
    }
    return false;
  }
}
