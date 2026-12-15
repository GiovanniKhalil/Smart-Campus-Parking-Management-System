import type { ScpmsDatabase } from '../data/ScpmsDatabase';
import type { INotificationService, IUserRepository } from '../interfaces';
import {
  FacultyMember,
  ParkingAdministrator,
  Role,
  SecurityOfficer,
  Student,
  SystemAdministrator,
  UniversityManagement,
  UniversityStaff,
  User,
} from '../models';
import { type ControllerResult, fail, ok } from './types';

export interface RegisterMemberInput {
  universityId: string;
  fullName: string;
  email: string;
  password: string;
  category: 'Student' | 'FacultyMember' | 'UniversityStaff';
  departmentOrUnit?: string;
}

export interface CreateStaffAccountInput {
  universityId: string;
  fullName: string;
  email: string;
  password: string;
  roleName:
    | 'ParkingAdministrator'
    | 'SecurityOfficer'
    | 'SystemAdministrator'
    | 'UniversityManagement'
    | 'UniversityStaff';
  staffCode: string;
}

/**
 * AuthController (UC01, UC02, UC03, UC04, UC25; FR1, FR15; BR8)
 *
 * SOLID Principles Applied:
 * - Dependency Inversion Principle (DIP): Depends on `IUserRepository` and `INotificationService` interfaces.
 * - Single Responsibility Principle (SRP): Handles authentication, self-registration (BR8),
 *   admin staff provisioning, and RBAC permission verification.
 */
export class AuthController {
  private currentUser: User | null = null;
  private readonly securityAuditLog: string[] = [];

  constructor(
    private readonly userRepo: IUserRepository,
    private readonly notificationService: INotificationService,
    private readonly db?: ScpmsDatabase
  ) {}

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  public getSecurityAuditLog(): string[] {
    return [...this.securityAuditLog];
  }

