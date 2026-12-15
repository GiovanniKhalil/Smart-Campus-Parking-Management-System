import type { Visitor } from '../models/Visitor';

/**
 * IVisitorRepository
 *
 * SOLID Principles Applied:
 * - ISP & DIP: Dedicated persistence contract for Visitor records (FR8 / UC17).
 */
export interface IVisitorRepository {
  findById(visitorId: string): Visitor | null;
  findByPlate(plateNumber: string): Visitor | null;
  findAll(): Visitor[];
  save(visitor: Visitor): void;
}
