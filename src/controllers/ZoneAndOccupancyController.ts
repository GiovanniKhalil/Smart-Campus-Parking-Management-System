import type { ScpmsDatabase } from '../data/ScpmsDatabase';
import type { OccupancyHistoryEntry } from '../data/seedData';
import type {
  INotificationService,
  IOccupancySensorService,
  IParkingZoneRepository,
} from '../interfaces';
import { ParkingZone, User } from '../models';
import { type ControllerResult, fail, ok } from './types';

export interface CreateZoneInput {
  zoneId: string;
  zoneName: string;
  capacity: number;
  allowedCategory: string;
  createSpaces?: boolean;
}

/**
 * ZoneAndOccupancyController (UC14, UC15, UC16; FR6, FR7, FR16; NFR2; Figs 12.5 & 13.5)
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Depends on `IParkingZoneRepository`,
 *   `IOccupancySensorService`, and `INotificationService` interfaces.
 * - Single Responsibility Principle (SRP): Manages parking zones, capacities, and real-time sensor occupancy.
 */
export class ZoneAndOccupancyController {
  private readonly sensorErrorLogs: string[] = [];

  constructor(
    private readonly zoneRepo: IParkingZoneRepository,
    private readonly sensorService: IOccupancySensorService,
    private readonly notificationService: INotificationService,
    private readonly db?: ScpmsDatabase
  ) {}

  public getSensorErrorLogs(): string[] {
    return [...this.sensorErrorLogs];
  }

  /**
   * UC14 - View real-time parking availability per zone (FR6, AT-12).
   */
  public viewParkingAvailability(allowedCategory?: string): ParkingZone[] {
    if (allowedCategory && allowedCategory.trim()) {
      return this.zoneRepo.findByAllowedCategory(allowedCategory);
    }
    return this.zoneRepo.findAll();
  }

  /**
   * UC15 / FR16 - Create a new parking zone with capacity and optional composed ParkingSpaces (AT-26).
   */
  public createZone(
    actor: User,
    input: CreateZoneInput
  ): ControllerResult<ParkingZone> {
    if (!actor.hasPermission('MANAGE_ZONES')) {
      return fail('Access denied: requires MANAGE_ZONES permission.', 'FORBIDDEN');
    }

    const zoneId = input.zoneId.trim().toUpperCase();
    const zoneName = input.zoneName.trim();
    const allowedCategory = input.allowedCategory.trim();

    if (!zoneId || !zoneName || !allowedCategory) {
      return fail('Zone ID, name, and allowed category are required.', 'INVALID_INPUT');
    }
    if (input.capacity < 0) {
      return fail('Zone capacity cannot be negative.', 'INVALID_CAPACITY');
    }
    if (this.zoneRepo.findById(zoneId)) {
      return fail(`Zone "${zoneId}" already exists.`, 'DUPLICATE_ZONE');
    }

    const zone = new ParkingZone(zoneId, zoneName, input.capacity, allowedCategory);
    if (input.createSpaces !== false && input.capacity > 0) {
      const prefix = zoneId.replace(/^ZONE-/, '');
      for (let i = 1; i <= input.capacity; i++) {
        zone.createSpace(`${prefix}-S${String(i).padStart(2, '0')}`, i, false);
      }
    }

    this.zoneRepo.save(zone);
    return ok(zone, `Zone "${zoneName}" created with capacity ${input.capacity}.`);
  }

  /**
   * UC15 / FR16 - Update an existing parking zone's capacity and reflect it in availability views (AT-26).
   */
  public updateZoneCapacity(
    actor: User,
    zoneId: string,
    newCapacity: number
  ): ControllerResult<ParkingZone> {
    if (!actor.hasPermission('MANAGE_ZONES')) {
      return fail('Access denied: requires MANAGE_ZONES permission.', 'FORBIDDEN');
    }
    if (newCapacity < 0) {
      return fail('Capacity cannot be negative.', 'INVALID_CAPACITY');
    }

    const zone = this.zoneRepo.findById(zoneId);
    if (!zone) {
      return fail(`Zone "${zoneId}" not found.`, 'ZONE_NOT_FOUND');
    }

    const existingSpacesCount = zone.getSpaces().length;
    zone.setCapacity(newCapacity);

    // If zone already uses individual ParkingSpace objects and capacity grew, provision additional spaces
    if (existingSpacesCount > 0 && newCapacity > existingSpacesCount) {
      const prefix = zone.getZoneId().replace(/^ZONE-/, '');
      for (let i = existingSpacesCount + 1; i <= newCapacity; i++) {
        zone.createSpace(`${prefix}-S${String(i).padStart(2, '0')}`, i, false);
      }
    }

    zone.updateOccupancy();
    this.zoneRepo.save(zone);
    return ok(
      zone,
      `Zone "${zone.getZoneName()}" capacity updated to ${newCapacity} (${zone.getAvailableCount()} available).`
    );
  }

  /**
   * UC16 / FR7 - Process occupancy update from Occupancy Sensors / Monitoring System (Fig 12.5, AT-13, AT-14).
   */
  public updateOccupancyFromSensor(
    spaceId: string,
    isOccupied: boolean
  ): ControllerResult<ParkingZone> {
    const trimmedSpaceId = spaceId.trim();
    if (!trimmedSpaceId) {
      const errMsg = 'Invalid sensor payload: empty spaceId discarded.';
      this.sensorErrorLogs.push(`[${new Date().toISOString()}] ${errMsg}`);
      return fail(errMsg, 'INVALID_SENSOR_DATA');
    }

    if (!this.sensorService.isSensorOnline(trimmedSpaceId)) {
      const alertMsg = `Sensor for space "${trimmedSpaceId}" is offline. Keeping last known status (UC16 1a).`;
      this.sensorErrorLogs.push(`[${new Date().toISOString()}] ${alertMsg}`);
      this.notificationService.notifyParkingAdmin(alertMsg);
      return fail(alertMsg, 'SENSOR_OFFLINE');
    }

    const zone = this.zoneRepo.findBySpaceId(trimmedSpaceId);
    if (!zone) {
      const errMsg = `Unknown space ID "${trimmedSpaceId}": sensor data discarded and error logged (AT-14).`;
      this.sensorErrorLogs.push(`[${new Date().toISOString()}] ${errMsg}`);
      this.notificationService.notifyParkingAdmin(errMsg);
      return fail(errMsg, 'UNKNOWN_SPACE');
    }

    const updated = this.sensorService.processSensorUpdate(trimmedSpaceId, isOccupied);
    if (!updated) {
      const errMsg = `Failed to apply sensor update for space "${trimmedSpaceId}".`;
      this.sensorErrorLogs.push(`[${new Date().toISOString()}] ${errMsg}`);
      return fail(errMsg, 'SENSOR_UPDATE_FAILED');
    }

    this.zoneRepo.save(zone);
    const statusLabel = isOccupied ? 'Occupied' : 'Available';
    const fullNote = zone.isFull() ? ' Zone is now FULL.' : '';
    return ok(
      zone,
      `Space ${trimmedSpaceId} marked ${statusLabel}. ${zone.getZoneName()}: ${zone.getAvailableCount()} free.${fullNote}`
    );
  }

  public getOccupancyHistory(): OccupancyHistoryEntry[] {
    return this.db ? [...this.db.occupancyHistory] : [];
  }
}