  /**
   * UC01 - Self-register an account for Student, FacultyMember, or UniversityStaff (BR8, AT-01, AT-02).
   * Rejects duplicate university IDs, invalid emails/passwords, and IDs not present in university records.
   */
  public registerAccount(input: RegisterMemberInput): ControllerResult<User> {
    const universityId = input.universityId.trim();
    const fullName = input.fullName.trim();
    const email = input.email.trim();
    const password = input.password;

    if (!universityId || !fullName || !email || !password) {
      return fail('All registration fields are required.', 'INVALID_INPUT');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail('Invalid email format.', 'INVALID_EMAIL');
    }

    if (password.length < 3) {
      return fail('Password must be at least 3 characters.', 'INVALID_PASSWORD');
    }

    // Check duplicate university ID (AT-02)
    if (this.userRepo.findByUniversityId(universityId)) {
      return fail(
        `An account already exists for university ID "${universityId}". Please log in.`,
        'DUPLICATE_ID'
      );
    }

    // Validate against university records directory when available (AT-01, AT-02)
    if (this.db) {
      const record = this.db.universityDirectory.find(
        (entry) => entry.universityId.toLowerCase() === universityId.toLowerCase()
      );
      if (!record) {
        return fail(
          `University ID "${universityId}" was not found in university records.`,
          'INVALID_UNIVERSITY_ID'
        );
      }
      if (record.category !== input.category) {
        return fail(
          `University ID "${universityId}" belongs to category "${record.category}", not "${input.category}" (BR8).`,
          'CATEGORY_MISMATCH'
        );
      }
    }

    const role = this.userRepo.findRoleByName(input.category);
    if (!role) {
      return fail(`Role "${input.category}" is not configured.`, 'ROLE_NOT_FOUND');
    }

    const userId = `USR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const deptOrUnit = input.departmentOrUnit?.trim() || 'General';
    let user: User;

    switch (input.category) {
      case 'Student':
        user = new Student(
          userId,
          universityId,
          fullName,
          email,
          password,
          true,
          role,
          universityId,
          deptOrUnit
        );
        break;
      case 'FacultyMember':
        user = new FacultyMember(
          userId,
          universityId,
          fullName,
          email,
          password,
          true,
          role,
          universityId,
          deptOrUnit
        );
        break;
      case 'UniversityStaff':
        user = new UniversityStaff(
          userId,
          universityId,
          fullName,
          email,
          password,
          true,
          role,
          universityId,
          deptOrUnit
        );
        break;
    }

    this.userRepo.save(user);
    return ok(user, `Account created with role ${role.getRoleName()}. You can now log in.`);
  }

  /**
   * UC02 - Authenticate user and load RBAC role permissions (FR1, FR15, AT-03).
   */
  public login(universityId: string, password: string): ControllerResult<User> {
    const id = universityId.trim();
    if (!id || !password) {
      return fail('University ID and password are required.', 'INVALID_INPUT');
    }

    const user = this.userRepo.findByUniversityId(id);
    if (!user) {
      return fail('Invalid university ID or password.', 'INVALID_CREDENTIALS');
    }

    if (!user.getIsActive()) {
      return fail(
        'Account is deactivated. Please contact the System Administrator.',
        'ACCOUNT_DEACTIVATED'
      );
    }

    if (user.getRole().getPermissions().length === 0) {
      this.securityAuditLog.push(
        `[${new Date().toISOString()}] Login denied for ${id}: role has no assigned permissions.`
      );
      return fail('Role has no assigned permissions. Access denied.', 'NO_PERMISSIONS');
    }

    const authenticated = user.login(id, password);
    if (!authenticated) {
      return fail('Invalid university ID or password.', 'INVALID_CREDENTIALS');
    }

    this.currentUser = user;
    return ok(user, `Welcome, ${user.getFullName()} (${user.getRole().getRoleName()}).`);
  }

  /**
   * Ends the active user session.
   */
  public logout(): void {
    if (this.currentUser) {
      this.currentUser.logout();
      this.currentUser = null;
    }
  }

  /**
   * UC25 - Role-Based Access Control enforcement (FR15, AT-25).
   * Logs unauthorized access attempts for auditing.
   */
  public checkRolePermission(user: User | null, permission: string): boolean {
    if (!user || !user.getIsActive()) {
      this.securityAuditLog.push(
        `[${new Date().toISOString()}] Unauthorized attempt (${permission}): no active user.`
      );
      return false;
    }
    const allowed = user.hasPermission(permission);
    if (!allowed) {
      const msg = `Unauthorized access attempt by ${user.getUniversityId()} (${user.getUserCategory()}) for permission "${permission}".`;
      this.securityAuditLog.push(`[${new Date().toISOString()}] ${msg}`);
      this.notificationService.notifyParkingAdmin(msg);
    }
    return allowed;
  }

  /**
   * UC03 - SystemAdministrator creates staff/admin accounts (BR8).
   */
  public createStaffAccount(
    actor: User,
    input: CreateStaffAccountInput
  ): ControllerResult<User> {
    if (!this.checkRolePermission(actor, 'CREATE_STAFF_ACCOUNT')) {
      return fail('Access denied: requires CREATE_STAFF_ACCOUNT permission.', 'FORBIDDEN');
    }

    if (this.userRepo.findByUniversityId(input.universityId.trim())) {
      return fail('University ID is already registered.', 'DUPLICATE_ID');
    }

    const role = this.userRepo.findRoleByName(input.roleName);
    if (!role) {
      return fail(`Role "${input.roleName}" not found.`, 'ROLE_NOT_FOUND');
    }

    const userId = `USR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let newUser: User;

    switch (input.roleName) {
      case 'ParkingAdministrator':
        newUser = new ParkingAdministrator(
          userId,
          input.universityId.trim(),
          input.fullName.trim(),
          input.email.trim(),
          input.password,
          true,
          role,
          input.staffCode
        );
        break;
      case 'SecurityOfficer':
        newUser = new SecurityOfficer(
          userId,
          input.universityId.trim(),
          input.fullName.trim(),
          input.email.trim(),
          input.password,
          true,
          role,
          input.staffCode
        );
        break;
      case 'SystemAdministrator':
        newUser = new SystemAdministrator(
          userId,
          input.universityId.trim(),
          input.fullName.trim(),
          input.email.trim(),
          input.password,
          true,
          role,
          input.staffCode
        );
        break;
      case 'UniversityManagement':
        newUser = new UniversityManagement(
          userId,
          input.universityId.trim(),
          input.fullName.trim(),
          input.email.trim(),
          input.password,
          true,
          role,
          input.staffCode
        );
        break;
      case 'UniversityStaff':
        newUser = new UniversityStaff(
          userId,
          input.universityId.trim(),
          input.fullName.trim(),
          input.email.trim(),
          input.password,
          true,
          role,
          input.staffCode,
          'Campus Support'
        );
        break;
    }

    if (actor instanceof SystemAdministrator) {
      actor.createStaffAccount(newUser, role);
    }

    this.userRepo.save(newUser);
    return ok(newUser, `Staff account "${newUser.getFullName()}" created.`);
  }

