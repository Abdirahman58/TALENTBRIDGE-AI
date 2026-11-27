import { AlertTriangle, CheckCircle2, ClipboardCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import type { AssessmentAttempt, AssessmentModule } from '../types.ts';

export const SkillsAssessmentPage: React.FC = () => {
  const [modules, setModules] = useState<AssessmentModule[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [activeModule, setActiveModule] = useState<AssessmentModule | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [practicalResponse, setPracticalResponse] = useState('');
  const [experienceResponse, setExperienceResponse] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadAll = async () => {
    try {
      const [mRes, aRes] = await Promise.all([
        apiFetch<{ modules: AssessmentModule[] }>('/api/assessments/modules'),
        apiFetch<{ attempts: AssessmentAttempt[] }>('/api/assessments/attempts'),
      ]);
      setModules(mRes.modules);
      setAttempts(aRes.attempts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assessments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const startAssessment = (mod: AssessmentModule) => {
    setActiveModule(mod);
    setAnswers(new Array(mod.questions.length).fill(-1));
    setPracticalResponse('');
    setExperienceResponse('');
    setPortfolioLink('');
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModule) return;
    if (answers.some((a) => a < 0)) {
      setError('Please answer every technical knowledge question before submitting.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await apiFetch<{ attempt: AssessmentAttempt }>('/api/assessments/submit', {
        method: 'POST',
        body: JSON.stringify({
          module_id: activeModule.id,
          mcq_answers: answers,
          practical_response: practicalResponse,
          experience_response: experienceResponse,
          portfolio_link: portfolioLink,
        }),
      });
      setAttempts((prev) => [res.attempt, ...prev]);
      setActiveModule(null);
      setSuccessMsg(`Assessment submitted! Composite score: ${res.attempt.total_score}% (${res.attempt.status}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading assessments...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#10243A]">Practical Skills Assessment</h1>
        <p className="text-sm text-slate-600">
          Demonstrate technical knowledge, practical fault-solving, and field experience across key sectors.
        </p>
      </div>

      {/* Mandatory Licensing Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950 leading-relaxed">
          <span className="font-semibold">Licensing & Regulatory Disclaimer:</span> TalentBridge AI skills assessments provide structured evidence of practical competency for skills-first hiring. They are <span className="font-semibold">not</span> substitutes for legally required professional licensing, state trade exams, or clinical registration.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">{error}</div>
      )}

      {activeModule ? (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-[#0D9488]">{activeModule.category}</div>
              <h2 className="font-display text-xl font-bold text-[#10243A]">{activeModule.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule(null)}
              className="text-xs font-semibold text-slate-600 hover:text-[#10243A] cursor-pointer"
            >
              Cancel & Return
            </button>
          </div>

          {/* Part 1: Technical Knowledge Questions */}
          <div className="space-y-5">
            <h3 className="text-sm font-bold text-[#10243A]">Part 1: Technical Knowledge Questions</h3>
            {activeModule.questions.map((q, qIndex) => (
              <div key={q.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-2.5">
                <p className="text-sm font-semibold text-[#10243A]">
                  {qIndex + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, oIndex) => (
                    <label
                      key={oIndex}
                      className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-sm cursor-pointer transition-colors ${
                        answers[qIndex] === oIndex
                          ? 'bg-white border-[#0D9488] text-[#10243A]'
                          : 'bg-white/70 border-slate-200 text-slate-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={answers[qIndex] === oIndex}
                        onChange={() =>
                          setAnswers((prev) => {
                            const copy = [...prev];
                            copy[qIndex] = oIndex;
                            return copy;
                          })
                        }
                        className="mt-1"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Part 2: Practical Competency Scenario */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#10243A]">Part 2: Practical Competency Scenario</h3>
            <p className="text-xs text-slate-600 bg-[#F3F6FA] p-3 rounded-lg border border-slate-200">
              {activeModule.practical_prompt}
            </p>
            <textarea
              required
              minLength={30}
              rows={4}
              value={practicalResponse}
              onChange={(e) => setPracticalResponse(e.target.value)}
              placeholder="Detail your step-by-step technical approach, safety checks, and verification method..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {/* Part 3: Experience & Portfolio Evidence */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#10243A] mb-1">Part 3: Applied Field Experience</h3>
              <textarea
                required
                minLength={20}
                rows={3}
                value={experienceResponse}
                onChange={(e) => setExperienceResponse(e.target.value)}
                placeholder="Summarize real projects or workplaces where you applied these skills..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#10243A] mb-1">Optional Portfolio / Work Sample URL</h3>
              <input
                type="url"
                value={portfolioLink}
                onChange={(e) => setPortfolioLink(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <p className="text-xs text-slate-500 mt-2">
                Passing benchmark: <span className="font-mono-num">{activeModule.passing_score}%</span>. Authorized reviewers may add endorsement feedback after submission.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] disabled:opacity-50 rounded-lg cursor-pointer"
            >
              {submitting ? 'Scoring & Saving...' : 'Submit Practical Assessment'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Available Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {modules.map((mod) => (
              <div key={mod.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold text-[#0D9488] mb-1">{mod.category}</div>
                  <h2 className="font-display text-lg font-bold text-[#10243A] mb-2">{mod.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-4">{mod.description}</p>
                  <div className="text-xs text-slate-500 font-mono-num">
                    {mod.questions.length} technical questions + practical scenario · ~{mod.duration_minutes} min · Pass {mod.passing_score}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startAssessment(mod)}
                  className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>Start Assessment</span>
                </button>
              </div>
            ))}
          </div>

          {/* Assessment History */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#10243A] mb-4">Assessment History & Reviewer Feedback</h2>
            {attempts.length === 0 ? (
              <p className="text-sm text-slate-500">You have not completed any skills assessments yet.</p>
            ) : (
              <div className="space-y-4">
                {attempts.map((att) => (
                  <div key={att.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#10243A]">{att.module_title}</div>
                        <div className="text-xs text-slate-500">
                          {att.module_category} · Submitted {att.created_at.slice(0, 10)} {att.is_demo ? '· Demonstration Record' : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-num text-base font-bold text-[#10243A]">{att.total_score}%</span>
                        <StatusLabel status={att.status} />
                      </div>
                    </div>
                    <div className="text-xs text-slate-700">
                      <span className="font-semibold">Practical Response:</span> {att.practical_response}
                    </div>
                    {att.reviewer_feedback && (
                      <div className="text-xs text-[#0D9488] font-medium">
                        Reviewer Feedback: {att.reviewer_feedback}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
