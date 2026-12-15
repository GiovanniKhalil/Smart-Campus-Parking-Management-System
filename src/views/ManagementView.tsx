import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Report, ReportType } from '../models';
import type { ReportSummaryMetrics } from '../controllers';
import type { DashboardViewProps } from './types';

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function ManagementView({
  context,
  currentUser,
  onNotify,
  onRefresh,
}: DashboardViewProps) {
  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [reportType, setReportType] = useState<string>(ReportType.OCCUPANCY);
  const [fromDate, setFromDate] = useState<string>(formatDateInput(thirtyDaysAgo));
  const [toDate, setToDate] = useState<string>(formatDateInput(today));

  const [reportBundle, setReportBundle] = useState<{
    metrics: ReportSummaryMetrics | null;
    report: Report | null;
  }>(() => {
    const initialRes =
      context.controllers.violationsAndReports.generateSummaryReport(
        currentUser,
        ReportType.OCCUPANCY,
        new Date(`${formatDateInput(thirtyDaysAgo)}T00:00:00`),
        new Date(`${formatDateInput(today)}T23:59:59`)
      );
    return {
      metrics: initialRes.success && initialRes.data ? initialRes.data.metrics : null,
      report: initialRes.success && initialRes.data ? initialRes.data.report : null,
    };
  });

  const activeMetrics = reportBundle.metrics;
  const activeReport = reportBundle.report;

  const zones = context.controllers.zonesAndOccupancy.viewParkingAvailability();
  const reportsHistory = context.controllers.violationsAndReports.getAllReports();

  const handleGenerate = (e: FormEvent) => {
    e.preventDefault();
    const from = new Date(`${fromDate}T00:00:00`);
    const to = new Date(`${toDate}T23:59:59`);
    const res = context.controllers.violationsAndReports.generateSummaryReport(
      currentUser,
      reportType,
      from,
      to
    );
    if (res.success && res.data) {
      setReportBundle({
        metrics: res.data.metrics,
        report: res.data.report,
      });
      onNotify({ type: 'success', text: res.message });
      onRefresh();
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleExportReport = (format: 'txt' | 'csv') => {
    if (!activeReport) return;
    const file = activeReport.export(format);
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    URL.revokeObjectURL(url);
    onNotify({ type: 'success', text: `Exported ${file.name}.` });
  };

  const occupancyPct =
    activeMetrics && activeMetrics.totalCapacity > 0
      ? Math.round((activeMetrics.totalOccupied / activeMetrics.totalCapacity) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Report Generator Controls */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                University Management Reports & Analytics (UC24 / FR14)
              </h2>
              <p className="text-xs text-slate-500">
                Analyze campus zone occupancy rates, active permits breakdown, violation statistics, and fine revenue.
              </p>
            </div>
          </div>

          {activeReport && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportReport('txt')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export TXT
              </button>
              <button
                type="button"
                onClick={() => handleExportReport('csv')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </button>
            </div>
          )}
        </div>

        <form
          onSubmit={handleGenerate}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
        >
          <div>
            <label
              htmlFor="rpt-type"
              className="block text-xs font-medium text-slate-700"
            >
              Report Type
            </label>
            <select
              id="rpt-type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value={ReportType.OCCUPANCY}>Occupancy Report</option>
              <option value={ReportType.PERMITS}>Permits Report</option>
              <option value={ReportType.VIOLATIONS}>Violations & Revenue Report</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="rpt-from"
              className="block text-xs font-medium text-slate-700"
            >
              From Date
            </label>
            <input
              id="rpt-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              required
            />
          </div>
          <div>
            <label
              htmlFor="rpt-to"
              className="block text-xs font-medium text-slate-700"
            >
              To Date
            </label>
            <input
              id="rpt-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
              required
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            Generate Report
          </button>
        </form>
      </section>

      {/* KPI Summary Cards */}
      {activeMetrics && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Campus Occupancy Rate</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {occupancyPct}%
            </div>
            <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
              {activeMetrics.totalOccupied} / {activeMetrics.totalCapacity} spaces occupied
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Active Digital Permits</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {activeMetrics.activePermits}
            </div>
            <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
              {activeMetrics.visitorPermits} visitor · {activeMetrics.expiredOrRevokedPermits} inactive
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Violations Recorded</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {activeMetrics.totalViolations}
            </div>
            <div className="mt-1 text-xs font-mono text-slate-500 tabular-nums">
              {activeMetrics.confirmedViolations} fined · {activeMetrics.recordedViolations} pending · {activeMetrics.cancelledViolations} cancelled
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="text-xs text-slate-500">Collected Fines Revenue</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
              {activeMetrics.totalPaidRevenueEgp} EGP
            </div>
            <div className="mt-1 text-xs font-mono text-amber-700 tabular-nums">
              Unpaid outstanding: {activeMetrics.totalUnpaidFinesEgp} EGP
            </div>
          </div>
        </section>
      )}

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Zone Occupancy Breakdown
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 font-medium">Zone</th>
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 text-right font-medium">Occupied</th>
                  <th className="py-2 text-right font-medium">Available</th>
                  <th className="py-2 text-right font-medium">Utilization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {zones.map((z) => {
                  const util =
                    z.getCapacity() > 0
                      ? Math.round((z.getOccupiedCount() / z.getCapacity()) * 100)
                      : 0;
                  return (
                    <tr key={z.getZoneId()}>
                      <td className="py-2.5 font-medium text-slate-900">
                        {z.getZoneName()}
                      </td>
                      <td className="py-2.5 text-slate-600">{z.getAllowedCategory()}</td>
                      <td className="py-2.5 text-right font-mono text-slate-900">
                        {z.getOccupiedCount()}
                      </td>
                      <td className="py-2.5 text-right font-mono text-emerald-700">
                        {z.getAvailableCount()}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-slate-900">
                        {util}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Gate Traffic & Report Summary
          </h3>
          {activeReport && (
            <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 leading-relaxed">
              {activeReport.getContent()}
            </pre>
          )}
          <div className="mt-4 text-xs text-slate-500">
            Saved Reports in Archive: <span className="font-mono font-semibold text-slate-900">{reportsHistory.length}</span>
          </div>
        </section>
      </div>
    </div>
  );
}
