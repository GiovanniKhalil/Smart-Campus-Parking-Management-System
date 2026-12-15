/**
 * IOccupancySensorService
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Abstracts the Occupancy Sensors / Monitoring System
 *   secondary actor (FR7, NFR2, UC16, Fig 12.5).
 */
export interface IOccupancySensorService {
  processSensorUpdate(spaceId: string, isOccupied: boolean): boolean;
  isSensorOnline(spaceId: string): boolean;
}
