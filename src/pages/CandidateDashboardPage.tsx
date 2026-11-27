import { ArrowRight, Briefcase, ClipboardCheck, FileBadge, Scale, Sparkles, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import type { ApplicationRecord, CandidateBundle, Opportunity } from '../types.ts';

interface CandidateDashboardProps {
  onNavigate: (path: string) => void;
}

export const CandidateDashboardPage: React.FC<CandidateDashboardProps> = ({ onNavigate }) => {
  const [bundle, setBundle] = useState<CandidateBundle | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<CandidateBundle>('/api/candidate/me'),
      apiFetch<{ opportunities: Opportunity[] }>('/api/opportunities'),
      apiFetch<{ applications: ApplicationRecord[] }>('/api/applications/me'),
    ])
      .then(([b, o, a]) => {
        setBundle(b);
        setOpportunities(o.opportunities.slice(0, 3));
        setApplications(a.applications);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !bundle) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-1">
            <h1 className="font-display text-2xl font-bold text-[#10243A]">{bundle.user.full_name}</h1>
            <StatusLabel status={bundle.profile.passport_verification_status} />
          </div>
          <p className="text-sm text-slate-600">
            {bundle.profile.headline || 'Complete your professional headline'} · {bundle.profile.current_location || 'Location unset'} · Target: {bundle.profile.target_country}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/passport')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <FileBadge className="w-4 h-4" />
            <span>Digital Skills Passport</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/assessments')}
            className="px-4 py-2 text-sm font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Take Assessment</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Documented Skills</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">{bundle.skills.length}</div>
          <div className="mt-1 text-xs text-slate-500">
            {bundle.skills.filter((s) => s.verified_by_assessment === 1).length} assessed
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Skills Assessments</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">{bundle.assessments.length}</div>
          <div className="mt-1 text-xs text-slate-500">
            {bundle.assessments[0] ? `Latest: ${bundle.assessments[0].total_score}%` : 'Start first module'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Evidence Uploads</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">{bundle.evidence.length}</div>
          <div className="mt-1 text-xs text-slate-500">Supporting work & references</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Active Applications</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">{applications.length}</div>
          <div className="mt-1 text-xs text-slate-500">Track status in pipeline</div>
        </div>
      </div>

      {/* Quick Action Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('/ai-assistant')}
          className="text-left bg-white border border-slate-200 hover:border-[#0D9488] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <Sparkles className="w-5 h-5 text-[#0D9488] mb-3" />
          <div className="font-display font-bold text-[#10243A] mb-1">AI Career Assistant</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Analyze skill gaps, refine your CV bullets, and generate a 90-day transition plan for {bundle.profile.target_country}.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/readiness')}
          className="text-left bg-white border border-slate-200 hover:border-[#0D9488] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <Scale className="w-5 h-5 text-[#0D9488] mb-3" />
          <div className="font-display font-bold text-[#10243A] mb-1">Legal & Financial Readiness</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Review work permit steps, lost-document recognition guidance, and basic IBAN/banking onboarding.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/mentorship')}
          className="text-left bg-white border border-slate-200 hover:border-[#0D9488] rounded-xl p-5 transition-colors cursor-pointer"
        >
          <Users className="w-5 h-5 text-[#0D9488] mb-3" />
          <div className="font-display font-bold text-[#10243A] mb-1">Mentorship Marketplace</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Connect with experienced industry mentors for mock interviews and host-country career navigation.
          </p>
        </button>
      </div>

      {/* Top Matched Opportunities & Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#10243A]">Top Matched Opportunities</h2>
            <button
              type="button"
              onClick={() => onNavigate('/opportunities')}
              className="text-xs font-semibold text-[#0D9488] hover:text-[#10243A] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {opportunities.map((opp) => (
              <div key={opp.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/opportunities/${opp.id}`)}
                    className="text-left font-semibold text-[#10243A] hover:text-[#0D9488] text-sm cursor-pointer"
                  >
                    {opp.title}
                  </button>
                  <div className="text-xs text-slate-500 mt-1">
                    {opp.organization_name} · {opp.opportunity_type} · {opp.location}
                  </div>
                  {opp.match?.reasons?.[0] && (
                    <p className="text-xs text-slate-600 mt-1.5">{opp.match.reasons[0]}</p>
                  )}
                </div>
                {opp.match && (
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-lg font-bold text-[#0D9488]">{opp.match.match_score}%</div>
                    <div className="text-[11px] text-slate-500">Match</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#10243A]">Application Tracker</h2>
            <button
              type="button"
              onClick={() => onNavigate('/applications')}
              className="text-xs font-semibold text-[#0D9488] hover:text-[#10243A] cursor-pointer"
            >
              Manage
            </button>
          </div>
          {applications.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p>No applications submitted yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('/opportunities')}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
              >
                Explore Opportunities
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 4).map((app) => (
                <div key={app.id} className="p-3.5 rounded-lg border border-slate-200 bg-[#F3F6FA]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-[#10243A] truncate">{app.opportunity_title}</div>
                    <StatusLabel status={app.status} />
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {app.organization_name} · Match {app.match_score}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
