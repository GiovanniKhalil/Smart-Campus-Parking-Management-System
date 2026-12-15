import { Lock, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { DashboardViewProps } from './types';

type SysAdminTab = 'accounts' | 'create' | 'rbac';

export function SystemAdminView({
  context,
  currentUser,
  onNotify,
  onRefresh,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<SysAdminTab>('accounts');

  // Create Staff / Admin form (UC03 / BR8)
  const [staffUniId, setStaffUniId] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('123');
  const [staffRoleName, setStaffRoleName] = useState<
    | 'ParkingAdministrator'
    | 'SecurityOfficer'
    | 'SystemAdministrator'
    | 'UniversityManagement'
    | 'UniversityStaff'
  >('SecurityOfficer');
  const [staffCode, setStaffCode] = useState('');

  const usersRes = context.controllers.auth.getAllUsers(currentUser);
  const users = usersRes.success && usersRes.data ? usersRes.data : [];
  const roles = context.controllers.auth.getAllRoles();
  const auditLogs = context.controllers.auth.getSecurityAuditLog();

  const handleAssignRole = (targetUserId: string, roleName: string) => {
    const res = context.controllers.auth.assignRole(
      currentUser,
      targetUserId,
      roleName
    );
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleToggleActive = (targetUserId: string, currentlyActive: boolean) => {
    const res = currentlyActive
      ? context.controllers.auth.deactivateAccount(currentUser, targetUserId)
      : context.controllers.auth.activateAccount(currentUser, targetUserId);
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) onRefresh();
  };

  const handleCreateStaff = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.auth.createStaffAccount(currentUser, {
      universityId: staffUniId,
      fullName: staffName,
      email: staffEmail,
      password: staffPassword,
      roleName: staffRoleName,
      staffCode: staffCode || staffUniId,
    });
    onNotify({ type: res.success ? 'success' : 'error', text: res.message });
    if (res.success) {
      setStaffUniId('');
      setStaffName('');
      setStaffEmail('');
      setStaffCode('');
      setActiveTab('accounts');
      onRefresh();
    }
  };

  const navItems: { id: SysAdminTab; label: string; icon: typeof Users }[] = [
    { id: 'accounts', label: `User Accounts (${users.length})`, icon: Users },
    { id: 'create', label: 'Create Staff Account', icon: UserPlus },
    { id: 'rbac', label: 'Roles & Audit Log', icon: Lock },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      <aside className="lg:col-span-3 rounded-xl border border-slate-200 bg-white p-3">
        <nav aria-label="System Administrator Sections" className="flex flex-wrap gap-1 lg:flex-col">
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
        {activeTab === 'accounts' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              System User Accounts & Role Assignments (UC03 / UC04)
            </h2>
            <p className="text-xs text-slate-500">
              Activate or deactivate accounts and assign RBAC roles across campus and administrative users.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 font-medium">University ID</th>
                    <th className="py-2.5 font-medium">Full Name & Email</th>
                    <th className="py-2.5 font-medium">Assigned Role</th>
                    <th className="py-2.5 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Account Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {users.map((u) => {
                    const active = u.getIsActive();
                    const isSelf = u.getUserId() === currentUser.getUserId();
                    return (
                      <tr key={u.getUserId()}>
                        <td className="py-3 font-mono text-xs font-semibold text-slate-900">
                          {u.getUniversityId()}
                        </td>
                        <td className="py-3">
                          <div className="font-medium text-slate-900">{u.getFullName()}</div>
                          <div className="text-xs text-slate-500">{u.getEmail()}</div>
                        </td>
                        <td className="py-3">
                          <select
                            aria-label={`Role for ${u.getFullName()}`}
                            value={u.getRole().getRoleName()}
                            onChange={(e) => handleAssignRole(u.getUserId(), e.target.value)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                          >
                            {roles.map((r) => (
                              <option key={r.getRoleId()} value={r.getRoleName()}>
                                {r.getRoleName()}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td
                          className={`py-3 text-xs font-semibold ${
                            active ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {active ? 'Active' : 'Deactivated'}
                        </td>
                        <td className="py-3 text-right">
                          {isSelf ? (
                            <span className="text-xs text-slate-400">Current Session</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(u.getUserId(), active)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                                active
                                  ? 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {active ? 'Deactivate' : 'Activate'}
                            </button>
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

        {activeTab === 'create' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Create Staff / Administrative Account (UC03 / BR8)
            </h2>
            <p className="text-xs text-slate-500">
              Per Business Rule BR8, administrative, security, and management accounts may only be provisioned by the System Administrator.
            </p>

            <form
              onSubmit={handleCreateStaff}
              className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                <label
                  htmlFor="sys-role"
                  className="block text-xs font-medium text-slate-700"
                >
                  Staff Role
                </label>
                <select
                  id="sys-role"
                  value={staffRoleName}
                  onChange={(e) =>
                    setStaffRoleName(
                      e.target.value as
                        | 'ParkingAdministrator'
                        | 'SecurityOfficer'
                        | 'SystemAdministrator'
                        | 'UniversityManagement'
                        | 'UniversityStaff'
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="SecurityOfficer">SecurityOfficer</option>
                  <option value="ParkingAdministrator">ParkingAdministrator</option>
                  <option value="UniversityStaff">UniversityStaff</option>
                  <option value="UniversityManagement">UniversityManagement</option>
                  <option value="SystemAdministrator">SystemAdministrator</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="sys-id"
                  className="block text-xs font-medium text-slate-700"
                >
                  Login ID / Username
                </label>
                <input
                  id="sys-id"
                  type="text"
                  value={staffUniId}
                  onChange={(e) => setStaffUniId(e.target.value)}
                  placeholder="e.g. sec2"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="sys-name"
                  className="block text-xs font-medium text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="sys-name"
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Staff full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="sys-email"
                  className="block text-xs font-medium text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="sys-email"
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="staff@cu.edu.eg"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="sys-code"
                  className="block text-xs font-medium text-slate-700"
                >
                  Employee / Badge / Admin Code
                </label>
                <input
                  id="sys-code"
                  type="text"
                  value={staffCode}
                  onChange={(e) => setStaffCode(e.target.value)}
                  placeholder="e.g. BADGE-SEC-02"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="sys-pass"
                  className="block text-xs font-medium text-slate-700"
                >
                  Initial Password
                </label>
                <input
                  id="sys-pass"
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
                >
                  Create Staff Account
                </button>
              </div>
            </form>
          </section>
        )}

        {activeTab === 'rbac' && (
          <section className="space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                <h2 className="text-base font-semibold text-slate-900">
                  RBAC Role Permissions Matrix (FR15 / UC25)
                </h2>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-medium">Role</th>
                      <th className="py-2 font-medium">Granted Permissions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {roles.map((r) => (
                      <tr key={r.getRoleId()}>
                        <td className="py-2.5 font-semibold text-slate-900 whitespace-nowrap pr-4">
                          {r.getRoleName()}
                        </td>
                        <td className="py-2.5 font-mono text-slate-600">
                          {r.getPermissions().join(' · ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Access Control Audit Log
              </h3>
              {auditLogs.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  No unauthorized permission attempts logged in this session.
                </p>
              ) : (
                <ul className="mt-3 space-y-1 font-mono text-xs text-red-700">
                  {auditLogs.map((entry, idx) => (
                    <li key={idx}>{entry}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
