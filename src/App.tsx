import React, { useEffect, useState } from 'react';
import { Layout } from './components/Layout.tsx';
import { setAuthToken } from './lib/api.ts';
import { AICareerAssistantPage } from './pages/AICareerAssistantPage.tsx';
import { AdminDashboardPage, ImpactAnalyticsPage, SettingsPrivacyPage } from './pages/AdminAndImpactPages.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { CandidateDashboardPage } from './pages/CandidateDashboardPage.tsx';
import { CandidateProfilePage } from './pages/CandidateProfilePage.tsx';
import { DigitalPassportPage } from './pages/DigitalPassportPage.tsx';
import { CandidateDiscoveryPage, EmployerDashboardPage } from './pages/EmployerPages.tsx';
import { MentorshipPage } from './pages/MentorshipPage.tsx';
import {
  ApplicationsPage,
  OpportunitiesMarketplacePage,
  OpportunityDetailPage,
} from './pages/OpportunitiesPages.tsx';
import { AboutPage, HowItWorksPage, LandingPage } from './pages/PublicPages.tsx';
import { ReadinessPage } from './pages/ReadinessPage.tsx';
import { SkillsAssessmentPage } from './pages/SkillsAssessmentPage.tsx';
import type { AuthUser } from './types.ts';

function defaultDashboardForRole(role: AuthUser['role']): string {
  if (role === 'employer') return '/employer';
  if (role === 'mentor') return '/mentorship';
  if (role === 'admin') return '/admin';
  return '/dashboard';
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (path: string) => {
    if (path !== currentPath) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleAuthSuccess = (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    navigate(defaultDashboardForRole(loggedInUser.role));
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    navigate('/');
  };

  const renderDenied = (requiredRole: string) => (
    <div className="max-w-xl mx-auto mt-10 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
      <h1 className="font-display text-xl font-bold text-[#10243A]">Access Restricted</h1>
      <p className="text-sm text-slate-600">
        {user
          ? `This page requires ${requiredRole} permissions. You are currently signed in as ${user.role}.`
          : `Please sign in with a ${requiredRole} account to access this workspace.`}
      </p>
      <div className="flex justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate(user ? defaultDashboardForRole(user.role) : '/login')}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#10243A] rounded-lg cursor-pointer"
        >
          {user ? 'Return to Your Workspace' : 'Sign In'}
        </button>
      </div>
    </div>
  );

  const renderContent = () => {
    if (currentPath === '/') {
      return <LandingPage user={user} onNavigate={navigate} />;
    }
    if (currentPath === '/about') {
      return <AboutPage user={user} onNavigate={navigate} />;
    }
    if (currentPath === '/how-it-works') {
      return <HowItWorksPage user={user} onNavigate={navigate} />;
    }
    if (currentPath === '/login') {
      return <LoginPage onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />;
    }
    if (currentPath === '/register/candidate') {
      return <RegisterPage initialRole="candidate" onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />;
    }
    if (currentPath === '/register/employer') {
      return <RegisterPage initialRole="employer" onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />;
    }
    if (currentPath === '/register/mentor') {
      return <RegisterPage initialRole="mentor" onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />;
    }
    if (currentPath === '/opportunities') {
      return <OpportunitiesMarketplacePage user={user} onNavigate={navigate} />;
    }
    if (currentPath.startsWith('/opportunities/')) {
      const id = currentPath.slice('/opportunities/'.length);
      return <OpportunityDetailPage opportunityId={id} user={user} onNavigate={navigate} />;
    }
    if (currentPath === '/readiness') {
      return <ReadinessPage user={user} />;
    }
    if (currentPath === '/impact') {
      return <ImpactAnalyticsPage />;
    }

    // Authenticated routes below
    if (!user) {
      return <LoginPage onAuthSuccess={handleAuthSuccess} onNavigate={navigate} />;
    }

    if (currentPath === '/dashboard') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <CandidateDashboardPage onNavigate={navigate} />;
    }
    if (currentPath === '/profile') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <CandidateProfilePage />;
    }
    if (currentPath === '/passport') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <DigitalPassportPage />;
    }
    if (currentPath.startsWith('/passport/')) {
      const targetId = currentPath.slice('/passport/'.length);
      if (user.role !== 'employer' && user.role !== 'admin' && user.id !== targetId) {
        return renderDenied('Employer or Administrator');
      }
      return <DigitalPassportPage candidateId={targetId} />;
    }
    if (currentPath === '/assessments') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <SkillsAssessmentPage />;
    }
    if (currentPath === '/ai-assistant') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <AICareerAssistantPage />;
    }
    if (currentPath === '/applications') {
      if (user.role !== 'candidate') return renderDenied('Candidate');
      return <ApplicationsPage onNavigate={navigate} />;
    }
    if (currentPath === '/mentorship') {
      return <MentorshipPage user={user} />;
    }
    if (currentPath === '/employer') {
      if (user.role !== 'employer' && user.role !== 'admin') return renderDenied('Employer');
      return <EmployerDashboardPage onNavigate={navigate} />;
    }
    if (currentPath === '/candidates') {
      if (user.role !== 'employer' && user.role !== 'admin') return renderDenied('Employer or Administrator');
      return <CandidateDiscoveryPage onNavigate={navigate} />;
    }
    if (currentPath === '/admin') {
      if (user.role !== 'admin') return renderDenied('Administrator');
      return <AdminDashboardPage onNavigate={navigate} />;
    }
    if (currentPath === '/settings') {
      return <SettingsPrivacyPage user={user} />;
    }

    return <LandingPage user={user} onNavigate={navigate} />;
  };

  return (
    <Layout user={user} currentPath={currentPath} onNavigate={navigate} onLogout={handleLogout}>
      {renderContent()}
    </Layout>
  );
}
