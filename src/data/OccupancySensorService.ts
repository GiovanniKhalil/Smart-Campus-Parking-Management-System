import type { IOccupancySensorService } from '../interfaces';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * OccupancySensorService (implements IOccupancySensorService)
 *
 * Simulates the external Occupancy Sensors / Monitoring System secondary actor
 * (FR7, NFR2, UC16, Fig 12.5, AT-13, AT-14).
 */
export class OccupancySensorService implements IOccupancySensorService {
  private offlineSpaces = new Set<string>();

  constructor(private readonly db: ScpmsDatabase) {}

  public setSpaceSensorOnline(spaceId: string, online: boolean): void {
    if (online) {
      this.offlineSpaces.delete(spaceId);
    } else {
      this.offlineSpaces.add(spaceId);
    }
  }

  public isSensorOnline(spaceId: string): boolean {
    return !this.offlineSpaces.has(spaceId);
  }

  public processSensorUpdate(spaceId: string, isOccupied: boolean): boolean {
    if (!this.isSensorOnline(spaceId)) {
      return false;
    }
    for (const zone of this.db.zones) {
      const space = zone.getSpaces().find((s) => s.getSpaceId() === spaceId);
      if (space) {
        if (isOccupied) {
          space.markOccupied();
        } else {
          space.markAvailable();
        }
        this.db.occupancyHistory.unshift({
          id: `OCC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          zoneId: zone.getZoneId(),
          spaceId,
          isOccupied,
          availableCount: zone.getAvailableCount(),
          timestamp: new Date().toISOString(),
        });
        this.db.persist();
        return true;
      }
    }
    return false;
  }
}
