import { Download, KeyRound, RotateCcw, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ScpmsContext } from '../data';
import type { User } from '../models';
import { FeedbackBanner } from './components/FeedbackBanner';
import type { FeedbackMessage } from './types';

interface LoginViewProps {
  context: ScpmsContext;
  feedback: FeedbackMessage | null;
  onDismissFeedback: () => void;
  onLoginSuccess: (user: User, message: string) => void;
  onNotify: (msg: FeedbackMessage) => void;
  onExportJson: () => void;
  onResetDemoData: () => void;
}

const DEMO_ACCOUNTS = [
  { label: 'Student: 20256004', universityId: '20256004', role: 'Ziad Ashraf' },
  { label: 'Faculty: 1001', universityId: '1001', role: 'Dr. Lamia' },
  { label: 'Staff: 3001', universityId: '3001', role: 'Ahmed Staff' },
  { label: 'Parking Admin: admin1', universityId: 'admin1', role: 'Tarek El-Masry' },
  { label: 'Security Officer: sec1', universityId: 'sec1', role: 'Khaled Mansour' },
  { label: 'System Admin: sysadmin', universityId: 'sysadmin', role: 'Nourhan Adel' },
  { label: 'Management: mgmt1', universityId: 'mgmt1', role: 'Prof. Sherif Kamel' },
] as const;

export function LoginView({
  context,
  feedback,
  onDismissFeedback,
  onLoginSuccess,
  onNotify,
  onExportJson,
  onResetDemoData,
}: LoginViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [universityId, setUniversityId] = useState('20256004');
  const [password, setPassword] = useState('123');

  // Registration form state (UC01 / BR8)
  const [regId, setRegId] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regCategory, setRegCategory] = useState<
    'Student' | 'FacultyMember' | 'UniversityStaff'
  >('Student');
  const [regDept, setRegDept] = useState('Computer Science');
  const [regPassword, setRegPassword] = useState('');

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.auth.login(universityId, password);
    if (res.success && res.data) {
      onLoginSuccess(res.data, res.message);
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleQuickDemoLogin = (demoUniversityId: string) => {
    const res = context.controllers.auth.login(demoUniversityId, '123');
    if (res.success && res.data) {
      onLoginSuccess(res.data, res.message);
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = context.controllers.auth.registerAccount({
      universityId: regId,
      fullName: regName,
      email: regEmail,
      password: regPassword,
      category: regCategory,
      departmentOrUnit: regDept,
    });
    if (res.success) {
      onNotify({ type: 'success', text: res.message });
      setUniversityId(regId.trim());
      setPassword(regPassword);
      setMode('login');
      setRegId('');
      setRegName('');
      setRegEmail('');
      setRegPassword('');
    } else {
      onNotify({ type: 'error', text: res.message });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-4">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Smart Campus Parking Management System
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export JSON DB
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Data
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 space-y-8">
        <FeedbackBanner feedback={feedback} onDismiss={onDismissFeedback} />
        {/* Quick Demo Login Bar */}
        <section
          aria-label="Quick Demo Login"
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Quick Demo Login
              </h2>
              <p className="text-xs text-slate-500">
                One-click sign-in across all seven campus and administrative roles (password: 123).
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.universityId}
                type="button"
                onClick={() => handleQuickDemoLogin(acct.universityId)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className="font-semibold">{acct.label}</span>
                <span className="ml-1.5 text-slate-500">· {acct.role}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Auth Form + Campus Overview Split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Register Member Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-university-id"
                    className="block text-xs font-medium text-slate-700"
                  >
                    University ID / Username
                  </label>
                  <input
                    id="login-university-id"
                    type="text"
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    placeholder="e.g. 20256004 or admin1"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Sign In to SCPMS
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <p className="text-xs text-slate-500">
                  Self-registration is available for Students, Faculty Members, and University Staff (BR8). Valid sample university IDs ready to register: <span className="font-mono text-slate-700">20256021, 20256103, 20256059, 20256028, 1002, 3002</span>.
                </p>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-category"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Member Category
                    </label>
                    <select
                      id="reg-category"
                      value={regCategory}
                      onChange={(e) =>
                        setRegCategory(
                          e.target.value as 'Student' | 'FacultyMember' | 'UniversityStaff'
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="Student">Student</option>
                      <option value="FacultyMember">Faculty Member</option>
                      <option value="UniversityStaff">University Staff</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="reg-id"
                      className="block text-xs font-medium text-slate-700"
                    >
                      University ID
                    </label>
                    <input
                      id="reg-id"
                      type="text"
                      value={regId}
                      onChange={(e) => setRegId(e.target.value)}
                      placeholder="e.g. 20256021"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-dept"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Department / Unit
                    </label>
                    <input
                      id="reg-dept"
                      type="text"
                      value={regDept}
                      onChange={(e) => setRegDept(e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-medium text-slate-700"
                    >
                      University Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@cu.edu.eg"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Password
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimum 3 characters"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Create Campus Member Account
                </button>
              </form>
            )}
          </section>

          {/* Live Zone Availability Preview (Public Campus Snapshot) */}
          <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900" style={{ textWrap: 'balance' }}>
                Cairo University Campus Parking Portal
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Manage vehicle registrations, digital parking permits, ANPR gate entry verification, occupancy monitoring, violations, and fixed fine payments.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-500">
                Current Campus Zone Availability
              </h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 font-medium">Zone</th>
                      <th className="py-2 font-medium">Category</th>
                      <th className="py-2 text-right font-medium">Free</th>
                      <th className="py-2 text-right font-medium">Capacity</th>
                      <th className="py-2 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {context.controllers.zonesAndOccupancy
                      .viewParkingAvailability()
                      .map((zone) => {
                        const isFull = zone.isFull();
                        return (
                          <tr key={zone.getZoneId()}>
                            <td className="py-2.5 font-medium text-slate-900">
                              {zone.getZoneName()}
                            </td>
                            <td className="py-2.5 text-slate-600">
                              {zone.getAllowedCategory()}
                            </td>
                            <td className="py-2.5 text-right font-mono font-medium text-slate-900">
                              {zone.getAvailableCount()}
                            </td>
                            <td className="py-2.5 text-right font-mono text-slate-500">
                              {zone.getCapacity()}
                            </td>
                            <td
                              className={`py-2.5 text-right text-xs font-semibold ${
                                isFull ? 'text-red-700' : 'text-emerald-700'
                              }`}
                            >
                              {isFull ? 'Full' : 'Available'}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
