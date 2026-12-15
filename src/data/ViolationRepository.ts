import type { IViolationRepository } from '../interfaces';
import type { Fine, Violation } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * ViolationRepository (implements IViolationRepository)
 *
 * Persists Violation entities and their composed Fine aggregates in ScpmsDatabase.
 */
export class ViolationRepository implements IViolationRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(violationId: string): Violation | null {
    return (
      this.db.violations.find((v) => v.getViolationId() === violationId) ?? null
    );
  }

  public findByStatus(status: string): Violation[] {
    const normalized = status.trim().toLowerCase();
    return this.db.violations.filter(
      (v) => v.getStatus().trim().toLowerCase() === normalized
    );
  }

  public findByPlate(plateNumber: string): Violation[] {
    const normalized = plateNumber.trim().toUpperCase();
    return this.db.violations.filter(
      (v) => v.getVehicle()?.getPlateNumber().trim().toUpperCase() === normalized
    );
  }

  public findAll(): Violation[] {
    return [...this.db.violations];
  }

  public save(violation: Violation): void {
    const idx = this.db.violations.findIndex(
      (v) => v.getViolationId() === violation.getViolationId()
    );
    if (idx >= 0) {
      this.db.violations[idx] = violation;
    } else {
      this.db.violations.push(violation);
    }
    this.db.persist();
  }

  public findFineById(fineId: string): Fine | null {
    for (const v of this.db.violations) {
      const fine = v.getFine();
      if (fine && fine.getFineId() === fineId) {
        return fine;
      }
    }
    return null;
  }

  public findFinesByVehiclePlate(plateNumber: string): Fine[] {
    const normalized = plateNumber.trim().toUpperCase();
    const result: Fine[] = [];
    for (const v of this.db.violations) {
      const fine = v.getFine();
      if (
        fine &&
        v.getVehicle()?.getPlateNumber().trim().toUpperCase() === normalized
      ) {
        result.push(fine);
      }
    }
    return result;
  }

  public findFinesByOwner(userId: string): Fine[] {
    const result: Fine[] = [];
    for (const v of this.db.violations) {
      const fine = v.getFine();
      if (fine && v.getVehicle()?.getOwner()?.getUserId() === userId) {
        result.push(fine);
      }
    }
    return result;
  }

  public findAllFines(): Fine[] {
    const result: Fine[] = [];
    for (const v of this.db.violations) {
      const fine = v.getFine();
      if (fine) {
        result.push(fine);
      }
    }
    return result;
  }

  public saveFine(fine: Fine): void {
    const parentViolation = fine.getViolation();
    this.save(parentViolation);
  }
}
