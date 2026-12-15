import type { Report } from './Report';
import type { Role } from './Role';
import { User } from './User';

/**
 * UniversityManagement (Class 10 of 22 - Figure 11.1)
 *
 * Views analytical occupancy, permit, and violation reports (UR12, FR14, UC24, AT-24).
 *
 * OOP & SOLID Principles Applied:
 * - Inheritance & LSP: Extends abstract `User`.
 * - Encapsulation: Private `position` and viewed reports list with getters/setters.
 */
export class UniversityManagement extends User {
  private position: string;
  private viewedReports: Report[] = [];

  constructor(
    userId: string,
    universityId: string,
    fullName: string,
    email: string,
    passwordHash: string,
    isActive: boolean,
    role: Role,
    position: string
  ) {
    super(userId, universityId, fullName, email, passwordHash, isActive, role);
    this.position = position;
  }

  public getPosition(): string {
    return this.position;
  }

  public setPosition(position: string): void {
    this.position = position;
  }

  public getViewedReports(): Report[] {
    return [...this.viewedReports];
  }

  /**
   * Opens and records viewing of a generated Report (UC24, AT-24).
   */
  public viewReport(report: Report): void {
    if (!this.viewedReports.some((r) => r.getReportId() === report.getReportId())) {
      this.viewedReports.push(report);
    }
  }

  public override getUserCategory(): string {
    return 'UniversityManagement';
  }
}
