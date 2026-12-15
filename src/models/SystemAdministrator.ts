import type { Role } from './Role';
import { User } from './User';

/**
 * SystemAdministrator (Class 9 of 22 - Figure 11.1)
 *
 * Manages staff accounts, role assignments, and account activation/deactivation (FR1, FR15, UC03, UC04).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & LSP: Extends abstract `User` and operates polymorphically on any `User` instance.
 * - Encapsulation: Private `adminCode` with getter/setter.
 */
export class SystemAdministrator extends User {
  private adminCode: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    adminCode: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.adminCode = adminCode;
  }

  public getAdminCode(): string {
    return this.adminCode;
  }

  public setAdminCode(adminCode: string): void {
    this.adminCode = adminCode;
  }

  /**
   * Provisions a staff/admin account by activating the user and assigning their role (UC03, UC04).
   */
  public createStaffAccount(user: User, role: Role): boolean {
    if (!user.getUniversityId().trim() || !user.getEmail().trim()) {
      return false;
    }
    user.setRole(role);
    user.setIsActive(true);
    return true;
  }

  /**
   * Assigns or updates a user's RBAC Role (FR15, UC04).
   */
  public assignRole(user: User, role: Role): void {
    user.setRole(role);
  }

  /**
   * Deactivates an account by userId within an optional user registry (UC03, UC02 3b).
   */
  public deactivateAccount(userId: string, users: User[] = []): void {
    const target = users.find((u) => u.getUserId() === userId);
    if (target) {
      target.setIsActive(false);
    }
  }

  public override getUserCategory(): string {
    return 'SystemAdministrator';
  }
}
