import type { Fine } from '../models/Fine';
import type { Violation } from '../models/Violation';

/**
 * IViolationRepository
 *
 * SOLID Principles Applied:
 * - SRP: Separates persistence of Violation and its composed Fine aggregate from domain validation rules.
 * - ISP & DIP: Focused contract consumed by Violation/Fine controllers without concrete DB coupling.
 */
export interface IViolationRepository {
  findById(violationId: string): Violation | null;
  findByStatus(status: string): Violation[];
  findByPlate(plateNumber: string): Violation[];
  findAll(): Violation[];
  save(violation: Violation): void;

  // Fine aggregate persistence (Composition: Violation *-- Fine)
  findFineById(fineId: string): Fine | null;
  findFinesByVehiclePlate(plateNumber: string): Fine[];
  findFinesByOwner(userId: string): Fine[];
  findAllFines(): Fine[];
  saveFine(fine: Fine): void;
}
