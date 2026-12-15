/**
 * Report (Class 22 of 22 - Figure 11.1)
 *
 * Represents analytical occupancy, permit, and violation reports (FR14, UC24, AT-24).
 *
 * OOP & SOLID Principles Applied:
 * - Encapsulation: Private fields (reportId, reportType, generatedAt, content) with getters/setters.
 * - Single Responsibility Principle (SRP): Handles report metadata, generation summary, and export formatting.
 */
export class Report {
  private reportId: string;
  private reportType: string;
  private generatedAt: Date;
  private content: string;

  constructor(
    reportId: string,
    reportType: string,
    generatedAt: Date = new Date(),
    content: string = ''
  ) {
    this.reportId = reportId;
    this.reportType = reportType;
    this.generatedAt = generatedAt;
    this.content = content;
  }

  public getReportId(): string {
    return this.reportId;
  }

  public setReportId(reportId: string): void {
    this.reportId = reportId;
  }

  public getReportType(): string {
    return this.reportType;
  }

  public setReportType(reportType: string): void {
    this.reportType = reportType;
  }

  public getGeneratedAt(): Date {
    return new Date(this.generatedAt.getTime());
  }

  public setGeneratedAt(generatedAt: Date): void {
    this.generatedAt = new Date(generatedAt.getTime());
  }

  public getContent(): string {
    return this.content;
  }

  public setContent(content: string): void {
    this.content = content;
  }

  /**
   * Generates a report for the given type and date range (UC24).
   * Validates that the date range is valid (from <= to).
   */
  public generate(type: string, from: Date, to: Date): Report {
    if (from.getTime() > to.getTime()) {
      throw new Error('Invalid date range: start date cannot be after end date.');
    }

    this.reportType = type;
    this.generatedAt = new Date();
    this.content =
      `SCPMS Report [${type.toUpperCase()}]\n` +
      `Report ID: ${this.reportId}\n` +
      `Generated At: ${this.generatedAt.toISOString()}\n` +
      `Period: ${from.toISOString()} to ${to.toISOString()}\n` +
      `Summary: Ready for display and export.`;

    return this;
  }

  /**
   * Exports the report content in the requested format (e.g., 'PDF', 'CSV', 'TXT') as a File (UC24).
   */
  public export(format: string): File {
    const normalized = format.trim().toLowerCase() || 'txt';
    const mimeMap: Record<string, string> = {
      pdf: 'application/pdf',
      csv: 'text/csv',
      json: 'application/json',
      txt: 'text/plain',
    };
    const mimeType = mimeMap[normalized] ?? 'text/plain';
    const fileName = `scpms-${this.reportType}-${this.reportId}.${normalized}`;
    return new File([this.content], fileName, { type: mimeType });
  }
}
