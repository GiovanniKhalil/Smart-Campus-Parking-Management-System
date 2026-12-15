import { Download, LogOut, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { User } from '../../models';

interface AppHeaderProps {
  currentUser: User;
  onExportJson: () => void;
  onResetDemoData: () => void;
  onLogout: () => void;
}

export function AppHeader({
  currentUser,
  onExportJson,
  onResetDemoData,
  onLogout,
}: AppHeaderProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-6">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Smart Campus Parking
          </span>
          <div className="hidden sm:flex items-center gap-2 text-sm text-slate-600">
            <span className="font-medium text-slate-900">{currentUser.getFullName()}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
              {currentUser.getRole().getRoleName()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON DB
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1">
              <span className="text-xs font-medium text-amber-900 whitespace-nowrap">
                Reset all data?
              </span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetDemoData();
                }}
                className="rounded bg-amber-700 px-2 py-1 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Demo Data
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