  /**
   * UC04 - Assign an RBAC Role to an existing user.
   */
  public assignRole(
    actor: User,
    targetUserId: string,
    roleName: string
  ): ControllerResult<User> {
    if (!this.checkRolePermission(actor, 'ASSIGN_ROLES')) {
      return fail('Access denied: requires ASSIGN_ROLES permission.', 'FORBIDDEN');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) {
      return fail('User account not found.', 'USER_NOT_FOUND');
    }
    const role = this.userRepo.findRoleByName(roleName);
    if (!role) {
      return fail(`Role "${roleName}" not found.`, 'ROLE_NOT_FOUND');
    }

    if (actor instanceof SystemAdministrator) {
      actor.assignRole(target, role);
    } else {
      target.setRole(role);
    }
    this.userRepo.save(target);
    return ok(target, `Assigned role "${role.getRoleName()}" to ${target.getFullName()}.`);
  }

  /**
   * UC03 - Deactivate or reactivate a user account.
   */
  public deactivateAccount(
    actor: User,
    targetUserId: string
  ): ControllerResult<User> {
    if (!this.checkRolePermission(actor, 'DEACTIVATE_ACCOUNT')) {
      return fail('Access denied: requires DEACTIVATE_ACCOUNT permission.', 'FORBIDDEN');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) {
      return fail('User account not found.', 'USER_NOT_FOUND');
    }
    if (target.getUserId() === actor.getUserId()) {
      return fail('Cannot deactivate your own active administrator account.', 'SELF_DEACTIVATE');
    }

    target.setIsActive(false);
    this.userRepo.save(target);
    return ok(target, `Account "${target.getUniversityId()}" deactivated.`);
  }

  public activateAccount(actor: User, targetUserId: string): ControllerResult<User> {
    if (!this.checkRolePermission(actor, 'MANAGE_ACCOUNTS')) {
      return fail('Access denied: requires MANAGE_ACCOUNTS permission.', 'FORBIDDEN');
    }
    const target = this.userRepo.findById(targetUserId);
    if (!target) {
      return fail('User account not found.', 'USER_NOT_FOUND');
    }
    target.setIsActive(true);
    this.userRepo.save(target);
    return ok(target, `Account "${target.getUniversityId()}" activated.`);
  }

  public getAllUsers(actor: User): ControllerResult<User[]> {
    if (!this.checkRolePermission(actor, 'MANAGE_ACCOUNTS')) {
      return fail('Access denied: requires MANAGE_ACCOUNTS permission.', 'FORBIDDEN');
    }
    return ok(this.userRepo.findAll(), 'Users loaded.');
  }

  public getAllRoles(): Role[] {
    return this.userRepo.findAllRoles();
  }
}
