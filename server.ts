import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  askCareerAssistantChat,
  buildFallbackCareerPlan,
  generateCareerPlan,
  type CandidateContextForAI,
} from './server/ai.ts';
import {
  createAuthMiddleware,
  hashPassword,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { db, initializeDatabase, UPLOADS_DIRECTORY } from './server/db.ts';
import { evaluateOpportunityMatch } from './server/matching.ts';
import { seedDemonstrationData } from './server/seed.ts';
import type { AuthUser, UserRole, VerificationStatus } from './server/types.ts';

dotenv.config();

initializeDatabase();
seedDemonstrationData();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

function getUserById(id: string): AuthUser | undefined {
  return db
    .prepare('SELECT id, email, full_name, role, avatar_url, is_demo, status FROM users WHERE id = ?')
    .get(id) as AuthUser | undefined;
}

const { optionalAuth, requireAuth, requireRole } = createAuthMiddleware(getUserById);

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getFullCandidateBundle(userId: string) {
  const user = db
    .prepare('SELECT id, email, full_name, role, avatar_url, is_demo, status, created_at FROM users WHERE id = ?')
    .get(userId) as (AuthUser & { created_at: string }) | undefined;
  if (!user) return null;

  const profileRow = db.prepare('SELECT * FROM candidate_profiles WHERE user_id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;
  const education = db
    .prepare('SELECT * FROM candidate_education WHERE user_id = ? ORDER BY end_year DESC')
    .all(userId);
  const skills = db
    .prepare('SELECT * FROM candidate_skills WHERE user_id = ? ORDER BY verified_by_assessment DESC, years_used DESC')
    .all(userId);
  const experience = db
    .prepare('SELECT * FROM candidate_experience WHERE user_id = ? ORDER BY start_date DESC')
    .all(userId);
  const evidence = db
    .prepare('SELECT * FROM candidate_evidence WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId);
  const assessments = db
    .prepare(
      `SELECT a.*, m.title as module_title, m.category as module_category
       FROM assessment_attempts a
       JOIN assessment_modules m ON m.id = a.module_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(userId);

  const profile = profileRow
    ? {
        ...profileRow,
        languages: safeJsonParse<string[]>(profileRow.languages as string, []),
        career_interests: safeJsonParse<string[]>(profileRow.career_interests as string, []),
      }
    : null;

  return {
    user,
    profile,
    education,
    skills,
    experience,
    evidence,
    assessments,
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'TalentBridge AI API' });
});

// Demo accounts summary (safe public fields only)
app.get('/api/auth/demo-accounts', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, email, full_name, role, avatar_url
       FROM users
       WHERE is_demo = 1 AND status = 'active'
       ORDER BY CASE role WHEN 'candidate' THEN 1 WHEN 'employer' THEN 2 WHEN 'mentor' THEN 3 ELSE 4 END`
    )
    .all();
  res.json({ accounts: rows });
});

// Standard login
app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db
    .prepare('SELECT id, email, password_hash, full_name, role, avatar_url, is_demo, status FROM users WHERE email = ?')
    .get(email) as (AuthUser & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  if (row.status !== 'active') {
    res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    return;
  }

  const user: AuthUser = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
    avatar_url: row.avatar_url,
    is_demo: row.is_demo,
    status: row.status,
  };
  const token = signAuthToken(user);
  res.json({ token, user });
});

// One-click demo account login (restricted strictly to seeded is_demo = 1 users)
app.post('/api/auth/demo-login', (req, res) => {
  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
  if (!userId) {
    res.status(400).json({ error: 'Demo user ID is required.' });
    return;
  }
  const user = db
    .prepare(
      'SELECT id, email, full_name, role, avatar_url, is_demo, status FROM users WHERE id = ? AND is_demo = 1'
    )
    .get(userId) as AuthUser | undefined;

  if (!user) {
    res.status(404).json({ error: 'Demonstration account not found.' });
    return;
  }
  const token = signAuthToken(user);
  res.json({ token, user });
});

// Public registration for candidate, employer, or mentor
app.post('/api/auth/register', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
  const role = req.body?.role as UserRole;

  if (!email || !email.includes('@') || password.length < 8 || !fullName) {
    res.status(400).json({ error: 'Valid email, full name, and password (8+ characters) are required.' });
    return;
  }
  if (!['candidate', 'employer', 'mentor'].includes(role)) {
    res.status(400).json({ error: 'Registration role must be candidate, employer, or mentor.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userId = `usr_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, avatar_url, is_demo, status, created_at)
       VALUES (?, ?, ?, ?, ?, NULL, 0, 'active', ?)`
    ).run(userId, email, passwordHash, fullName, role, now);

    if (role === 'candidate') {
      const headline = typeof req.body?.headline === 'string' ? req.body.headline.trim() : '';
      const currentLocation = typeof req.body?.current_location === 'string' ? req.body.current_location.trim() : '';
      const originCountry = typeof req.body?.origin_country === 'string' ? req.body.origin_country.trim() : '';
      const targetCountry = typeof req.body?.target_country === 'string' ? req.body.target_country.trim() : 'Germany';
      const yearsExp = Number.isFinite(Number(req.body?.years_experience)) ? Math.max(0, Number(req.body.years_experience)) : 0;

      db.prepare(
        `INSERT INTO candidate_profiles (
          user_id, headline, bio, current_location, origin_country, target_country,
          languages, career_interests, years_experience, work_authorization_status,
          consent_employer_discovery, consent_share_evidence, consent_share_contact, consent_mentor_discovery,
          passport_verification_status, passport_reviewer_note, updated_at
        ) VALUES (?, ?, '', ?, ?, ?, '["English"]', '[]', ?, 'Pending self-assessment', 1, 1, 0, 1, 'Pending review', '', ?)`
      ).run(userId, headline, currentLocation, originCountry, targetCountry, yearsExp, now);
    } else if (role === 'employer') {
      const orgName = typeof req.body?.organization_name === 'string' ? req.body.organization_name.trim() : fullName;
      const industry = typeof req.body?.industry === 'string' ? req.body.industry.trim() : 'Technology & Services';
      const country = typeof req.body?.country === 'string' ? req.body.country.trim() : 'Germany';
      const city = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
      const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

      db.prepare(
        `INSERT INTO employer_profiles (
          user_id, organization_name, industry, country, city, website, description, hiring_focus, inclusion_pledge, verified_partner
        ) VALUES (?, ?, ?, ?, ?, '', ?, 'Skills-first hiring', 1, 0)`
      ).run(userId, orgName, industry, country, city, description);
    } else if (role === 'mentor') {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : 'Industry Mentor';
      const organization = typeof req.body?.organization === 'string' ? req.body.organization.trim() : '';
      const country = typeof req.body?.country === 'string' ? req.body.country.trim() : 'Germany';
      const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim() : '';
      const expertise = Array.isArray(req.body?.expertise) ? req.body.expertise : ['Career Guidance'];

      db.prepare(
        `INSERT INTO mentor_profiles (
          user_id, title, organization, country, expertise, industries, languages, bio, availability_slots, max_mentees, is_demo
        ) VALUES (?, ?, ?, ?, ?, '[]', '["English"]', ?, 'Flexible weekly sessions', 5, 0)`
      ).run(userId, title, organization, country, JSON.stringify(expertise), bio);
    }
  });

  tx();

  const user = getUserById(userId)!;
  const token = signAuthToken(user);
  res.status(201).json({ token, user });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.authUser });
});

app.patch('/api/auth/password', requireAuth, (req: AuthenticatedRequest, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  const row = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(req.authUser!.id) as { password_hash: string };
  if (!verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.authUser!.id);
  res.json({ ok: true });
});

// Candidate Profile & Passport endpoints
app.get('/api/candidate/me', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const bundle = getFullCandidateBundle(req.authUser!.id);
  res.json(bundle);
});

app.put('/api/candidate/profile', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const now = new Date().toISOString();
  const fullName = typeof b.full_name === 'string' && b.full_name.trim() ? b.full_name.trim() : req.authUser!.full_name;
  const languages = Array.isArray(b.languages) ? b.languages.map(String) : [];
  const interests = Array.isArray(b.career_interests) ? b.career_interests.map(String) : [];
  const yearsExp = Math.max(0, Math.min(60, Number(b.years_experience) || 0));

  db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(fullName, req.authUser!.id);
  db.prepare(
    `UPDATE candidate_profiles
     SET headline = ?, bio = ?, current_location = ?, origin_country = ?, target_country = ?,
         languages = ?, career_interests = ?, years_experience = ?, work_authorization_status = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    String(b.headline ?? '').trim(),
    String(b.bio ?? '').trim(),
    String(b.current_location ?? '').trim(),
    String(b.origin_country ?? '').trim(),
    String(b.target_country ?? 'Germany').trim(),
    JSON.stringify(languages),
    JSON.stringify(interests),
    yearsExp,
    String(b.work_authorization_status ?? '').trim(),
    now,
    req.authUser!.id
  );

  res.json(getFullCandidateBundle(req.authUser!.id));
});

app.patch('/api/candidate/consent', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE candidate_profiles
     SET consent_employer_discovery = ?, consent_share_evidence = ?, consent_share_contact = ?, consent_mentor_discovery = ?, updated_at = ?
     WHERE user_id = ?`
  ).run(
    b.consent_employer_discovery ? 1 : 0,
    b.consent_share_evidence ? 1 : 0,
    b.consent_share_contact ? 1 : 0,
    b.consent_mentor_discovery ? 1 : 0,
    now,
    req.authUser!.id
  );
  res.json(getFullCandidateBundle(req.authUser!.id));
});

app.post('/api/candidate/education', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  if (!b.institution || !b.degree || !b.field_of_study) {
    res.status(400).json({ error: 'Institution, degree, and field of study are required.' });
    return;
  }
  const id = `edu_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO candidate_education (
      id, user_id, institution, degree, field_of_study, country, start_year, end_year,
      document_missing, verification_status, reviewer_note, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending review', '', ?)`
  ).run(
    id,
    req.authUser!.id,
    String(b.institution).trim(),
    String(b.degree).trim(),
    String(b.field_of_study).trim(),
    String(b.country ?? '').trim(),
    String(b.start_year ?? '').trim(),
    String(b.end_year ?? '').trim(),
    b.document_missing ? 1 : 0,
    now
  );
  res.status(201).json(getFullCandidateBundle(req.authUser!.id));
});

