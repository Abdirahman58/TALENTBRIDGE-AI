# TalentBridge AI

**Unlocking Displaced Talent. Connecting Skills to Opportunities.**

TalentBridge AI is a full-stack workforce inclusion platform built to help skilled refugees and displaced professionals demonstrate practical competencies, navigate host-country work authorization and banking readiness, connect with mentors, and match transparently with employers.

---

## Core Pillars & UN SDG Alignment

1. **Pillar 1 — Credential Recognition & Skills Validation**: Practical sector assessments (Electrical Installation, Software Development, Business Administration, Healthcare Support), evidence uploads for missing/displaced diplomas, human verification logs, and downloadable PDF Digital Skills Passports (`jsPDF`).
2. **Pillar 2 — Legal, Regulatory & Financial Readiness**: Country-specific work authorization checklists, employer compliance guidance, and basic IBAN/mobile-wallet banking onboarding for Germany, Canada, the United Kingdom, the Netherlands, and Jordan.
3. **Pillar 3 — Local Experience, Professional Networks & Employment Access**: Explainable smart opportunity matching across jobs, internships, fellowships, remote work, apprenticeships, and scholarships, plus structured 1-on-1 mentorship tracking.

Aligned with **UN SDGs 4, 8, 10, 16, and 17**.

---

## Technical Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Recharts, jsPDF, Lucide React
- **Backend**: Node.js + Express (`server.ts`) serving both `/api/*` endpoints and Vite middleware (dev) / static `dist/` (production)
- **Database**: SQLite (`better-sqlite3` at `data/talentbridge.db`) with foreign-key relational integrity across 17 tables (`users`, `candidate_profiles`, `candidate_education`, `candidate_skills`, `candidate_experience`, `candidate_evidence`, `assessment_modules`, `assessment_attempts`, `employer_profiles`, `opportunities`, `applications`, `mentor_profiles`, `mentorship_requests`, `country_readiness_guides`, `user_readiness_progress`, `opportunity_reports`, `verification_logs`)
- **Security & Privacy**:
  - `scrypt` per-user salted password hashing + HMAC-SHA256 Bearer session tokens held in JS memory
  - Server-side Role-Based Access Control (`candidate`, `employer`, `mentor`, `admin`)
  - Candidate consent gating (`consent_employer_discovery`, `consent_share_evidence`, `consent_share_contact`, `consent_mentor_discovery`)
  - Path-confined document upload/download under `data/uploads`
- **AI Career Assistant (`server/ai.ts`)**: Server-side `@google/genai` integration using `gemini-4-hydrogen` via `process.env.GEMINI_API_KEY`, with a clearly labeled profile-grounded demonstration fallback mode when no API key is configured.

---

## Installation & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional environment configuration (copy `.env.example` to `.env`):
   - `GEMINI_API_KEY`: Enables live Gemini career plans and coaching Q&A. Without it, the AI Career Assistant automatically runs in clearly labeled Demonstration Guidance Mode.
3. Run development server (port 3000):
   ```bash
   npm run dev
   ```
4. Build and run production server:
   ```bash
   npm run build
   npm start
   ```

---

## Live Hackathon Demonstration Workflow

All demonstration accounts can be entered with one click from `/login` or with password `TalentBridgeDemo2026!`:

1. **Candidate (Electrical Trades — `tariq.demo@talentbridge.org`)**:
   - Inspect **Digital Skills Passport** (`/passport`) and export the downloadable PDF.
   - Open **Skills Assessment** (`/assessments`) to complete a practical module.
   - Generate a 90-day career roadmap in **AI Career Assistant** (`/ai-assistant`).
   - Check match percentages & rationales in **Opportunity Marketplace** (`/opportunities`).
   - Track progress in **Legal & Financial Readiness** (`/readiness`).
2. **Employer (`employer.demo@talentbridge.org`)**:
   - Publish a new opportunity or shortlist applicants in **Employer Hub** (`/employer`).
   - Filter consented talent in **Candidate Discovery** (`/candidates`) and inspect candidate Skills Passports.
3. **Mentor (`mentor.demo@talentbridge.org`)**:
   - Accept mentorship requests, update session notes, and check off candidate milestones in **Mentorship Hub** (`/mentorship`).
4. **Administrator (`admin.demo@talentbridge.org`)**:
   - Review evidence, change verification statuses across the 5 official labels, resolve reported opportunities, and configure country readiness guides in **Admin Review Hub** (`/admin`).
   - View live Real vs Demonstration records in **Impact Analytics** (`/impact`).
