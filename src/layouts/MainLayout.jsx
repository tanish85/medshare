import { SafetyBanner } from '../components/common/SafetyBanner';
import { Navbar } from '../components/navigation/Navbar';
import { Footer } from '../components/navigation/Footer';
import { LoginModal } from '../components/modals/LoginModal';

/**
 * Primary responsive SaaS application shell for all MedShare pages.
 */
export function MainLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <SafetyBanner />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <LoginModal />
    </div>
  );
}