app.delete('/api/candidate/education/:id', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM candidate_education WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  res.json(getFullCandidateBundle(req.authUser!.id));
});

app.post('/api/candidate/skills', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  if (!b.skill_name) {
    res.status(400).json({ error: 'Skill name is required.' });
    return;
  }
  const proficiency = ['Foundational', 'Intermediate', 'Advanced', 'Master'].includes(b.proficiency)
    ? b.proficiency
    : 'Intermediate';
  const id = `sk_${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO candidate_skills (id, user_id, skill_name, category, proficiency, years_used, verified_by_assessment)
     VALUES (?, ?, ?, ?, ?, ?, 0)`
  ).run(
    id,
    req.authUser!.id,
    String(b.skill_name).trim(),
    String(b.category ?? 'Technical').trim(),
    proficiency,
    Math.max(0, Number(b.years_used) || 1)
  );
  res.status(201).json(getFullCandidateBundle(req.authUser!.id));
});

app.delete('/api/candidate/skills/:id', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM candidate_skills WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  res.json(getFullCandidateBundle(req.authUser!.id));
});

app.post('/api/candidate/experience', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  if (!b.role_title || !b.organization) {
    res.status(400).json({ error: 'Role title and organization are required.' });
    return;
  }
  const id = `exp_${crypto.randomUUID()}`;
  db.prepare(
    `INSERT INTO candidate_experience (
      id, user_id, role_title, organization, country, start_date, end_date, is_current, summary, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending review')`
  ).run(
    id,
    req.authUser!.id,
    String(b.role_title).trim(),
    String(b.organization).trim(),
    String(b.country ?? '').trim(),
    String(b.start_date ?? '').trim(),
    b.is_current ? 'Present' : String(b.end_date ?? '').trim(),
    b.is_current ? 1 : 0,
    String(b.summary ?? '').trim()
  );
  res.status(201).json(getFullCandidateBundle(req.authUser!.id));
});

app.delete('/api/candidate/experience/:id', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM candidate_experience WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  res.json(getFullCandidateBundle(req.authUser!.id));
});

const ALLOWED_UPLOAD_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/plain',
]);

app.post('/api/candidate/evidence', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const evidenceType = typeof b.evidence_type === 'string' ? b.evidence_type.trim() : 'Work Sample';
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  const fileName = typeof b.file_name === 'string' ? path.basename(b.file_name.trim()) : 'evidence.pdf';
  const mimeType = typeof b.mime_type === 'string' ? b.mime_type : 'application/pdf';
  const fileBase64 = typeof b.file_base64 === 'string' ? b.file_base64 : '';

  if (!title) {
    res.status(400).json({ error: 'Evidence title is required.' });
    return;
  }

  let storedFilename = 'metadata_only';
  let fileSize = 0;

  if (fileBase64) {
    if (!ALLOWED_UPLOAD_MIMES.has(mimeType)) {
      res.status(400).json({ error: 'Unsupported file type. Allowed formats: PDF, PNG, JPEG, TXT.' });
      return;
    }
    const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'File exceeds 4MB maximum size.' });
      return;
    }
    const ext =
      mimeType === 'application/pdf'
        ? '.pdf'
        : mimeType === 'image/png'
          ? '.png'
          : mimeType === 'image/jpeg'
            ? '.jpg'
            : '.txt';
    storedFilename = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIRECTORY, storedFilename);
    if (!targetPath.startsWith(UPLOADS_DIRECTORY + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);
    fileSize = buffer.length;
  }

  const id = `ev_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO candidate_evidence (
      id, user_id, title, evidence_type, description, file_name, stored_filename, mime_type, file_size,
      verification_status, reviewer_note, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Evidence submitted', 'Pending authorized reviewer inspection.', 0, ?)`
  ).run(id, req.authUser!.id, title, evidenceType, description, fileName, storedFilename, mimeType, fileSize, now);

  // Move passport status from Pending review to Evidence submitted if still Pending review
  db.prepare(
    `UPDATE candidate_profiles
     SET passport_verification_status = CASE WHEN passport_verification_status = 'Pending review' THEN 'Evidence submitted' ELSE passport_verification_status END,
         updated_at = ?
     WHERE user_id = ?`
  ).run(now, req.authUser!.id);

  res.status(201).json(getFullCandidateBundle(req.authUser!.id));
});

