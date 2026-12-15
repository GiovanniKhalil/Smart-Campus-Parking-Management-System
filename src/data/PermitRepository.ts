import type { IPermitRepository } from '../interfaces';
import { type ParkingPermit, VisitorPermit } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * PermitRepository (implements IPermitRepository)
 *
 * Persists both ParkingPermit and VisitorPermit polymorphically in ScpmsDatabase.
 */
export class PermitRepository implements IPermitRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  private extractPlate(permit: ParkingPermit): string {
    if (permit instanceof VisitorPermit) {
      return permit.getPlateNumber().trim().toUpperCase();
    }
    return permit.getVehicle()?.getPlateNumber().trim().toUpperCase() ?? '';
  }

  public findById(permitId: string): ParkingPermit | null {
    return this.db.permits.find((p) => p.getPermitId() === permitId) ?? null;
  }

  public findByPlate(plateNumber: string): ParkingPermit[] {
    const normalized = plateNumber.trim().toUpperCase();
    return this.db.permits.filter((p) => this.extractPlate(p) === normalized);
  }

  public findActiveByPlate(plateNumber: string): ParkingPermit | null {
    const normalized = plateNumber.trim().toUpperCase();
    return (
      this.db.permits.find(
        (p) => this.extractPlate(p) === normalized && p.isValid()
      ) ?? null
    );
  }

  public findByZone(zoneId: string): ParkingPermit[] {
    return this.db.permits.filter((p) => p.getZone()?.getZoneId() === zoneId);
  }

  public findAll(): ParkingPermit[] {
    return [...this.db.permits];
  }

  public save(permit: ParkingPermit): void {
    const idx = this.db.permits.findIndex(
      (p) => p.getPermitId() === permit.getPermitId()
    );
    if (idx >= 0) {
      this.db.permits[idx] = permit;
    } else {
      this.db.permits.push(permit);
    }
    this.db.persist();
  }
}
