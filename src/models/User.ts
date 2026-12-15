import type { Role } from './Role';

/**
 * User (Abstract Class 2 of 22 - Figure 11.1)
 *
 * Abstract root of Hierarchy 1 (Generalization: User > CampusMember, ParkingAdministrator,
 * SecurityOfficer, SystemAdministrator, UniversityManagement).
 *
 * OOP & SOLID Principles Applied:
 * - Abstraction: Declared `abstract` so User cannot be instantiated directly; defines abstract
 *   `getUserCategory()` contract for all authenticated system actors.
 * - Encapsulation: Protected/private attributes with controlled getters and setters.
 * - Open/Closed Principle (OCP) & Liskov Substitution Principle (LSP): New user roles can extend
 *   User without altering shared authentication/RBAC logic, and any subclass can substitute for User.
 */
export abstract class User {
  protected userId: string;
  protected universityId: string;
  protected fullName: string;
  protected email: string;
  protected passwordHash: string;
  protected isActive: boolean;
  protected role: Role;
  protected isLoggedIn: boolean = false;

  protected constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role
  ) {
    this.userId = userId;
    this.universityId = universityId;
    this.fullName = fullName;
    this.email = email;
    this.passwordHash = passwordHash;
    this.isActive = isActive;
    this.role = role;
  }

  public getUserId(): string {
    return this.userId;
  }

  public setUserId(userId: string): void {
    this.userId = userId;
  }

  public getUniversityId(): string {
    return this.universityId;
  }

  public setUniversityId(universityId: string): void {
    this.universityId = universityId;
  }

  public getFullName(): string {
    return this.fullName;
  }

  public setFullName(fullName: string): void {
    this.fullName = fullName;
  }

  public getEmail(): string {
    return this.email;
  }

  public setEmail(email: string): void {
    this.email = email;
  }

  public getPasswordHash(): string {
    return this.passwordHash;
  }

  public setPasswordHash(passwordHash: string): void {
    this.passwordHash = passwordHash;
  }

  public getIsActive(): boolean {
    return this.isActive;
  }

  public setIsActive(isActive: boolean): void {
    this.isActive = isActive;
    if (!isActive) {
      this.isLoggedIn = false;
    }
  }

  public getRole(): Role {
    return this.role;
  }

  public setRole(role: Role): void {
    this.role = role;
  }

  public getIsLoggedIn(): boolean {
    return this.isLoggedIn;
  }

  /**
   * Authenticates the user against universityId and password (UC02, FR1, AT-03).
   * Deactivated accounts or roles with zero permissions are denied.
   */
  public login(universityId: string, password: string): boolean {
    if (!this.isActive) {
      return false;
    }
    if (this.role.getPermissions().length === 0) {
      return false;
    }
    const matches =
      this.universityId === universityId && this.passwordHash === password;
    if (matches) {
      this.isLoggedIn = true;
    }
    return matches;
  }

  /**
   * Ends the current authenticated session.
   */
  public logout(): void {
    this.isLoggedIn = false;
  }

  /**
   * Delegates RBAC permission check to the associated Role (FR15, UC25).
   */
  public hasPermission(permission: string): boolean {
    if (!this.isActive) {
      return false;
    }
    return this.role.hasPermission(permission);
  }

  /**
   * Abstract operation implemented by each concrete User subclass (Abstraction & Polymorphism).
   */
  public abstract getUserCategory(): string;
}