app.delete('/api/candidate/evidence/:id', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT stored_filename FROM candidate_evidence WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.authUser!.id) as { stored_filename: string } | undefined;
  if (row && row.stored_filename && row.stored_filename !== 'demo_placeholder' && row.stored_filename !== 'metadata_only') {
    const filePath = path.resolve(UPLOADS_DIRECTORY, row.stored_filename);
    if (filePath.startsWith(UPLOADS_DIRECTORY + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
  db.prepare('DELETE FROM candidate_evidence WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  res.json(getFullCandidateBundle(req.authUser!.id));
});

app.get('/api/uploads/:evidenceId', requireAuth, (req: AuthenticatedRequest, res) => {
  const ev = db.prepare('SELECT * FROM candidate_evidence WHERE id = ?').get(req.params.evidenceId) as
    | { user_id: string; stored_filename: string; file_name: string; mime_type: string }
    | undefined;
  if (!ev) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const requester = req.authUser!;
  let authorized = requester.id === ev.user_id || requester.role === 'admin';
  if (!authorized && requester.role === 'employer') {
    const profile = db
      .prepare('SELECT consent_employer_discovery, consent_share_evidence FROM candidate_profiles WHERE user_id = ?')
      .get(ev.user_id) as { consent_employer_discovery: number; consent_share_evidence: number } | undefined;
    if (profile?.consent_employer_discovery && profile?.consent_share_evidence) {
      authorized = true;
    }
  }
  if (!authorized) {
    res.status(403).json({ error: 'Candidate has not granted consent to view this evidence file.' });
    return;
  }

  if (ev.stored_filename === 'demo_placeholder' || ev.stored_filename === 'metadata_only') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      `TalentBridge AI — Demonstration Evidence Summary\nFilename: ${ev.file_name}\nNote: This is a demonstration placeholder file generated for sample showcase purposes.`
    );
    return;
  }

  const resolvedPath = path.resolve(UPLOADS_DIRECTORY, ev.stored_filename);
  if (!resolvedPath.startsWith(UPLOADS_DIRECTORY + path.sep) || !fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'Stored file unavailable.' });
    return;
  }

  res.setHeader('Content-Type', ev.mime_type);
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(ev.file_name)}"`);
  res.sendFile(resolvedPath);
});

app.post('/api/candidate/passport/generate', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const now = new Date().toISOString();
  db.prepare('UPDATE candidate_profiles SET passport_generated_at = ?, updated_at = ? WHERE user_id = ?').run(
    now,
    now,
    req.authUser!.id
  );
  res.json(getFullCandidateBundle(req.authUser!.id));
});

// Skills Assessment endpoints
app.get('/api/assessments/modules', (_req, res) => {
  const rows = db.prepare('SELECT * FROM assessment_modules').all() as Array<Record<string, unknown>>;
  const modules = rows.map((r) => ({
    ...r,
    questions: safeJsonParse<Array<{ id: string; question: string; options: string[]; correctIndex: number }>>(
      r.questions_json as string,
      []
    ).map((q) => ({ id: q.id, question: q.question, options: q.options })),
  }));
  res.json({ modules });
});

app.get('/api/assessments/attempts', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, m.title as module_title, m.category as module_category
       FROM assessment_attempts a
       JOIN assessment_modules m ON m.id = a.module_id
       WHERE a.user_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(req.authUser!.id);
  res.json({ attempts: rows });
});

