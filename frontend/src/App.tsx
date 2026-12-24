import React, {
  useEffect,
  lazy,
  Suspense,
} from 'react';

import { Lock } from 'lucide-react';

import { AppShell } from './components/layout/AppShell';

import {
  getEffectiveAllowedPages,
  ROLE_CONFIGS,
} from './config/roles';

import {
  AppProvider,
  useApp,
} from './context/AppContext';

import { AuthPage } from './pages/AuthPage';

import {
  DeferredPagePreview,
} from './components/common/DeferredPagePreview';

// Temporary development-phase configuration.
// Set to false to restore the original deferred pages.
const SHOW_DEFERRED_PREVIEWS = true;

import {
  PageLoadingSkeleton,
} from './components/common/PageLoadingSkeleton';

// Load operational pages only when required.

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then(module => ({
    default: module.DashboardPage,
  }))
);

const DisasterMonitoringPage = lazy(() =>
  import('./pages/DisasterMonitoringPage').then(module => ({
    default: module.DisasterMonitoringPage,
  }))
);

const AffectedVillagesPage = lazy(() =>
  import('./pages/AffectedVillagesPage').then(module => ({
    default: module.AffectedVillagesPage,
  }))
);

const GroundReportVerificationPage = lazy(() =>
  import('./pages/GroundReportVerificationPage').then(module => ({
    default: module.GroundReportVerificationPage,
  }))
);

const ReliefCentresPage = lazy(() =>
  import('./pages/ReliefCentresPage').then(module => ({
    default: module.ReliefCentresPage,
  }))
);

const RoadAccessibilityPage = lazy(() =>
  import('./pages/RoadAccessibilityPage').then(module => ({
    default: module.RoadAccessibilityPage,
  }))
);

const ResourceInventoryPage = lazy(() =>
  import('./pages/ResourceInventoryPage').then(module => ({
    default: module.ResourceInventoryPage,
  }))
);

const FamilyRegistrationPage = lazy(() =>
  import('./pages/FamilyRegistrationPage').then(module => ({
    default: module.FamilyRegistrationPage,
  }))
);

const NgoManagementPage = lazy(() =>
  import('./pages/NgoManagementPage').then(module => ({
    default: module.NgoManagementPage,
  }))
);

const VolunteerManagementPage = lazy(() =>
  import('./pages/VolunteerManagementPage').then(module => ({
    default: module.VolunteerManagementPage,
  }))
);

const CitizenReportingPage = lazy(() =>
  import('./pages/CitizenReportingPage').then(module => ({
    default: module.CitizenReportingPage,
  }))
);

const ReportsAnalyticsPage = lazy(() =>
  import('./pages/ReportsAnalyticsPage').then(module => ({
    default: module.ReportsAnalyticsPage,
  }))
);

const AppRouter: React.FC = () => {

  const {
    user,
    activePage,
    setActivePage,
  } = useApp();

  useEffect(() => {
    console.log('Current Active Page:', activePage);
  }, [activePage]);

  if (!user || activePage === 'auth') {
    return <AuthPage />;
  }

  const roleCfg = ROLE_CONFIGS[user.role];

  const allowedPages =
    getEffectiveAllowedPages(user);

  const isAllowed =
    allowedPages.includes(activePage);

  if (!isAllowed) {
    return (
      <AppShell>

        <div className="bg-white border border-[#DCE6F2]
          rounded-xl p-8 max-w-lg mx-auto mt-12 text-center">

          <div className="w-11 h-11 rounded-xl bg-[#EBF3FB]
            text-[#0B1F3A] flex items-center justify-center mx-auto">

            <Lock className="w-5 h-5" />

          </div>

          <h1 className="mt-4 text-lg font-bold
            text-[#0B1F3A] font-display">

            Module Restricted for {roleCfg.label}

          </h1>

          <p className="mt-2 text-sm text-[#4A6282]">

            Your current role does not include permission
            for this operational view. Return to your dashboard.

          </p>

          <button
            type="button"
            onClick={() => setActivePage(
              user.role === 'citizen'
                ? 'citizen-portal'
                : 'dashboard'
            )}
            className="mt-5 px-4 py-2 text-xs font-semibold
            text-white bg-[#0B1F3A] hover:bg-[#163661]
            rounded-lg transition-colors"
          >

            Return to Dashboard

          </button>

        </div>

      </AppShell>
    );
  }

  const renderPage = () => {

    switch (activePage) {

      case 'dashboard':
        return <DashboardPage />;

      case 'disasters':
        return <DisasterMonitoringPage />;

      case 'villages':
        return <AffectedVillagesPage />;

      case 'ground-reports':
        return <GroundReportVerificationPage />;

      case 'relief-centres':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="relief-centres" />
          : <ReliefCentresPage />;

      case 'roads':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="roads" />
          : <RoadAccessibilityPage />;

      case 'resources':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="resources" />
          : <ResourceInventoryPage />;

      case 'families':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="families" />
          : <FamilyRegistrationPage />;

      case 'ngos':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="ngos" />
          : <NgoManagementPage />;

      case 'volunteers':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="volunteers" />
          : <VolunteerManagementPage />;

      case 'citizen-portal':
        return user.role === 'citizen'
          ? <CitizenReportingPage />
          : <DeferredPagePreview page="citizen-portal" />;

      case 'reports':
        return SHOW_DEFERRED_PREVIEWS
          ? <DeferredPagePreview page="reports" />
          : <ReportsAnalyticsPage />;

      default:
        return <DashboardPage />;

    }
  };

  return (
    <AppShell>

      <Suspense
        fallback={
          <PageLoadingSkeleton
            message="Loading operational module..."
          />
        }
      >

        {renderPage()}

      </Suspense>

    </AppShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}