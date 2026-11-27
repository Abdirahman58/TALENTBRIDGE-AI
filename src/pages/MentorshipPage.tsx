import { BookOpen, Calendar, CheckSquare, Square, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { StatusLabel } from '../components/StatusLabel.tsx';
import { apiFetch } from '../lib/api.ts';
import type { AuthUser, MentorProfile, MentorshipRequestRecord } from '../types.ts';

interface MentorshipPageProps {
  user: AuthUser;
}

export const MentorshipPage: React.FC<MentorshipPageProps> = ({ user }) => {
  const [mentors, setMentors] = useState<MentorProfile[]>([]);
  const [requests, setRequests] = useState<MentorshipRequestRecord[]>([]);
  const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);
  const [topic, setTopic] = useState('');
  const [goals, setGoals] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Mentor profile quick-edit (for mentor role)
  const [mentorBio, setMentorBio] = useState('');
  const [mentorSlots, setMentorSlots] = useState('');
  const [mentorTitle, setMentorTitle] = useState('');
  const [mentorOrg, setMentorOrg] = useState('');
  const [mentorCountry, setMentorCountry] = useState('');
  const [mentorExp, setMentorExp] = useState('');

  const loadAll = async () => {
    try {
      const [mRes, rRes] = await Promise.all([
        apiFetch<{ mentors: MentorProfile[] }>('/api/mentors'),
        apiFetch<{ requests: MentorshipRequestRecord[] }>('/api/mentorship/requests'),
      ]);
      setMentors(mRes.mentors);
      setRequests(rRes.requests);

      if (user.role === 'mentor') {
        const mine = mRes.mentors.find((m) => m.id === user.id);
        if (mine) {
          setMentorBio(mine.bio);
          setMentorSlots(mine.availability_slots);
          setMentorTitle(mine.title);
          setMentorOrg(mine.organization);
          setMentorCountry(mine.country);
          setMentorExp(mine.expertise.join(', '));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user.id]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    await apiFetch('/api/mentorship/requests', {
      method: 'POST',
      body: JSON.stringify({
        mentor_id: selectedMentor.id,
        topic,
        goals,
        preferred_slot: preferredSlot || selectedMentor.availability_slots,
      }),
    });
    setSelectedMentor(null);
    setTopic('');
    setGoals('');
    setPreferredSlot('');
    setMsg('Mentorship request submitted!');
    setTimeout(() => setMsg(''), 3500);
    loadAll();
  };

  const handleUpdateRequest = async (
    reqId: string,
    payload: { status?: string; session_notes?: string; progress_milestones?: Array<{ label: string; completed: boolean }> }
  ) => {
    await apiFetch(`/api/mentorship/requests/${encodeURIComponent(reqId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    loadAll();
  };

  const handleSaveMentorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/mentor/profile', {
      method: 'PUT',
      body: JSON.stringify({
        title: mentorTitle,
        organization: mentorOrg,
        country: mentorCountry,
        expertise: mentorExp.split(',').map((s) => s.trim()).filter(Boolean),
        industries: [],
        languages: ['English'],
        bio: mentorBio,
        availability_slots: mentorSlots,
        max_mentees: 6,
      }),
    });
    setMsg('Mentor profile updated.');
    setTimeout(() => setMsg(''), 3500);
    loadAll();
  };

  if (loading) {
    return <div className="p-8 bg-white border border-slate-200 rounded-xl text-sm text-slate-500">Loading mentorship network...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#10243A]">
          {user.role === 'mentor' ? 'Mentor Workspace & Sessions' : 'Mentorship & Networking Marketplace'}
        </h1>
        <p className="text-sm text-slate-600">
          {user.role === 'mentor'
            ? 'Manage incoming mentorship requests, schedule coaching sessions, and track candidate milestones.'
            : 'Discover industry mentors, book 1-on-1 transition sessions, and track your career milestones.'}
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">{msg}</div>
      )}

      {/* Mentor's Own Profile Editor */}
      {user.role === 'mentor' && (
        <form onSubmit={handleSaveMentorProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Your Mentor Profile & Availability</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Role / Title</label>
              <input
                type="text"
                value={mentorTitle}
                onChange={(e) => setMentorTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Organization</label>
              <input
                type="text"
                value={mentorOrg}
                onChange={(e) => setMentorOrg(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Availability Slots</label>
              <input
                type="text"
                value={mentorSlots}
                onChange={(e) => setMentorSlots(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Expertise Areas (comma-separated)</label>
            <input
              type="text"
              value={mentorExp}
              onChange={(e) => setMentorExp(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Bio</label>
            <textarea
              rows={2}
              value={mentorBio}
              onChange={(e) => setMentorBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
            >
              Update Mentor Profile
            </button>
          </div>
        </form>
      )}

      {/* Request Mentorship Modal/Panel */}
      {selectedMentor && user.role === 'candidate' && (
        <form onSubmit={handleRequestSubmit} className="bg-white border border-[#0D9488] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#10243A]">
              Request Mentorship with {selectedMentor.full_name}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedMentor(null)}
              className="text-xs font-semibold text-slate-500 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Session Topic</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Technical CV alignment & interview practice"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Time Slot</label>
              <input
                type="text"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                placeholder={selectedMentor.availability_slots}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Your Goals for This Mentorship</label>
            <textarea
              rows={2}
              required
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              placeholder="Share what you hope to achieve across 2–3 sessions..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-[#0D9488] rounded-lg cursor-pointer"
            >
              Send Request
            </button>
          </div>
        </form>
      )}

      {/* Active & Incoming Mentorship Sessions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#10243A]">
          {user.role === 'mentor' ? 'Mentorship Requests & Active Mentees' : 'Your Mentorship Sessions & Progress'}
        </h2>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500">No mentorship sessions active yet.</p>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div key={req.id} className="p-4 rounded-xl border border-slate-200 bg-[#F3F6FA] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#10243A]">{req.topic}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {user.role === 'mentor'
                        ? `Candidate: ${req.candidate_name} · ${req.candidate_headline || ''} (${req.target_country || ''})`
                        : `Mentor: ${req.mentor_name} · ${req.mentor_title || ''} (${req.mentor_org || ''})`}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Slot: {req.preferred_slot}</span>
                      {req.is_demo ? <span>· Demonstration Record</span> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusLabel status={req.status} />
                    {(user.role === 'mentor' || user.role === 'admin') && (
                      <select
                        value={req.status}
                        onChange={(e) => handleUpdateRequest(req.id, { status: e.target.value })}
                        className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="Requested">Requested</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Completed">Completed</option>
                        <option value="Declined">Declined</option>
                      </select>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700">{req.goals}</p>

                {/* Progress Milestones */}
                {req.progress_milestones.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {req.progress_milestones.map((ms, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          const updated = req.progress_milestones.map((m, j) =>
                            j === idx ? { ...m, completed: !m.completed } : m
                          );
                          handleUpdateRequest(req.id, { progress_milestones: updated });
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10243A] cursor-pointer"
                      >
                        {ms.completed ? (
                          <CheckSquare className="w-4 h-4 text-[#0D9488]" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                        <span className={ms.completed ? 'line-through text-slate-500' : ''}>{ms.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {req.session_notes && (
                  <div className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                    <span className="font-semibold text-[#10243A]">Session Notes:</span> {req.session_notes}
                  </div>
                )}

                {user.role === 'mentor' && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      defaultValue={req.session_notes}
                      placeholder="Add coaching notes..."
                      onBlur={(e) => {
                        if (e.target.value !== req.session_notes) {
                          handleUpdateRequest(req.id, { session_notes: e.target.value });
                        }
                      }}
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Mentor Directory */}
      {user.role !== 'mentor' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#10243A]">Discover Industry Mentors</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {mentors.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden bg-[#10243A] text-white flex items-center justify-center shrink-0">
                      {m.avatar_url ? (
                        <img
                          src={m.avatar_url}
                          alt={m.full_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display font-bold text-sm">
                          {m.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-[#10243A] truncate">{m.full_name}</div>
                      <div className="text-xs text-slate-600 truncate">{m.title}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {m.organization} · {m.country}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">{m.bio}</p>
                  <div className="text-xs text-slate-500 space-y-1">
                    <div>
                      <span className="font-semibold text-[#10243A]">Expertise:</span> {m.expertise.join(' · ')}
                    </div>
                    <div>
                      <span className="font-semibold text-[#10243A]">Languages:</span> {m.languages.join(', ')}
                    </div>
                    <div>
                      <span className="font-semibold text-[#10243A]">Availability:</span> {m.availability_slots}
                    </div>
                  </div>
                </div>
                {user.role === 'candidate' && (
                  <button
                    type="button"
                    onClick={() => setSelectedMentor(m)}
                    className="mt-5 w-full px-4 py-2 text-xs font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Request Mentorship</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Professional Development Resources */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <BookOpen className="w-5 h-5 text-[#0D9488]" />
          <h2 className="font-display text-lg font-bold text-[#10243A]">Professional Development Resources</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-[#F3F6FA] border border-slate-200">
            <div className="font-semibold text-[#10243A]">Competency-First CV Guide</div>
            <p className="text-xs text-slate-600 mt-1">
              How to frame technical achievements, safety standards, and work samples when traditional paper certificates are unavailable.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F3F6FA] border border-slate-200">
            <div className="font-semibold text-[#10243A]">Technical Interview Playbook</div>
            <p className="text-xs text-slate-600 mt-1">
              Structured STAR examples for trades, software engineering, business operations, and clinical support teams.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#F3F6FA] border border-slate-200">
            <div className="font-semibold text-[#10243A]">Workplace Culture & Contracts</div>
            <p className="text-xs text-slate-600 mt-1">
              Understanding probation terms, statutory payslips, overtime protections, and union/works council rights.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