app.post('/api/assessments/submit', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const moduleId = typeof req.body?.module_id === 'string' ? req.body.module_id : '';
  const answers = Array.isArray(req.body?.mcq_answers) ? req.body.mcq_answers.map(Number) : [];
  const practicalResponse = typeof req.body?.practical_response === 'string' ? req.body.practical_response.trim() : '';
  const experienceResponse = typeof req.body?.experience_response === 'string' ? req.body.experience_response.trim() : '';
  const portfolioLink = typeof req.body?.portfolio_link === 'string' ? req.body.portfolio_link.trim() : '';

  const mod = db.prepare('SELECT * FROM assessment_modules WHERE id = ?').get(moduleId) as
    | { id: string; category: string; title: string; questions_json: string; passing_score: number }
    | undefined;
  if (!mod) {
    res.status(404).json({ error: 'Assessment module not found.' });
    return;
  }
  if (practicalResponse.length < 30 || experienceResponse.length < 20) {
    res.status(400).json({
      error: 'Please provide detailed practical scenario and experience responses (at least 30 and 20 characters).',
    });
    return;
  }

  const questions = safeJsonParse<Array<{ correctIndex: number }>>(mod.questions_json, []);
  let correct = 0;
  questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) correct += 1;
  });
  const mcqScore = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;

  // Practical + experience completeness score (weighted 40% alongside 60% technical MCQ)
  const practicalDepth = Math.min(100, Math.round((practicalResponse.length / 220) * 80 + (portfolioLink ? 20 : 10)));
  const experienceDepth = Math.min(100, Math.round((experienceResponse.length / 150) * 100));
  const combinedPractical = Math.round(practicalDepth * 0.65 + experienceDepth * 0.35);
  const totalScore = Math.round(mcqScore * 0.6 + combinedPractical * 0.4);

  const status: VerificationStatus = totalScore >= mod.passing_score ? 'Assessed' : 'Pending review';
  const autoFeedback =
    totalScore >= mod.passing_score
      ? `Automated technical benchmark passed (${mcqScore}% knowledge accuracy). Practical submission queued for optional authorized reviewer endorsement.`
      : `Technical score ${mcqScore}%. Additional practical detail or targeted preparation recommended before re-submission.`;

  const attemptId = `att_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(
    `INSERT INTO assessment_attempts (
      id, user_id, module_id, mcq_answers_json, mcq_score, practical_response, experience_response,
      portfolio_link, total_score, status, reviewer_feedback, reviewed_by, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?)`
  ).run(
    attemptId,
    req.authUser!.id,
    mod.id,
    JSON.stringify(answers),
    mcqScore,
    practicalResponse,
    experienceResponse,
    portfolioLink,
    totalScore,
    status,
    autoFeedback,
    now
  );

  // Mark matching category skills as assessed & update passport status if still Pending/Evidence submitted
  if (totalScore >= mod.passing_score) {
    db.prepare(
      `UPDATE candidate_skills SET verified_by_assessment = 1 WHERE user_id = ? AND lower(category) LIKE ?`
    ).run(req.authUser!.id, `%${mod.category.split(' ')[0].toLowerCase()}%`);

    db.prepare(
      `UPDATE candidate_profiles
       SET passport_verification_status = CASE
         WHEN passport_verification_status IN ('Pending review', 'Evidence submitted') THEN 'Assessed'
         ELSE passport_verification_status
       END,
       updated_at = ?
       WHERE user_id = ?`
    ).run(now, req.authUser!.id);
  }

  const created = db
    .prepare(
      `SELECT a.*, m.title as module_title, m.category as module_category
       FROM assessment_attempts a
       JOIN assessment_modules m ON m.id = a.module_id
       WHERE a.id = ?`
    )
    .get(attemptId);

  res.status(201).json({ attempt: created });
});

// AI Career Assistant endpoints (server-side Gemini + grounded fallback)
function buildAIContext(userId: string): CandidateContextForAI {
  const bundle = getFullCandidateBundle(userId);
  const p = (bundle?.profile || {}) as Record<string, unknown>;
  return {
    full_name: bundle?.user.full_name || 'Candidate',
    headline: String(p.headline || ''),
    bio: String(p.bio || ''),
    current_location: String(p.current_location || ''),
    target_country: String(p.target_country || 'Germany'),
    years_experience: Number(p.years_experience || 0),
    career_interests: (p.career_interests as string[]) || [],
    skills: (bundle?.skills as CandidateContextForAI['skills']) || [],
    education: (bundle?.education as CandidateContextForAI['education']) || [],
    experience: (bundle?.experience as CandidateContextForAI['experience']) || [],
    assessments: ((bundle?.assessments as Array<{ module_title: string; total_score: number; status: string }>) || []).map(
      (a) => ({
        title: a.module_title,
        total_score: a.total_score,
        status: a.status,
      })
    ),
  };
}

app.post('/api/ai/career-plan', requireAuth, requireRole('candidate'), async (req: AuthenticatedRequest, res) => {
  try {
    const focusGoal = typeof req.body?.focusGoal === 'string' ? req.body.focusGoal.trim() : '';
    const ctx = buildAIContext(req.authUser!.id);
    const plan = await generateCareerPlan(ctx, focusGoal);
    res.json(plan);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to generate career plan.';
    res.status(502).json({ error: `AI Career Assistant unavailable: ${message}` });
  }
});

app.post('/api/ai/career-plan/demo', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const focusGoal = typeof req.body?.focusGoal === 'string' ? req.body.focusGoal.trim() : '';
  const ctx = buildAIContext(req.authUser!.id);
  res.json(buildFallbackCareerPlan(ctx, focusGoal));
});

app.post('/api/ai/chat', requireAuth, requireRole('candidate'), async (req: AuthenticatedRequest, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }
    const ctx = buildAIContext(req.authUser!.id);
    const result = await askCareerAssistantChat(ctx, message, history);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to complete chat request.';
    res.status(502).json({ error: `AI Career Assistant error: ${message}` });
  }
});

// Opportunities Marketplace & Smart Matching
app.get('/api/opportunities', optionalAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(`SELECT * FROM opportunities WHERE status = 'active' ORDER BY created_at DESC`)
    .all() as Array<Record<string, unknown>>;

  let candidateInput: Parameters<typeof evaluateOpportunityMatch>[0] | null = null;
  const appliedMap = new Map<string, string>();

  if (req.authUser?.role === 'candidate') {
    const bundle = getFullCandidateBundle(req.authUser.id);
    const p = (bundle?.profile || {}) as Record<string, unknown>;
    const skills = ((bundle?.skills as Array<{ skill_name: string }>) || []).map((s) => s.skill_name);
    const assessments = (bundle?.assessments as Array<{ status: string }>) || [];
    candidateInput = {
      skills,
      years_experience: Number(p.years_experience || 0),
      target_country: String(p.target_country || ''),
      current_location: String(p.current_location || ''),
      career_interests: (p.career_interests as string[]) || [],
      has_verified_assessment: assessments.some(
        (a) => a.status === 'Assessed' || a.status === 'Verified by authorized reviewer'
      ),
      education_count: (bundle?.education || []).length,
    };

    const apps = db
      .prepare('SELECT opportunity_id, status FROM applications WHERE candidate_id = ?')
      .all(req.authUser.id) as Array<{ opportunity_id: string; status: string }>;
    for (const a of apps) appliedMap.set(a.opportunity_id, a.status);
  }

  const opportunities = rows.map((r) => {
    const reqSkills = safeJsonParse<string[]>(r.required_skills as string, []);
    const prefQuals = safeJsonParse<string[]>(r.preferred_qualifications as string, []);
    const base = {
      ...r,
      required_skills: reqSkills,
      preferred_qualifications: prefQuals,
      application_status: appliedMap.get(String(r.id)) || null,
    };

    if (candidateInput) {
      const match = evaluateOpportunityMatch(candidateInput, {
        title: String(r.title),
        opportunity_type: String(r.opportunity_type),
        location: String(r.location),
        remote_option: String(r.remote_option),
        country: String(r.country),
        required_skills: reqSkills,
        min_experience_years: Number(r.min_experience_years || 0),
      });
      return { ...base, match };
    }
    return { ...base, match: null };
  });

  if (candidateInput) {
    opportunities.sort((a, b) => (b.match?.match_score || 0) - (a.match?.match_score || 0));
  }

  res.json({ opportunities });
});

app.get('/api/opportunities/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
  const row = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  const reqSkills = safeJsonParse<string[]>(row.required_skills as string, []);
  const prefQuals = safeJsonParse<string[]>(row.preferred_qualifications as string, []);

  let match = null;
  let application = null;

  if (req.authUser?.role === 'candidate') {
    const bundle = getFullCandidateBundle(req.authUser.id);
    const p = (bundle?.profile || {}) as Record<string, unknown>;
    const skills = ((bundle?.skills as Array<{ skill_name: string }>) || []).map((s) => s.skill_name);
    const assessments = (bundle?.assessments as Array<{ status: string }>) || [];
    match = evaluateOpportunityMatch(
      {
        skills,
        years_experience: Number(p.years_experience || 0),
        target_country: String(p.target_country || ''),
        current_location: String(p.current_location || ''),
        career_interests: (p.career_interests as string[]) || [],
        has_verified_assessment: assessments.some(
          (a) => a.status === 'Assessed' || a.status === 'Verified by authorized reviewer'
        ),
        education_count: (bundle?.education || []).length,
      },
      {
        title: String(row.title),
        opportunity_type: String(row.opportunity_type),
        location: String(row.location),
        remote_option: String(row.remote_option),
        country: String(row.country),
        required_skills: reqSkills,
        min_experience_years: Number(row.min_experience_years || 0),
      }
    );
    application = db
      .prepare('SELECT * FROM applications WHERE opportunity_id = ? AND candidate_id = ?')
      .get(row.id, req.authUser.id);
  }

  res.json({
    opportunity: {
      ...row,
      required_skills: reqSkills,
      preferred_qualifications: prefQuals,
      match,
      application,
    },
  });
});

app.post('/api/opportunities', requireAuth, requireRole('employer', 'admin'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  if (!b.title || !b.opportunity_type || !b.location || !b.country || !b.description) {
    res.status(400).json({ error: 'Title, type, location, country, and description are required.' });
    return;
  }

  const empProfile = db
    .prepare('SELECT organization_name FROM employer_profiles WHERE user_id = ?')
    .get(req.authUser!.id) as { organization_name: string } | undefined;

  const orgName = String(b.organization_name || empProfile?.organization_name || req.authUser!.full_name).trim();
  const id = `opp_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const reqSkills = Array.isArray(b.required_skills)
    ? b.required_skills.map(String).filter(Boolean)
    : String(b.required_skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const prefQuals = Array.isArray(b.preferred_qualifications)
    ? b.preferred_qualifications.map(String).filter(Boolean)
    : String(b.preferred_qualifications || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(
    `INSERT INTO opportunities (
      id, employer_id, title, organization_name, opportunity_type, location, remote_option, country,
      description, required_skills, preferred_qualifications, min_experience_years,
      compensation_info, visa_support_note, status, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?)`
  ).run(
    id,
    req.authUser!.id,
    String(b.title).trim(),
    orgName,
    String(b.opportunity_type).trim(),
    String(b.location).trim(),
    String(b.remote_option || 'On-site').trim(),
    String(b.country).trim(),
    String(b.description).trim(),
    JSON.stringify(reqSkills),
    JSON.stringify(prefQuals),
    Math.max(0, Number(b.min_experience_years) || 0),
    String(b.compensation_info || '').trim(),
    String(b.visa_support_note || '').trim(),
    now
  );

  const created = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(id);
  res.status(201).json({ opportunity: created });
});

