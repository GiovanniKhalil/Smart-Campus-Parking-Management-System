import type { IUserRepository } from '../interfaces';
import type { Role, User } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * UserRepository (implements IUserRepository)
 *
 * Persists User and Role aggregates in ScpmsDatabase (synced to JSON / localStorage).
 */
export class UserRepository implements IUserRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(userId: string): User | null {
    return this.db.users.find((u) => u.getUserId() === userId) ?? null;
  }

  public findByUniversityId(universityId: string): User | null {
    const normalized = universityId.trim().toLowerCase();
    return (
      this.db.users.find(
        (u) => u.getUniversityId().trim().toLowerCase() === normalized
      ) ?? null
    );
  }

  public findAll(): User[] {
    return [...this.db.users];
  }

  public save(user: User): void {
    const idx = this.db.users.findIndex((u) => u.getUserId() === user.getUserId());
    if (idx >= 0) {
      this.db.users[idx] = user;
    } else {
      this.db.users.push(user);
    }
    this.db.persist();
  }

  public delete(userId: string): boolean {
    const before = this.db.users.length;
    this.db.users = this.db.users.filter((u) => u.getUserId() !== userId);
    if (this.db.users.length !== before) {
      this.db.persist();
      return true;
    }
    return false;
  }

  public findRoleById(roleId: string): Role | null {
    return this.db.roles.find((r) => r.getRoleId() === roleId) ?? null;
  }

  public findRoleByName(roleName: string): Role | null {
    const normalized = roleName.trim().toLowerCase();
    return (
      this.db.roles.find(
        (r) => r.getRoleName().trim().toLowerCase() === normalized
      ) ?? null
    );
  }

  public findAllRoles(): Role[] {
    return [...this.db.roles];
  }

  public saveRole(role: Role): void {
    const idx = this.db.roles.findIndex((r) => r.getRoleId() === role.getRoleId());
    if (idx >= 0) {
      this.db.roles[idx] = role;
    } else {
      this.db.roles.push(role);
    }
    this.db.persist();
  }
}
