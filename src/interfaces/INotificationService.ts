/**
 * INotificationService
 *
 * SOLID Principles Applied:
 * - Interface Segregation Principle (ISP): Segregates notification delivery from business logic.
 * - Dependency Inversion Principle (DIP): High-level controllers notify requesters, owners,
 *   administrators, and security officers via this abstraction (Figs 12.2, 12.3, 12.4).
 */
export interface INotificationService {
  notifyUser(userId: string, message: string): void;
  notifySecurityOfficer(officerId: string, message: string): void;
  notifyParkingAdmin(message: string): void;
}