app.post('/api/opportunities/:id/apply', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const opp = db.prepare("SELECT * FROM opportunities WHERE id = ? AND status = 'active'").get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!opp) {
    res.status(404).json({ error: 'Active opportunity not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM applications WHERE opportunity_id = ? AND candidate_id = ?')
    .get(opp.id, req.authUser!.id);
  if (existing) {
    res.status(409).json({ error: 'You have already applied to this opportunity.' });
    return;
  }

  const bundle = getFullCandidateBundle(req.authUser!.id);
  const p = (bundle?.profile || {}) as Record<string, unknown>;
  const skills = ((bundle?.skills as Array<{ skill_name: string }>) || []).map((s) => s.skill_name);
  const assessments = (bundle?.assessments as Array<{ status: string }>) || [];
  const match = evaluateOpportunityMatch(
    {
      skills,
      years_experience: Number(p.years_experience || 0),
      target_country: String(p.target_country || ''),
      current_location: String(p.current_location || ''),
      career_interests: (p.career_interests as string[]) || [],
      has_verified_assessment: assessments.some(
        (a) => a.status === 'Assessed' || a.status === 'Verified by authorized reviewer'
      ),
      education_count: (bundle?.education || []).length,
    },
    {
      title: String(opp.title),
      opportunity_type: String(opp.opportunity_type),
      location: String(opp.location),
      remote_option: String(opp.remote_option),
      country: String(opp.country),
      required_skills: safeJsonParse<string[]>(opp.required_skills as string, []),
      min_experience_years: Number(opp.min_experience_years || 0),
    }
  );

  const id = `app_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const coverNote = typeof req.body?.cover_note === 'string' ? req.body.cover_note.trim() : '';

  db.prepare(
    `INSERT INTO applications (id, opportunity_id, candidate_id, cover_note, match_score, status, employer_note, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'Submitted', '', 0, ?, ?)`
  ).run(id, opp.id, req.authUser!.id, coverNote, match.match_score, now, now);

  const appRow = db.prepare('SELECT * FROM applications WHERE id = ?').get(id);
  res.status(201).json({ application: appRow });
});

app.post('/api/opportunities/:id/report', requireAuth, (req: AuthenticatedRequest, res) => {
  const opp = db.prepare('SELECT id FROM opportunities WHERE id = ?').get(req.params.id);
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  const details = typeof req.body?.details === 'string' ? req.body.details.trim() : '';
  if (!reason) {
    res.status(400).json({ error: 'Report reason is required.' });
    return;
  }
  const id = `rep_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO opportunity_reports (id, opportunity_id, reporter_id, reason, details, status, admin_note, created_at)
     VALUES (?, ?, ?, ?, ?, 'Open', '', ?)`
  ).run(id, req.params.id, req.authUser!.id, reason, details, now);
  res.status(201).json({ ok: true, id });
});

// Candidate Applications
app.get('/api/applications/me', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, o.title as opportunity_title, o.organization_name, o.opportunity_type, o.location, o.remote_option, o.country, o.is_demo as opportunity_is_demo
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.candidate_id = ?
       ORDER BY a.updated_at DESC`
    )
    .all(req.authUser!.id);
  res.json({ applications: rows });
});

app.patch('/api/applications/:id/withdraw', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const now = new Date().toISOString();
  const result = db
    .prepare("UPDATE applications SET status = 'Withdrawn', updated_at = ? WHERE id = ? AND candidate_id = ?")
    .run(now, req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  res.json({ ok: true });
});

// Employer Dashboard & Candidate Discovery (consent-enforced)
app.get('/api/employer/dashboard', requireAuth, requireRole('employer', 'admin'), (req: AuthenticatedRequest, res) => {
  const profile = db.prepare('SELECT * FROM employer_profiles WHERE user_id = ?').get(req.authUser!.id) || null;
  const opportunities = (
    req.authUser!.role === 'admin'
      ? db.prepare('SELECT * FROM opportunities ORDER BY created_at DESC').all()
      : db.prepare('SELECT * FROM opportunities WHERE employer_id = ? ORDER BY created_at DESC').all(req.authUser!.id)
  ) as Array<Record<string, unknown>>;

  const appsQuery =
    req.authUser!.role === 'admin'
      ? `SELECT a.*, o.title as opportunity_title, u.full_name as candidate_name, u.avatar_url as candidate_avatar,
                cp.headline, cp.current_location, cp.passport_verification_status, cp.consent_share_contact, cp.consent_share_evidence,
                CASE WHEN cp.consent_share_contact = 1 THEN u.email ELSE NULL END as candidate_email
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         JOIN users u ON u.id = a.candidate_id
         LEFT JOIN candidate_profiles cp ON cp.user_id = u.id
         ORDER BY a.updated_at DESC`
      : `SELECT a.*, o.title as opportunity_title, u.full_name as candidate_name, u.avatar_url as candidate_avatar,
                cp.headline, cp.current_location, cp.passport_verification_status, cp.consent_share_contact, cp.consent_share_evidence,
                CASE WHEN cp.consent_share_contact = 1 THEN u.email ELSE NULL END as candidate_email
         FROM applications a
         JOIN opportunities o ON o.id = a.opportunity_id
         JOIN users u ON u.id = a.candidate_id
         LEFT JOIN candidate_profiles cp ON cp.user_id = u.id
         WHERE o.employer_id = ?
         ORDER BY a.updated_at DESC`;

  const applications =
    req.authUser!.role === 'admin' ? db.prepare(appsQuery).all() : db.prepare(appsQuery).all(req.authUser!.id);

  res.json({
    profile,
    opportunities: opportunities.map((o) => ({
      ...o,
      required_skills: safeJsonParse<string[]>(o.required_skills as string, []),
      preferred_qualifications: safeJsonParse<string[]>(o.preferred_qualifications as string, []),
    })),
    applications,
  });
});

