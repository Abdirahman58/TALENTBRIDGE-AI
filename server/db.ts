import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export const UPLOADS_DIRECTORY = UPLOAD_DIR;

const dbPath = path.resolve(DATA_DIR, 'talentbridge.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('candidate', 'employer', 'mentor', 'admin')),
      avatar_url TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'suspended')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS candidate_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      headline TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      current_location TEXT NOT NULL DEFAULT '',
      origin_country TEXT NOT NULL DEFAULT '',
      target_country TEXT NOT NULL DEFAULT 'Germany',
      languages TEXT NOT NULL DEFAULT '[]',
      career_interests TEXT NOT NULL DEFAULT '[]',
      years_experience INTEGER NOT NULL DEFAULT 0,
      work_authorization_status TEXT NOT NULL DEFAULT 'Assessment in progress',
      consent_employer_discovery INTEGER NOT NULL DEFAULT 1,
      consent_share_evidence INTEGER NOT NULL DEFAULT 1,
      consent_share_contact INTEGER NOT NULL DEFAULT 0,
      consent_mentor_discovery INTEGER NOT NULL DEFAULT 1,
      passport_verification_status TEXT NOT NULL DEFAULT 'Pending review',
      passport_reviewer_note TEXT NOT NULL DEFAULT '',
      passport_generated_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS candidate_education (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      institution TEXT NOT NULL,
      degree TEXT NOT NULL,
      field_of_study TEXT NOT NULL,
      country TEXT NOT NULL,
      start_year TEXT NOT NULL,
      end_year TEXT NOT NULL,
      document_missing INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'Pending review',
      reviewer_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS candidate_skills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      skill_name TEXT NOT NULL,
      category TEXT NOT NULL,
      proficiency TEXT NOT NULL CHECK(proficiency IN ('Foundational', 'Intermediate', 'Advanced', 'Master')),
      years_used INTEGER NOT NULL DEFAULT 1,
      verified_by_assessment INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS candidate_experience (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_title TEXT NOT NULL,
      organization TEXT NOT NULL,
      country TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_current INTEGER NOT NULL DEFAULT 0,
      summary TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Pending review'
    );

    CREATE TABLE IF NOT EXISTS candidate_evidence (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      evidence_type TEXT NOT NULL,
      description TEXT NOT NULL,
      file_name TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'Evidence submitted',
      reviewer_note TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_modules (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      passing_score INTEGER NOT NULL,
      questions_json TEXT NOT NULL,
      practical_prompt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessment_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      module_id TEXT NOT NULL REFERENCES assessment_modules(id) ON DELETE CASCADE,
      mcq_answers_json TEXT NOT NULL,
      mcq_score INTEGER NOT NULL,
      practical_response TEXT NOT NULL,
      experience_response TEXT NOT NULL,
      portfolio_link TEXT NOT NULL DEFAULT '',
      total_score INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Assessed',
      reviewer_feedback TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS employer_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      organization_name TEXT NOT NULL,
      industry TEXT NOT NULL,
      country TEXT NOT NULL,
      city TEXT NOT NULL,
      website TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      hiring_focus TEXT NOT NULL DEFAULT '',
      inclusion_pledge INTEGER NOT NULL DEFAULT 1,
      verified_partner INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS opportunities (
      id TEXT PRIMARY KEY,
      employer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      organization_name TEXT NOT NULL,
      opportunity_type TEXT NOT NULL,
      location TEXT NOT NULL,
      remote_option TEXT NOT NULL,
      country TEXT NOT NULL,
      description TEXT NOT NULL,
      required_skills TEXT NOT NULL DEFAULT '[]',
      preferred_qualifications TEXT NOT NULL DEFAULT '[]',
      min_experience_years INTEGER NOT NULL DEFAULT 0,
      compensation_info TEXT NOT NULL DEFAULT '',
      visa_support_note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'closed', 'flagged')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      candidate_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cover_note TEXT NOT NULL DEFAULT '',
      match_score INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Submitted',
      employer_note TEXT NOT NULL DEFAULT '',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(opportunity_id, candidate_id)
    );

    CREATE TABLE IF NOT EXISTS mentor_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      country TEXT NOT NULL,
      expertise TEXT NOT NULL DEFAULT '[]',
      industries TEXT NOT NULL DEFAULT '[]',
      languages TEXT NOT NULL DEFAULT '[]',
      bio TEXT NOT NULL DEFAULT '',
      availability_slots TEXT NOT NULL DEFAULT '',
      max_mentees INTEGER NOT NULL DEFAULT 5,
      is_demo INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS mentorship_requests (
      id TEXT PRIMARY KEY,
      mentor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      candidate_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      topic TEXT NOT NULL,
      goals TEXT NOT NULL,
      preferred_slot TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Requested',
      session_notes TEXT NOT NULL DEFAULT '',
      progress_milestones TEXT NOT NULL DEFAULT '[]',
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS country_readiness_guides (
      country_code TEXT PRIMARY KEY,
      country_name TEXT NOT NULL,
      summary TEXT NOT NULL,
      work_auth_checklist TEXT NOT NULL,
      documentation_checklist TEXT NOT NULL,
      employer_compliance TEXT NOT NULL,
      banking_readiness TEXT NOT NULL,
      official_links TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_readiness_progress (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      country_code TEXT NOT NULL REFERENCES country_readiness_guides(country_code) ON DELETE CASCADE,
      completed_items_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, country_code)
    );

    CREATE TABLE IF NOT EXISTS opportunity_reports (
      id TEXT PRIMARY KEY,
      opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Open',
      admin_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verification_logs (
      id TEXT PRIMARY KEY,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      candidate_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reviewer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      previous_status TEXT NOT NULL,
      new_status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
}
