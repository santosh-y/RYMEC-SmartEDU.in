/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { BrandMark } from './components/BrandMark';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FacultyDashboard } from './components/FacultyDashboard';
import { LoginPage } from './components/LoginPage';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

function AppRouter() {
  const { profile, loading } = useAuth();
  const [unauthorizedNotice, setUnauthorizedNotice] = useState(false);

  // Enforce role-based route protection on URL path
  useEffect(() => {
    const enforceRoute = () => {
      const path = window.location.pathname;
      if (!profile) {
        if (path !== '/login' && path !== '/') {
          window.history.replaceState(null, '', '/login');
        }
        return;
      }

      if (profile.role === 'admin') {
        setUnauthorizedNotice(false);
        if (path !== '/admin') {
          window.history.replaceState(null, '', '/admin');
        }
      } else {
        if (path === '/admin' || path.startsWith('/admin/')) {
          setUnauthorizedNotice(true);
        }
        if (path !== '/faculty') {
          window.history.replaceState(null, '', '/faculty');
        }
      }
    };

    enforceRoute();
    window.addEventListener('popstate', enforceRoute);
    return () => window.removeEventListener('popstate', enforceRoute);
  }, [profile]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#080D1A] flex flex-col items-center justify-center p-6">
        <BrandMark className="w-12 h-12 mb-4" variant="light" />
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#475569] dark:text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6366F1]" />
          <span>Verifying session and academic role...</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <LoginPage />;
  }

  if (profile.role === 'admin') {
    return <AdminDashboard />;
  }

  return (
    <>
      {unauthorizedNotice && (
        <div
          role="alert"
          className="bg-[#F59E0B]/10 border-b border-[#F59E0B]/30 px-6 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" />
            <span>
              Access restricted: Administrator routes are unavailable for Faculty accounts. You have been redirected to your Faculty workspace.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setUnauthorizedNotice(false)}
            className="font-semibold text-[#B45309] dark:text-[#F59E0B] underline hover:no-underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      <FacultyDashboard />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
