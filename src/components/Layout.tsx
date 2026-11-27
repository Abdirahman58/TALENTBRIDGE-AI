import {
  Award,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  Compass,
  FileBadge,
  LayoutDashboard,
  LogOut,
  Menu,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import type { AuthUser } from '../types.ts';

interface LayoutProps {
  user: AuthUser | null;
  currentPath: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const PUBLIC_PATHS = new Set(['/', '/about', '/how-it-works', '/login', '/register/candidate', '/register/employer', '/register/mentor']);

export const Layout: React.FC<LayoutProps> = ({ user, currentPath, onNavigate, onLogout, children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isPublicPage = !user || PUBLIC_PATHS.has(currentPath);

  const navigate = (path: string) => {
    setMobileMenuOpen(false);
    onNavigate(path);
  };

  const getWorkspaceNav = () => {
    if (!user) return [];

    if (user.role === 'candidate') {
      return [
        { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/profile', label: 'Candidate Profile', icon: UserCircle },
        { path: '/passport', label: 'Skills Passport', icon: FileBadge },
        { path: '/assessments', label: 'Skills Assessment', icon: ClipboardCheck },
        { path: '/ai-assistant', label: 'AI Career Assistant', icon: Sparkles },
        { path: '/opportunities', label: 'Opportunities', icon: Briefcase },
        { path: '/applications', label: 'Applications', icon: Award },
        { path: '/readiness', label: 'Legal & Finance', icon: Scale },
        { path: '/mentorship', label: 'Mentorship', icon: Users },
        { path: '/impact', label: 'Impact Analytics', icon: BarChart3 },
        { path: '/settings', label: 'Settings & Privacy', icon: Settings },
      ];
    }

    if (user.role === 'employer') {
      return [
        { path: '/employer', label: 'Employer Hub', icon: Building2 },
        { path: '/candidates', label: 'Candidate Discovery', icon: Users },
        { path: '/opportunities', label: 'Opportunities', icon: Briefcase },
        { path: '/readiness', label: 'Compliance Guide', icon: Scale },
        { path: '/impact', label: 'Impact Analytics', icon: BarChart3 },
        { path: '/settings', label: 'Account Settings', icon: Settings },
      ];
    }

    if (user.role === 'mentor') {
      return [
        { path: '/mentorship', label: 'Mentorship Hub', icon: Users },
        { path: '/opportunities', label: 'Opportunities', icon: Briefcase },
        { path: '/readiness', label: 'Readiness Guide', icon: Scale },
        { path: '/impact', label: 'Impact Analytics', icon: BarChart3 },
        { path: '/settings', label: 'Account Settings', icon: Settings },
      ];
    }

    return [
      { path: '/admin', label: 'Admin Review Hub', icon: ShieldCheck },
      { path: '/candidates', label: 'Candidate Directory', icon: Users },
      { path: '/employer', label: 'Opportunities & Apps', icon: Briefcase },
      { path: '/readiness', label: 'Readiness Config', icon: Scale },
      { path: '/mentorship', label: 'Mentorship Network', icon: Compass },
      { path: '/impact', label: 'Impact Analytics', icon: BarChart3 },
      { path: '/settings', label: 'Account Settings', icon: Settings },
    ];
  };

  if (isPublicPage) {
    const primaryTarget = user
      ? user.role === 'employer'
        ? '/employer'
        : user.role === 'mentor'
          ? '/mentorship'
          : user.role === 'admin'
            ? '/admin'
            : '/dashboard'
      : '/login';

    return (
      <div className="min-h-screen flex flex-col bg-[#F3F6FA] text-[#172B43]">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-lg font-bold tracking-tight text-[#10243A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0D9488]"
            >
              TalentBridge AI
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className={`hover:text-[#10243A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/about' ? 'text-[#10243A] underline underline-offset-4 decoration-[#0D9488] decoration-2' : ''
                }`}
              >
                About
              </button>
              <button
                type="button"
                onClick={() => navigate('/how-it-works')}
                className={`hover:text-[#10243A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/how-it-works' ? 'text-[#10243A] underline underline-offset-4 decoration-[#0D9488] decoration-2' : ''
                }`}
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => navigate('/opportunities')}
                className={`hover:text-[#10243A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/opportunities' ? 'text-[#10243A] underline underline-offset-4 decoration-[#0D9488] decoration-2' : ''
                }`}
              >
                Opportunities
              </button>
              <button
                type="button"
                onClick={() => navigate('/readiness')}
                className={`hover:text-[#10243A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/readiness' ? 'text-[#10243A] underline underline-offset-4 decoration-[#0D9488] decoration-2' : ''
                }`}
              >
                Readiness
              </button>
              <button
                type="button"
                onClick={() => navigate('/impact')}
                className={`hover:text-[#10243A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPath === '/impact' ? 'text-[#10243A] underline underline-offset-4 decoration-[#0D9488] decoration-2' : ''
                }`}
              >
                Impact
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigate(primaryTarget)}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? 'Open Workspace' : 'Sign In'}
              </button>
              <button
                type="button"
                aria-label="Toggle navigation menu"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 rounded-lg border border-slate-200 text-[#10243A] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-2">
              <button type="button" onClick={() => navigate('/about')} className="text-left py-2 text-sm font-medium text-slate-700">
                About the Initiative
              </button>
              <button type="button" onClick={() => navigate('/how-it-works')} className="text-left py-2 text-sm font-medium text-slate-700">
                How It Works
              </button>
              <button type="button" onClick={() => navigate('/opportunities')} className="text-left py-2 text-sm font-medium text-slate-700">
                Opportunities
              </button>
              <button type="button" onClick={() => navigate('/readiness')} className="text-left py-2 text-sm font-medium text-slate-700">
                Legal & Financial Readiness
              </button>
              <button type="button" onClick={() => navigate('/impact')} className="text-left py-2 text-sm font-medium text-slate-700">
                Social Impact Analytics
              </button>
            </div>
          )}
        </header>

        <main className="flex-1">{children}</main>

        <footer className="bg-[#10243A] text-slate-300 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <p className="font-display text-lg font-bold text-white">TalentBridge AI</p>
              <p className="mt-2 text-sm text-slate-300 max-w-md leading-relaxed">
                Unlocking Displaced Talent. Connecting Skills to Opportunities through evidence-based digital skills passports, practical assessments, and compliance readiness.
              </p>
              <p className="mt-4 text-xs text-slate-400">
                Informational career & readiness platform. Not legal counsel, immigration adjudication, or regulated licensing.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-white mb-3">Platform</p>
              <ul className="space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                    About Initiative
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/how-it-works')} className="hover:text-white cursor-pointer">
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/opportunities')} className="hover:text-white cursor-pointer">
                    Opportunity Marketplace
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/readiness')} className="hover:text-white cursor-pointer">
                    Legal & Financial Readiness
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-white mb-3">Registration</p>
              <ul className="space-y-2 text-sm">
                <li>
                  <button type="button" onClick={() => navigate('/register/candidate')} className="hover:text-white cursor-pointer">
                    Candidate Registration
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/register/employer')} className="hover:text-white cursor-pointer">
                    Employer Registration
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/register/mentor')} className="hover:text-white cursor-pointer">
                    Mentor Registration
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/impact')} className="hover:text-white cursor-pointer">
                    Impact Analytics
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <span>Aligned with UN SDGs 4, 8, 10, 16, and 17</span>
            <span>TalentBridge AI · Demonstration & Inclusion Platform</span>
          </div>
        </footer>
      </div>
    );
  }

  const navItems = getWorkspaceNav();

  return (
    <div className="min-h-screen flex bg-[#F3F6FA] text-[#172B43]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#10243A] text-slate-200 shrink-0 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center border-b border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-lg font-bold text-white tracking-tight whitespace-nowrap cursor-pointer"
          >
            TalentBridge AI
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              currentPath === item.path ||
              (item.path === '/opportunities' && currentPath.startsWith('/opportunities/'));
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0D9488] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="text-xs text-slate-400 mb-1 capitalize">
            {user.role} Workspace {user.is_demo ? '· Demo' : ''}
          </div>
          <div className="text-sm font-semibold text-white truncate">{user.full_name}</div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-full bg-[#10243A] text-slate-200 flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">TalentBridge AI</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentPath === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-[#0D9488] text-white' : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-white/10 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open workspace navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#10243A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span className="font-medium text-[#10243A]">TalentBridge AI</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="capitalize">{navItems.find((i) => i.path === currentPath)?.label || 'Workspace'}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden sm:inline-block text-xs font-medium text-slate-600 hover:text-[#10243A] cursor-pointer whitespace-nowrap"
            >
              Public Home
            </button>
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-[#10243A] leading-tight">{user.full_name}</div>
              <div className="text-xs text-slate-500 capitalize">
                {user.role} {user.is_demo ? '· Demo Account' : ''}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
