/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { createScpmsContext } from './data';
import {
  CampusMember,
  ParkingAdministrator,
  SecurityOfficer,
  SystemAdministrator,
  UniversityManagement,
  type User,
} from './models';
import {
  AppHeader,
  CampusMemberView,
  FeedbackBanner,
  LoginView,
  ManagementView,
  ParkingAdminView,
  SecurityOfficerView,
  SystemAdminView,
  type FeedbackMessage,
} from './views';

export default function App() {
  const context = useMemo(() => createScpmsContext(), []);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [, setRevision] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRevision((prev) => prev + 1);
  }, []);

  const handleExportJson = useCallback(() => {
    const file = context.db.exportDatabaseFile('scpms-database.json');
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    URL.revokeObjectURL(url);
    setFeedback({
      type: 'success',
      text: `Exported live JSON database (${file.name}).`,
    });
  }, [context]);

  const handleResetDemoData = useCallback(() => {
    context.controllers.auth.logout();
    context.db.resetToSeedData();
    setCurrentUser(null);
    setFeedback({
      type: 'success',
      text: 'Demo database reset to initial Egyptian university seed data.',
    });
    triggerRefresh();
  }, [context, triggerRefresh]);

  const handleLogout = useCallback(() => {
    context.controllers.auth.logout();
    setCurrentUser(null);
    setFeedback({ type: 'success', text: 'Signed out cleanly.' });
  }, [context]);

  const handleLoginSuccess = useCallback((user: User, message: string) => {
    setCurrentUser(user);
    setFeedback({ type: 'success', text: message });
  }, []);

  if (!currentUser) {
    return (
      <LoginView
        context={context}
        feedback={feedback}
        onDismissFeedback={() => setFeedback(null)}
        onLoginSuccess={handleLoginSuccess}
        onNotify={setFeedback}
        onExportJson={handleExportJson}
        onResetDemoData={handleResetDemoData}
      />
    );
  }

  const renderRoleDashboard = () => {
    const viewProps = {
      context,
      currentUser,
      onNotify: setFeedback,
      onRefresh: triggerRefresh,
    };

    if (currentUser instanceof CampusMember) {
      return <CampusMemberView {...viewProps} />;
    }
    if (currentUser instanceof ParkingAdministrator) {
      return <ParkingAdminView {...viewProps} />;
    }
    if (currentUser instanceof SecurityOfficer) {
      return <SecurityOfficerView {...viewProps} />;
    }
    if (currentUser instanceof SystemAdministrator) {
      return <SystemAdminView {...viewProps} />;
    }
    if (currentUser instanceof UniversityManagement) {
      return <ManagementView {...viewProps} />;
    }

    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        No dashboard configured for user category "{currentUser.getUserCategory()}".
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppHeader
        currentUser={currentUser}
        onExportJson={handleExportJson}
        onResetDemoData={handleResetDemoData}
        onLogout={handleLogout}
      />
      <main className="mx-auto max-w-7xl px-6 py-8 space-y-6">
        <FeedbackBanner
          feedback={feedback}
          onDismiss={() => setFeedback(null)}
        />
        {renderRoleDashboard()}
      </main>
    </div>
  );
}
