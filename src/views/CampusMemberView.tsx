import {
  AlertTriangle,
  Car,
  CreditCard,
  FileCheck2,
  MapPin,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CampusMember,
  FineStatus,
  PermitRequestStatus,
  PermitStatus,
  UniversityStaff,
} from '../models';
import type { DashboardViewProps } from './types';

type MemberTab = 'vehicles' | 'permits' | 'availability' | 'fines' | 'visitor';

export function CampusMemberView({
  context,
  currentUser,
  onNotify,
  onRefresh,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<MemberTab>('vehicles');

  // Vehicle form state (UC05 / BR1)
  const [plateNumber, setPlateNumber] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');

  // Permit request form state (UC07)
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState('ZONE-A');

  // Fine payment method per fineId (UC23)
  const [paymentMethods, setPaymentMethods] = useState<Record<string, string>>({});

  // Staff-only visitor registration (UC17 / BR4)
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitorPlate, setVisitorPlate] = useState('');

  const member = currentUser instanceof CampusMember ? currentUser : null;
  const memberId = currentUser.getUserId();
  const vehicles = context.controllers.vehiclesAndPermits.getMemberVehicles(memberId);
  const requests = context.controllers.vehiclesAndPermits.getMemberRequests(memberId);
  const permits = context.controllers.vehiclesAndPermits.getMemberPermits(memberId);
  const zones = context.controllers.zonesAndOccupancy.viewParkingAvailability();
  const fines = context.controllers.violationsAndReports.getFinesForMember(memberId);
  const notifications = context.services.notifications.getNotificationsForUser(memberId);
  const canRegisterVisitor = currentUser.hasPermission('REGISTER_VISITOR');

  const effectiveVehicleId =
    selectedVehicleId && vehicles.some((v) => v.getVehicleId() === selectedVehicleId)
      ? selectedVehicleId
      : (vehicles[0]?.getVehicleId() ?? '');

  const unpaidFinesCount = fines.filter((f) => f.getStatus() === FineStatus.UNPAID).length;
  const unpaidTotalEgp = fines
    .filter((f) => f.getStatus() === FineStatus.UNPAID)
    .reduce((sum, f) => sum + f.getAmount(), 0);
  const activePermitsCount = permits.filter((p) => p.isValid()).length;

  const handleRegisterVehicle = (e: FormEvent) => {
    e.preventDefault();
    if (!member) return;
    const res = context.controllers.vehiclesAndPermits.registerVehicle(member, {
      plateNumber,
      make,
      model,
      color,
    });
    if (res.success) {
      onNotify({ type: 'success', text: res.message });
      setPlateNumber('');
      setMake('');
      setModel('');
      setColor('');
      onRefresh();
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleRemoveVehicle = (vehicleId: string) => {
    if (!member) return;
    const res = context.controllers.vehiclesAndPermits.removeVehicle(member, vehicleId);
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleSubmitPermitRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!member) return;
    if (!effectiveVehicleId) {
      onNotify({
        type: 'error',
        text: 'Please register a vehicle first before submitting a permit request (UC07 2a).',
      });
      setActiveTab('vehicles');
      return;
    }
    const res = context.controllers.vehiclesAndPermits.submitPermitRequest(
      member,
      effectiveVehicleId,
      selectedZoneId
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handlePayFine = (fineId: string) => {
    const method = paymentMethods[fineId] || 'Credit Card';
    const res = context.controllers.violationsAndReports.payFine(
      currentUser,
      fineId,
      method
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    onRefresh();
  };

  const handleStaffRegisterVisitor = (e: FormEvent) => {
    e.preventDefault();
    if (!(currentUser instanceof UniversityStaff)) return;
    const res = context.controllers.visitorsAndGates.registerVisitorAndIssuePermit(
      currentUser,
      {
        fullName: visitorName,
        phone: visitorPhone,
        plateNumber: visitorPlate,
        zoneId: 'ZONE-V',
      }
    );
    if (res.success && res.data) {
      const warnText = res.data.warning ? ` (${res.data.warning})` : '';
      onNotify({ type: 'success', text: `${res.message}${warnText}` });
      setVisitorName('');
      setVisitorPhone('');
      setVisitorPlate('');
      onRefresh();
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const navItems: { id: MemberTab; label: string; icon: typeof Car }[] = [
    { id: 'vehicles', label: 'My Vehicles', icon: Car },
    { id: 'permits', label: 'Permits & Requests', icon: FileCheck2 },
    { id: 'availability', label: 'Zone Availability', icon: MapPin },
    { id: 'fines', label: 'Violations & Fines', icon: CreditCard },
    ...(canRegisterVisitor
      ? [{ id: 'visitor' as MemberTab, label: 'Register Visitor', icon: UserPlus }]
      : []),
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Sidebar Navigation */}
      <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
        <nav aria-label="Campus Member Sections" className="flex flex-wrap gap-1 lg:flex-col">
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
            <span>University ID</span>
            <span className="font-mono font-medium text-slate-800">
              {currentUser.getUniversityId()}
            </span>
          </div>
          <div className="flex justify-between tabular-nums">
            <span>Registered Vehicles</span>
            <span className="font-mono font-medium text-slate-800">
              {vehicles.length} / {CampusMember.MAX_VEHICLES}
            </span>
          </div>
          <div className="flex justify-between tabular-nums">
            <span>Active Permits</span>
            <span className="font-mono font-medium text-slate-800">
              {activePermitsCount}
            </span>
          </div>
          <div className="flex justify-between tabular-nums">
            <span>Unpaid Fines</span>
            <span
              className={`font-mono font-medium ${
                unpaidFinesCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {unpaidTotalEgp} EGP
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-6">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Registered Vehicles</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {vehicles.length} / {CampusMember.MAX_VEHICLES}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Active Permits</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
              {activePermitsCount}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Permit Requests</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
              {requests.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Unpaid Fines Due</div>
            <div
              className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                unpaidTotalEgp > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {unpaidTotalEgp} EGP
            </div>
          </div>
        </section>

        {/* Tab: My Vehicles */}
        {activeTab === 'vehicles' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    My Registered Vehicles
                  </h2>
                  <p className="text-xs text-slate-500">
                    Business Rule BR1 permits up to {CampusMember.MAX_VEHICLES} vehicles per Campus Member with globally unique plates.
                  </p>
                </div>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {vehicles.length} of {CampusMember.MAX_VEHICLES} slots used
                </span>
              </div>

              {vehicles.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  No vehicles registered yet. Use the form below to register your first vehicle.
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 font-medium">Plate Number</th>
                        <th className="py-2.5 font-medium">Make</th>
                        <th className="py-2.5 font-medium">Model</th>
                        <th className="py-2.5 font-medium">Color</th>
                        <th className="py-2.5 font-medium">Permit Status</th>
                        <th className="py-2.5 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {vehicles.map((v) => (
                        <tr key={v.getVehicleId()} className="hover:bg-slate-50/70">
                          <td className="py-3 font-mono font-semibold text-slate-900">
                            {v.getPlateNumber()}
                          </td>
                          <td className="py-3 text-slate-700">{v.getMake()}</td>
                          <td className="py-3 text-slate-700">{v.getModel()}</td>
                          <td className="py-3 text-slate-700">{v.getColor()}</td>
                          <td className="py-3 text-xs font-medium">
                            {v.hasValidPermit() ? (
                              <span className="text-emerald-700">Active Permit</span>
                            ) : (
                              <span className="text-slate-500">No Active Permit</span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveVehicle(v.getVehicleId())}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                Register New Vehicle
              </h3>
              {vehicles.length >= CampusMember.MAX_VEHICLES && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>
                    Limit reached ({CampusMember.MAX_VEHICLES}/{CampusMember.MAX_VEHICLES} vehicles). Submitting will trigger BR1 validation unless you remove a vehicle first.
                  </span>
                </div>
              )}
              <form
                onSubmit={handleRegisterVehicle}
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-4"
              >
                <div>
                  <label
                    htmlFor="veh-plate"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Plate Number
                  </label>
                  <input
                    id="veh-plate"
                    type="text"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    placeholder="e.g. CAI-7712"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="veh-make"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Make
                  </label>
                  <input
                    id="veh-make"
                    type="text"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    placeholder="e.g. Nissan"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="veh-model"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Model
                  </label>
                  <input
                    id="veh-model"
                    type="text"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="e.g. Sunny"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="veh-color"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Color
                  </label>
                  <input
                    id="veh-color"
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Silver"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>
                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    Register Vehicle
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}

        {/* Tab: Permits & Requests */}
        {activeTab === 'permits' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Submit Permit Request
              </h2>
              <p className="text-xs text-slate-500">
                Select one of your registered vehicles and an eligible campus parking zone.
              </p>

              <form
                onSubmit={handleSubmitPermitRequest}
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 items-end"
              >
                <div>
                  <label
                    htmlFor="req-vehicle"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Registered Vehicle
                  </label>
                  <select
                    id="req-vehicle"
                    value={effectiveVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {vehicles.length === 0 ? (
                      <option value="">No registered vehicles</option>
                    ) : (
                      vehicles.map((v) => (
                        <option key={v.getVehicleId()} value={v.getVehicleId()}>
                          {v.getPlateNumber()} · {v.getMake()} {v.getModel()}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="req-zone"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Parking Zone
                  </label>
                  <select
                    id="req-zone"
                    value={selectedZoneId}
                    onChange={(e) => setSelectedZoneId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {zones.map((z) => (
                      <option key={z.getZoneId()} value={z.getZoneId()}>
                        {z.getZoneName()} ({z.getAllowedCategory()}) · {z.getAvailableCount()} free
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    Submit Permit Request
                  </button>
                </div>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                My Permit Requests
              </h3>
              {requests.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No permit requests submitted yet.</p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 font-medium">Request ID</th>
                        <th className="py-2.5 font-medium">Plate</th>
                        <th className="py-2.5 font-medium">Zone</th>
                        <th className="py-2.5 font-medium">Submitted</th>
                        <th className="py-2.5 font-medium">Status & Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {requests.map((req) => {
                        const status = req.getStatus();
                        const statusColor =
                          status === PermitRequestStatus.APPROVED
                            ? 'text-emerald-700'
                            : status === PermitRequestStatus.REJECTED
                              ? 'text-red-700'
                              : 'text-amber-700';
                        return (
                          <tr key={req.getRequestId()}>
                            <td className="py-3 font-mono text-xs text-slate-800">
                              {req.getRequestId()}
                            </td>
                            <td className="py-3 font-mono font-medium text-slate-900">
                              {req.getVehicle()?.getPlateNumber() ?? '—'}
                            </td>
                            <td className="py-3 text-slate-700">
                              {req.getZone()?.getZoneName() ?? '—'}
                            </td>
                            <td className="py-3 text-xs text-slate-500">
                              {req.getSubmittedAt().toLocaleDateString()}
                            </td>
                            <td className="py-3">
                              <span className={`text-xs font-semibold ${statusColor}`}>
                                {status}
                              </span>
                              {status === PermitRequestStatus.REJECTED &&
                                req.getRejectionReason() && (
                                  <div className="mt-0.5 text-xs text-red-700">
                                    Reason: {req.getRejectionReason()}
                                  </div>
                                )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold text-slate-900">
                My Digital Permits
              </h3>
              {permits.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  No digital permits issued yet.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 font-medium">Permit ID</th>
                        <th className="py-2.5 font-medium">Type</th>
                        <th className="py-2.5 font-medium">Plate</th>
                        <th className="py-2.5 font-medium">Zone</th>
                        <th className="py-2.5 font-medium">Expiry Date</th>
                        <th className="py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {permits.map((p) => {
                        const status = p.getStatus();
                        const statusColor =
                          p.isValid()
                            ? 'text-emerald-700'
                            : status === PermitStatus.REVOKED
                              ? 'text-red-700'
                              : 'text-amber-700';
                        return (
                          <tr key={p.getPermitId()}>
                            <td className="py-3 font-mono text-xs font-semibold text-slate-900">
                              {p.getPermitId()}
                            </td>
                            <td className="py-3 text-slate-700">{p.getPermitType()}</td>
                            <td className="py-3 font-mono text-slate-900">
                              {p.getVehicle()?.getPlateNumber() ?? '—'}
                            </td>
                            <td className="py-3 text-slate-700">
                              {p.getZone()?.getZoneName() ?? '—'}
                            </td>
                            <td className="py-3 text-xs text-slate-600">
                              {p.getExpiryDate().toLocaleDateString()}
                            </td>
                            <td className={`py-3 text-xs font-semibold ${statusColor}`}>
                              {status}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab: Live Parking Availability */}
        {activeTab === 'availability' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Live Parking Zone Availability
            </h2>
            <p className="text-xs text-slate-500">
              Real-time occupancy counts across all campus parking zones.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {zones.map((z) => {
                const cap = z.getCapacity();
                const occ = z.getOccupiedCount();
                const free = z.getAvailableCount();
                const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0;
                const full = z.isFull();
                return (
                  <div
                    key={z.getZoneId()}
                    className="rounded-lg border border-slate-200 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {z.getZoneName()}
                        </div>
                        <div className="text-xs text-slate-500">
                          Allowed: {z.getAllowedCategory()}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          full ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {full ? 'Full' : 'Available'}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-sm bg-slate-100">
                      <div
                        className={`h-full ${full ? 'bg-red-600' : 'bg-blue-700'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-xs font-mono tabular-nums text-slate-600">
                      <span>Free: {free}</span>
                      <span>Occupied: {occ}</span>
                      <span>Cap: {cap}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Tab: Violations & Fines */}
        {activeTab === 'fines' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                My Violations & Fines
              </h2>
              <p className="text-xs text-slate-500">
                Fixed fine schedule (BR5): No Permit = 200 EGP · Wrong Zone = 100 EGP · Blocking Road = 300 EGP. Online payments are processed via the external Payment Gateway (UC23).
              </p>

              {fines.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  You have no confirmed fines on your registered vehicles.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-2.5 font-medium">Fine ID</th>
                        <th className="py-2.5 font-medium">Violation</th>
                        <th className="py-2.5 font-medium">Plate</th>
                        <th className="py-2.5 text-right font-medium">Amount</th>
                        <th className="py-2.5 font-medium">Status</th>
                        <th className="py-2.5 text-right font-medium">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {fines.map((fine) => {
                        const vio = fine.getViolation();
                        const paid = fine.isPaid();
                        return (
                          <tr key={fine.getFineId()}>
                            <td className="py-3 font-mono text-xs font-medium text-slate-900">
                              {fine.getFineId()}
                            </td>
                            <td className="py-3 text-slate-700">
                              <div>{vio.getViolationType()}</div>
                              <div className="text-xs text-slate-500">
                                {vio.getLocation()}
                              </div>
                            </td>
                            <td className="py-3 font-mono text-slate-900">
                              {vio.getVehicle()?.getPlateNumber() ?? '—'}
                            </td>
                            <td className="py-3 text-right font-mono font-semibold text-slate-900">
                              {fine.getAmount()} EGP
                            </td>
                            <td
                              className={`py-3 text-xs font-semibold ${
                                paid ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {fine.getStatus()}
                            </td>
                            <td className="py-3 text-right">
                              {paid ? (
                                <span className="text-xs text-slate-500">
                                  Paid ({fine.getPaymentMethod() ?? 'Online'})
                                </span>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <select
                                    aria-label={`Payment method for ${fine.getFineId()}`}
                                    value={paymentMethods[fine.getFineId()] || 'Credit Card'}
                                    onChange={(e) =>
                                      setPaymentMethods((prev) => ({
                                        ...prev,
                                        [fine.getFineId()]: e.target.value,
                                      }))
                                    }
                                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                                  >
                                    <option value="Credit Card">Credit Card</option>
                                    <option value="Fawry / Meeza">Fawry / Meeza</option>
                                    <option value="DECLINED">Simulate Declined Card</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => handlePayFine(fine.getFineId())}
                                    className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                                  >
                                    Pay Fine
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
              )}
            </div>

            {notifications.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-semibold text-slate-900">
                  Account Notifications
                </h3>
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {notifications.slice(0, 6).map((n) => (
                    <li key={n.id} className="flex items-center justify-between gap-4 py-2">
                      <span className="text-slate-700">{n.message}</span>
                      <span className="font-mono text-slate-400 whitespace-nowrap">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Tab: Staff Visitor Registration (UniversityStaff only) */}
        {activeTab === 'visitor' && canRegisterVisitor && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Register Visitor & Issue 24-Hour Permit
            </h2>
            <p className="text-xs text-slate-500">
              Authorized University Staff can issue temporary 24-hour visitor permits linked to one plate (BR4, UC17).
            </p>
            <form
              onSubmit={handleStaffRegisterVisitor}
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
              <div>
                <label
                  htmlFor="stf-vis-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Visitor Full Name
                </label>
                <input
                  id="stf-vis-name"
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Visitor name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="stf-vis-phone"
                  className="block text-xs font-medium text-slate-700"
                >
                  Phone Number
                </label>
                <input
                  id="stf-vis-phone"
                  type="text"
                  value={visitorPhone}
                  onChange={(e) => setVisitorPhone(e.target.value)}
                  placeholder="010xxxxxxxx"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="stf-vis-plate"
                  className="block text-xs font-medium text-slate-700"
                >
                  License Plate Number
                </label>
                <input
                  id="stf-vis-plate"
                  type="text"
                  value={visitorPlate}
                  onChange={(e) => setVisitorPlate(e.target.value)}
                  placeholder="e.g. VIS-908"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase focus:border-blue-600 focus:outline-none"
                  required
                />
              </div>
              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
                >
                  Issue 24-Hour Visitor Permit
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}
