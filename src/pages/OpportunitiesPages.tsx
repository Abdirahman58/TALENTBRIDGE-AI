import { ArrowLeft, CheckCircle2, Flag, Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import type { ApplicationRecord, AuthUser, Opportunity } from '../types.ts';

interface OpportunitiesProps {
  user: AuthUser | null;
  onNavigate: (path: string) => void;
}

const OPPORTUNITY_TYPES = [
  'All',
  'Employment',
  'Internship',
  'Fellowship',
  'Remote work',
  'Apprenticeship',
  'Scholarship & Training',
];

export const OpportunitiesMarketplacePage: React.FC<OpportunitiesProps> = ({ user, onNavigate }) => {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [remoteFilter, setRemoteFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ opportunities: Opportunity[] }>('/api/opportunities')
      .then((res) => setOpportunities(res.opportunities))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = opportunities.filter((o) => {
    const matchesType = typeFilter === 'All' || o.opportunity_type === typeFilter;
    const matchesRemote = remoteFilter === 'All' || o.remote_option === remoteFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      o.title.toLowerCase().includes(q) ||
      o.organization_name.toLowerCase().includes(q) ||
      o.location.toLowerCase().includes(q) ||
      o.required_skills.some((s) => s.toLowerCase().includes(q));
    return matchesType && matchesRemote && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10243A]">Opportunity Marketplace</h1>
          <p className="text-sm text-slate-600 mt-1">
            Skills-first jobs, internships, fellowships, remote roles, apprenticeships, and training scholarships. Sample listings are clearly marked as demonstration records.
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="px-4 py-2 text-xs font-semibold text-[#0D9488] border border-[#0D9488] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Sign in as Candidate for Match Scores
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by role, skill, organization, or city..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <select
            value={remoteFilter}
            onChange={(e) => setRemoteFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="All">All Work Formats</option>
            <option value="On-site">On-site</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
          </select>
          <div className="text-xs text-slate-500 flex items-center justify-end font-mono-num">
            Showing {filtered.length} of {opportunities.length} listings
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {OPPORTUNITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t
                  ? 'bg-[#10243A] text-white'
                  : 'bg-[#F3F6FA] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading opportunities...</div>
      ) : filtered.length === 0 ? (
        <div className="p-10 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
          No opportunities matched your active filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((opp) => (
            <div key={opp.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      {opp.opportunity_type} · {opp.remote_option} · {opp.location}
                      {opp.is_demo ? ' · Demonstration Listing' : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/opportunities/${opp.id}`)}
                      className="text-left font-display text-lg font-bold text-[#10243A] hover:text-[#0D9488] cursor-pointer"
                    >
                      {opp.title}
                    </button>
                    <div className="text-sm text-slate-600 mt-0.5">{opp.organization_name}</div>
                  </div>
                  {opp.match && (
                    <div className="text-right shrink-0 pl-2">
                      <div className="font-mono-num text-xl font-bold text-[#0D9488]">{opp.match.match_score}%</div>
                      <div className="text-[11px] text-slate-500">Smart Match</div>
                    </div>
                  )}
                </div>

                <p className="text-sm text-slate-600 mt-3 line-clamp-2">{opp.description}</p>

                <div className="mt-3 text-xs text-slate-500">
                  <span className="font-semibold text-[#10243A]">Skills:</span> {opp.required_skills.join(' · ')}
                </div>

                {opp.match && opp.match.reasons.length > 0 && (
                  <div className="mt-3 p-3 rounded-lg bg-[#F3F6FA] border border-slate-200 text-xs text-slate-700">
                    <span className="font-semibold text-[#10243A]">Match Rationale:</span> {opp.match.reasons[0]}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 font-mono-num">{opp.compensation_info || 'Competitive package'}</span>
                <div className="flex items-center gap-2">
                  {opp.application_status && <StatusLabel status={opp.application_status} />}
                  <button
                    type="button"
                    onClick={() => onNavigate(`/opportunities/${opp.id}`)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface OpportunityDetailProps {
  opportunityId: string;
  user: AuthUser | null;
  onNavigate: (path: string) => void;
}

export const OpportunityDetailPage: React.FC<OpportunityDetailProps> = ({ opportunityId, user, onNavigate }) => {
  const [opp, setOpp] = useState<Opportunity | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    apiFetch<{ opportunity: Opportunity }>(`/api/opportunities/${encodeURIComponent(opportunityId)}`)
      .then((res) => setOpp(res.opportunity))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [opportunityId, user?.id]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch(`/api/opportunities/${encodeURIComponent(opportunityId)}/apply`, {
        method: 'POST',
        body: JSON.stringify({ cover_note: coverNote }),
      });
      setMessage('Application submitted! You can track progress in Application Tracking.');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/opportunities/${encodeURIComponent(opportunityId)}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      setShowReport(false);
      setReportReason('');
      setReportDetails('');
      setMessage('Report submitted for Administrator review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  };

  if (loading) {
    return <div className="max-w-4xl mx-auto p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading opportunity...</div>;
  }
  if (!opp) {
    return <div className="max-w-4xl mx-auto p-8 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">{error || 'Opportunity not found.'}</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/opportunities')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#10243A] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Opportunity Marketplace</span>
      </button>

      {message && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">{error}</div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="text-xs font-medium text-[#0D9488] mb-1">
              {opp.opportunity_type} · {opp.remote_option} · {opp.location}
              {opp.is_demo ? ' · Demonstration Opportunity (Non-Active Sample)' : ''}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10243A]">{opp.title}</h1>
            <p className="text-base text-slate-700 mt-1">{opp.organization_name}</p>
          </div>
          {opp.match && (
            <div className="p-4 rounded-xl bg-[#F3F6FA] border border-slate-200 text-center shrink-0 min-w-[120px]">
              <div className="font-mono-num text-3xl font-bold text-[#0D9488]">{opp.match.match_score}%</div>
              <div className="text-xs font-medium text-slate-600">Smart Match</div>
            </div>
          )}
        </div>

        {/* Transparent Match Breakdown */}
        {opp.match && (
          <div className="p-5 rounded-xl bg-[#F3F6FA] border border-slate-200 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#10243A]">Why This Opportunity Matches Your Profile</h2>
            <ul className="space-y-1.5 text-sm text-slate-700">
              {opp.match.reasons.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
            {opp.match.missing_skills.length > 0 && (
              <div className="text-xs text-slate-600 pt-2 border-t border-slate-200">
                <span className="font-semibold text-[#10243A]">Skills to strengthen:</span>{' '}
                {opp.match.missing_skills.join(', ')}
              </div>
            )}
          </div>
        )}

        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Role Overview</h2>
          <p className="text-sm text-slate-700 leading-relaxed">{opp.description}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Required Skills</h3>
              <ul className="space-y-1 text-sm text-[#172B43]">
                {opp.required_skills.map((s) => (
                  <li key={s}>• {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Preferred Qualifications & Support
              </h3>
              <ul className="space-y-1 text-sm text-[#172B43]">
                {opp.preferred_qualifications.map((q) => (
                  <li key={q}>• {q}</li>
                ))}
                <li>• Minimum Experience: {opp.min_experience_years} years</li>
                {opp.compensation_info && <li>• Compensation: {opp.compensation_info}</li>}
                {opp.visa_support_note && <li>• Pathway Support: {opp.visa_support_note}</li>}
              </ul>
            </div>
          </div>
        </div>

        {/* Apply / Status Section */}
        <div className="pt-6 border-t border-slate-200">
          {!user ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-sm text-slate-600">Sign in as a Candidate to apply using your Digital Skills Passport.</p>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
              >
                Sign In to Apply
              </button>
            </div>
          ) : user.role === 'candidate' ? (
            opp.application ? (
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-[#F3F6FA] border border-slate-200">
                <div>
                  <div className="text-sm font-bold text-[#10243A]">Application Already Submitted</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Submitted on {opp.application.created_at.slice(0, 10)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusLabel status={opp.application.status} />
                  <button
                    type="button"
                    onClick={() => onNavigate('/applications')}
                    className="text-xs font-semibold text-[#0D9488] hover:text-[#10243A] cursor-pointer"
                  >
                    Track Application →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-3">
                <label className="block text-sm font-semibold text-[#10243A]">
                  Submit Application with Digital Skills Passport
                </label>
                <textarea
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Optional note highlighting your relevant practical experience or work samples..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <div className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setShowReport((v) => !v)}
                    className="text-xs font-medium text-slate-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report Listing</span>
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg cursor-pointer"
                  >
                    Submit Application
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Signed in as {user.role}. Candidate role required to apply.</span>
              <button
                type="button"
                onClick={() => setShowReport((v) => !v)}
                className="text-xs font-medium text-slate-500 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report Listing</span>
              </button>
            </div>
          )}

          {showReport && user && (
            <form onSubmit={handleReport} className="mt-4 p-4 rounded-lg border border-amber-200 bg-amber-50 space-y-3">
              <div className="text-xs font-bold text-amber-950">Flag Opportunity for Administrator Review</div>
              <input
                type="text"
                required
                placeholder="Reason (e.g., unclear work authorization terms, inaccurate compensation)"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-amber-300 rounded-lg"
              />
              <textarea
                rows={2}
                placeholder="Additional details"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-amber-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-[#10243A] rounded-lg cursor-pointer"
              >
                Submit Report
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const ApplicationsPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    apiFetch<{ applications: ApplicationRecord[] }>('/api/applications/me')
      .then((res) => setApplications(res.applications))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleWithdraw = async (id: string) => {
    await apiFetch(`/api/applications/${encodeURIComponent(id)}/withdraw`, { method: 'PATCH' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10243A]">Application Tracking</h1>
          <p className="text-sm text-slate-600">Monitor your submitted opportunities, employer feedback, and hiring stages.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/opportunities')}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg cursor-pointer"
        >
          Browse Opportunities
        </button>
      </div>

      {loading ? (
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="p-10 bg-white border border-slate-200 rounded-xl text-center text-sm text-slate-500">
          You have not applied to any opportunities yet.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F3F6FA] border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Opportunity</th>
                  <th className="py-3 px-4 font-semibold">Format & Location</th>
                  <th className="py-3 px-4 font-semibold text-right">Match</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Employer Note</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/opportunities/${app.opportunity_id}`)}
                        className="font-semibold text-[#10243A] hover:text-[#0D9488] text-left cursor-pointer"
                      >
                        {app.opportunity_title}
                      </button>
                      <div className="text-xs text-slate-500">{app.organization_name}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {app.opportunity_type} · {app.remote_option} · {app.location}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#0D9488]">{app.match_score}%</td>
                    <td className="py-3.5 px-4">
                      <StatusLabel status={app.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {app.employer_note || 'Awaiting review'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {app.status !== 'Withdrawn' && app.status !== 'Declined' && (
                        <button
                          type="button"
                          onClick={() => handleWithdraw(app.id)}
                          className="text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                        >
                          Withdraw
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
