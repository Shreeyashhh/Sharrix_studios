import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { BookingModalProvider } from './context/BookingModalContext';
import { AdminThemeProvider } from './context/AdminThemeContext';
import { ConsentProvider } from './context/ConsentContext';
import { PwaInstallProvider } from './context/PwaInstallContext';
import { BookingModal } from './components/BookingModal';
import { ConsentBanner } from './components/ConsentBanner';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { Preloader } from './components/Preloader';
import { SmoothScroll } from './components/SmoothScroll';
import { PageTransition } from './components/PageTransition';
import { HomePage } from './pages/HomePage';

const ServicesPage = lazy(() =>
  import('./pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const ServiceDetailPage = lazy(() =>
  import('./pages/ServiceDetailPage').then((m) => ({ default: m.ServiceDetailPage }))
);
const AcademicsPage = lazy(() =>
  import('./pages/AcademicsPage').then((m) => ({ default: m.AcademicsPage }))
);
const DistributionPage = lazy(() =>
  import('./pages/DistributionPage').then((m) => ({ default: m.DistributionPage }))
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const AboutContactPage = lazy(() =>
  import('./pages/AboutContactPage').then((m) => ({ default: m.AboutContactPage }))
);
const BookingPage = lazy(() =>
  import('./pages/BookingPage').then((m) => ({ default: m.BookingPage }))
);
const PaymentLinkPage = lazy(() =>
  import('./pages/PaymentLinkPage').then((m) => ({ default: m.PaymentLinkPage }))
);
const RefundPolicyPage = lazy(() =>
  import('./pages/RefundPolicyPage').then((m) => ({ default: m.RefundPolicyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);

const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminBookingsPage = lazy(() =>
  import('./pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('./pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminInvoicesPage = lazy(() =>
  import('./pages/admin/AdminInvoicesPage').then((m) => ({ default: m.AdminInvoicesPage }))
);
const AdminAvailabilityPage = lazy(() =>
  import('./pages/admin/AdminAvailabilityPage').then((m) => ({ default: m.AdminAvailabilityPage }))
);
const AdminServicesPage = lazy(() =>
  import('./pages/admin/AdminServicesPage').then((m) => ({ default: m.AdminServicesPage }))
);
const AdminPortfolioPage = lazy(() =>
  import('./pages/admin/AdminPortfolioPage').then((m) => ({ default: m.AdminPortfolioPage }))
);
const AdminEnquiriesPage = lazy(() =>
  import('./pages/admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

function PageLoader() {
  return (
    <div
      style={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-heading)',
        fontSize: '0.88rem',
        fontWeight: 600,
        color: 'var(--ink-muted)',
      }}
    >
      Loading...
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <ConsentProvider>
        <PwaInstallProvider>
          <AdminThemeProvider>
            <BookingModalProvider>
              <Preloader />
              <SmoothScroll />
              <PageTransition />
              <Suspense fallback={<PageLoader />}>
                <Routes>
              {/* Public routes */}
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:slug" element={<ServiceDetailPage />} />
              <Route path="/academics" element={<AcademicsPage />} />
              <Route path="/distribution" element={<DistributionPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/about-contact" element={<AboutContactPage />} />
              <Route path="/booking" element={<BookingPage />} />
              <Route path="/pay" element={<PaymentLinkPage />} />
              <Route path="/refund-policy" element={<RefundPolicyPage />} />
              <Route path="/terms-and-conditions" element={<TermsPage />} />
              <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />

              {/* Admin routes */}
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/bookings" element={<AdminBookingsPage />} />
              <Route path="/admin/payments" element={<AdminPaymentsPage />} />
              <Route path="/admin/invoices" element={<AdminInvoicesPage />} />
              <Route path="/admin/availability" element={<AdminAvailabilityPage />} />
              <Route path="/admin/services" element={<AdminServicesPage />} />
              <Route path="/admin/portfolio" element={<AdminPortfolioPage />} />
              <Route path="/admin/enquiries" element={<AdminEnquiriesPage />} />
              <Route path="/admin/settings" element={<AdminSettingsPage />} />

              {/* Legacy .html redirects */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/services.html" element={<Navigate to="/services" replace />} />
              <Route path="/gallery.html" element={<Navigate to="/gallery" replace />} />
              <Route path="/about-contact.html" element={<Navigate to="/about-contact" replace />} />
              <Route path="/booking.html" element={<Navigate to="/booking" replace />} />
              <Route path="/admin/login.html" element={<Navigate to="/admin/login" replace />} />
              <Route path="/admin/dashboard.html" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/bookings.html" element={<Navigate to="/admin/bookings" replace />} />
              <Route path="/admin/availability.html" element={<Navigate to="/admin/availability" replace />} />
              <Route path="/admin/services.html" element={<Navigate to="/admin/services" replace />} />
              <Route path="/admin/portfolio.html" element={<Navigate to="/admin/portfolio" replace />} />
              <Route path="/admin/enquiries.html" element={<Navigate to="/admin/enquiries" replace />} />
              <Route path="/admin/settings.html" element={<Navigate to="/admin/settings" replace />} />

              <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
              <BookingModal />
              <ConsentBanner />
              <InstallPromptBanner context="public" />
            </BookingModalProvider>
          </AdminThemeProvider>
        </PwaInstallProvider>
      </ConsentProvider>
    </ToastProvider>
  );
}
