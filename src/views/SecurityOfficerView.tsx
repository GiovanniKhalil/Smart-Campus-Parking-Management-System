import {
  AlertOctagon,
  Camera,
  CheckCircle2,
  Search,
  ShieldAlert,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  AccessDecision,
  AccessDirection,
  ViolationType,
  VisitorPermit,
} from '../models';
import type { DashboardViewProps } from './types';

type OfficerTab = 'gate' | 'verify' | 'visitor' | 'violation';

export function SecurityOfficerView({
  context,
  currentUser,
  onNotify,
  onRefresh,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<OfficerTab>('gate');

  // ANPR Gate Simulator state (UC19 / FR10)
  const [gatePlate, setGatePlate] = useState('CAI-4821');
  const [selectedGateId, setSelectedGateId] = useState('GATE-A');
  const [direction, setDirection] = useState<AccessDirection>(AccessDirection.ENTRY);
  const [gateScanBanner, setGateScanBanner] = useState<{
    opened: boolean;
    plate: string;
    gateId: string;
    reason: string;
  } | null>(null);

  // Manual Verification state (UC18 / UC06)
  const [verifyPlate, setVerifyPlate] = useState('');
  const [verifyZoneId, setVerifyZoneId] = useState('');
  const [verifyOutput, setVerifyOutput] = useState<{
    authorized: boolean;
    reason: string;
    details: string;
  } | null>(null);

  // Visitor Registration state (UC17 / BR4)
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visPlate, setVisPlate] = useState('');

  // Record Violation state (UC21)
  const [vioPlate, setVioPlate] = useState('');
  const [vioType, setVioType] = useState<string>(ViolationType.WRONG_ZONE);
  const [vioLocation, setVioLocation] = useState('Zone B - Faculty');
  const [vioNotes, setVioNotes] = useState('');

  const gates = context.controllers.visitorsAndGates.getGates();
  const zones = context.controllers.zonesAndOccupancy.viewParkingAvailability();
  const accessLogs = context.controllers.visitorsAndGates.getAccessLogs();
  const visitors = context.controllers.visitorsAndGates.getVisitors();
  const allPermits = context.controllers.vehiclesAndPermits.getAllPermits();
  const visitorPermits = allPermits.filter(
    (p): p is VisitorPermit => p instanceof VisitorPermit
  );
  const officerAlerts = context.services.notifications
    .getAllNotifications()
    .filter((n) => n.recipientType === 'SECURITY_OFFICER');

  const handleGateScan = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.visitorsAndGates.authorizeGateEntry(
      gatePlate,
      selectedGateId,
      direction
    );
    if (res.success && res.data) {
      const opened = res.data.decision === AccessDecision.GRANTED;
      setGateScanBanner({
        opened,
        plate: gatePlate.trim().toUpperCase(),
        gateId: selectedGateId,
        reason: res.data.reason,
      });
      onNotify({
        type: opened ? 'success' : 'error',
        text: res.message,
      });
      onRefresh();
    } else {
      setGateScanBanner({
        opened: false,
        plate: gatePlate.trim().toUpperCase() || 'UNREADABLE',
        gateId: selectedGateId,
        reason: res.message,
      });
      onNotify({ type: 'error', text: res.message });
      onRefresh();
    }
  };

  const handleManualVerify = (e: FormEvent) => {
    e.preventDefault();
    const verRes = context.controllers.visitorsAndGates.verifyVehicleAuthorization(
      currentUser,
      verifyPlate,
      verifyZoneId || undefined
    );
    const searchRes = context.controllers.vehiclesAndPermits.searchVehicleByPlate(
      currentUser,
      verifyPlate
    );

    if (verRes.success && verRes.data) {
      const ownerName =
        searchRes.success && searchRes.data?.owner
          ? searchRes.data.owner.getFullName()
          : 'Visitor / Unregistered';
      const permitInfo = verRes.data.permit
        ? `${verRes.data.permit.getPermitId()} (${verRes.data.permit.getStatus()}, exp ${verRes.data.permit.getExpiryDate().toLocaleString()})`
        : 'None';

      setVerifyOutput({
        authorized: verRes.data.authorized,
        reason: verRes.data.statusReason,
        details: `Owner: ${ownerName} · Permit: ${permitInfo}`,
      });
      onNotify({
        type: verRes.data.authorized ? 'success' : 'error',
        text: verRes.data.statusReason,
      });
    } else {
      setVerifyOutput(null);
      onNotify({ type: 'error', text: verRes.message });
    }
  };

  const handleRegisterVisitor = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.visitorsAndGates.registerVisitorAndIssuePermit(
      currentUser,
      {
        fullName: visName,
        phone: visPhone,
        plateNumber: visPlate,
        zoneId: 'ZONE-V',
      }
    );
    if (res.success && res.data) {
      const warnText = res.data.warning ? ` (${res.data.warning})` : '';
      onNotify({ type: 'success', text: `${res.message}${warnText}` });
      setVisName('');
      setVisPhone('');
      setVisPlate('');
      onRefresh();
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleRecordViolation = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.violationsAndReports.recordViolation(currentUser, {
      plateNumber: vioPlate,
      violationType: vioType,
      location: vioLocation,
      notes: vioNotes,
    });
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setVioPlate('');
      setVioNotes('');
      onRefresh();
    }
  };

  const navItems: { id: OfficerTab; label: string; icon: typeof Camera }[] = [
    { id: 'gate', label: 'ANPR Gate Simulator', icon: Camera },
    { id: 'verify', label: 'Verify Vehicle Plate', icon: Search },
    { id: 'visitor', label: 'Visitor 24h Permit', icon: UserPlus },
    { id: 'violation', label: 'Record Violation', icon: ShieldAlert },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
        <nav aria-label="Security Officer Sections" className="flex flex-wrap gap-1 lg:flex-col">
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

        <div className="mt-4 border-t border-slate-100 px-3 pt-4 text-xs text-slate-500 space-y-1.5">
          <div className="flex justify-between">
            <span>Access Logs</span>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {accessLogs.length}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Active Visitors</span>
            <span className="font-mono font-medium text-slate-900 tabular-nums">
              {visitorPermits.filter((p) => p.isValid()).length}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Gate Alerts</span>
            <span className="font-mono font-medium text-red-700 tabular-nums">
              {officerAlerts.length}
            </span>
          </div>
        </div>
      </aside>

      <div className="lg:col-span-9 space-y-6">
        {/* Tab: ANPR Gate Simulator */}
        {activeTab === 'gate' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  ANPR Electronic Gate Simulator (UC19 / BR7)
                </h2>
                <p className="text-xs text-slate-500">
                  Simulates ANPR camera capture, polymorphic permit validation, zone authorization check (BR7), gate controller command, and AccessLog recording.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setGatePlate('CAI-4821');
                    setSelectedGateId('GATE-A');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Test Valid Student (CAI-4821 @ Gate A)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatePlate('CAI-4821');
                    setSelectedGateId('GATE-B');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Test Wrong Zone (CAI-4821 @ Gate B)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatePlate('MNU-7744');
                    setSelectedGateId('GATE-V');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Test Visitor 24h (MNU-7744 @ Gate V)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGatePlate('XYZ-000');
                    setSelectedGateId('GATE-A');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Test Unregistered (XYZ-000)
                </button>
              </div>

              <form
                onSubmit={handleGateScan}
                className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
              >
                <div>
                  <label
                    htmlFor="gate-plate-input"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Captured Plate Number
                  </label>
                  <input
                    id="gate-plate-input"
                    type="text"
                    value={gatePlate}
                    onChange={(e) => setGatePlate(e.target.value)}
                    placeholder="e.g. CAI-4821"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gate-select"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Entrance Gate
                  </label>
                  <select
                    id="gate-select"
                    value={selectedGateId}
                    onChange={(e) => setSelectedGateId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {gates.map((g) => (
                      <option key={g.getGateId()} value={g.getGateId()}>
                        {g.getGateId()} · {g.getLocation()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="gate-direction"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Direction
                  </label>
                  <select
                    id="gate-direction"
                    value={direction}
                    onChange={(e) => setDirection(e.target.value as AccessDirection)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    <option value={AccessDirection.ENTRY}>ENTRY</option>
                    <option value={AccessDirection.EXIT}>EXIT</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  Scan Plate at Gate
                </button>
              </form>

              {gateScanBanner && (
                <div
                  role="status"
                  className={`flex items-center justify-between gap-4 rounded-xl border p-5 ${
                    gateScanBanner.opened
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                      : 'border-red-400 bg-red-50 text-red-950'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    {gateScanBanner.opened ? (
                      <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-700" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-8 w-8 shrink-0 text-red-700" aria-hidden="true" />
                    )}
                    <div>
                      <div className="text-base font-bold tracking-tight">
                        {gateScanBanner.opened
                          ? 'GATE OPENED · ACCESS GRANTED'
                          : 'ACCESS DENIED · GATE REMAINS CLOSED'}
                      </div>
                      <div className="mt-0.5 text-sm font-medium">
                        Plate <span className="font-mono font-bold">{gateScanBanner.plate}</span> at{' '}
                        <span className="font-mono">{gateScanBanner.gateId}</span> ·{' '}
                        {gateScanBanner.reason}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-slate-900">
                  Live Gate Access Logs
                </h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2 font-medium">Timestamp</th>
                        <th className="py-2 font-medium">Plate</th>
                        <th className="py-2 font-medium">Gate</th>
                        <th className="py-2 font-medium">Dir</th>
                        <th className="py-2 font-medium">Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {[...accessLogs]
                        .slice()
                        .reverse()
                        .slice(0, 12)
                        .map((log) => {
                          const granted = log.getDecision() === AccessDecision.GRANTED;
                          return (
                            <tr key={log.getLogId()}>
                              <td className="py-2.5 font-mono text-xs text-slate-500">
                                {log.getTimestamp().toLocaleTimeString()}
                              </td>
                              <td className="py-2.5 font-mono font-semibold text-slate-900">
                                {log.getPlateNumber()}
                              </td>
                              <td className="py-2.5 font-mono text-xs text-slate-700">
                                {log.getGate()?.getGateId() ?? '—'}
                              </td>
                              <td className="py-2.5 text-xs text-slate-600">
                                {log.getDirection()}
                              </td>
                              <td
                                className={`py-2.5 text-xs font-semibold ${
                                  granted ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {log.getDecision()}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2">
                  <AlertOctagon className="h-4 w-4 text-red-700" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Security Alerts
                  </h3>
                </div>
                {officerAlerts.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    No gate denial alerts recorded yet.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 text-xs">
                    {officerAlerts.slice(0, 8).map((a) => (
                      <li key={a.id} className="py-2.5 space-y-0.5">
                        <div className="font-medium text-red-800">{a.message}</div>
                        <div className="font-mono text-slate-400">
                          {new Date(a.createdAt).toLocaleTimeString()}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Tab: Manual Plate Verification */}
        {activeTab === 'verify' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Manual Vehicle Authorization Verification (UC18 / FR9 / FR13)
              </h2>
              <p className="text-xs text-slate-500">
                Check registration, permit validity, and optional zone authorization by plate number.
              </p>
            </div>

            <form
              onSubmit={handleManualVerify}
              className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end"
            >
              <div>
                <label
                  htmlFor="verify-plate-input"
                  className="block text-xs font-medium text-slate-700"
                >
                  License Plate Number
                </label>
                <input
                  id="verify-plate-input"
                  type="text"
                  value={verifyPlate}
                  onChange={(e) => setVerifyPlate(e.target.value)}
                  placeholder="e.g. CAI-4821"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="verify-zone-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  Check Against Zone (Optional)
                </label>
                <select
                  id="verify-zone-select"
                  value={verifyZoneId}
                  onChange={(e) => setVerifyZoneId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Any Campus Zone</option>
                  {zones.map((z) => (
                    <option key={z.getZoneId()} value={z.getZoneId()}>
                      {z.getZoneName()}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                Verify Plate
              </button>
            </form>

            {verifyOutput && (
              <div
                className={`rounded-lg border p-4 text-sm ${
                  verifyOutput.authorized
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-red-300 bg-red-50 text-red-950'
                }`}
              >
                <div className="font-bold">
                  {verifyOutput.authorized ? 'Authorized' : 'Not Authorized'} —{' '}
                  {verifyOutput.reason}
                </div>
                <div className="mt-1 text-xs">{verifyOutput.details}</div>
              </div>
            )}
          </section>
        )}

        {/* Tab: Visitor Registration & 24h Temporary Permit */}
        {activeTab === 'visitor' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Register Visitor & Issue 24-Hour Permit (UC17 / BR4)
              </h2>
              <p className="text-xs text-slate-500">
                Issues a temporary VisitorPermit valid for exactly 24 hours and linked to one plate. Duplicate active visitor permits for the same plate are blocked.
              </p>

              <form
                onSubmit={handleRegisterVisitor}
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4 items-end"
              >
                <div>
                  <label
                    htmlFor="sec-vis-name"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Visitor Full Name
                  </label>
                  <input
                    id="sec-vis-name"
                    type="text"
                    value={visName}
                    onChange={(e) => setVisName(e.target.value)}
                    placeholder="Full name"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="sec-vis-phone"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Phone Number
                  </label>
                  <input
                    id="sec-vis-phone"
                    type="text"
                    value={visPhone}
                    onChange={(e) => setVisPhone(e.target.value)}
                    placeholder="010xxxxxxxx"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sec-vis-plate"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Plate Number
                  </label>
                  <input
                    id="sec-vis-plate"
                    type="text"
                    value={visPlate}
                    onChange={(e) => setVisPlate(e.target.value)}
                    placeholder="e.g. VIS-2026"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Issue 24h Permit
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Registered Visitors & 24-Hour Permits ({visitors.length})
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 font-medium">Permit ID</th>
                      <th className="py-2.5 font-medium">Visitor</th>
                      <th className="py-2.5 font-medium">Plate</th>
                      <th className="py-2.5 font-medium">Issued / Expires (24h)</th>
                      <th className="py-2.5 font-medium">State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {visitorPermits.map((vp) => (
                      <tr key={vp.getPermitId()}>
                        <td className="py-3 font-mono text-xs font-semibold text-slate-900">
                          {vp.getPermitId()}
                        </td>
                        <td className="py-3">
                          <div className="font-medium text-slate-900">
                            {vp.getVisitor()?.getFullName() ?? 'Visitor'}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {vp.getVisitor()?.getPhone() || '—'}
                          </div>
                        </td>
                        <td className="py-3 font-mono font-semibold text-slate-900">
                          {vp.getPlateNumber()}
                        </td>
                        <td className="py-3 text-xs text-slate-600">
                          {vp.getIssueDate().toLocaleTimeString()} →{' '}
                          {vp.getExpiryDate().toLocaleString()}
                        </td>
                        <td
                          className={`py-3 text-xs font-semibold ${
                            vp.isValid() ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {vp.getStatus()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab: Record Parking Violation */}
        {activeTab === 'violation' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Record Parking Violation (UC21 / FR11)
            </h2>
            <p className="text-xs text-slate-500">
              Violations are saved in Recorded status for the Parking Administrator to confirm (fixed BR5 fine) or cancel. Sample registered plates: <span className="font-mono">CAI-4821, CAI-9012, GIZ-3310</span>.
            </p>

            <form
              onSubmit={handleRecordViolation}
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="vio-plate"
                  className="block text-xs font-medium text-slate-700"
                >
                  Registered Plate Number
                </label>
                <input
                  id="vio-plate"
                  type="text"
                  value={vioPlate}
                  onChange={(e) => setVioPlate(e.target.value)}
                  placeholder="e.g. CAI-4821"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="vio-type"
                  className="block text-xs font-medium text-slate-700"
                >
                  Violation Type (BR5 Fixed Fines)
                </label>
                <select
                  id="vio-type"
                  value={vioType}
                  onChange={(e) => setVioType(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value={ViolationType.NO_PERMIT}>No Permit (200 EGP)</option>
                  <option value={ViolationType.WRONG_ZONE}>Wrong Zone (100 EGP)</option>
                  <option value={ViolationType.BLOCKING_ROAD}>Blocking Road (300 EGP)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="vio-location"
                  className="block text-xs font-medium text-slate-700"
                >
                  Location / Zone
                </label>
                <input
                  id="vio-location"
                  type="text"
                  value={vioLocation}
                  onChange={(e) => setVioLocation(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="vio-notes"
                  className="block text-xs font-medium text-slate-700"
                >
                  Officer Notes
                </label>
                <input
                  id="vio-notes"
                  type="text"
                  value={vioNotes}
                  onChange={(e) => setVioNotes(e.target.value)}
                  placeholder="Observations"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Record Violation
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
