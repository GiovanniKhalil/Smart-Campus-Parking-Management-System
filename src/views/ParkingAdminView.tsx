import {
  Activity,
  BadgeCheck,
  ClipboardList,
  Gavel,
  MapPin,
  Search,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  PermitRequestStatus,
  PermitStatus,
  ViolationStatus,
  VisitorPermit,
} from '../models';
import type { DashboardViewProps } from './types';

type AdminTab = 'requests' | 'permits' | 'zones' | 'violations';

export function ParkingAdminView({
  context,
  currentUser,
  onNotify,
  onRefresh,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('requests');
  const [requestFilter, setRequestFilter] = useState<'Pending' | 'All'>('Pending');

  // Inline reason inputs per requestId / permitId / violationId
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({});
  const [revocationReasons, setRevocationReasons] = useState<Record<string, string>>({});
  const [cancelReasons, setCancelReasons] = useState<Record<string, string>>({});

  // Plate search (UC06 / AT-23)
  const [searchPlate, setSearchPlate] = useState('');
  const [searchResultText, setSearchResultText] = useState<string | null>(null);

  // Create Zone form (UC15 / FR16 / AT-26)
  const [newZoneId, setNewZoneId] = useState('');
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneCapacity, setNewZoneCapacity] = useState('40');
  const [newZoneCategory, setNewZoneCategory] = useState('Student');

  // Capacity edit map
  const [capacityEdits, setCapacityEdits] = useState<Record<string, string>>({});

  // Sensor simulator state (UC16 / FR7 / AT-13 / AT-14)
  const [sensorSpaceId, setSensorSpaceId] = useState('A-S13');
  const [sensorOccupied, setSensorOccupied] = useState(true);

  const requestsRes = context.controllers.vehiclesAndPermits.getAllRequests(currentUser);
  const allRequests = requestsRes.success && requestsRes.data ? requestsRes.data : [];
  const displayedRequests =
    requestFilter === 'Pending'
      ? allRequests.filter((r) => r.getStatus() === PermitRequestStatus.PENDING)
      : allRequests;

  const permits = context.controllers.vehiclesAndPermits.getAllPermits();
  const zones = context.controllers.zonesAndOccupancy.viewParkingAvailability();
  const occupancyHistory = context.controllers.zonesAndOccupancy.getOccupancyHistory();
  const sensorErrors = context.controllers.zonesAndOccupancy.getSensorErrorLogs();
  const violations = context.controllers.violationsAndReports.getAllViolations();

  const pendingCount = allRequests.filter(
    (r) => r.getStatus() === PermitRequestStatus.PENDING
  ).length;
  const recordedViolationsCount = violations.filter(
    (v) => v.getStatus() === ViolationStatus.RECORDED
  ).length;

  const handleReviewRequest = (requestId: string, approve: boolean) => {
    const reason = rejectionReasons[requestId] ?? '';
    const res = context.controllers.vehiclesAndPermits.reviewPermitRequest(
      currentUser,
      requestId,
      approve,
      reason
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      onRefresh();
    }
  };

  const handleRenewPermit = (permitId: string) => {
    const nextSemester = new Date();
    nextSemester.setMonth(nextSemester.getMonth() + 4);
    const res = context.controllers.vehiclesAndPermits.renewPermit(
      currentUser,
      permitId,
      nextSemester
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleRevokePermit = (permitId: string) => {
    const reason = revocationReasons[permitId] ?? '';
    const res = context.controllers.vehiclesAndPermits.revokePermit(
      currentUser,
      permitId,
      reason
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleSearchPlate = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.vehiclesAndPermits.searchVehicleByPlate(
      currentUser,
      searchPlate
    );
    if (res.success && res.data) {
      const { vehicle, owner, permits: foundPermits } = res.data;
      const permitSummary =
        foundPermits.length > 0
          ? foundPermits
              .map(
                (p) =>
                  `${p.getPermitId()} (${p.getStatus()}, exp ${p.getExpiryDate().toLocaleDateString()})`
              )
              .join(' | ')
          : 'No permits';
      setSearchResultText(
        `Plate ${vehicle?.getPlateNumber() ?? searchPlate.toUpperCase()} · Owner: ${
          owner?.getFullName() ?? 'Visitor'
        } · Permits: ${permitSummary}`
      );
      onNotify({ type: 'success', text: res.message });
    } else {
      setSearchResultText(null);
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleCreateZone = (e: FormEvent) => {
    e.preventDefault();
    const cap = Number.parseInt(newZoneCapacity, 10);
    const res = context.controllers.zonesAndOccupancy.createZone(currentUser, {
      zoneId: newZoneId,
      zoneName: newZoneName,
      capacity: Number.isNaN(cap) ? -1 : cap,
      allowedCategory: newZoneCategory,
      createSpaces: true,
    });
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setNewZoneId('');
      setNewZoneName('');
      onRefresh();
    }
  };

  const handleUpdateCapacity = (zoneId: string, currentCap: number) => {
    const raw = capacityEdits[zoneId] ?? String(currentCap);
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      onNotify({ type: 'error', text: 'Enter a valid numeric capacity.' });
      return;
    }
    const res = context.controllers.zonesAndOccupancy.updateZoneCapacity(
      currentUser,
      zoneId,
      parsed
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleSimulateSensor = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.zonesAndOccupancy.updateOccupancyFromSensor(
      sensorSpaceId,
      sensorOccupied
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    onRefresh();
  };

  const handleReviewViolation = (violationId: string, confirm: boolean) => {
    const reason = cancelReasons[violationId] ?? '';
    const res = context.controllers.violationsAndReports.reviewViolation(
      currentUser,
      violationId,
      confirm,
      reason
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const navItems: { id: AdminTab; label: string; icon: typeof ClipboardList }[] = [
    { id: 'requests', label: `Permit Queue (${pendingCount})`, icon: ClipboardList },
    { id: 'permits', label: 'Active Permits', icon: BadgeCheck },
    { id: 'zones', label: 'Zones & Sensors', icon: MapPin },
    { id: 'violations', label: `Violations (${recordedViolationsCount})`, icon: Gavel },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
        <nav aria-label="Parking Administrator Sections" className="flex flex-wrap gap-1 lg:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="lg:col-span-9 space-y-6">
        {/* Tab: Permit Requests Queue */}
        {activeTab === 'requests' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Permit Requests Review Queue
                </h2>
                <p className="text-xs text-slate-500">
                  Approving issues an Active permit (Semester for Student/Staff, Annual for Faculty per BR3). Rejecting requires a non-empty reason (BR2).
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setRequestFilter('Pending')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    requestFilter === 'Pending'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pending ({pendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setRequestFilter('All')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    requestFilter === 'All'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({allRequests.length})
                </button>
              </div>
            </div>

            {displayedRequests.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No permit requests match this filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 font-medium">Request</th>
                      <th className="py-2.5 font-medium">Requester</th>
                      <th className="py-2.5 font-medium">Vehicle / Zone</th>
                      <th className="py-2.5 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {displayedRequests.map((req) => {
                      const isPending = req.getStatus() === PermitRequestStatus.PENDING;
                      const overdue = req.isOverdue();
                      return (
                        <tr key={req.getRequestId()}>
                          <td className="py-3 font-mono text-xs text-slate-800">
                            <div>{req.getRequestId()}</div>
                            <div className="text-slate-400">
                              {req.getSubmittedAt().toLocaleDateString()}
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="font-medium text-slate-900">
                              {req.getRequester()?.getFullName() ?? '—'}
                            </div>
                            <div className="text-xs text-slate-500">
                              {req.getRequester()?.getUserCategory()}
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="font-mono text-xs font-semibold text-slate-900">
                              {req.getVehicle()?.getPlateNumber() ?? '—'}
                            </div>
                            <div className="text-xs text-slate-500">
                              {req.getZone()?.getZoneName() ?? '—'}
                            </div>
                          </td>
                          <td className="py-3 text-xs font-semibold">
                            <span
                              className={
                                req.getStatus() === PermitRequestStatus.APPROVED
                                  ? 'text-emerald-700'
                                  : req.getStatus() === PermitRequestStatus.REJECTED
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }
                            >
                              {req.getStatus()}
                            </span>
                            {overdue && (
                              <div className="text-red-700">Overdue (&gt;3 working days)</div>
                            )}
                            {req.getRejectionReason() && (
                              <div className="font-normal text-slate-500">
                                {req.getRejectionReason()}
                              </div>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            {isPending ? (
                              <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleReviewRequest(req.getRequestId(), true)}
                                  className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                                >
                                  Approve
                                </button>
                                <input
                                  type="text"
                                  aria-label={`Rejection reason for ${req.getRequestId()}`}
                                  placeholder="Rejection reason (required)"
                                  value={rejectionReasons[req.getRequestId()] ?? ''}
                                  onChange={(e) =>
                                    setRejectionReasons((prev) => ({
                                      ...prev,
                                      [req.getRequestId()]: e.target.value,
                                    }))
                                  }
                                  className="w-44 rounded-md border border-slate-300 px-2.5 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleReviewRequest(req.getRequestId(), false)}
                                  className="rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Processed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Tab: Active Permits & Plate Search */}
        {activeTab === 'permits' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Search Registered Vehicle & Permit Info (FR13)
              </h2>
              <form onSubmit={handleSearchPlate} className="mt-3 flex flex-wrap gap-3">
                <input
                  type="text"
                  value={searchPlate}
                  onChange={(e) => setSearchPlate(e.target.value)}
                  placeholder="Enter plate number (e.g. CAI-4821)"
                  className="flex-1 min-w-52 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase focus:border-blue-600 focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search Plate
                </button>
              </form>
              {searchResultText && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-800">
                  {searchResultText}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Issued Permits Management (UC13)
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 font-medium">Permit ID</th>
                      <th className="py-2.5 font-medium">Plate / Type</th>
                      <th className="py-2.5 font-medium">Zone</th>
                      <th className="py-2.5 font-medium">Expiry</th>
                      <th className="py-2.5 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {permits.map((p) => {
                      const plate =
                        p instanceof VisitorPermit
                          ? p.getPlateNumber()
                          : (p.getVehicle()?.getPlateNumber() ?? '—');
                      const isVisitor = p instanceof VisitorPermit;
                      const isRevoked = p.getStatus() === PermitStatus.REVOKED;
                      return (
                        <tr key={p.getPermitId()}>
                          <td className="py-3 font-mono text-xs font-semibold text-slate-900">
                            {p.getPermitId()}
                          </td>
                          <td className="py-3">
                            <div className="font-mono font-medium text-slate-900">{plate}</div>
                            <div className="text-xs text-slate-500">{p.getPermitType()}</div>
                          </td>
                          <td className="py-3 text-slate-700">
                            {p.getZone()?.getZoneName() ?? '—'}
                          </td>
                          <td className="py-3 text-xs text-slate-600">
                            {p.getExpiryDate().toLocaleString()}
                          </td>
                          <td
                            className={`py-3 text-xs font-semibold ${
                              p.isValid()
                                ? 'text-emerald-700'
                                : isRevoked
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {p.getStatus()}
                          </td>
                          <td className="py-3 text-right">
                            {!isRevoked && (
                              <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                {!isVisitor && (
                                  <button
                                    type="button"
                                    onClick={() => handleRenewPermit(p.getPermitId())}
                                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                                  >
                                    Renew +1 Sem
                                  </button>
                                )}
                                <input
                                  type="text"
                                  aria-label={`Revoke reason for ${p.getPermitId()}`}
                                  placeholder="Revoke reason"
                                  value={revocationReasons[p.getPermitId()] ?? ''}
                                  onChange={(e) =>
                                    setRevocationReasons((prev) => ({
                                      ...prev,
                                      [p.getPermitId()]: e.target.value,
                                    }))
                                  }
                                  className="w-32 rounded-md border border-slate-300 px-2 py-1 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRevokePermit(p.getPermitId())}
                                  className="rounded-md border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap"
                                >
                                  Revoke
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab: Zones & Sensor Simulation */}
        {activeTab === 'zones' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Parking Zones & Capacity Management (FR16)
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 font-medium">Zone</th>
                      <th className="py-2.5 font-medium">Category</th>
                      <th className="py-2.5 text-right font-medium">Occupied / Free</th>
                      <th className="py-2.5 font-medium">Status</th>
                      <th className="py-2.5 text-right font-medium">Update Capacity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {zones.map((z) => {
                      const zId = z.getZoneId();
                      const full = z.isFull();
                      return (
                        <tr key={zId}>
                          <td className="py-3">
                            <div className="font-semibold text-slate-900">
                              {z.getZoneName()}
                            </div>
                            <div className="font-mono text-xs text-slate-500">{zId}</div>
                          </td>
                          <td className="py-3 text-slate-700">{z.getAllowedCategory()}</td>
                          <td className="py-3 text-right font-mono text-slate-800">
                            {z.getOccupiedCount()} occ / {z.getAvailableCount()} free
                          </td>
                          <td
                            className={`py-3 text-xs font-semibold ${
                              full ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {full ? 'Full' : 'Available'}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="number"
                                min={0}
                                aria-label={`Capacity for ${z.getZoneName()}`}
                                value={capacityEdits[zId] ?? String(z.getCapacity())}
                                onChange={(e) =>
                                  setCapacityEdits((prev) => ({
                                    ...prev,
                                    [zId]: e.target.value,
                                  }))
                                }
                                className="w-20 rounded-md border border-slate-300 px-2 py-1 text-xs font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateCapacity(zId, z.getCapacity())}
                                className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
                              >
                                Save
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleCreateZone}
                className="mt-6 border-t border-slate-100 pt-5 grid grid-cols-1 gap-4 sm:grid-cols-5 items-end"
              >
                <div>
                  <label
                    htmlFor="new-zone-id"
                    className="block text-xs font-medium text-slate-700"
                  >
                    New Zone ID
                  </label>
                  <input
                    id="new-zone-id"
                    type="text"
                    value={newZoneId}
                    onChange={(e) => setNewZoneId(e.target.value)}
                    placeholder="e.g. ZONE-C"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-zone-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Zone Name
                  </label>
                  <input
                    id="new-zone-name"
                    type="text"
                    value={newZoneName}
                    onChange={(e) => setNewZoneName(e.target.value)}
                    placeholder="Zone C (Students)"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-zone-cap"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Capacity
                  </label>
                  <input
                    id="new-zone-cap"
                    type="number"
                    min={0}
                    value={newZoneCapacity}
                    onChange={(e) => setNewZoneCapacity(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-zone-cat"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Allowed Category
                  </label>
                  <select
                    id="new-zone-cat"
                    value={newZoneCategory}
                    onChange={(e) => setNewZoneCategory(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                    <option value="Faculty,Staff">Faculty & Staff</option>
                    <option value="Visitor">Visitor</option>
                    <option value="All">All</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Create Zone
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <h3 className="text-base font-semibold text-slate-900">
                  Occupancy Sensor Simulator (FR7 / UC16)
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Simulate an IoT space sensor signal (e.g., <span className="font-mono">A-S13</span>, <span className="font-mono">B-S09</span>, or <span className="font-mono">UNKNOWN-99</span> to test invalid data rejection).
              </p>

              <form
                onSubmit={handleSimulateSensor}
                className="mt-4 flex flex-wrap items-end gap-4"
              >
                <div>
                  <label
                    htmlFor="sensor-space-id"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Space ID
                  </label>
                  <input
                    id="sensor-space-id"
                    type="text"
                    value={sensorSpaceId}
                    onChange={(e) => setSensorSpaceId(e.target.value)}
                    placeholder="e.g. A-S13"
                    className="mt-1 w-44 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="sensor-state"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Sensor Reading
                  </label>
                  <select
                    id="sensor-state"
                    value={sensorOccupied ? 'occupied' : 'available'}
                    onChange={(e) => setSensorOccupied(e.target.value === 'occupied')}
                    className="mt-1 w-48 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="occupied">Occupied = true</option>
                    <option value="available">Occupied = false</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Send Sensor Update
                </button>
              </form>

              {(occupancyHistory.length > 0 || sensorErrors.length > 0) && (
                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-700">Recent Occupancy Updates</div>
                    <ul className="mt-2 space-y-1 font-mono text-slate-600 tabular-nums">
                      {occupancyHistory.slice(0, 5).map((h) => (
                        <li key={h.id}>
                          {h.spaceId} → {h.isOccupied ? 'Occupied' : 'Available'} ({h.availableCount} free)
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-700">Sensor Error Log</div>
                    {sensorErrors.length === 0 ? (
                      <p className="mt-2 text-slate-400">No invalid sensor events logged.</p>
                    ) : (
                      <ul className="mt-2 space-y-1 font-mono text-red-700">
                        {sensorErrors.slice(0, 5).map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab: Violations & Fines Review */}
        {activeTab === 'violations' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Violations & Fixed Fines Review (UC22 / BR5)
            </h2>
            <p className="text-xs text-slate-500">
              Confirming a Recorded violation creates an Unpaid Fine (No Permit: 200 EGP · Wrong Zone: 100 EGP · Blocking Road: 300 EGP). Cancelling requires a reason.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 font-medium">Violation</th>
                    <th className="py-2.5 font-medium">Plate & Location</th>
                    <th className="py-2.5 font-medium">Type & Notes</th>
                    <th className="py-2.5 font-medium">Status / Fine</th>
                    <th className="py-2.5 text-right font-medium">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {violations.map((vio) => {
                    const isRecorded = vio.getStatus() === ViolationStatus.RECORDED;
                    const fine = vio.getFine();
                    return (
                      <tr key={vio.getViolationId()}>
                        <td className="py-3 font-mono text-xs text-slate-800">
                          <div>{vio.getViolationId()}</div>
                          <div className="text-slate-400">
                            {vio.getRecordedAt().toLocaleDateString()}
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="font-mono font-semibold text-slate-900">
                            {vio.getVehicle()?.getPlateNumber() ?? '—'}
                          </div>
                          <div className="text-xs text-slate-500">{vio.getLocation()}</div>
                        </td>
                        <td className="py-3">
                          <div className="font-medium text-slate-900">
                            {vio.getViolationType()}
                          </div>
                          <div className="text-xs text-slate-500">{vio.getNotes()}</div>
                        </td>
                        <td className="py-3 text-xs">
                          <span
                            className={`font-semibold ${
                              vio.getStatus() === ViolationStatus.FINE_ISSUED
                                ? 'text-red-700'
                                : vio.getStatus() === ViolationStatus.CANCELLED
                                  ? 'text-slate-500'
                                  : 'text-amber-700'
                            }`}
                          >
                            {vio.getStatus()}
                          </span>
                          {fine && (
                            <div className="font-mono text-slate-700">
                              {fine.getAmount()} EGP ({fine.getStatus()})
                            </div>
                          )}
                          {vio.getCancellationReason() && (
                            <div className="text-slate-500">
                              Reason: {vio.getCancellationReason()}
                            </div>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {isRecorded ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewViolation(vio.getViolationId(), true)
                                }
                                className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                              >
                                Confirm & Issue Fine
                              </button>
                              <input
                                type="text"
                                aria-label={`Cancel reason for ${vio.getViolationId()}`}
                                placeholder="Cancel reason"
                                value={cancelReasons[vio.getViolationId()] ?? ''}
                                onChange={(e) =>
                                  setCancelReasons((prev) => ({
                                    ...prev,
                                    [vio.getViolationId()]: e.target.value,
                                  }))
                                }
                                className="w-36 rounded-md border border-slate-300 px-2 py-1 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewViolation(vio.getViolationId(), false)
                                }
                                className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Closed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
