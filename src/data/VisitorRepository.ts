import type { IVisitorRepository } from '../interfaces';
import type { Visitor } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * VisitorRepository (implements IVisitorRepository)
 *
 * Persists Visitor records in ScpmsDatabase.
 */
export class VisitorRepository implements IVisitorRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(visitorId: string): Visitor | null {
    return (
      this.db.visitors.find((v) => v.getVisitorId() === visitorId) ?? null
    );
  }

  public findByPlate(plateNumber: string): Visitor | null {
    const normalized = plateNumber.trim().toUpperCase();
    return (
      this.db.visitors.find(
        (v) => v.getPlateNumber().trim().toUpperCase() === normalized
      ) ?? null
    );
  }

  public findAll(): Visitor[] {
    return [...this.db.visitors];
  }

  public save(visitor: Visitor): void {
    const idx = this.db.visitors.findIndex(
      (v) => v.getVisitorId() === visitor.getVisitorId()
    );
    if (idx >= 0) {
      this.db.visitors[idx] = visitor;
    } else {
      this.db.visitors.push(visitor);
    }
    this.db.persist();
  }
}
