import type { ParkingZone } from '../models/ParkingZone';

/**
 * IParkingZoneRepository
 *
 * SOLID Principles Applied:
 * - SRP & DIP: Abstracts persistence of ParkingZone aggregates (including composed ParkingSpaces and aggregated Gates).
 */
export interface IParkingZoneRepository {
  findById(zoneId: string): ParkingZone | null;
  findBySpaceId(spaceId: string): ParkingZone | null;
  findByAllowedCategory(category: string): ParkingZone[];
  findAll(): ParkingZone[];
  save(zone: ParkingZone): void;
}
