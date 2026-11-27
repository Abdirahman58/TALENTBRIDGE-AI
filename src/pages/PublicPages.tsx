import { ArrowRight, CheckCircle2, Compass, FileBadge, Globe2, Scale, ShieldCheck, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.ts';
import type { AuthUser, ImpactAnalyticsResponse } from '../types.ts';

interface PublicPageProps {
  user: AuthUser | null;
  onNavigate: (path: string) => void;
}

export const LandingPage: React.FC<PublicPageProps> = ({ user, onNavigate }) => {
  const [impact, setImpact] = useState<ImpactAnalyticsResponse | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    apiFetch<ImpactAnalyticsResponse>('/api/impact/analytics')
      .then(setImpact)
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wider text-[#0D9488] uppercase mb-3">
              Skills-First Refugee Talent Inclusion Platform
            </p>
            <h1
              className="font-display font-bold text-[#10243A] tracking-tight leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)', textWrap: 'balance' }}
            >
              Unlocking Displaced Talent. Connecting Skills to Opportunities.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-xl">
              TalentBridge AI helps displaced professionals prove practical capabilities beyond missing certificates—combining skills assessments, evidence-based digital passports, AI career guidance, compliance readiness, and mentorship.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate(user ? '/dashboard' : '/register/candidate')}
                className="px-6 py-3 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>{user ? 'Go to Workspace' : 'Create Candidate Profile'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-5 py-3 text-sm font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore Demo Accounts
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-[#10243A] relative min-h-[280px] lg:min-h-[380px]">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_talentbridge_workspace_1795778342842.jpg"
                  alt="Skilled professionals reviewing engineering plans and digital portfolios at a civic innovation hub"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                  <Globe2 className="w-12 h-12 text-[#0D9488] mb-3" />
                  <p className="font-display font-semibold text-lg">Evidence-Based Talent Inclusion</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#10243A]/90 via-[#10243A]/50 to-transparent p-5">
                <p className="text-xs text-slate-200 font-medium">
                  Skills-first pathways across Electrical Trades · Software Engineering · Business Operations · Healthcare Support
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Platform Snapshot */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-[#F3F6FA] divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Registered Candidates</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">
                {impact ? impact.metrics.registered_candidates.total : 3}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {impact ? `${impact.metrics.registered_candidates.real} live · ${impact.metrics.registered_candidates.demo} demo` : 'Live + demonstration'}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Assessments Completed</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">
                {impact ? impact.metrics.assessments_completed.total : 2}
              </div>
              <div className="mt-1 text-xs text-slate-500">Practical & technical scoring</div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Active Opportunities</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">
                {impact ? impact.metrics.opportunities_published.total : 6}
              </div>
              <div className="mt-1 text-xs text-slate-500">Jobs, fellowships & training</div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-slate-500">Mentorship Connections</div>
              <div className="mt-1 font-mono-num text-2xl font-bold text-[#10243A]">
                {impact ? impact.metrics.mentorship_connections.total : 3}
              </div>
              <div className="mt-1 text-xs text-slate-500">1-on-1 transition guidance</div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Core Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#10243A] tracking-tight">
            Three Structural Pillars for Economic Inclusion
          </h2>
          <p className="mt-2 text-slate-600 text-base">
            Displaced professionals rarely lack capability—they lack verifiable pathways that host-country employers and institutions can trust.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs font-semibold text-[#0D9488]">01. PILLAR ONE</span>
                <FileBadge className="w-5 h-5 text-[#10243A]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#10243A] mb-3">
                Credential Recognition & Skills Validation
              </h3>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5">
                When physical diplomas are lost or foreign qualifications take years to evaluate, TalentBridge AI pairs structured practical assessments, portfolio evidence uploads, and authorized reviewer verification into a downloadable Digital Skills Passport.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs font-medium text-slate-600">
              <span>5 Distinct Verification Labels</span>
              <span aria-hidden="true">·</span>
              <span>PDF Passport Export</span>
              <span aria-hidden="true">·</span>
              <span>Non-Equivalence Transparency</span>
            </div>
          </div>

          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs font-semibold text-[#0D9488]">02. PILLAR TWO</span>
                <Scale className="w-5 h-5 text-[#10243A]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#10243A] mb-3">
                Legal, Regulatory & Financial Readiness
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Country-specific work authorization checklists, employer compliance guidance, and basic IBAN/banking onboarding pathways across Germany, Canada, UK, Netherlands, and Jordan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/readiness')}
              className="mt-6 text-sm font-semibold text-[#0D9488] hover:text-[#10243A] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Explore Readiness Hub</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono-num text-xs font-semibold text-[#0D9488]">03. PILLAR THREE</span>
                <Users className="w-5 h-5 text-[#10243A]" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#10243A] mb-3">
                Local Experience, Mentorship & Jobs
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Explainable smart matching connects candidates to jobs, internships, apprenticeships, fellowships, remote work, and industry mentors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/opportunities')}
              className="mt-6 text-sm font-semibold text-[#0D9488] hover:text-[#10243A] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Browse Opportunities</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Role Registration CTA Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-[#10243A] text-white rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-3">
              Four Role-Based Workspaces Built for Real Inclusion
            </h2>
            <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
              Register your own account or test the complete platform immediately using our pre-seeded demonstration accounts for Candidates, Employers, Mentors, and Authorized Administrators.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/register/candidate')}
              className="px-4 py-2.5 text-sm font-semibold bg-[#0D9488] hover:bg-[#0b7e73] text-white rounded-lg transition-colors cursor-pointer"
            >
              Join as Candidate
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register/employer')}
              className="px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
            >
              Register Employer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register/mentor')}
              className="px-4 py-2.5 text-sm font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
            >
              Become a Mentor
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export const AboutPage: React.FC<PublicPageProps> = ({ onNavigate }) => {
  const [imgErr, setImgErr] = useState(false);

  const sdgs = [
    { code: 'SDG 4', title: 'Quality Education', desc: 'Recognizes prior learning, bridges missing paper diplomas, and maps targeted training pathways.' },
    { code: 'SDG 8', title: 'Decent Work & Economic Growth', desc: 'Replaces underemployment with skills-first hiring, fair apprenticeships, and formal payroll readiness.' },
    { code: 'SDG 10', title: 'Reduced Inequalities', desc: 'Lowers structural credential, language, and financial access barriers for displaced professionals.' },
    { code: 'SDG 16', title: 'Peace, Justice & Strong Institutions', desc: 'Provides auditable verification workflows, explicit candidate privacy consent, and anti-fraud reporting.' },
    { code: 'SDG 17', title: 'Partnerships for the Goals', desc: 'Unites employers, volunteer industry mentors, credential reviewers, and public support portals.' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-white border border-slate-200 rounded-xl p-6 sm:p-10">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold text-[#0D9488] uppercase tracking-wider mb-2">About the Initiative</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#10243A] tracking-tight mb-4">
            Transforming Displaced Potential Into Verifiable Opportunity
          </h1>
          <p className="text-slate-600 leading-relaxed mb-4">
            Millions of displaced engineers, electricians, healthcare workers, and administrators arrive in host countries ready to contribute—yet face compounding barriers: unaccepted or lost certificates, unfamiliar work authorization rules, difficulty opening bank accounts, and lack of local professional networks.
          </p>
          <p className="text-slate-600 leading-relaxed mb-6">
            TalentBridge AI was designed as an open, accountable workforce infrastructure connecting skills assessment, human verification, AI-assisted career transition coaching, and regulatory transparency without ever falsely claiming legal equivalence.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/how-it-works')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#10243A] hover:bg-[#193554] rounded-lg cursor-pointer"
            >
              See How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/impact')}
              className="px-5 py-2.5 text-sm font-semibold text-[#10243A] border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              View Impact Dashboard
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
            {!imgErr ? (
              <img
                src="/src/assets/images/about_skills_workshop_1795778343609.jpg"
                alt="Technician performing practical electrical distribution board inspection"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-slate-500 text-sm">
                Practical Technical Skills Validation
              </div>
            )}
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-bold text-[#10243A] mb-6">United Nations SDG Alignment</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sdgs.map((item) => (
            <div key={item.code} className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="font-mono-num text-xs font-bold text-[#0D9488] mb-2">{item.code}</div>
              <h3 className="font-display text-lg font-bold text-[#10243A] mb-2">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const HowItWorksPage: React.FC<PublicPageProps> = ({ onNavigate }) => {
  const [selectedRole, setSelectedRole] = useState<'candidate' | 'employer' | 'mentor' | 'admin'>('candidate');

  const workflows = {
    candidate: [
      { step: '01', title: 'Build Evidence-Based Profile', detail: 'Document prior work, languages, education—even if physical diplomas were lost during displacement—and upload work samples.' },
      { step: '02', title: 'Complete Practical Assessments', detail: 'Take trade-specific knowledge and scenario evaluations in Electrical Installation, Software Development, Business Admin, or Healthcare Support.' },
      { step: '03', title: 'Export Digital Skills Passport', detail: 'Generate a structured PDF passport showing clear verification statuses and honest regulatory disclaimers.' },
      { step: '04', title: 'AI Guidance, Readiness & Matching', detail: 'Receive AI career gap plans, complete country legal/banking checklists, request a mentor, and apply to matched opportunities.' },
    ],
    employer: [
      { step: '01', title: 'Register Organization & Publish Roles', detail: 'Define required competencies, minimum experience, and visa/apprenticeship support rather than relying strictly on local diplomas.' },
      { step: '02', title: 'Discover Consented Talent', detail: 'Filter candidates by verified assessment status, technical skills, and location—respecting explicit candidate privacy consent.' },
      { step: '03', title: 'Inspect Evidence & Shortlist', detail: 'Review practical assessment responses and work samples, shortlist applicants, and manage hiring stages transparently.' },
      { step: '04', title: 'Follow Compliance Guidance', detail: 'Use built-in country employer compliance briefings to onboard protected-status talent lawfully and smoothly.' },
    ],
    mentor: [
      { step: '01', title: 'Publish Domain Expertise', detail: 'Share your industry background, spoken languages, and weekly mentoring availability slots.' },
      { step: '02', title: 'Accept Mentorship Requests', detail: 'Review candidate transition goals and schedule structured 1-on-1 coaching sessions.' },
      { step: '03', title: 'Track Milestones & Notes', detail: 'Guide candidates through local terminology, portfolio translation, and mock interviews with shared progress checklists.' },
    ],
    admin: [
      { step: '01', title: 'Inspect Evidence & Assessments', detail: 'Review submitted portfolio files, missing-document explanations, and practical assessment responses.' },
      { step: '02', title: 'Assign Auditable Verification Labels', detail: 'Update records across 5 distinct statuses with mandatory reviewer notes logged in an audit trail.' },
      { step: '03', title: 'Moderate Opportunities & Configure Guides', detail: 'Resolve flagged listings, manage accounts, configure country readiness guidance, and monitor real vs demo social impact.' },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold text-[#0D9488] uppercase tracking-wider mb-2">Platform Architecture & Workflow</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#10243A] tracking-tight mb-3">
          How TalentBridge AI Works
        </h1>
        <p className="text-slate-600">
          Select a participant role below to inspect the end-to-end workflow and safeguards built into the platform.
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-slate-200 rounded-lg">
        {(['candidate', 'employer', 'mentor', 'admin'] as const).map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => setSelectedRole(role)}
            className={`px-4 py-2 text-sm font-medium rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
              selectedRole === role ? 'bg-[#10243A] text-white' : 'text-slate-600 hover:text-[#10243A]'
            }`}
          >
            {role === 'admin' ? 'Administrator / Reviewer' : role}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {workflows[selectedRole].map((item) => (
          <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="font-mono-num text-sm font-bold text-[#0D9488] mb-2">{item.step}</div>
            <h2 className="font-display text-lg font-bold text-[#10243A] mb-2">{item.title}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{item.detail}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-[#10243A]">Ready to test the full workflow?</p>
            <p className="text-xs text-slate-600">
              Sign in with one of our pre-seeded demonstration accounts or register a new profile.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="px-4 py-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0b7e73] rounded-lg cursor-pointer whitespace-nowrap"
        >
          Open Sign In & Demo Switcher
        </button>
      </div>
    </div>
  );
};
