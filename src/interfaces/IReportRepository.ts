import type { Report } from '../models/Report';

/**
 * IReportRepository
 *
 * SOLID Principles Applied:
 * - ISP & DIP: Dedicated persistence contract for generated analytical reports (FR14 / UC24).
 */
export interface IReportRepository {
  findById(reportId: string): Report | null;
  findByType(reportType: string): Report[];
  findAll(): Report[];
  save(report: Report): void;
}
