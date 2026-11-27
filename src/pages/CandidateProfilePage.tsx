import { Download, Plus, Save, Trash2, Upload } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch, openProtectedFile } from '../lib/api.ts';
import type { CandidateBundle } from '../types.ts';

export const CandidateProfilePage: React.FC = () => {
  const [bundle, setBundle] = useState<CandidateBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Profile fields
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [originCountry, setOriginCountry] = useState('');
  const [targetCountry, setTargetCountry] = useState('Germany');
  const [yearsExp, setYearsExp] = useState('0');
  const [workAuth, setWorkAuth] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  const [interestsText, setInterestsText] = useState('');

  // Add Education
  const [eduInst, setEduInst] = useState('');
  const [eduDeg, setEduDeg] = useState('');
  const [eduField, setEduField] = useState('');
  const [eduCountry, setEduCountry] = useState('');
  const [eduStart, setEduStart] = useState('');
  const [eduEnd, setEduEnd] = useState('');
  const [eduMissing, setEduMissing] = useState(false);

  // Add Skill
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState('Electrical Installation');
  const [skillProf, setSkillProf] = useState('Intermediate');
  const [skillYears, setSkillYears] = useState('2');

  // Add Experience
  const [expRole, setExpRole] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expCountry, setExpCountry] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [expSummary, setExpSummary] = useState('');

  // Upload Evidence
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('Work Sample');
  const [evDesc, setEvDesc] = useState('');
  const [evFile, setEvFile] = useState<{ name: string; type: string; base64: string } | null>(null);

  const hydrate = (b: CandidateBundle) => {
    setBundle(b);
    setFullName(b.user.full_name);
    setHeadline(b.profile.headline);
    setBio(b.profile.bio);
    setCurrentLocation(b.profile.current_location);
    setOriginCountry(b.profile.origin_country);
    setTargetCountry(b.profile.target_country);
    setYearsExp(String(b.profile.years_experience));
    setWorkAuth(b.profile.work_authorization_status);
    setLanguagesText(b.profile.languages.join(', '));
    setInterestsText(b.profile.career_interests.join(', '));
  };

  useEffect(() => {
    apiFetch<CandidateBundle>('/api/candidate/me')
      .then(hydrate)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const notify = (msg: string) => {
    setError('');
    setMessage(msg);
    setTimeout(() => setMessage(''), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<CandidateBundle>('/api/candidate/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          headline,
          bio,
          current_location: currentLocation,
          origin_country: originCountry,
          target_country: targetCountry,
          years_experience: Number(yearsExp) || 0,
          work_authorization_status: workAuth,
          languages: languagesText.split(',').map((s) => s.trim()).filter(Boolean),
          career_interests: interestsText.split(',').map((s) => s.trim()).filter(Boolean),
        }),
      });
      hydrate(updated);
      notify('Professional profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    }
  };

  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<CandidateBundle>('/api/candidate/education', {
        method: 'POST',
        body: JSON.stringify({
          institution: eduInst,
          degree: eduDeg,
          field_of_study: eduField,
          country: eduCountry,
          start_year: eduStart,
          end_year: eduEnd,
          document_missing: eduMissing,
        }),
      });
      hydrate(updated);
      setEduInst('');
      setEduDeg('');
      setEduField('');
      setEduCountry('');
      setEduStart('');
      setEduEnd('');
      setEduMissing(false);
      notify('Education record added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add education.');
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<CandidateBundle>('/api/candidate/skills', {
        method: 'POST',
        body: JSON.stringify({
          skill_name: skillName,
          category: skillCat,
          proficiency: skillProf,
          years_used: Number(skillYears) || 1,
        }),
      });
      hydrate(updated);
      setSkillName('');
      notify('Skill added to profile.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add skill.');
    }
  };

  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<CandidateBundle>('/api/candidate/experience', {
        method: 'POST',
        body: JSON.stringify({
          role_title: expRole,
          organization: expOrg,
          country: expCountry,
          start_date: expStart,
          end_date: expEnd,
          summary: expSummary,
        }),
      });
      hydrate(updated);
      setExpRole('');
      setExpOrg('');
      setExpCountry('');
      setExpStart('');
      setExpEnd('');
      setExpSummary('');
      notify('Work experience added.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add work experience.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('File size must be under 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEvFile({
        name: file.name,
        type: file.type || 'application/pdf',
        base64: String(reader.result || ''),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<CandidateBundle>('/api/candidate/evidence', {
        method: 'POST',
        body: JSON.stringify({
          title: evTitle,
          evidence_type: evType,
          description: evDesc,
          file_name: evFile?.name || `${evTitle.toLowerCase().replace(/\s+/g, '_')}.txt`,
          mime_type: evFile?.type || 'text/plain',
          file_base64: evFile?.base64 || '',
        }),
      });
      hydrate(updated);
      setEvTitle('');
      setEvDesc('');
      setEvFile(null);
      notify('Supporting evidence uploaded and marked for review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload evidence.');
    }
  };

  const handleDelete = async (endpoint: string) => {
    try {
      const updated = await apiFetch<CandidateBundle>(endpoint, { method: 'DELETE' });
      hydrate(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete item.');
    }
  };

  if (loading || !bundle) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10243A]">Candidate Profile & Evidence</h1>
          <p className="text-sm text-slate-600">
            Maintain your skills, qualifications, work history, and supporting work samples.
          </p>
        </div>
        <StatusLabel status={bundle.profile.passport_verification_status} />
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{message}</div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">{error}</div>
      )}

      {/* Core Profile Form */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">1. Professional Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Professional Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Professional Summary</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Current Location</label>
            <input
              type="text"
              value={currentLocation}
              onChange={(e) => setCurrentLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Origin Country</label>
            <input
              type="text"
              value={originCountry}
              onChange={(e) => setOriginCountry(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Target Country</label>
            <select
              value={targetCountry}
              onChange={(e) => setTargetCountry(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Germany">Germany</option>
              <option value="Canada">Canada</option>
              <option value="United Kingdom">United Kingdom</option>
              <option value="Netherlands">Netherlands</option>
              <option value="Jordan">Jordan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Years Experience</label>
            <input
              type="number"
              min={0}
              value={yearsExp}
              onChange={(e) => setYearsExp(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Languages (comma-separated)</label>
            <input
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Career Interests (comma-separated)</label>
            <input
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Work Authorization Status</label>
            <input
              type="text"
              value={workAuth}
              onChange={(e) => setWorkAuth(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile</span>
          </button>
        </div>
      </form>

      {/* Technical & Professional Skills */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">2. Technical & Professional Skills</h2>
        <div className="divide-y divide-slate-100">
          {bundle.skills.map((sk) => (
            <div key={sk.id} className="py-3 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#10243A]">{sk.skill_name}</div>
                <div className="text-xs text-slate-500">
                  {sk.category} · {sk.proficiency} · {sk.years_used} yrs ·{' '}
                  {sk.verified_by_assessment ? 'Verified via assessment' : 'Self-reported'}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${sk.skill_name}`}
                onClick={() => handleDelete(`/api/candidate/skills/${sk.id}`)}
                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddSkill} className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="Skill name"
            value={skillName}
            onChange={(e) => setSkillName(e.target.value)}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            value={skillCat}
            onChange={(e) => setSkillCat(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Electrical Installation">Electrical Installation</option>
            <option value="Software Development">Software Development</option>
            <option value="Business Administration">Business Administration</option>
            <option value="Healthcare Support">Healthcare Support</option>
            <option value="Safety & Compliance">Safety & Compliance</option>
          </select>
          <select
            value={skillProf}
            onChange={(e) => setSkillProf(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Foundational">Foundational</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Master">Master</option>
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={skillYears}
              onChange={(e) => setSkillYears(e.target.value)}
              aria-label="Years used"
              className="w-16 px-2 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="flex-1 px-3 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </div>

      {/* Education & Qualifications */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">3. Education & Displaced Credential Context</h2>
        <div className="space-y-3">
          {bundle.education.map((edu) => (
            <div key={edu.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#10243A]">{edu.degree} — {edu.field_of_study}</span>
                  <StatusLabel status={edu.verification_status} />
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {edu.institution} · {edu.country} · {edu.start_year}–{edu.end_year}
                </div>
                {edu.document_missing === 1 && (
                  <div className="text-xs text-amber-800 mt-1">
                    Original paper certificate unavailable due to displacement — eligible for practical verification pathway.
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(`/api/candidate/education/${edu.id}`)}
                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddEducation} className="pt-4 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Institution name"
              value={eduInst}
              onChange={(e) => setEduInst(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Degree / Diploma"
              value={eduDeg}
              onChange={(e) => setEduDeg(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Field of study"
              value={eduField}
              onChange={(e) => setEduField(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
            <input
              type="text"
              placeholder="Country"
              value={eduCountry}
              onChange={(e) => setEduCountry(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Start year (e.g. 2016)"
              value={eduStart}
              onChange={(e) => setEduStart(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="End year (e.g. 2020)"
              value={eduEnd}
              onChange={(e) => setEduEnd(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer"
            >
              Add Qualification
            </button>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={eduMissing}
              onChange={(e) => setEduMissing(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Original physical diploma or transcript is missing or inaccessible due to displacement</span>
          </label>
        </form>
      </div>

      {/* Work Experience */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">4. Work Experience</h2>
        <div className="space-y-3">
          {bundle.experience.map((exp) => (
            <div key={exp.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#10243A]">{exp.role_title}</span>
                  <StatusLabel status={exp.verification_status} />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {exp.organization} · {exp.country} · {exp.start_date} – {exp.end_date}
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{exp.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(`/api/candidate/experience/${exp.id}`)}
                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddExperience} className="pt-4 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Role title"
              value={expRole}
              onChange={(e) => setExpRole(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Organization"
              value={expOrg}
              onChange={(e) => setExpOrg(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Country"
              value={expCountry}
              onChange={(e) => setExpCountry(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Start (YYYY-MM)"
              value={expStart}
              onChange={(e) => setExpStart(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="End (YYYY-MM or Present)"
              value={expEnd}
              onChange={(e) => setExpEnd(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer"
            >
              Add Experience
            </button>
          </div>
          <textarea
            rows={2}
            placeholder="Key technical responsibilities and measurable results"
            value={expSummary}
            onChange={(e) => setExpSummary(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </form>
      </div>

      {/* Supporting Documents & Work Evidence Upload */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#10243A]">5. Supporting Evidence & Work Samples</h2>
          <p className="text-xs text-slate-600 mt-1">
            Uploaded certificates and samples are stored securely and flagged as "Evidence submitted" until inspected by an authorized reviewer. Uploading a certificate does not automatically grant official recognition.
          </p>
        </div>

        <div className="space-y-3">
          {bundle.evidence.map((ev) => (
            <div key={ev.id} className="p-4 rounded-lg border border-slate-200 bg-[#F3F6FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#10243A]">{ev.title}</span>
                  <StatusLabel status={ev.verification_status} />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {ev.evidence_type} · {ev.file_name}
                </div>
                <p className="text-xs text-slate-600 mt-1">{ev.description}</p>
                {ev.reviewer_note && (
                  <p className="text-xs text-[#0D9488] mt-1 font-medium">Reviewer note: {ev.reviewer_note}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openProtectedFile(ev.id, ev.file_name)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#10243A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(`/api/candidate/evidence/${ev.id}`)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleUploadEvidence} className="pt-4 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Evidence title (e.g., Solar Grid Commissioning Log)"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <select
              value={evType}
              onChange={(e) => setEvType(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="Work Sample">Work Sample</option>
              <option value="Project Portfolio">Project Portfolio</option>
              <option value="Reference Letter">Reference Letter</option>
              <option value="Certificate">Certificate</option>
              <option value="Training Record">Training Record</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Brief description of what this evidence proves"
            value={evDesc}
            onChange={(e) => setEvDesc(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={handleFileChange}
              className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-[#10243A]"
            />
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Submit Evidence</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
