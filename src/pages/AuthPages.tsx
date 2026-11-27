import { AlertCircle, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from '../lib/api.ts';
import type { AuthUser, DemoAccountSummary, UserRole } from '../types.ts';

interface AuthPagesProps {
  onAuthSuccess: (user: AuthUser) => void;
  onNavigate: (path: string) => void;
}

export const LoginPage: React.FC<AuthPagesProps> = ({ onAuthSuccess, onNavigate }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ accounts: DemoAccountSummary[] }>('/api/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (userId: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#0D9488] text-xs font-semibold uppercase tracking-wider mb-2">
          <KeyRound className="w-4 h-4" />
          <span>Account Sign In</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-[#10243A] mb-2">Sign in to TalentBridge AI</h1>
        <p className="text-sm text-slate-600 mb-6">
          Access your Candidate, Employer, Mentor, or Administrator workspace.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#172B43] mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organization.org"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#172B43] mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-200">
          <p className="text-xs font-medium text-slate-500 mb-3">Need a new account?</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/register/candidate')}
              className="px-3 py-1.5 text-xs font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Register Candidate
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register/employer')}
              className="px-3 py-1.5 text-xs font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Register Employer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register/mentor')}
              className="px-3 py-1.5 text-xs font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              Register Mentor
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4 mb-2">
          <h2 className="font-display text-xl font-bold text-[#10243A]">Demonstration Accounts</h2>
          <span className="text-xs font-medium text-[#0D9488]">One-Click Role Testing</span>
        </div>
        <p className="text-sm text-slate-600 mb-5">
          All accounts below contain fictional demonstration records labeled as demo data. Click any profile to sign in immediately or use password <code className="font-mono-num text-xs bg-slate-100 px-1.5 py-0.5 rounded">TalentBridgeDemo2026!</code>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {demoAccounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin(acc.id)}
              className="text-left p-4 rounded-lg border border-slate-200 hover:border-[#0D9488] hover:bg-[#F3F6FA] transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#0D9488]">{acc.role}</div>
                <div className="text-sm font-bold text-[#10243A] truncate">{acc.full_name}</div>
                <div className="text-xs text-slate-500 truncate">{acc.email}</div>
              </div>
              <span className="text-xs font-semibold text-[#10243A] shrink-0">Enter →</span>
            </button>
          ))}
        </div>

        <div className="mt-6 p-4 rounded-lg bg-[#F3F6FA] border border-slate-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            Role-based access control is enforced on every server endpoint. Employers only view candidates who opt into discovery, and verification transitions require an Administrator role.
          </p>
        </div>
      </div>
    </div>
  );
};

interface RegisterPageProps extends AuthPagesProps {
  initialRole: Extract<UserRole, 'candidate' | 'employer' | 'mentor'>;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ initialRole, onAuthSuccess, onNavigate }) => {
  const [role, setRole] = useState<'candidate' | 'employer' | 'mentor'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Candidate fields
  const [headline, setHeadline] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [targetCountry, setTargetCountry] = useState('Germany');
  const [yearsExperience, setYearsExperience] = useState('3');

  // Employer fields
  const [orgName, setOrgName] = useState('');
  const [industry, setIndustry] = useState('Engineering & Technology');
  const [empCountry, setEmpCountry] = useState('Germany');
  const [empCity, setEmpCity] = useState('');
  const [empDesc, setEmpDesc] = useState('');

  // Mentor fields
  const [mentorTitle, setMentorTitle] = useState('');
  const [mentorOrg, setMentorOrg] = useState('');
  const [mentorCountry, setMentorCountry] = useState('Germany');
  const [mentorExpertise, setMentorExpertise] = useState('CV Review, Technical Interviews');
  const [mentorBio, setMentorBio] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload: Record<string, unknown> = {
        role,
        full_name: fullName,
        email,
        password,
      };
      if (role === 'candidate') {
        payload.headline = headline;
        payload.current_location = currentLocation;
        payload.origin_country = originCountry;
        payload.target_country = targetCountry;
        payload.years_experience = Number(yearsExperience) || 0;
      } else if (role === 'employer') {
        payload.organization_name = orgName;
        payload.industry = industry;
        payload.country = empCountry;
        payload.city = empCity;
        payload.description = empDesc;
      } else {
        payload.title = mentorTitle;
        payload.organization = mentorOrg;
        payload.country = mentorCountry;
        payload.expertise = mentorExpertise
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        payload.bio = mentorBio;
      }

      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#0D9488] text-xs font-semibold uppercase tracking-wider mb-2">
          <UserPlus className="w-4 h-4" />
          <span>Create Account</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-[#10243A] mb-2">
          Register for TalentBridge AI
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          Choose your role to initialize a real database-backed profile.
        </p>

        <div className="inline-flex p-1 bg-[#F3F6FA] border border-slate-200 rounded-lg mb-6">
          {(['candidate', 'employer', 'mentor'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onNavigate(`/register/${r}`)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize cursor-pointer ${
                role === r ? 'bg-white text-[#10243A] shadow-sm' : 'text-slate-600 hover:text-[#10243A]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#172B43] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#172B43] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#172B43] mb-1">Password (minimum 8 characters)</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {role === 'candidate' && (
            <>
              <div>
                <label className="block text-sm font-medium text-[#172B43] mb-1">Professional Headline</label>
                <input
                  type="text"
                  required
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Certified Electrician / Software Developer / Operations Specialist"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Current City & Country</label>
                  <input
                    type="text"
                    required
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                    placeholder="e.g., Berlin, Germany"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Target Country</label>
                  <select
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Germany">Germany</option>
                    <option value="Canada">Canada</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Netherlands">Netherlands</option>
                    <option value="Jordan">Jordan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#172B43] mb-1">Country of Origin (Optional)</label>
                <input
                  type="text"
                  value={originCountry}
                  onChange={(e) => setOriginCountry(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </>
          )}

          {role === 'employer' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Organization Name</label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Organization legal or trading name"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Industry</label>
                  <input
                    type="text"
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={empCountry}
                    onChange={(e) => setEmpCountry(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={empCity}
                    onChange={(e) => setEmpCity(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#172B43] mb-1">Organization Overview</label>
                <textarea
                  rows={3}
                  value={empDesc}
                  onChange={(e) => setEmpDesc(e.target.value)}
                  placeholder="Describe your hiring mission and skills-first approach"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </>
          )}

          {role === 'mentor' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Professional Title</label>
                  <input
                    type="text"
                    required
                    value={mentorTitle}
                    onChange={(e) => setMentorTitle(e.target.value)}
                    placeholder="e.g., Senior Engineering Manager"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Organization</label>
                  <input
                    type="text"
                    value={mentorOrg}
                    onChange={(e) => setMentorOrg(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Country</label>
                  <input
                    type="text"
                    required
                    value={mentorCountry}
                    onChange={(e) => setMentorCountry(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#172B43] mb-1">Areas of Expertise (comma-separated)</label>
                  <input
                    type="text"
                    required
                    value={mentorExpertise}
                    onChange={(e) => setMentorExpertise(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#172B43] mb-1">Mentor Bio</label>
                <textarea
                  rows={3}
                  value={mentorBio}
                  onChange={(e) => setMentorBio(e.target.value)}
                  placeholder="How you can support displaced professionals"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="text-sm font-medium text-slate-600 hover:text-[#10243A] cursor-pointer"
            >
              Already registered? Sign in
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