app.patch('/api/employer/applications/:id', requireAuth, requireRole('employer', 'admin'), (req: AuthenticatedRequest, res) => {
  const status = req.body?.status;
  const employerNote = typeof req.body?.employer_note === 'string' ? req.body.employer_note.trim() : '';
  const validStatuses = ['Submitted', 'Under Review', 'Shortlisted', 'Interview', 'Offer', 'Declined'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }

  const appRow = db
    .prepare(
      `SELECT a.id, o.employer_id FROM applications a JOIN opportunities o ON o.id = a.opportunity_id WHERE a.id = ?`
    )
    .get(req.params.id) as { id: string; employer_id: string } | undefined;

  if (!appRow) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  if (req.authUser!.role !== 'admin' && appRow.employer_id !== req.authUser!.id) {
    res.status(403).json({ error: 'Not authorized to manage this application.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE applications SET status = ?, employer_note = ?, updated_at = ? WHERE id = ?').run(
    status,
    employerNote,
    now,
    req.params.id
  );
  res.json({ ok: true });
});

app.get('/api/candidates/discover', requireAuth, requireRole('employer', 'admin'), (req: AuthenticatedRequest, res) => {
  const isAdmin = req.authUser!.role === 'admin';
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.avatar_url, u.is_demo,
              CASE WHEN cp.consent_share_contact = 1 OR ? = 1 THEN u.email ELSE NULL END as email,
              cp.*
       FROM users u
       JOIN candidate_profiles cp ON cp.user_id = u.id
       WHERE u.role = 'candidate' AND u.status = 'active'
         AND (? = 1 OR cp.consent_employer_discovery = 1)
       ORDER BY cp.updated_at DESC`
    )
    .all(isAdmin ? 1 : 0, isAdmin ? 1 : 0) as Array<Record<string, unknown>>;

  const candidates = rows.map((r) => {
    const skills = db.prepare('SELECT * FROM candidate_skills WHERE user_id = ?').all(r.id);
    const assessments = db
      .prepare(
        `SELECT a.id, a.total_score, a.status, m.title as module_title, m.category as module_category
         FROM assessment_attempts a
         JOIN assessment_modules m ON m.id = a.module_id
         WHERE a.user_id = ?`
      )
      .all(r.id);
    return {
      ...r,
      languages: safeJsonParse<string[]>(r.languages as string, []),
      career_interests: safeJsonParse<string[]>(r.career_interests as string, []),
      skills,
      assessments: isAdmin || r.consent_share_evidence ? assessments : [],
    };
  });

  res.json({ candidates });
});

app.get('/api/candidates/:id/passport', requireAuth, (req: AuthenticatedRequest, res) => {
  const targetId = req.params.id;
  const requester = req.authUser!;
  const bundle = getFullCandidateBundle(targetId);
  if (!bundle || bundle.user.role !== 'candidate') {
    res.status(404).json({ error: 'Candidate passport not found.' });
    return;
  }

  const profile = bundle.profile as Record<string, unknown>;
  if (requester.id === targetId || requester.role === 'admin') {
    res.json(bundle);
    return;
  }

  if (requester.role === 'employer') {
    const hasApplied = db
      .prepare(
        `SELECT 1 FROM applications a JOIN opportunities o ON o.id = a.opportunity_id
         WHERE a.candidate_id = ? AND o.employer_id = ?`
      )
      .get(targetId, requester.id);

    if (!profile.consent_employer_discovery && !hasApplied) {
      res.status(403).json({ error: 'Candidate has restricted employer discovery visibility.' });
      return;
    }

    const sanitized = {
      ...bundle,
      user: {
        ...bundle.user,
        email: profile.consent_share_contact ? bundle.user.email : 'Protected by candidate privacy consent',
      },
      evidence: profile.consent_share_evidence ? bundle.evidence : [],
      assessments: profile.consent_share_evidence ? bundle.assessments : [],
    };
    res.json(sanitized);
    return;
  }

  res.status(403).json({ error: 'Access restricted.' });
});

// Mentorship & Networking
app.get('/api/mentors', optionalAuth, (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.id, u.full_name, u.avatar_url, u.is_demo, mp.*
       FROM users u
       JOIN mentor_profiles mp ON mp.user_id = u.id
       WHERE u.role = 'mentor' AND u.status = 'active'`
    )
    .all() as Array<Record<string, unknown>>;

  const mentors = rows.map((m) => ({
    ...m,
    expertise: safeJsonParse<string[]>(m.expertise as string, []),
    industries: safeJsonParse<string[]>(m.industries as string, []),
    languages: safeJsonParse<string[]>(m.languages as string, []),
  }));
  res.json({ mentors });
});

app.put('/api/mentor/profile', requireAuth, requireRole('mentor'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  db.prepare(
    `UPDATE mentor_profiles
     SET title = ?, organization = ?, country = ?, expertise = ?, industries = ?, languages = ?, bio = ?, availability_slots = ?, max_mentees = ?
     WHERE user_id = ?`
  ).run(
    String(b.title || '').trim(),
    String(b.organization || '').trim(),
    String(b.country || '').trim(),
    JSON.stringify(Array.isArray(b.expertise) ? b.expertise : []),
    JSON.stringify(Array.isArray(b.industries) ? b.industries : []),
    JSON.stringify(Array.isArray(b.languages) ? b.languages : []),
    String(b.bio || '').trim(),
    String(b.availability_slots || '').trim(),
    Math.max(1, Math.min(20, Number(b.max_mentees) || 5)),
    req.authUser!.id
  );
  res.json({ ok: true });
});

app.get('/api/mentorship/requests', requireAuth, (req: AuthenticatedRequest, res) => {
  let rows: Array<Record<string, unknown>> = [];
  if (req.authUser!.role === 'candidate') {
    rows = db
      .prepare(
        `SELECT mr.*, u.full_name as mentor_name, u.avatar_url as mentor_avatar, mp.title as mentor_title, mp.organization as mentor_org
         FROM mentorship_requests mr
         JOIN users u ON u.id = mr.mentor_id
         LEFT JOIN mentor_profiles mp ON mp.user_id = mr.mentor_id
         WHERE mr.candidate_id = ?
         ORDER BY mr.updated_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;
  } else if (req.authUser!.role === 'mentor') {
    rows = db
      .prepare(
        `SELECT mr.*, u.full_name as candidate_name, u.avatar_url as candidate_avatar, cp.headline as candidate_headline, cp.target_country
         FROM mentorship_requests mr
         JOIN users u ON u.id = mr.candidate_id
         LEFT JOIN candidate_profiles cp ON cp.user_id = mr.candidate_id
         WHERE mr.mentor_id = ?
         ORDER BY mr.updated_at DESC`
      )
      .all(req.authUser!.id) as Array<Record<string, unknown>>;
  } else if (req.authUser!.role === 'admin') {
    rows = db
      .prepare(
        `SELECT mr.*, cu.full_name as candidate_name, mu.full_name as mentor_name
         FROM mentorship_requests mr
         JOIN users cu ON cu.id = mr.candidate_id
         JOIN users mu ON mu.id = mr.mentor_id
         ORDER BY mr.updated_at DESC`
      )
      .all() as Array<Record<string, unknown>>;
  }

  res.json({
    requests: rows.map((r) => ({
      ...r,
      progress_milestones: safeJsonParse<Array<{ label: string; completed: boolean }>>(
        r.progress_milestones as string,
        []
      ),
    })),
  });
});

app.post('/api/mentorship/requests', requireAuth, requireRole('candidate'), (req: AuthenticatedRequest, res) => {
  const b = req.body || {};
  if (!b.mentor_id || !b.topic || !b.goals) {
    res.status(400).json({ error: 'Mentor, topic, and mentoring goals are required.' });
    return;
  }
  const id = `mreq_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const defaultMilestones = [
    { label: 'Discovery & Skills Alignment', completed: false },
    { label: 'Portfolio / CV Feedback', completed: false },
    { label: 'Mock Interview or Next-Step Plan', completed: false },
  ];
  db.prepare(
    `INSERT INTO mentorship_requests (
      id, mentor_id, candidate_id, topic, goals, preferred_slot, status, session_notes, progress_milestones, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Requested', '', ?, 0, ?, ?)`
  ).run(
    id,
    String(b.mentor_id),
    req.authUser!.id,
    String(b.topic).trim(),
    String(b.goals).trim(),
    String(b.preferred_slot || 'Flexible').trim(),
    JSON.stringify(defaultMilestones),
    now,
    now
  );
  res.status(201).json({ id, ok: true });
});

app.patch('/api/mentorship/requests/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM mentorship_requests WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Mentorship request not found.' });
    return;
  }
  const requester = req.authUser!;
  if (
    requester.role !== 'admin' &&
    existing.mentor_id !== requester.id &&
    existing.candidate_id !== requester.id
  ) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  const b = req.body || {};
  const nextStatus =
    requester.role === 'mentor' || requester.role === 'admin'
      ? String(b.status || existing.status)
      : String(existing.status);
  const nextNotes =
    typeof b.session_notes === 'string' ? b.session_notes : String(existing.session_notes || '');
  const nextMilestones = Array.isArray(b.progress_milestones)
    ? JSON.stringify(b.progress_milestones)
    : String(existing.progress_milestones || '[]');
  const now = new Date().toISOString();

  db.prepare(
    'UPDATE mentorship_requests SET status = ?, session_notes = ?, progress_milestones = ?, updated_at = ? WHERE id = ?'
  ).run(nextStatus, nextNotes, nextMilestones, now, req.params.id);

  res.json({ ok: true });
});

