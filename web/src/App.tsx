import { useEffect } from 'react';
import { Link, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './hooks/AuthContext';
import { Layout } from './components/Layout';
import { PageHeader, ProtectedRoute } from './components/ui';
import { HomePage } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { DownloadPage } from './pages/DownloadPage';
import { FeaturesPage } from './pages/FeaturesPage';
import { ZeroPage } from './pages/ZeroPage';
import { AboutPage } from './pages/AboutPage';
import { ReleasesPage } from './pages/ReleasesPage';
import { PricingPage } from './pages/PricingPage';
import { HelpPage } from './pages/HelpPage';
import { GuidePage } from './pages/GuidePage';
import { WalkthroughPage } from './pages/WalkthroughPage';
import { SupportPage } from './pages/SupportPage';
import { EarlyAccessPage } from './pages/EarlyAccessPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/RecoverPages';
import { AccountPage } from './pages/AccountPage';
import { TicketPage } from './pages/TicketPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="container narrow">
      <PageHeader
        eyebrow="404"
        title="Page not found"
        intro="That page doesn't exist here. Try one of these instead:"
      />
      <div className="inline-actions">
        <Link to="/" className="btn btn-primary">
          Home
        </Link>
        <Link to="/download" className="btn btn-secondary">
          Download
        </Link>
        <Link to="/help" className="btn btn-secondary">
          Help
        </Link>
        <Link to="/support" className="btn btn-secondary">
          Support
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/product" element={<ProductPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/zero" element={<ZeroPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/releases" element={<ReleasesPage />} />
          <Route path="/download" element={<DownloadPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/help/walkthrough" element={<WalkthroughPage />} />
          <Route path="/help/:slug" element={<GuidePage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/early-access" element={<EarlyAccessPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account/tickets/:id"
            element={
              <ProtectedRoute>
                <TicketPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
