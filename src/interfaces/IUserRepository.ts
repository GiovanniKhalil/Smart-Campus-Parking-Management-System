import type { Role } from '../models/Role';
import type { User } from '../models/User';

/**
 * IUserRepository
 *
 * SOLID Principles Applied:
 * - LSP & DIP: Works with the abstract User base type so any concrete subclass
 *   (Student, FacultyMember, UniversityStaff, ParkingAdministrator, etc.) is stored/retrieved polymorphically.
 */
export interface IUserRepository {
  findById(userId: string): User | null;
  findByUniversityId(universityId: string): User | null;
  findAll(): User[];
  save(user: User): void;
  delete(userId: string): boolean;

  findRoleById(roleId: string): Role | null;
  findRoleByName(roleName: string): Role | null;
  findAllRoles(): Role[];
  saveRole(role: Role): void;
}
