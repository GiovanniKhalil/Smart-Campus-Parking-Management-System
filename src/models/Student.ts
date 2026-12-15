import { CampusMember } from './CampusMember';
import type { Role } from './Role';

/**
 * Student (Class 4 of 22 - Figure 11.1)
 *
 * Concrete specialization of CampusMember (UR1, FR1–FR3, BR3 semester permit).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance: Inherits User and CampusMember properties and behaviors.
 * - Encapsulation: Private `studentId` and `department` with getters/setters.
 * - Liskov Substitution Principle (LSP): Substitutable wherever CampusMember or User is expected.
 */
export class Student extends CampusMember {
  private studentId: string;
  private department: string;

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    studentId: string,
    department: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.studentId = studentId;
    this.department = department;
  }

  public getStudentId(): string {
    return this.studentId;
  }

  public setStudentId(studentId: string): void {
    this.studentId = studentId;
  }

  public getDepartment(): string {
    return this.department;
  }

  public setDepartment(department: string): void {
    this.department = department;
  }

  public getStudentInfo(): string {
    return `Student [${this.studentId}] ${this.fullName} - Dept: ${this.department}`;
  }

  public override getUserCategory(): string {
    return 'Student';
  }
}
