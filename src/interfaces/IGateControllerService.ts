/**
 * IGateControllerService
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Abstracts the physical Gate Controller secondary actor
 *   (FR10, UC19, Fig 12.3).
 */
export interface IGateControllerService {
  sendAccessCommand(gateId: string, plateNumber: string, allow: boolean): boolean;
  isGateOnline(gateId: string): boolean;
}
