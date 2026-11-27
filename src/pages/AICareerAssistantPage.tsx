import { Info, Send, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type { CareerPlanResponse } from '../types.ts';

export const AICareerAssistantPage: React.FC = () => {
  const [focusGoal, setFocusGoal] = useState('');
  const [plan, setPlan] = useState<CareerPlanResponse | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState('');

  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; mode?: string }>>([
    {
      role: 'assistant',
      text: 'Ask me about translating your international experience, preparing for local interviews, prioritizing missing skills, or adapting your CV for your target country.',
    },
  ]);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanLoading(true);
    setError('');
    try {
      const res = await apiFetch<CareerPlanResponse>('/api/ai/career-plan', {
        method: 'POST',
        body: JSON.stringify({ focusGoal }),
      });
      setPlan(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate career plan.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleLoadDemoPlan = async () => {
    setPlanLoading(true);
    setError('');
    try {
      const res = await apiFetch<CareerPlanResponse>('/api/ai/career-plan/demo', {
        method: 'POST',
        body: JSON.stringify({ focusGoal }),
      });
      setPlan(res);
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    const nextHistory = [...messages, { role: 'user' as const, text: userMsg }];
    setMessages(nextHistory);
    setChatInput('');
    setChatLoading(true);
    try {
      const res = await apiFetch<{ mode: string; reply: string }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: userMsg, history: nextHistory }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, mode: res.mode }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Error contacting AI Career Assistant.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#10243A]">AI Career Assistant</h1>
        <p className="text-sm text-slate-600">
          Personalized career pathway analysis, skill gap identification, CV refinement, and interview coaching grounded in your profile.
        </p>
      </div>

      {/* Explicit Advisory vs Official Assessment Distinction */}
      <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-800 shrink-0 mt-0.5" />
        <p className="text-xs text-sky-950 leading-relaxed">
          <span className="font-semibold">AI Advisory Distinction:</span> Outputs generated in this module are AI-powered career coaching suggestions. They are strictly distinct from official TalentBridge practical assessments, authorized reviewer verifications, and legal licensing decisions.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={handleLoadDemoPlan}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Load Offline Demonstration Mode
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Career Plan Generator */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleGeneratePlan} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#0D9488] text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Personalized Development Plan</span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Analyze Profile & Build 90-Day Career Roadmap
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Optional Career Goal or Target Role Focus
              </label>
              <input
                type="text"
                value={focusGoal}
                onChange={(e) => setFocusGoal(e.target.value)}
                placeholder="e.g., Transition into commercial solar installation or remote full-stack engineering"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={planLoading}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] disabled:opacity-50 rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{planLoading ? 'Analyzing Profile & Generating...' : 'Generate Personalized Career Plan'}</span>
            </button>
          </form>

          {plan && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="p-3 rounded-lg bg-[#F3F6FA] border border-slate-200 text-xs text-slate-600">
                <span className="font-semibold text-[#10243A]">
                  {plan.mode === 'live_gemini' ? 'Live Gemini Career Analysis' : 'Demonstration Guidance Mode'}:
                </span>{' '}
                {plan.disclaimer}
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#10243A] mb-3">Suggested Career Paths</h3>
                <div className="space-y-3">
                  {plan.suggested_career_paths.map((p, idx) => (
                    <div key={idx} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA]">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-sm text-[#10243A]">{p.title}</span>
                        <span className="text-xs font-medium text-[#0D9488]">{p.readiness_level}</span>
                      </div>
                      <p className="text-xs text-slate-600">{p.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <h3 className="font-display text-base font-bold text-[#10243A] mb-2">Identified Skill Gaps</h3>
                  <ul className="space-y-2.5">
                    {plan.missing_skills.map((m, idx) => (
                      <li key={idx} className="p-3 rounded-lg border border-slate-200 text-xs">
                        <div className="font-semibold text-[#10243A]">
                          {m.skill} · <span className="text-[#0D9488]">{m.priority} Priority</span>
                        </div>
                        <p className="text-slate-600 mt-1">{m.why_it_matters}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-[#10243A] mb-2">Recommended Training</h3>
                  <ul className="space-y-2.5">
                    {plan.training_recommendations.map((t, idx) => (
                      <li key={idx} className="p-3 rounded-lg border border-slate-200 text-xs">
                        <div className="font-semibold text-[#10243A]">{t.pathway}</div>
                        <div className="text-slate-500 mt-1">
                          {t.provider_type} · {t.estimated_duration}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#10243A] mb-2">CV Improvement Suggestions</h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                  {plan.cv_improvements.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#10243A] mb-2">Interview Preparation Prompts</h3>
                <div className="space-y-2.5">
                  {plan.interview_questions.map((iq, idx) => (
                    <div key={idx} className="p-3 rounded-lg border border-slate-200 text-xs">
                      <div className="font-semibold text-[#10243A]">{iq.question}</div>
                      <div className="text-slate-600 mt-1">Coaching Tip: {iq.coaching_tip}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-[#10243A] mb-3">90-Day Development Plan</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {plan.development_plan_90_days.map((phase, idx) => (
                    <div key={idx} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA]">
                      <div className="text-xs font-bold text-[#0D9488] mb-1">{phase.phase}</div>
                      <div className="text-sm font-semibold text-[#10243A] mb-2">{phase.focus}</div>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                        {phase.action_items.map((item, j) => (
                          <li key={j}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Career Coach Chat */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col h-[620px]">
          <div className="p-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-[#10243A]">Career Coaching Q&A</h2>
            <p className="text-xs text-slate-500">Ask specific CV, interview, or skill-translation questions</p>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-lg text-sm whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#10243A] text-white ml-8'
                    : 'bg-[#F3F6FA] border border-slate-200 text-[#172B43] mr-6'
                }`}
              >
                {m.text}
              </div>
            ))}
            {chatLoading && (
              <div className="p-3 rounded-lg bg-[#F3F6FA] text-xs text-slate-500 mr-8">Thinking...</div>
            )}
          </div>

          <form onSubmit={handleSendChat} className="p-3 border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about CV bullets, interview prep, or skill gaps..."
              className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              aria-label="Send message"
              className="px-4 py-2 bg-[#0D9488] hover:bg-[#0b7e73] disabled:opacity-50 text-white rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