// Legal & Financial Readiness
app.get('/api/readiness/guides', (_req, res) => {
  const rows = db.prepare('SELECT * FROM country_readiness_guides ORDER BY country_name ASC').all() as Array<
    Record<string, unknown>
  >;
  const guides = rows.map((g) => ({
    ...g,
    work_auth_checklist: safeJsonParse(g.work_auth_checklist as string, []),
    documentation_checklist: safeJsonParse(g.documentation_checklist as string, []),
    employer_compliance: safeJsonParse(g.employer_compliance as string, []),
    banking_readiness: safeJsonParse(g.banking_readiness as string, []),
    official_links: safeJsonParse(g.official_links as string, []),
  }));
  res.json({ guides });
});

app.get('/api/readiness/progress', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT country_code, completed_items_json FROM user_readiness_progress WHERE user_id = ?')
    .all(req.authUser!.id) as Array<{ country_code: string; completed_items_json: string }>;
  const progress: Record<string, string[]> = {};
  for (const r of rows) {
    progress[r.country_code] = safeJsonParse<string[]>(r.completed_items_json, []);
  }
  res.json({ progress });
});

app.put('/api/readiness/progress/:countryCode', requireAuth, (req: AuthenticatedRequest, res) => {
  const countryCode = String(req.params.countryCode).toUpperCase();
  const completedItems = Array.isArray(req.body?.completed_items) ? req.body.completed_items.map(String) : [];
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO user_readiness_progress (user_id, country_code, completed_items_json, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, country_code) DO UPDATE SET completed_items_json = excluded.completed_items_json, updated_at = excluded.updated_at`
  ).run(req.authUser!.id, countryCode, JSON.stringify(completedItems), now);
  res.json({ ok: true });
});

// Admin endpoints
app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const users = db
    .prepare('SELECT id, email, full_name, role, is_demo, status, created_at FROM users ORDER BY created_at DESC')
    .all();
  const passports = db
    .prepare(
      `SELECT cp.user_id, u.full_name, u.email, u.is_demo, cp.headline, cp.target_country,
              cp.passport_verification_status, cp.passport_reviewer_note, cp.updated_at
       FROM candidate_profiles cp
       JOIN users u ON u.id = cp.user_id
       ORDER BY cp.updated_at DESC`
    )
    .all();
  const evidence = db
    .prepare(
      `SELECT ev.*, u.full_name as candidate_name
       FROM candidate_evidence ev
       JOIN users u ON u.id = ev.user_id
       ORDER BY ev.created_at DESC`
    )
    .all();
  const assessments = db
    .prepare(
      `SELECT a.*, u.full_name as candidate_name, m.title as module_title, m.category as module_category
       FROM assessment_attempts a
       JOIN users u ON u.id = a.user_id
       JOIN assessment_modules m ON m.id = a.module_id
       ORDER BY a.created_at DESC`
    )
    .all();
  const reports = db
    .prepare(
      `SELECT r.*, o.title as opportunity_title, o.organization_name, o.status as opportunity_status, u.full_name as reporter_name
       FROM opportunity_reports r
       JOIN opportunities o ON o.id = r.opportunity_id
       JOIN users u ON u.id = r.reporter_id
       ORDER BY r.created_at DESC`
    )
    .all();
  const logs = db
    .prepare(
      `SELECT vl.*, cu.full_name as candidate_name, ru.full_name as reviewer_name
       FROM verification_logs vl
       JOIN users cu ON cu.id = vl.candidate_id
       JOIN users ru ON ru.id = vl.reviewer_id
       ORDER BY vl.created_at DESC
       LIMIT 30`
    )
    .all();

  res.json({ users, passports, evidence, assessments, reports, logs });
});

app.patch('/api/admin/users/:id/status', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
  const status = req.body?.status;
  if (!['active', 'suspended'].includes(status)) {
    res.status(400).json({ error: 'Invalid user status.' });
    return;
  }
  if (req.params.id === req.authUser!.id) {
    res.status(400).json({ error: 'You cannot suspend your own administrator account.' });
    return;
  }
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});

app.patch('/api/admin/verifications', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
  const targetType = req.body?.target_type as 'passport' | 'evidence' | 'assessment' | 'education';
  const targetId = String(req.body?.target_id || '');
  const newStatus = req.body?.new_status as VerificationStatus;
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

  const validStatuses: VerificationStatus[] = [
    'Pending review',
    'Evidence submitted',
    'Assessed',
    'Verified by authorized reviewer',
    'Verification unsuccessful',
  ];
  if (!validStatuses.includes(newStatus)) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }

  const now = new Date().toISOString();
  let candidateId = '';
  let prevStatus = '';

  if (targetType === 'passport') {
    const row = db
      .prepare('SELECT user_id, passport_verification_status FROM candidate_profiles WHERE user_id = ?')
      .get(targetId) as { user_id: string; passport_verification_status: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Passport record not found.' });
      return;
    }
    candidateId = row.user_id;
    prevStatus = row.passport_verification_status;
    db.prepare(
      'UPDATE candidate_profiles SET passport_verification_status = ?, passport_reviewer_note = ?, updated_at = ? WHERE user_id = ?'
    ).run(newStatus, note, now, targetId);
  } else if (targetType === 'evidence') {
    const row = db
      .prepare('SELECT user_id, verification_status FROM candidate_evidence WHERE id = ?')
      .get(targetId) as { user_id: string; verification_status: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'Evidence record not found.' });
      return;
    }
    candidateId = row.user_id;
    prevStatus = row.verification_status;
    db.prepare('UPDATE candidate_evidence SET verification_status = ?, reviewer_note = ? WHERE id = ?').run(
      newStatus,
      note,
      targetId
    );
  } else if (targetType === 'assessment') {
    const row = db.prepare('SELECT user_id, status FROM assessment_attempts WHERE id = ?').get(targetId) as
      | { user_id: string; status: string }
      | undefined;
    if (!row) {
      res.status(404).json({ error: 'Assessment attempt not found.' });
      return;
    }
    candidateId = row.user_id;
    prevStatus = row.status;
    db.prepare(
      'UPDATE assessment_attempts SET status = ?, reviewer_feedback = ?, reviewed_by = ? WHERE id = ?'
    ).run(newStatus, note, req.authUser!.id, targetId);
  } else {
    res.status(400).json({ error: 'Unsupported verification target type.' });
    return;
  }

  db.prepare(
    `INSERT INTO verification_logs (id, target_type, target_id, candidate_id, reviewer_id, previous_status, new_status, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(`vlog_${crypto.randomUUID()}`, targetType, targetId, candidateId, req.authUser!.id, prevStatus, newStatus, note, now);

  res.json({ ok: true });
});

app.patch('/api/admin/reports/:id', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
  const status = String(req.body?.status || 'Reviewed');
  const adminNote = typeof req.body?.admin_note === 'string' ? req.body.admin_note.trim() : '';
  const oppStatus = req.body?.opportunity_status as 'active' | 'closed' | 'flagged' | undefined;

  const rep = db.prepare('SELECT opportunity_id FROM opportunity_reports WHERE id = ?').get(req.params.id) as
    | { opportunity_id: string }
    | undefined;
  if (!rep) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }
  db.prepare('UPDATE opportunity_reports SET status = ?, admin_note = ? WHERE id = ?').run(
    status,
    adminNote,
    req.params.id
  );
  if (oppStatus && ['active', 'closed', 'flagged'].includes(oppStatus)) {
    db.prepare('UPDATE opportunities SET status = ? WHERE id = ?').run(oppStatus, rep.opportunity_id);
  }
  res.json({ ok: true });
});

