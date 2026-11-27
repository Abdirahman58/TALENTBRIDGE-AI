import { AlertTriangle, Building, CheckSquare, ExternalLink, Landmark, Save, Square } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type { AuthUser, CountryReadinessGuide } from '../types.ts';

interface ReadinessPageProps {
  user: AuthUser | null;
}

export const ReadinessPage: React.FC<ReadinessPageProps> = ({ user }) => {
  const [guides, setGuides] = useState<CountryReadinessGuide[]>([]);
  const [selectedCode, setSelectedCode] = useState('DE');
  const [progress, setProgress] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  // Admin editing state
  const [editing, setEditing] = useState(false);
  const [editSummary, setEditSummary] = useState('');
  const [editCompliance, setEditCompliance] = useState('');
  const [editBanking, setEditBanking] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const loadData = async () => {
    try {
      const gRes = await apiFetch<{ guides: CountryReadinessGuide[] }>('/api/readiness/guides');
      setGuides(gRes.guides);
      if (user) {
        const pRes = await apiFetch<{ progress: Record<string, string[]> }>('/api/readiness/progress');
        setProgress(pRes.progress);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const currentGuide = guides.find((g) => g.country_code === selectedCode) || guides[0];

  const completedList = currentGuide ? progress[currentGuide.country_code] || [] : [];
  const totalChecklistItems = currentGuide
    ? currentGuide.work_auth_checklist.length + currentGuide.documentation_checklist.length
    : 0;
  const completedCount = currentGuide
    ? [...currentGuide.work_auth_checklist, ...currentGuide.documentation_checklist].filter((item) =>
        completedList.includes(item.id)
      ).length
    : 0;

  const toggleItem = async (itemId: string) => {
    if (!currentGuide) return;
    const code = currentGuide.country_code;
    const existing = progress[code] || [];
    const next = existing.includes(itemId) ? existing.filter((x) => x !== itemId) : [...existing, itemId];
    setProgress((prev) => ({ ...prev, [code]: next }));
    if (user) {
      await apiFetch(`/api/readiness/progress/${code}`, {
        method: 'PUT',
        body: JSON.stringify({ completed_items: next }),
      }).catch(() => {});
    }
  };

  const openEditor = () => {
    if (!currentGuide) return;
    setEditSummary(currentGuide.summary);
    setEditCompliance(currentGuide.employer_compliance.join('\n'));
    setEditBanking(currentGuide.banking_readiness.join('\n'));
    setEditing(true);
  };

  const saveAdminGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentGuide) return;
    await apiFetch(`/api/admin/readiness/${currentGuide.country_code}`, {
      method: 'PUT',
      body: JSON.stringify({
        summary: editSummary,
        employer_compliance: editCompliance.split('\n').map((s) => s.trim()).filter(Boolean),
        banking_readiness: editBanking.split('\n').map((s) => s.trim()).filter(Boolean),
      }),
    });
    setEditing(false);
    setSaveMsg(`Updated ${currentGuide.country_name} readiness guidance.`);
    setTimeout(() => setSaveMsg(''), 3500);
    loadData();
  };

  if (loading || !currentGuide) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">
          Loading legal & financial readiness guides...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10243A]">
            Legal, Regulatory & Financial Readiness
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Country-specific work authorization checklists, documentation steps, employer compliance guidance, and basic banking access.
          </p>
        </div>
        {user?.role === 'admin' && (
          <button
            type="button"
            onClick={openEditor}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer whitespace-nowrap"
          >
            Configure {currentGuide.country_name} Guidance
          </button>
        )}
      </div>

      {/* Mandatory Legal & Financial Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950 leading-relaxed">
          <span className="font-semibold">Informational Guidance Disclaimer:</span> TalentBridge AI provides general country-specific informational guidance only. This platform does <span className="font-semibold">not</span> provide legal advice, immigration decisions, credential equivalency rulings, or regulated financial services. Always confirm official rules with national authorities or accredited legal aid organizations.
        </p>
      </div>

      {saveMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{saveMsg}</div>
      )}

      {/* Country Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl">
        {guides.map((g) => (
          <button
            key={g.country_code}
            type="button"
            onClick={() => {
              setSelectedCode(g.country_code);
              setEditing(false);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              selectedCode === g.country_code
                ? 'bg-[#10243A] text-white'
                : 'text-slate-600 hover:bg-[#F3F6FA] hover:text-[#10243A]'
            }`}
          >
            {g.country_name}
          </button>
        ))}
      </div>

      {editing && user?.role === 'admin' && (
        <form onSubmit={saveAdminGuide} className="bg-white border border-[#0D9488] rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">
            Administrator Configuration — {currentGuide.country_name}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Country Summary</label>
            <textarea
              rows={2}
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Employer Compliance Points (one per line)
              </label>
              <textarea
                rows={4}
                value={editCompliance}
                onChange={(e) => setEditCompliance(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Banking & Payment Readiness Points (one per line)
              </label>
              <textarea
                rows={4}
                value={editBanking}
                onChange={(e) => setEditBanking(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0D9488] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Configuration</span>
            </button>
          </div>
        </form>
      )}

      {/* Overview & Checklist Progress */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="max-w-3xl">
          <h2 className="font-display text-xl font-bold text-[#10243A]">{currentGuide.country_name} Readiness Guide</h2>
          <p className="text-sm text-slate-600 mt-1">{currentGuide.summary}</p>
        </div>
        <div className="p-4 rounded-lg bg-[#F3F6FA] border border-slate-200 shrink-0 min-w-[160px] text-center">
          <div className="font-mono-num text-2xl font-bold text-[#0D9488]">
            {completedCount}/{totalChecklistItems}
          </div>
          <div className="text-xs text-slate-600">Checklist Completed</div>
        </div>
      </div>

      {/* Checklists Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#10243A]">Work Authorization Checklist</h3>
          <div className="space-y-3">
            {currentGuide.work_auth_checklist.map((item) => {
              const checked = completedList.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                    checked ? 'bg-teal-50/60 border-teal-200' : 'bg-[#F3F6FA] border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className={`text-sm font-semibold ${checked ? 'line-through text-slate-500' : 'text-[#10243A]'}`}>
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{item.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#10243A]">Documentation & Recognition Checklist</h3>
          <div className="space-y-3">
            {currentGuide.documentation_checklist.map((item) => {
              const checked = completedList.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors flex items-start gap-3 cursor-pointer ${
                    checked ? 'bg-teal-50/60 border-teal-200' : 'bg-[#F3F6FA] border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className={`text-sm font-semibold ${checked ? 'line-through text-slate-500' : 'text-[#10243A]'}`}>
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{item.detail}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Employer Compliance & Banking Inclusion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#10243A]">
            <Building className="w-5 h-5 text-[#0D9488]" />
            <h3 className="font-display text-lg font-bold">Employer Compliance Guidance</h3>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {currentGuide.employer_compliance.map((line, i) => (
              <li key={i} className="p-3 rounded-lg bg-[#F3F6FA] border border-slate-200">
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#10243A]">
            <Landmark className="w-5 h-5 text-[#0D9488]" />
            <h3 className="font-display text-lg font-bold">Banking & Payment Readiness</h3>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
            {currentGuide.banking_readiness.map((line, i) => (
              <li key={i} className="p-3 rounded-lg bg-[#F3F6FA] border border-slate-200">
                {line}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Official Links */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-display text-base font-bold text-[#10243A] mb-3">
          Official Authorities & Support Organizations
        </h3>
        <div className="flex flex-wrap gap-3">
          {currentGuide.official_links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-xs font-semibold text-[#10243A] bg-[#F3F6FA] hover:bg-slate-200 border border-slate-200 rounded-lg inline-flex items-center gap-2"
            >
              <span>{link.label}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#0D9488]" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
