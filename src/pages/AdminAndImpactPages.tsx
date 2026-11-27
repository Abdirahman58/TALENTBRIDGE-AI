import { BarChart3, Lock, ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch, openProtectedFile } from '../lib/api.ts';
import type { AuthUser, CandidateBundle, ImpactAnalyticsResponse, VerificationStatus } from '../types.ts';

const VERIFICATION_OPTIONS: VerificationStatus[] = [
  'Pending review',
  'Evidence submitted',
  'Assessed',
  'Verified by authorized reviewer',
  'Verification unsuccessful',
];

export const AdminDashboardPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [data, setData] = useState<{
    users: Array<{ id: string; email: string; full_name: string; role: string; is_demo: number; status: string }>;
    passports: Array<{
      user_id: string;
      full_name: string;
      headline: string;
      target_country: string;
      passport_verification_status: VerificationStatus;
      passport_reviewer_note: string;
      is_demo: number;
    }>;
    evidence: Array<{
      id: string;
      candidate_name: string;
      title: string;
      evidence_type: string;
      file_name: string;
      verification_status: VerificationStatus;
      reviewer_note: string;
    }>;
    assessments: Array<{
      id: string;
      candidate_name: string;
      module_title: string;
      total_score: number;
      status: VerificationStatus;
      reviewer_feedback: string;
    }>;
    reports: Array<{
      id: string;
      opportunity_title: string;
      organization_name: string;
      opportunity_status: string;
      reporter_name: string;
      reason: string;
      details: string;
      status: string;
      admin_note: string;
    }>;
    logs: Array<{
      id: string;
      target_type: string;
      candidate_name: string;
      reviewer_name: string;
      previous_status: string;
      new_status: string;
      note: string;
      created_at: string;
    }>;
  } | null>(null);
  const [tab, setTab] = useState<'passports' | 'evidence' | 'assessments' | 'reports' | 'users'>('passports');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch<typeof data>('/api/admin/overview').then(setData);
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3500);
  };

  const updateVerification = async (
    targetType: 'passport' | 'evidence' | 'assessment',
    targetId: string,
    newStatus: VerificationStatus,
    fallbackNote: string
  ) => {
    await apiFetch('/api/admin/verifications', {
      method: 'PATCH',
      body: JSON.stringify({
        target_type: targetType,
        target_id: targetId,
        new_status: newStatus,
        note: notes[`${targetType}_${targetId}`] ?? fallbackNote,
      }),
    });
    flash(`Updated ${targetType} status to "${newStatus}".`);
    load();
  };

  const toggleUserStatus = async (userId: string, nextStatus: 'active' | 'suspended') => {
    await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    flash(`Account updated to ${nextStatus}.`);
    load();
  };

  const updateReport = async (
    reportId: string,
    status: string,
    adminNote: string,
    opportunityStatus?: string
  ) => {
    await apiFetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, admin_note: adminNote, opportunity_status: opportunityStatus }),
    });
    flash('Moderation report updated.');
    load();
  };

  if (!data) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading administrator workspace...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10243A]">Administrator Verification & Governance Hub</h1>
          <p className="text-sm text-slate-600">
            Review submitted credentials, audit skills assessments, moderate reported opportunities, and manage accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/impact')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#10243A] rounded-lg cursor-pointer whitespace-nowrap"
        >
          View Impact Analytics
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>
      )}

      <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-slate-200 rounded-lg">
        {(
          [
            ['passports', `Passports (${data.passports.length})`],
            ['evidence', `Evidence (${data.evidence.length})`],
            ['assessments', `Assessments (${data.assessments.length})`],
            ['reports', `Reports (${data.reports.length})`],
            ['users', `Users (${data.users.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              tab === key ? 'bg-[#10243A] text-white' : 'text-slate-600 hover:text-[#10243A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'passports' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Candidate Digital Passports Review</h2>
          <div className="space-y-4">
            {data.passports.map((p) => (
              <div key={p.user_id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/passport/${p.user_id}`)}
                      className="text-sm font-bold text-[#10243A] hover:text-[#0D9488] cursor-pointer"
                    >
                      {p.full_name}
                    </button>
                    <div className="text-xs text-slate-600">
                      {p.headline} · Target: {p.target_country} {p.is_demo ? '· Demo' : ''}
                    </div>
                  </div>
                  <StatusLabel status={p.passport_verification_status} />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    defaultValue={p.passport_reviewer_note}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [`passport_${p.user_id}`]: e.target.value }))}
                    placeholder="Authorized reviewer note..."
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <select
                    value={p.passport_verification_status}
                    onChange={(e) =>
                      updateVerification('passport', p.user_id, e.target.value as VerificationStatus, p.passport_reviewer_note)
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                  >
                    {VERIFICATION_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'evidence' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Submitted Credentials & Work Evidence</h2>
          <div className="space-y-4">
            {data.evidence.map((ev) => (
              <div key={ev.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#10243A]">{ev.title}</div>
                    <div className="text-xs text-slate-600">
                      Candidate: {ev.candidate_name} · {ev.evidence_type} · {ev.file_name}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProtectedFile(ev.id, ev.file_name)}
                      className="px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md cursor-pointer"
                    >
                      Inspect File
                    </button>
                    <StatusLabel status={ev.verification_status} />
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    defaultValue={ev.reviewer_note}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [`evidence_${ev.id}`]: e.target.value }))}
                    placeholder="Reviewer verification note..."
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <select
                    value={ev.verification_status}
                    onChange={(e) =>
                      updateVerification('evidence', ev.id, e.target.value as VerificationStatus, ev.reviewer_note)
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                  >
                    {VERIFICATION_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assessments' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Skills Assessment Records</h2>
          <div className="space-y-4">
            {data.assessments.map((a) => (
              <div key={a.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#10243A]">
                      {a.candidate_name} — {a.module_title}
                    </div>
                    <div className="text-xs font-mono-num text-slate-600">Composite Score: {a.total_score}%</div>
                  </div>
                  <StatusLabel status={a.status} />
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    defaultValue={a.reviewer_feedback}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [`assessment_${a.id}`]: e.target.value }))}
                    placeholder="Reviewer endorsement feedback..."
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                  <select
                    value={a.status}
                    onChange={(e) =>
                      updateVerification('assessment', a.id, e.target.value as VerificationStatus, a.reviewer_feedback)
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                  >
                    {VERIFICATION_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Reported Opportunities</h2>
          {data.reports.map((r) => (
            <div key={r.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#10243A]">{r.opportunity_title}</div>
                  <div className="text-xs text-slate-600">
                    Reported by {r.reporter_name} · Reason: {r.reason}
                  </div>
                </div>
                <StatusLabel status={r.status} />
              </div>
              <p className="text-xs text-slate-700">{r.details}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => updateReport(r.id, 'Resolved', 'Verified terms with employer.', 'active')}
                  className="px-3 py-1 text-xs font-semibold text-white bg-[#0D9488] rounded-md cursor-pointer"
                >
                  Mark Resolved & Keep Active
                </button>
                <button
                  type="button"
                  onClick={() => updateReport(r.id, 'Resolved', 'Listing flagged pending clarification.', 'flagged')}
                  className="px-3 py-1 text-xs font-semibold text-white bg-rose-700 rounded-md cursor-pointer"
                >
                  Flag Opportunity
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F3F6FA] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#10243A]">{u.full_name}</div>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 px-4 capitalize text-xs font-medium">{u.role}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{u.is_demo ? 'Demonstration' : 'Platform User'}</td>
                  <td className="py-3 px-4">
                    <StatusLabel status={u.status} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                        className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Restore'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent Audit Log */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-bold text-[#10243A] mb-3">Recent Verification Audit Log</h2>
        <div className="space-y-2 text-xs">
          {data.logs.map((l) => (
            <div key={l.id} className="p-2.5 rounded bg-[#F3F6FA] border border-slate-200 flex flex-wrap justify-between gap-2">
              <span>
                <span className="font-semibold">{l.reviewer_name}</span> updated {l.target_type} for{' '}
                <span className="font-semibold">{l.candidate_name}</span>: {l.previous_status} →{' '}
                <span className="text-[#0D9488] font-semibold">{l.new_status}</span>
                {l.note ? ` — "${l.note}"` : ''}
              </span>
              <span className="font-mono-num text-slate-500">{l.created_at.slice(0, 10)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ImpactAnalyticsPage: React.FC = () => {
  const [impact, setImpact] = useState<ImpactAnalyticsResponse | null>(null);

  useEffect(() => {
    apiFetch<ImpactAnalyticsResponse>('/api/impact/analytics').then(setImpact);
  }, []);

  if (!impact) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading social impact metrics...</div>
      </div>
    );
  }

  const metricCards = [
    { key: 'registered_candidates', label: 'Registered Candidates' },
    { key: 'assessments_completed', label: 'Skills Assessments Completed' },
    { key: 'passports_generated', label: 'Digital Passports Generated' },
    { key: 'credentials_reviewed', label: 'Credentials Reviewed' },
    { key: 'opportunities_published', label: 'Opportunities Published' },
    { key: 'applications_submitted', label: 'Applications Submitted' },
    { key: 'mentorship_connections', label: 'Mentorship Connections' },
    { key: 'employment_placements', label: 'Employment Placements (Offers)' },
    { key: 'training_pathways_completed', label: 'Training & Assessment Pathways Passed' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488] uppercase tracking-wider mb-1">
          <BarChart3 className="w-4 h-4" />
          <span>Measurable Inclusion Telemetry</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10243A]">Social Impact Analytics</h1>
        <p className="text-sm text-slate-600 mt-1">
          Every metric below is computed directly from the database and explicitly separates real newly created platform records from seeded demonstration records.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metricCards.map((m) => {
          const val = impact.metrics[m.key] || { real: 0, demo: 0, total: 0 };
          return (
            <div key={m.key} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">{m.label}</div>
              <div className="mt-1 font-mono-num text-3xl font-bold text-[#10243A]">{val.total}</div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[#0D9488] font-semibold font-mono-num">{val.real} Real Records</span>
                <span className="text-slate-500 font-mono-num">{val.demo} Demonstration</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#10243A] mb-4">Skill Competencies by Sector</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impact.charts.skillCategories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#10243A] mb-4">Opportunities by Pathway Type</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={impact.charts.opportunityTypes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#10243A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsPrivacyPage: React.FC<{ user: AuthUser }> = ({ user }) => {
  const [consentDiscovery, setConsentDiscovery] = useState(true);
  const [consentEvidence, setConsentEvidence] = useState(true);
  const [consentContact, setConsentContact] = useState(false);
  const [consentMentor, setConsentMentor] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user.role === 'candidate') {
      apiFetch<CandidateBundle>('/api/candidate/me').then((b) => {
        setConsentDiscovery(b.profile.consent_employer_discovery === 1);
        setConsentEvidence(b.profile.consent_share_evidence === 1);
        setConsentContact(b.profile.consent_share_contact === 1);
        setConsentMentor(b.profile.consent_mentor_discovery === 1);
      });
    }
  }, [user.id, user.role]);

  const handleSaveConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    await apiFetch('/api/candidate/consent', {
      method: 'PATCH',
      body: JSON.stringify({
        consent_employer_discovery: consentDiscovery,
        consent_share_evidence: consentEvidence,
        consent_share_contact: consentContact,
        consent_mentor_discovery: consentMentor,
      }),
    });
    setMsg('Privacy and employer visibility preferences updated.');
    setTimeout(() => setMsg(''), 3500);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await apiFetch('/api/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Password updated securely.');
      setTimeout(() => setMsg(''), 3500);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to update password.');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#10243A]">User Settings & Privacy Controls</h1>
        <p className="text-sm text-slate-600">
          Manage your account security and control exactly what employers and mentors can view.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>
      )}
      {err && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">{err}</div>
      )}

      {user.role === 'candidate' && (
        <form onSubmit={handleSaveConsent} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#10243A]">
            <ShieldCheck className="w-5 h-5 text-[#0D9488]" />
            <h2 className="font-display text-lg font-bold">Candidate Consent & Data Visibility</h2>
          </div>

          <div className="space-y-3 text-sm">
            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-[#F3F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={consentDiscovery}
                onChange={(e) => setConsentDiscovery(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-[#10243A]">Allow Verified Employer Discovery</div>
                <div className="text-xs text-slate-600">
                  Let registered employers discover your skills summary and headline in Candidate Discovery.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-[#F3F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={consentEvidence}
                onChange={(e) => setConsentEvidence(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-[#10243A]">Share Assessment Scores & Work Evidence</div>
                <div className="text-xs text-slate-600">
                  Allow employers viewing your passport or application to inspect uploaded work samples and assessment scores.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-[#F3F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={consentContact}
                onChange={(e) => setConsentContact(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-[#10243A]">Reveal Email Contact to Employers</div>
                <div className="text-xs text-slate-600">
                  Keep disabled to require employers to reach out only through application review until you choose to reveal email.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 bg-[#F3F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={consentMentor}
                onChange={(e) => setConsentMentor(e.target.checked)}
                className="mt-1"
              />
              <div>
                <div className="font-semibold text-[#10243A]">Share Profile with Requested Mentors</div>
                <div className="text-xs text-slate-600">
                  Allows mentors you request to review your career goals and skills context.
                </div>
              </div>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
            >
              Save Privacy Controls
            </button>
          </div>
        </form>
      )}

      <form onSubmit={handlePasswordChange} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#10243A]">
          <Lock className="w-5 h-5 text-[#0D9488]" />
          <h2 className="font-display text-lg font-bold">Account Security</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">New Password (8+ chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#10243A] rounded-lg cursor-pointer"
          >
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};