app.put('/api/admin/readiness/:countryCode', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
  const code = String(req.params.countryCode).toUpperCase();
  const b = req.body || {};
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE country_readiness_guides
     SET summary = ?, employer_compliance = ?, banking_readiness = ?, updated_at = ?
     WHERE country_code = ?`
  ).run(
    String(b.summary || '').trim(),
    JSON.stringify(Array.isArray(b.employer_compliance) ? b.employer_compliance : []),
    JSON.stringify(Array.isArray(b.banking_readiness) ? b.banking_readiness : []),
    now,
    code
  );
  res.json({ ok: true });
});

// Social Impact Analytics (distinguishing Real Platform Records vs Demonstration Baseline)
app.get('/api/impact/analytics', (_req, res) => {
  const countPair = (table: string, extraWhere = '') => {
    const whereClause = extraWhere ? `AND ${extraWhere}` : '';
    const demo = (
      db.prepare(`SELECT COUNT(*) as c FROM ${table} WHERE is_demo = 1 ${whereClause}`).get() as { c: number }
    ).c;
    const real = (
      db.prepare(`SELECT COUNT(*) as c FROM ${table} WHERE is_demo = 0 ${whereClause}`).get() as { c: number }
    ).c;
    return { demo, real, total: demo + real };
  };

  const candidatesDemo = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'candidate' AND is_demo = 1").get() as { c: number }
  ).c;
  const candidatesReal = (
    db.prepare("SELECT COUNT(*) as c FROM users WHERE role = 'candidate' AND is_demo = 0").get() as { c: number }
  ).c;

  const passportsDemo = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM candidate_profiles cp JOIN users u ON u.id = cp.user_id WHERE cp.passport_generated_at IS NOT NULL AND u.is_demo = 1"
      )
      .get() as { c: number }
  ).c;
  const passportsReal = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM candidate_profiles cp JOIN users u ON u.id = cp.user_id WHERE cp.passport_generated_at IS NOT NULL AND u.is_demo = 0"
      )
      .get() as { c: number }
  ).c;

  const credentialsReviewedDemo = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM candidate_evidence WHERE verification_status IN ('Assessed', 'Verified by authorized reviewer', 'Verification unsuccessful') AND is_demo = 1"
      )
      .get() as { c: number }
  ).c;
  const credentialsReviewedReal = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM candidate_evidence WHERE verification_status IN ('Assessed', 'Verified by authorized reviewer', 'Verification unsuccessful') AND is_demo = 0"
      )
      .get() as { c: number }
  ).c;

  const placementsDemo = (
    db.prepare("SELECT COUNT(*) as c FROM applications WHERE status = 'Offer' AND is_demo = 1").get() as { c: number }
  ).c;
  const placementsReal = (
    db.prepare("SELECT COUNT(*) as c FROM applications WHERE status = 'Offer' AND is_demo = 0").get() as { c: number }
  ).c;

  const trainingCompletedDemo = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM assessment_attempts WHERE status IN ('Assessed', 'Verified by authorized reviewer') AND is_demo = 1"
      )
      .get() as { c: number }
  ).c;
  const trainingCompletedReal = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM assessment_attempts WHERE status IN ('Assessed', 'Verified by authorized reviewer') AND is_demo = 0"
      )
      .get() as { c: number }
  ).c;

  const skillCategories = db
    .prepare(
      `SELECT category as name, COUNT(*) as count
       FROM candidate_skills
       GROUP BY category
       ORDER BY count DESC`
    )
    .all();

  const verificationBreakdown = db
    .prepare(
      `SELECT passport_verification_status as status, COUNT(*) as count
       FROM candidate_profiles
       GROUP BY passport_verification_status`
    )
    .all();

  const opportunityTypes = db
    .prepare(
      `SELECT opportunity_type as name, COUNT(*) as count
       FROM opportunities
       WHERE status = 'active'
       GROUP BY opportunity_type`
    )
    .all();

  res.json({
    metrics: {
      registered_candidates: { demo: candidatesDemo, real: candidatesReal, total: candidatesDemo + candidatesReal },
      assessments_completed: countPair('assessment_attempts'),
      passports_generated: { demo: passportsDemo, real: passportsReal, total: passportsDemo + passportsReal },
      credentials_reviewed: {
        demo: credentialsReviewedDemo,
        real: credentialsReviewedReal,
        total: credentialsReviewedDemo + credentialsReviewedReal,
      },
      opportunities_published: countPair('opportunities', "status = 'active'"),
      applications_submitted: countPair('applications'),
      mentorship_connections: countPair('mentorship_requests'),
      employment_placements: { demo: placementsDemo, real: placementsReal, total: placementsDemo + placementsReal },
      training_pathways_completed: {
        demo: trainingCompletedDemo,
        real: trainingCompletedReal,
        total: trainingCompletedDemo + trainingCompletedReal,
      },
    },
    charts: {
      skillCategories,
      verificationBreakdown,
      opportunityTypes,
    },
  });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalentBridge AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
