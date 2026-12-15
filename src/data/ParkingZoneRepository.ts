import type { IParkingZoneRepository } from '../interfaces';
import type { ParkingZone } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * ParkingZoneRepository (implements IParkingZoneRepository)
 *
 * Persists ParkingZone aggregates (including composed ParkingSpaces and aggregated Gates).
 */
export class ParkingZoneRepository implements IParkingZoneRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(zoneId: string): ParkingZone | null {
    return this.db.zones.find((z) => z.getZoneId() === zoneId) ?? null;
  }

  public findBySpaceId(spaceId: string): ParkingZone | null {
    return (
      this.db.zones.find((z) =>
        z.getSpaces().some((s) => s.getSpaceId() === spaceId)
      ) ?? null
    );
  }

  public findByAllowedCategory(category: string): ParkingZone[] {
    const normalized = category.trim().toLowerCase();
    return this.db.zones.filter((z) => {
      const categories = z
        .getAllowedCategory()
        .split(',')
        .map((c) => c.trim().toLowerCase());
      return (
        categories.includes('all') ||
        categories.includes(normalized) ||
        (normalized === 'facultymember' && categories.includes('faculty')) ||
        (normalized === 'universitystaff' && categories.includes('staff'))
      );
    });
  }

  public findAll(): ParkingZone[] {
    return [...this.db.zones];
  }

  public save(zone: ParkingZone): void {
    const idx = this.db.zones.findIndex((z) => z.getZoneId() === zone.getZoneId());
    if (idx >= 0) {
      this.db.zones[idx] = zone;
    } else {
      this.db.zones.push(zone);
    }
    for (const gate of zone.getGates()) {
      const gIdx = this.db.gates.findIndex(
        (g) => g.getGateId() === gate.getGateId()
      );
      if (gIdx >= 0) {
        this.db.gates[gIdx] = gate;
      } else {
        this.db.gates.push(gate);
      }
    }
    this.db.persist();
  }
}
