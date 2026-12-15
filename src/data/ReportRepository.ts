import type { IReportRepository } from '../interfaces';
import type { Report } from '../models';
import type { ScpmsDatabase } from './ScpmsDatabase';

/**
 * ReportRepository (implements IReportRepository)
 *
 * Persists generated analytical Reports in ScpmsDatabase.
 */
export class ReportRepository implements IReportRepository {
  constructor(private readonly db: ScpmsDatabase) {}

  public findById(reportId: string): Report | null {
    return this.db.reports.find((r) => r.getReportId() === reportId) ?? null;
  }

  public findByType(reportType: string): Report[] {
    const normalized = reportType.trim().toLowerCase();
    return this.db.reports.filter(
      (r) => r.getReportType().trim().toLowerCase() === normalized
    );
  }

  public findAll(): Report[] {
    return [...this.db.reports];
  }

  public save(report: Report): void {
    const idx = this.db.reports.findIndex(
      (r) => r.getReportId() === report.getReportId()
    );
    if (idx >= 0) {
      this.db.reports[idx] = report;
    } else {
      this.db.reports.push(report);
    }
    this.db.persist();
  }
}
