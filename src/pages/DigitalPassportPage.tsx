import { Download, FileBadge, ShieldAlert } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import { downloadDigitalSkillsPassportPdf } from '../lib/pdfPassport.ts';
import type { CandidateBundle } from '../types.ts';

interface DigitalPassportPageProps {
  candidateId?: string;
}

export const DigitalPassportPage: React.FC<DigitalPassportPageProps> = ({ candidateId }) => {
  const [bundle, setBundle] = useState<CandidateBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exportSuccess, setExportSuccess] = useState('');

  useEffect(() => {
    const endpoint = candidateId ? `/api/candidates/${encodeURIComponent(candidateId)}/passport` : '/api/candidate/me';
    apiFetch<CandidateBundle>(endpoint)
      .then(setBundle)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [candidateId]);

  const handleDownloadPdf = async () => {
    if (!bundle) return;
    if (!candidateId) {
      try {
        const updated = await apiFetch<CandidateBundle>('/api/candidate/passport/generate', { method: 'POST' });
        setBundle(updated);
        downloadDigitalSkillsPassportPdf(updated);
      } catch {
        downloadDigitalSkillsPassportPdf(bundle);
      }
    } else {
      downloadDigitalSkillsPassportPdf(bundle);
    }
    setExportSuccess('Digital Skills Passport PDF downloaded.');
    setTimeout(() => setExportSuccess(''), 3500);
  };

  if (loading) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading Digital Skills Passport...</div>;
  }

  if (error || !bundle) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800">
        {error || 'Passport unavailable.'}
      </div>
    );
  }

  const initials = bundle.user.full_name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10243A]">Digital Skills Passport</h1>
          <p className="text-sm text-slate-600">
            Portable, evidence-backed summary of technical skills, assessments, and verification status.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadPdf}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Download PDF Passport</span>
        </button>
      </div>

      {exportSuccess && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{exportSuccess}</div>
      )}

      {/* Official Non-Equivalence Notice */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 leading-relaxed">
          <span className="font-semibold">Verification Transparency Notice:</span> Uploaded certificates are never automatically treated as officially recognized credentials. Platform assessments verify practical readiness and do not replace statutory licensing or government credential recognition.
        </div>
      </div>

      {/* Passport Document Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-[#10243A] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
              {bundle.user.avatar_url ? (
                <img
                  src={bundle.user.avatar_url}
                  alt={bundle.user.full_name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display font-bold text-lg text-white">{initials}</span>
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-1">
                <FileBadge className="w-3.5 h-3.5 text-[#0D9488]" />
                <span className="font-mono-num">TB-{bundle.user.id.slice(-8).toUpperCase()}</span>
                <span>·</span>
                <span>{bundle.user.is_demo ? 'Demonstration Record' : 'Verified Platform Record'}</span>
              </div>
              <h2 className="font-display text-2xl font-bold">{bundle.user.full_name}</h2>
              <p className="text-sm text-slate-300 mt-0.5">{bundle.profile.headline}</p>
            </div>
          </div>

          <div className="sm:text-right space-y-2">
            <div>
              <StatusLabel status={bundle.profile.passport_verification_status} />
            </div>
            <div className="text-xs text-slate-300">
              {bundle.profile.current_location} → Target: {bundle.profile.target_country}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Profile & Authorization Context */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-slate-200">
            <div className="md:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Professional Summary</h3>
              <p className="text-sm text-[#172B43] leading-relaxed">{bundle.profile.bio || 'No summary provided.'}</p>
              {bundle.profile.passport_reviewer_note && (
                <p className="mt-3 text-xs text-[#0D9488] font-medium">
                  Reviewer Note: {bundle.profile.passport_reviewer_note}
                </p>
              )}
            </div>
            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-slate-500 block">Experience</span>
                <span className="font-mono-num font-semibold text-[#10243A]">{bundle.profile.years_experience} years</span>
              </div>
              <div>
                <span className="text-slate-500 block">Languages</span>
                <span className="font-medium text-[#10243A]">{bundle.profile.languages.join(', ') || 'Not listed'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Career Interests</span>
                <span className="font-medium text-[#10243A]">{bundle.profile.career_interests.join(', ') || 'Not listed'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Work Authorization Note</span>
                <span className="font-medium text-[#10243A]">{bundle.profile.work_authorization_status}</span>
              </div>
            </div>
          </div>

          {/* Technical Competencies */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Technical & Professional Competencies
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3F6FA] text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Competency</th>
                    <th className="py-2.5 px-4 font-semibold">Domain</th>
                    <th className="py-2.5 px-4 font-semibold">Proficiency</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Years</th>
                    <th className="py-2.5 px-4 font-semibold">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bundle.skills.map((sk) => (
                    <tr key={sk.id}>
                      <td className="py-2.5 px-4 font-medium text-[#10243A]">{sk.skill_name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{sk.category}</td>
                      <td className="py-2.5 px-4 text-slate-600">{sk.proficiency}</td>
                      <td className="py-2.5 px-4 text-right font-mono-num">{sk.years_used}</td>
                      <td className="py-2.5 px-4 text-xs font-medium text-[#0D9488]">
                        {sk.verified_by_assessment ? 'Platform Assessed' : 'Self-Reported'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assessments */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Skills Assessments & Practical Evaluations
            </h3>
            {bundle.assessments.length === 0 ? (
              <p className="text-sm text-slate-500">No skills assessments recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {bundle.assessments.map((att) => (
                  <div key={att.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-semibold text-sm text-[#10243A]">{att.module_title}</div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-sm font-bold text-[#10243A]">Score: {att.total_score}%</span>
                        <StatusLabel status={att.status} />
                      </div>
                    </div>
                    {att.reviewer_feedback && (
                      <p className="text-xs text-slate-600 mt-2">{att.reviewer_feedback}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Experience & Education */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Work Experience</h3>
              <div className="space-y-3">
                {bundle.experience.map((exp) => (
                  <div key={exp.id} className="p-4 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-[#10243A]">{exp.role_title}</span>
                      <StatusLabel status={exp.verification_status} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {exp.organization} · {exp.country} · {exp.start_date} – {exp.end_date}
                    </div>
                    <p className="text-xs text-slate-600 mt-2">{exp.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Education & Evidence</h3>
              <div className="space-y-3">
                {bundle.education.map((edu) => (
                  <div key={edu.id} className="p-4 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-[#10243A]">{edu.degree}</span>
                      <StatusLabel status={edu.verification_status} />
                    </div>
                    <div className="text-xs text-slate-600">{edu.field_of_study}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {edu.institution} · {edu.country} ({edu.start_year}–{edu.end_year})
                    </div>
                    {edu.document_missing === 1 && (
                      <div className="text-xs text-amber-800 mt-1">Original certificate unavailable (displaced)</div>
                    )}
                  </div>
                ))}
                {bundle.evidence.map((ev) => (
                  <div key={ev.id} className="p-4 rounded-lg border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-bold text-[#10243A]">{ev.title}</span>
                      <StatusLabel status={ev.verification_status} />
                    </div>
                    <div className="text-xs text-slate-500">{ev.evidence_type} · {ev.file_name}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
