import type { AccessLog } from '../models/AccessLog';

/**
 * IAccessLogRepository
 *
 * SOLID Principles Applied:
 * - ISP: Minimal contract strictly for gate entry/exit access audit logs (FR9, FR10).
 */
export interface IAccessLogRepository {
  findById(logId: string): AccessLog | null;
  findByPlate(plateNumber: string): AccessLog[];
  findByGate(gateId: string): AccessLog[];
  findAll(): AccessLog[];
  save(log: AccessLog): void;
}
