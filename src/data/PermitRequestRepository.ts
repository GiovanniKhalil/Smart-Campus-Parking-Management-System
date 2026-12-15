import type { IPermitRequestRepository } from '../interfaces';
import type { PermitRequest } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * PermitRequestRepository (implements IPermitRequestRepository)
 *
 * Persists PermitRequest entities in ScpmsDatabase (synced to JSON / localStorage).
 */
export class PermitRequestRepository implements IPermitRequestRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(requestId: string): PermitRequest | null {
    return (
      this.db.permitRequests.find((r) => r.getRequestId() === requestId) ?? null
    );
  }

  public findByStatus(status: string): PermitRequest[] {
    const normalized = status.trim().toLowerCase();
    return this.db.permitRequests.filter(
      (r) => r.getStatus().trim().toLowerCase() === normalized
    );
  }

  public findByVehicleAndZone(vehicleId: string, zoneId: string): PermitRequest[] {
    return this.db.permitRequests.filter(
      (r) =>
        r.getVehicle()?.getVehicleId() === vehicleId &&
        r.getZone()?.getZoneId() === zoneId
    );
  }

  public findByRequester(userId: string): PermitRequest[] {
    return this.db.permitRequests.filter(
      (r) => r.getRequester()?.getUserId() === userId
    );
  }

  public findAll(): PermitRequest[] {
    return [...this.db.permitRequests];
  }

  public save(request: PermitRequest): void {
    const idx = this.db.permitRequests.findIndex(
      (r) => r.getRequestId() === request.getRequestId()
    );
    if (idx >= 0) {
      this.db.permitRequests[idx] = request;
    } else {
      this.db.permitRequests.push(request);
    }
    this.db.persist();
  }
}
