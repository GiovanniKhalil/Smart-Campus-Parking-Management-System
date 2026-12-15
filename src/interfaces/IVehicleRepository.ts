import type { Vehicle } from '../models/Vehicle';

/**
 * IVehicleRepository
 *
 * SOLID Principles Applied:
 * - SRP & ISP: Dedicated vehicle lookup and persistence contract (supports BR1 limit & A6 unique plate checks).
 */
export interface IVehicleRepository {
  findById(vehicleId: string): Vehicle | null;
  findByPlate(plateNumber: string): Vehicle | null;
  findByOwner(userId: string): Vehicle[];
  findAll(): Vehicle[];
  save(vehicle: Vehicle): void;
  delete(vehicleId: string): boolean;
}
