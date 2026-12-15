import type { PermitRequest } from '../models/PermitRequest';

/**
 * IPermitRequestRepository
 *
 * SOLID Principles Applied:
 * - SRP & ISP: Dedicated persistence contract for PermitRequest entities.
 * - DIP: Decouples PermitController from concrete in-memory or database storage.
 */
export interface IPermitRequestRepository {
  findById(requestId: string): PermitRequest | null;
  findByStatus(status: string): PermitRequest[];
  findByVehicleAndZone(vehicleId: string, zoneId: string): PermitRequest[];
  findByRequester(userId: string): PermitRequest[];
  findAll(): PermitRequest[];
  save(request: PermitRequest): void;
}
