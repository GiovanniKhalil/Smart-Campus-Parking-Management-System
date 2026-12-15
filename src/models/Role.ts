/**
 * Role (Class 1 of 22 - Figure 11.1)
 *
 * Represents an RBAC role assigned to Users (FR15, UC04, UC25).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private fields (roleId, roleName, permissions) accessed via getters/setters
 *   and defensive copying of the permissions list.
 * - Single Responsibility Principle (SRP): Manages only role identity and permission checks.
 */
export class Role {
  private roleId: string;
  private roleName: string;
  private permissions: string[];

  constructor(roleId: string, roleName: string, permissions: string[] = []) {
    this.roleId = roleId;
    this.roleName = roleName;
    this.permissions = [...permissions];
  }

  public getRoleId(): string {
    return this.roleId;
  }

  public setRoleId(roleId: string): void {
    if (!roleId.trim()) {
      throw new Error('roleId cannot be empty.');
    }
    this.roleId = roleId;
  }

  public getRoleName(): string {
    return this.roleName;
  }

  public setRoleName(roleName: string): void {
    if (!roleName.trim()) {
      throw new Error('roleName cannot be empty.');
    }
    this.roleName = roleName;
  }

  public getPermissions(): string[] {
    return [...this.permissions];
  }

  public setPermissions(permissions: string[]): void {
    this.permissions = [...permissions];
  }

  /**
   * Checks whether this role grants the specified permission (FR15, UC25).
   */
  public hasPermission(permission: string): boolean {
    return this.permissions.includes(permission);
  }

  /**
   * Adds a permission to this role if not already present (UC04).
   */
  public addPermission(permission: string): void {
    const trimmed = permission.trim();
    if (trimmed && !this.permissions.includes(trimmed)) {
      this.permissions.push(trimmed);
    }
  }
}
