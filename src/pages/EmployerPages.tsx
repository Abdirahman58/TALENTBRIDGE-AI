import { Building2, FileBadge, Plus, Search, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import type { ApplicationRecord, Opportunity } from '../types.ts';

interface EmployerDashboardProps {
  onNavigate: (path: string) => void;
}

export const EmployerDashboardPage: React.FC<EmployerDashboardProps> = ({ onNavigate }) => {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // New opportunity form
  const [title, setTitle] = useState('');
  const [oppType, setOppType] = useState('Employment');
  const [location, setLocation] = useState('Berlin, Germany');
  const [country, setCountry] = useState('Germany');
  const [remoteOption, setRemoteOption] = useState('On-site');
  const [reqSkills, setReqSkills] = useState('');
  const [minExp, setMinExp] = useState('2');
  const [compInfo, setCompInfo] = useState('');
  const [visaNote, setVisaNote] = useState('');
  const [description, setDescription] = useState('');

  const load = async () => {
    try {
      const res = await apiFetch<{
        profile: Record<string, unknown> | null;
        opportunities: Opportunity[];
        applications: ApplicationRecord[];
      }>('/api/employer/dashboard');
      setProfile(res.profile);
      setOpportunities(res.opportunities);
      setApplications(res.applications);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/opportunities', {
      method: 'POST',
      body: JSON.stringify({
        title,
        opportunity_type: oppType,
        location,
        country,
        remote_option: remoteOption,
        required_skills: reqSkills,
        min_experience_years: Number(minExp) || 0,
        compensation_info: compInfo,
        visa_support_note: visaNote,
        description,
      }),
    });
    setShowCreate(false);
    setTitle('');
    setReqSkills('');
    setDescription('');
    setMsg('Opportunity published to the marketplace.');
    setTimeout(() => setMsg(''), 3500);
    load();
  };

  const handleUpdateAppStatus = async (appId: string, status: string, employerNote: string) => {
    await apiFetch(`/api/employer/applications/${encodeURIComponent(appId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, employer_note: employerNote }),
    });
    load();
  };

  if (loading) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading employer dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488] mb-1">
            <Building2 className="w-4 h-4" />
            <span>Employer Inclusion Workspace</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#10243A]">
            {String(profile?.organization_name || 'Employer Operations')}
          </h1>
          <p className="text-sm text-slate-600">
            {String(profile?.industry || 'Skills-First Hiring Partner')} · {String(profile?.city || '')} {String(profile?.country || '')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/candidates')}
            className="px-4 py-2 text-sm font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            Discover Candidates
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Publish Opportunity</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateOpp} className="bg-white border border-[#0D9488] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Publish New Opportunity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Opportunity Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Junior Electrical Commissioning Technician"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
              <select
                value={oppType}
                onChange={(e) => setOppType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Employment">Employment</option>
                <option value="Internship">Internship</option>
                <option value="Fellowship">Fellowship</option>
                <option value="Remote work">Remote work</option>
                <option value="Apprenticeship">Apprenticeship</option>
                <option value="Scholarship & Training">Scholarship & Training</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Country</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Work Format</label>
              <select
                value={remoteOption}
                onChange={(e) => setRemoteOption(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Min Experience (yrs)</label>
              <input
                type="number"
                min={0}
                value={minExp}
                onChange={(e) => setMinExp(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Required Skills (comma-separated)</label>
              <input
                type="text"
                required
                value={reqSkills}
                onChange={(e) => setReqSkills(e.target.value)}
                placeholder="e.g., Three-Phase Industrial Wiring, Lockout/Tagout"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Compensation / Allowance</label>
              <input
                type="text"
                value={compInfo}
                onChange={(e) => setCompInfo(e.target.value)}
                placeholder="e.g., EUR 44,000 / year"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Work Authorization & Onboarding Support</label>
            <input
              type="text"
              value={visaNote}
              onChange={(e) => setVisaNote(e.target.value)}
              placeholder="e.g., Supports §24 residence permits and language onboarding"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Role Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
            >
              Publish Listing
            </button>
          </div>
        </form>
      )}

      {/* Applicant Pipeline */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Candidate Applications & Shortlisting</h2>
          <span className="text-xs text-slate-500 font-mono-num">{applications.length} applications</span>
        </div>

        {applications.length === 0 ? (
          <p className="text-sm text-slate-500">No candidate applications received yet.</p>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="p-4 rounded-xl border border-slate-200 bg-[#F3F6FA] space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-[#10243A]">{app.candidate_name}</span>
                      {app.passport_verification_status && <StatusLabel status={app.passport_verification_status} />}
                      <span className="font-mono-num text-xs font-bold text-[#0D9488]">
                        Match {app.match_score}%
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Applied for <span className="font-semibold">{app.opportunity_title}</span> · {app.current_location}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Contact: {app.candidate_email ? app.candidate_email : 'Protected until candidate consents to share email'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/passport/${app.candidate_id}`)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#10243A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileBadge className="w-3.5 h-3.5 text-[#0D9488]" />
                      <span>Inspect Passport</span>
                    </button>
                    <select
                      value={app.status}
                      onChange={(e) => handleUpdateAppStatus(app.id, e.target.value, app.employer_note || '')}
                      className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Interview">Interview</option>
                      <option value="Offer">Offer</option>
                      <option value="Declined">Declined</option>
                    </select>
                  </div>
                </div>

                {app.cover_note && (
                  <p className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                    <span className="font-semibold text-[#10243A]">Candidate Note:</span> {app.cover_note}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    defaultValue={app.employer_note}
                    placeholder="Add employer evaluation or shortlist note..."
                    onBlur={(e) => {
                      if (e.target.value !== app.employer_note) {
                        handleUpdateAppStatus(app.id, app.status, e.target.value);
                      }
                    }}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Published Opportunities */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">Published Opportunities</h2>
        <div className="divide-y divide-slate-100">
          {opportunities.map((opp) => (
            <div key={opp.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/opportunities/${opp.id}`)}
                  className="text-sm font-bold text-[#10243A] hover:text-[#0D9488] cursor-pointer"
                >
                  {opp.title}
                </button>
                <div className="text-xs text-slate-500">
                  {opp.opportunity_type} · {opp.location} · {opp.remote_option}
                </div>
              </div>
              <StatusLabel status={opp.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface DiscoveredCandidate {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email: string | null;
  headline: string;
  current_location: string;
  target_country: string;
  years_experience: number;
  passport_verification_status: string;
  consent_share_evidence: number;
  skills: Array<{ id: string; skill_name: string; category: string; verified_by_assessment: number }>;
  assessments: Array<{ id: string; total_score: number; status: string; module_title: string }>;
}

export const CandidateDiscoveryPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [candidates, setCandidates] = useState<DiscoveredCandidate[]>([]);
  const [query, setQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ candidates: DiscoveredCandidate[] }>('/api/candidates/discover')
      .then((res) => setCandidates(res.candidates))
      .finally(() => setLoading(false));
  }, []);

  const filtered = candidates.filter((c) => {
    if (
      verifiedOnly &&
      c.passport_verification_status !== 'Verified by authorized reviewer' &&
      c.passport_verification_status !== 'Assessed'
    ) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.full_name.toLowerCase().includes(q) ||
      c.headline.toLowerCase().includes(q) ||
      c.current_location.toLowerCase().includes(q) ||
      c.skills.some((s) => s.skill_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#10243A]">Candidate Discovery</h1>
        <p className="text-sm text-slate-600">
          Discover skilled candidates who have explicitly consented to employer visibility. Search by competency, location, or verified assessment status.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-[#F3F6FA] border border-slate-200 flex items-center gap-2.5 text-xs text-slate-700">
        <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0" />
        <span>
          Privacy Consent Enforced: Only candidates with Employer Discovery enabled appear here. Contact emails and evidence files remain protected unless explicitly shared by the candidate.
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by skill (e.g., Solar PV, TypeScript, Procurement) or city..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#10243A] cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Assessed / Verified Passports Only</span>
        </label>
      </div>

      {loading ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading candidates...</div>
      ) : filtered.length === 0 ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
          No matching consented candidates found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#10243A] text-white flex items-center justify-center shrink-0">
                      {c.avatar_url ? (
                        <img
                          src={c.avatar_url}
                          alt={c.full_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display font-bold text-sm">
                          {c.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-[#10243A] truncate">{c.full_name}</div>
                      <div className="text-xs text-slate-600 truncate">{c.headline}</div>
                    </div>
                  </div>
                  <StatusLabel status={c.passport_verification_status} />
                </div>

                <div className="text-xs text-slate-500 mb-3">
                  {c.current_location} · {c.years_experience} yrs experience · Target: {c.target_country}
                </div>

                <div className="text-xs text-slate-700 mb-3">
                  <span className="font-semibold text-[#10243A]">Skills:</span>{' '}
                  {c.skills.map((s) => s.skill_name).join(' · ') || 'Profile in progress'}
                </div>

                {c.assessments.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#F3F6FA] border border-slate-200 text-xs text-slate-700">
                    Assessment: <span className="font-semibold">{c.assessments[0].module_title}</span> ·{' '}
                    <span className="font-mono-num font-bold text-[#0D9488]">{c.assessments[0].total_score}%</span>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  {c.email ? c.email : 'Email protected by privacy consent'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(`/passport/${c.id}`)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer"
                >
                  View Skills Passport
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
