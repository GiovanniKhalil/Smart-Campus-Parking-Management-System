import { CampusMember } from './CampusMember';
import type { Role } from './Role';

/**
 * FacultyMember (Class 5 of 22 - Figure 11.1)
 *
 * Concrete specialization of CampusMember (UR2, FR1–FR3, BR3 annual/semester permit).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & LSP: Extends CampusMember and fulfills User/CampusMember contracts.
 * - Encapsulation: Private `facultyId` and `department` with getters/setters.
 */
export class FacultyMember extends CampusMember {
  private facultyId: string;
  private department: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    facultyId: string,
    department: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.facultyId = facultyId;
    this.department = department;
  }

  public getFacultyId(): string {
    return this.facultyId;
  }

  public setFacultyId(facultyId: string): void {
    this.facultyId = facultyId;
  }

  public getDepartment(): string {
    return this.department;
  }

  public setDepartment(department: string): void {
    this.department = department;
  }

  public getFacultyInfo(): string {
    return `Faculty [${this.facultyId}] ${this.fullName} - Dept: ${this.department}`;
  }

  public override getUserCategory(): string {
    return 'FacultyMember';
  }
}
