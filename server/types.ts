export type UserRole = 'candidate' | 'employer' | 'mentor' | 'admin';

export type VerificationStatus =
  | 'Pending review'
  | 'Evidence submitted'
  | 'Assessed'
  | 'Verified by authorized reviewer'
  | 'Verification unsuccessful';

export type OpportunityType =
  | 'Employment'
  | 'Internship'
  | 'Fellowship'
  | 'Remote work'
  | 'Apprenticeship'
  | 'Scholarship & Training';

export type ApplicationStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Shortlisted'
  | 'Interview'
  | 'Offer'
  | 'Withdrawn'
  | 'Declined';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  is_demo: number;
  status: string;
}
