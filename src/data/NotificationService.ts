import type { INotificationService } from '../interfaces';
import type { ScpmsDatabase } from './ScpmsDatabase';
import type { NotificationRecord } from './seedData';

/**
 * NotificationService (implements INotificationService)
 *
 * Persists notifications for Campus Members, Security Officers, and Parking Administrators
 * in ScpmsDatabase (Figs 12.2, 12.3, 12.4).
 */
export class NotificationService implements INotificationService {
  constructor(private readonly db: ScpmsDatabase) {}

  public notifyUser(userId: string, message: string): void {
    const entry: NotificationRecord = {
      id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientType: 'USER',
      recipientId: userId,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    this.db.notifications.unshift(entry);
    this.db.persist();
  }

  public notifySecurityOfficer(officerId: string, message: string): void {
    const entry: NotificationRecord = {
      id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientType: 'SECURITY_OFFICER',
      recipientId: officerId,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    this.db.notifications.unshift(entry);
    this.db.persist();
  }

  public notifyParkingAdmin(message: string): void {
    const entry: NotificationRecord = {
      id: `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      recipientType: 'PARKING_ADMIN',
      recipientId: 'admin1',
      message,
      createdAt: new Date().toISOString(),
      read: false,
    };
    this.db.notifications.unshift(entry);
    this.db.persist();
  }

  public getNotificationsForUser(userId: string): NotificationRecord[] {
    return this.db.notifications.filter(
      (n) => n.recipientType === 'USER' && n.recipientId === userId
    );
  }

  public getAllNotifications(): NotificationRecord[] {
    return [...this.db.notifications];
  }
}
