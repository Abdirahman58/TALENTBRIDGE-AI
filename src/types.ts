export type UserRole = 'candidate' | 'employer' | 'mentor' | 'admin';

export type VerificationStatus =
  | 'Pending review'
  | 'Evidence submitted'
  | 'Assessed'
  | 'Verified by authorized reviewer'
  | 'Verification unsuccessful';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  is_demo: number;
  status: string;
}

export interface DemoAccountSummary {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
}

export interface CandidateProfile {
  user_id: string;
  headline: string;
  bio: string;
  current_location: string;
  origin_country: string;
  target_country: string;
  languages: string[];
  career_interests: string[];
  years_experience: number;
  work_authorization_status: string;
  consent_employer_discovery: number;
  consent_share_evidence: number;
  consent_share_contact: number;
  consent_mentor_discovery: number;
  passport_verification_status: VerificationStatus;
  passport_reviewer_note: string;
  passport_generated_at: string | null;
  updated_at: string;
}

export interface CandidateEducation {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string;
  country: string;
  start_year: string;
  end_year: string;
  document_missing: number;
  verification_status: VerificationStatus;
  reviewer_note: string;
}

export interface CandidateSkill {
  id: string;
  skill_name: string;
  category: string;
  proficiency: 'Foundational' | 'Intermediate' | 'Advanced' | 'Master';
  years_used: number;
  verified_by_assessment: number;
}

export interface CandidateExperience {
  id: string;
  role_title: string;
  organization: string;
  country: string;
  start_date: string;
  end_date: string;
  is_current: number;
  summary: string;
  verification_status: VerificationStatus;
}

export interface CandidateEvidence {
  id: string;
  user_id: string;
  title: string;
  evidence_type: string;
  description: string;
  file_name: string;
  stored_filename: string;
  mime_type: string;
  file_size: number;
  verification_status: VerificationStatus;
  reviewer_note: string;
  is_demo: number;
  created_at: string;
}

export interface AssessmentAttempt {
  id: string;
  user_id: string;
  module_id: string;
  module_title: string;
  module_category: string;
  mcq_score: number;
  practical_response: string;
  experience_response: string;
  portfolio_link: string;
  total_score: number;
  status: VerificationStatus;
  reviewer_feedback: string;
  is_demo: number;
  created_at: string;
}

export interface CandidateBundle {
  user: AuthUser & { created_at?: string };
  profile: CandidateProfile;
  education: CandidateEducation[];
  skills: CandidateSkill[];
  experience: CandidateExperience[];
  evidence: CandidateEvidence[];
  assessments: AssessmentAttempt[];
}

export interface AssessmentModule {
  id: string;
  category: string;
  title: string;
  description: string;
  duration_minutes: number;
  passing_score: number;
  questions: Array<{
    id: string;
    question: string;
    options: string[];
  }>;
  practical_prompt: string;
}

export interface OpportunityMatch {
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  reasons: string[];
}

export interface Opportunity {
  id: string;
  employer_id: string;
  title: string;
  organization_name: string;
  opportunity_type: string;
  location: string;
  remote_option: string;
  country: string;
  description: string;
  required_skills: string[];
  preferred_qualifications: string[];
  min_experience_years: number;
  compensation_info: string;
  visa_support_note: string;
  status: string;
  is_demo: number;
  created_at: string;
  application_status?: string | null;
  match?: OpportunityMatch | null;
  application?: ApplicationRecord | null;
}

export interface ApplicationRecord {
  id: string;
  opportunity_id: string;
  candidate_id: string;
  cover_note: string;
  match_score: number;
  status: string;
  employer_note: string;
  is_demo: number;
  created_at: string;
  updated_at: string;
  opportunity_title?: string;
  organization_name?: string;
  opportunity_type?: string;
  location?: string;
  remote_option?: string;
  country?: string;
  opportunity_is_demo?: number;
  candidate_name?: string;
  candidate_avatar?: string | null;
  candidate_email?: string | null;
  headline?: string;
  current_location?: string;
  passport_verification_status?: VerificationStatus;
  consent_share_contact?: number;
  consent_share_evidence?: number;
}

export interface MentorProfile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  is_demo: number;
  title: string;
  organization: string;
  country: string;
  expertise: string[];
  industries: string[];
  languages: string[];
  bio: string;
  availability_slots: string;
  max_mentees: number;
}

export interface MentorshipRequestRecord {
  id: string;
  mentor_id: string;
  candidate_id: string;
  topic: string;
  goals: string;
  preferred_slot: string;
  status: string;
  session_notes: string;
  progress_milestones: Array<{ label: string; completed: boolean }>;
  is_demo: number;
  created_at: string;
  updated_at: string;
  mentor_name?: string;
  mentor_avatar?: string | null;
  mentor_title?: string;
  mentor_org?: string;
  candidate_name?: string;
  candidate_avatar?: string | null;
  candidate_headline?: string;
  target_country?: string;
}

export interface CountryReadinessGuide {
  country_code: string;
  country_name: string;
  summary: string;
  work_auth_checklist: Array<{ id: string; title: string; detail: string }>;
  documentation_checklist: Array<{ id: string; title: string; detail: string }>;
  employer_compliance: string[];
  banking_readiness: string[];
  official_links: Array<{ label: string; url: string }>;
  updated_at: string;
}

export interface CareerPlanResponse {
  mode: 'live_gemini' | 'demonstration_fallback';
  disclaimer: string;
  suggested_career_paths: Array<{ title: string; rationale: string; readiness_level: string }>;
  missing_skills: Array<{ skill: string; priority: string; why_it_matters: string }>;
  training_recommendations: Array<{ pathway: string; provider_type: string; estimated_duration: string }>;
  cv_improvements: string[];
  interview_questions: Array<{ question: string; coaching_tip: string }>;
  development_plan_90_days: Array<{ phase: string; focus: string; action_items: string[] }>;
}

export interface ImpactAnalyticsResponse {
  metrics: Record<string, { demo: number; real: number; total: number }>;
  charts: {
    skillCategories: Array<{ name: string; count: number }>;
    verificationBreakdown: Array<{ status: string; count: number }>;
    opportunityTypes: Array<{ name: string; count: number }>;
  };
}
