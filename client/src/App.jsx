import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { apiGetCurrentUser, apiLogout, clearStoredToken } from './utils/api';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import XCoreCommandModal from './components/XCoreCommandModal';
import RouteSeo from './components/RouteSeo';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const SecurityToolsHubPage = lazy(() => import('./pages/SecurityToolsHubPage'));
const PhishingAnalyzerPage = lazy(() => import('./pages/PhishingAnalyzerPage'));
const ScamAnalyzerPage = lazy(() => import('./pages/ScamAnalyzerPage'));
const ImageAnalyzerPage = lazy(() => import('./pages/ImageAnalyzerPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const ToolDetailPage = lazy(() => import('./pages/ToolDetailPage'));
const IntelligenceCenterPage = lazy(() => import('./pages/IntelligenceCenterPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const DocumentationPage = lazy(() => import('./pages/DocumentationPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const SecurityPage = lazy(() => import('./pages/SecurityPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);

  // Global Ctrl+K shortcut for X-CORE Command Modal
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Rehydrate verified session from backend on page load
  useEffect(() => {
    const token = localStorage.getItem('pxtdarvena_token') || localStorage.getItem('xelovo_token');
    if (!token) {
      setAuthLoading(false);
      return;
    }

    apiGetCurrentUser()
      .then((res) => {
        if (res && res.user) {
          setUser(res.user);
        } else {
          clearStoredToken();
          setUser(null);
        }
      })
      .catch(() => {
        clearStoredToken();
        setUser(null);
      })
      .finally(() => {
        setAuthLoading(false);
      });
  }, []);

  const handleLogout = async () => {
    try {
      await apiLogout();
    } catch (e) {}
    clearStoredToken();
    setUser(null);
  };

  return (
    <ThemeProvider>
      <Router>
        <RouteSeo />
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', transition: 'background-color 0.25s ease, color 0.25s ease' }}>
          <Navbar user={user} onLogout={handleLogout} />

          <main style={{ flex: 1 }}>
            <Suspense fallback={<div role="status" aria-live="polite" style={{ padding: '4rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>Loading PXTDARVENA module...</div>}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />

                {/* Security Tools Hub & Analyzers */}
                <Route path="/security-tools" element={<SecurityToolsHubPage />} />
                <Route path="/security-tools/phishing-analyzer" element={<PhishingAnalyzerPage />} />
                <Route path="/security-tools/scam-analyzer" element={<ScamAnalyzerPage />} />
                <Route path="/security-tools/image-analyzer" element={<ImageAnalyzerPage />} />

                {/* Administrative Station */}
                <Route path="/admin" element={<AdminDashboardPage user={user} />} />

                {/* Authentication & Analyst Station */}
                <Route path="/login" element={<LoginPage setUser={setUser} />} />
                <Route path="/register" element={<RegisterPage setUser={setUser} />} />
                <Route path="/dashboard" element={<DashboardPage user={user} onOpenCommand={() => setCommandOpen(true)} />} />
                <Route path="/tools" element={<ToolsPage />} />
                <Route path="/tools/:id" element={<ToolDetailPage />} />
                <Route path="/investigation" element={<IntelligenceCenterPage />} />
                <Route path="/learn" element={<DocumentationPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/documentation" element={<DocumentationPage />} />
                <Route path="/profile" element={<ProfilePage user={user} />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/security" element={<SecurityPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>

          <Footer />
          <XCoreCommandModal isOpen={commandOpen} onClose={() => setCommandOpen(false)} />
        </div>
      </Router>
    </ThemeProvider>
  );
}
