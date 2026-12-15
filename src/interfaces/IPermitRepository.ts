import type { ParkingPermit } from '../models/ParkingPermit';

/**
 * IPermitRepository
 *
 * SOLID Principles Applied:
 * - Single Responsibility Principle (SRP): Separates permit persistence queries from ParkingPermit domain logic.
 * - Interface Segregation Principle (ISP): Exposes only permit-focused persistence operations.
 * - Dependency Inversion Principle (DIP): Controllers/services depend on this abstraction rather than concrete storage.
 */
export interface IPermitRepository {
  findById(permitId: string): ParkingPermit | null;
  findByPlate(plateNumber: string): ParkingPermit[];
  findActiveByPlate(plateNumber: string): ParkingPermit | null;
  findByZone(zoneId: string): ParkingPermit[];
  findAll(): ParkingPermit[];
  save(permit: ParkingPermit): void;
}
