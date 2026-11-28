import { MedShareProvider } from './context/MedShareContext';
import { useMedShare } from './hooks/useMedShare';
import { MainLayout } from './layouts/MainLayout';
import { LandingPage } from './pages/LandingPage';
import { FindMedicinesPage } from './pages/FindMedicinesPage';
import { DonateMedicinesPage } from './pages/DonateMedicinesPage';
import { AiVerificationPage } from './pages/AiVerificationPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { OrganizationRegisterPage } from './pages/OrganizationRegisterPage';
import { AdminVerificationPage } from './pages/AdminVerificationPage';
import { OrganizationWorkspacePage } from './pages/OrganizationWorkspacePage';

function ActivePageView() {
  const { activePage } = useMedShare();

  switch (activePage) {
    case 'find':
      return <FindMedicinesPage />;
    case 'donate':
      return <DonateMedicinesPage />;
    case 'verification':
      return <AiVerificationPage />;
    case 'register-organization':
      return <OrganizationRegisterPage />;
    case 'org-workspace':
      return <OrganizationWorkspacePage />;
    case 'admin':
      return <AdminVerificationPage />;
    case 'dashboard':
      return <UserDashboardPage />;
    case 'home':
    default:
      return <LandingPage />;
  }
}

/**
 * Root application component providing shared MedShare state and page shell.
 */
export default function App() {
  return (
    <MedShareProvider>
      <MainLayout>
        <ActivePageView />
      </MainLayout>
    </MedShareProvider>
  );
}
