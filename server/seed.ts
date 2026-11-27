import { hashPassword } from './auth.ts';
import { db } from './db.ts';

export function seedDemonstrationData(): void {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) {
    return;
  }

  const now = new Date().toISOString();
  const demoPasswordHash = hashPassword('TalentBridgeDemo2026!');

  const insertUser = db.prepare(`
    INSERT INTO users (id, email, password_hash, full_name, role, avatar_url, is_demo, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 1, 'active', ?)
  `);

  // Demonstration Users
  insertUser.run(
    'user_cand_tariq',
    'tariq.demo@talentbridge.org',
    demoPasswordHash,
    'Tariq Al-Mansoor',
    'candidate',
    '/src/assets/images/avatar_tariq_electrician_1795778343549.jpg',
    now
  );
  insertUser.run(
    'user_cand_nadia',
    'nadia.demo@talentbridge.org',
    demoPasswordHash,
    'Nadia Kovalenko',
    'candidate',
    '/src/assets/images/avatar_nadia_developer_1795778343940.jpg',
    now
  );
  insertUser.run(
    'user_cand_layla',
    'layla.demo@talentbridge.org',
    demoPasswordHash,
    'Layla Hassan',
    'candidate',
    null,
    now
  );
  insertUser.run(
    'user_emp_nordgrid',
    'employer.demo@talentbridge.org',
    demoPasswordHash,
    'Markus Weber',
    'employer',
    null,
    now
  );
  insertUser.run(
    'user_mentor_elena',
    'mentor.demo@talentbridge.org',
    demoPasswordHash,
    'Elena Lindqvist',
    'mentor',
    '/src/assets/images/avatar_mentor_elena_1795778343749.jpg',
    now
  );
  insertUser.run(
    'user_mentor_samuel',
    'samuel.mentor@talentbridge.org',
    demoPasswordHash,
    'Dr. Samuel Osei',
    'mentor',
    null,
    now
  );
  insertUser.run(
    'user_mentor_amira',
    'amira.mentor@talentbridge.org',
    demoPasswordHash,
    'Amira Haddad',
    'mentor',
    null,
    now
  );
  insertUser.run(
    'user_admin_claire',
    'admin.demo@talentbridge.org',
    demoPasswordHash,
    'Claire Moreau',
    'admin',
    null,
    now
  );

  // Candidate Profiles
  const insertCandidateProfile = db.prepare(`
    INSERT INTO candidate_profiles (
      user_id, headline, bio, current_location, origin_country, target_country,
      languages, career_interests, years_experience, work_authorization_status,
      consent_employer_discovery, consent_share_evidence, consent_share_contact, consent_mentor_discovery,
      passport_verification_status, passport_reviewer_note, passport_generated_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCandidateProfile.run(
    'user_cand_tariq',
    'Senior Industrial Electrician & Solar PV Installation Specialist',
    'Eight years leading three-phase industrial distribution, commercial building wiring, and solar microgrid installations across Syria and Jordan. Seeking technical recognition and renewable energy grid roles in Germany.',
    'Berlin, Germany',
    'Syria',
    'Germany',
    JSON.stringify(['Arabic (Native)', 'English (Professional)', 'German (B1)']),
    JSON.stringify(['Electrical Installation', 'Renewable Energy & Solar PV', 'Industrial Maintenance']),
    8,
    'Temporary residence permit with employment authorization (§24 AufenthG)',
    1,
    1,
    1,
    1,
    'Verified by authorized reviewer',
    'Practical electrical wiring assessment and Amman site reference letters reviewed by authorized technical assessor.',
    now,
    now
  );

  insertCandidateProfile.run(
    'user_cand_nadia',
    'Full-Stack TypeScript & Cloud Application Engineer',
    'Five years designing accessible civic platforms, React/TypeScript web applications, and PostgreSQL data APIs. Relocated from Kyiv and actively seeking product engineering teams in Europe or remote.',
    'Warsaw, Poland',
    'Ukraine',
    'Netherlands',
    JSON.stringify(['Ukrainian (Native)', 'English (Fluent)', 'Polish (B2)']),
    JSON.stringify(['Full-Stack Software Engineering', 'Civic Technology', 'Remote Engineering']),
    5,
    'EU Temporary Protection Directive — eligible for work',
    1,
    1,
    0,
    1,
    'Assessed',
    'Completed practical software architecture evaluation; awaiting final reviewer sign-off on university transcript translation.',
    now,
    now
  );

  insertCandidateProfile.run(
    'user_cand_layla',
    'Business Administration & Humanitarian Procurement Coordinator',
    'Six years managing multi-donor operational budgets, vendor onboarding, financial reconciliation, and ERP workflows in Khartoum and Cairo. Now preparing for operations roles in Canada.',
    'Toronto, Canada',
    'Sudan',
    'Canada',
    JSON.stringify(['Arabic (Native)', 'English (Fluent)', 'French (Conversational)']),
    JSON.stringify(['Operations Management', 'Financial Administration', 'Supply Chain & Procurement']),
    6,
    'Open Work Permit holder (CUAET / Humanitarian pathway)',
    1,
    1,
    1,
    1,
    'Evidence submitted',
    'Submitted NGO finance ledger samples and employment reference; awaiting scheduled reviewer verification.',
    now,
    now
  );

  // Education Records
  const insertEdu = db.prepare(`
    INSERT INTO candidate_education (
      id, user_id, institution, degree, field_of_study, country, start_year, end_year,
      document_missing, verification_status, reviewer_note, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertEdu.run(
    'edu_tariq_1',
    'user_cand_tariq',
    'Damascus Technical Institute of Industrial Trades',
    'Higher Technical Diploma',
    'Industrial Electrical Engineering & Power Systems',
    'Syria',
    '2013',
    '2015',
    1,
    'Evidence submitted',
    'Original diploma lost during displacement; verified via employer attestation and practical exam.',
    now
  );
  insertEdu.run(
    'edu_nadia_1',
    'user_cand_nadia',
    'National Technical University of Ukraine (KPI)',
    'B.Sc. in Computer Science',
    'Software Engineering & Distributed Systems',
    'Ukraine',
    '2015',
    '2019',
    0,
    'Verified by authorized reviewer',
    'Digital diploma extract cross-checked via Ukrainian EDEBO registry.',
    now
  );
  insertEdu.run(
    'edu_layla_1',
    'user_cand_layla',
    'University of Khartoum',
    'B.Com in Business Administration',
    'Accounting & Organizational Operations',
    'Sudan',
    '2014',
    '2018',
    1,
    'Pending review',
    'Digital scan uploaded; awaiting formal WES equivalency pathway guidance.',
    now
  );

  // Skills
  const insertSkill = db.prepare(`
    INSERT INTO candidate_skills (id, user_id, skill_name, category, proficiency, years_used, verified_by_assessment)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const tariqSkills = [
    ['sk_t1', 'user_cand_tariq', 'Three-Phase Industrial Wiring', 'Electrical Installation', 'Master', 8, 1],
    ['sk_t2', 'user_cand_tariq', 'Solar PV & Inverter Commissioning', 'Electrical Installation', 'Advanced', 5, 1],
    ['sk_t3', 'user_cand_tariq', 'IEC 60364 Testing & Fault Diagnostics', 'Electrical Installation', 'Advanced', 6, 1],
    ['sk_t4', 'user_cand_tariq', 'Lockout/Tagout & Arc-Flash Safety', 'Safety & Compliance', 'Master', 8, 1],
    ['sk_t5', 'user_cand_tariq', 'PLC Panel Assembly', 'Industrial Automation', 'Intermediate', 4, 0],
  ] as const;
  for (const s of tariqSkills) insertSkill.run(...s);

  const nadiaSkills = [
    ['sk_n1', 'user_cand_nadia', 'TypeScript & React', 'Software Development', 'Master', 5, 1],
    ['sk_n2', 'user_cand_nadia', 'Node.js & REST API Design', 'Software Development', 'Advanced', 5, 1],
    ['sk_n3', 'user_cand_nadia', 'PostgreSQL & Relational Modeling', 'Software Development', 'Advanced', 4, 1],
    ['sk_n4', 'user_cand_nadia', 'Automated Testing & CI/CD', 'Software Development', 'Intermediate', 3, 1],
    ['sk_n5', 'user_cand_nadia', 'WCAG Accessibility Standards', 'Software Development', 'Advanced', 3, 0],
  ] as const;
  for (const s of nadiaSkills) insertSkill.run(...s);

  const laylaSkills = [
    ['sk_l1', 'user_cand_layla', 'Financial Reconciliation & Budgeting', 'Business Administration', 'Advanced', 6, 0],
    ['sk_l2', 'user_cand_layla', 'Vendor Procurement & Compliance', 'Business Administration', 'Advanced', 5, 0],
    ['sk_l3', 'user_cand_layla', 'ERP & Spreadsheet Modeling', 'Business Administration', 'Advanced', 6, 0],
    ['sk_l4', 'user_cand_layla', 'Cross-Cultural Stakeholder Reporting', 'Operations', 'Master', 6, 0],
  ] as const;
  for (const s of laylaSkills) insertSkill.run(...s);

  // Experience
  const insertExp = db.prepare(`
    INSERT INTO candidate_experience (
      id, user_id, role_title, organization, country, start_date, end_date, is_current, summary, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertExp.run(
    'exp_t1',
    'user_cand_tariq',
    'Lead Field Electrician',
    'Levant Solar & Grid Solutions (Demo)',
    'Jordan',
    '2019-03',
    '2024-06',
    0,
    'Installed and commissioned 40+ commercial rooftop solar PV arrays and 400V three-phase distribution boards under IEC safety protocols.',
    'Verified by authorized reviewer'
  );
  insertExp.run(
    'exp_t2',
    'user_cand_tariq',
    'Industrial Maintenance Electrician',
    'Al-Furat Textile Manufacturing (Demo)',
    'Syria',
    '2016-01',
    '2018-11',
    0,
    'Maintained motor control centers, preventive thermal inspections, and emergency backup generators for a 220-worker facility.',
    'Evidence submitted'
  );
  insertExp.run(
    'exp_n1',
    'user_cand_nadia',
    'Senior Frontend & API Developer',
    'Dnipro Digital Civic Labs (Demo)',
    'Ukraine',
    '2021-02',
    '2025-04',
    0,
    'Built accessible municipal service portals in React and TypeScript serving 180,000 residents with 99.9% test-covered API workflows.',
    'Verified by authorized reviewer'
  );
  insertExp.run(
    'exp_l1',
    'user_cand_layla',
    'Regional Operations & Finance Officer',
    'Nile Valley Relief Logistics (Demo)',
    'Egypt',
    '2021-05',
    '2025-08',
    0,
    'Coordinated USD 1.4M annual logistics procurement, audit-ready donor reconciliations, and 14 local vendor contracts.',
    'Evidence submitted'
  );

  // Evidence records
  const insertEvidence = db.prepare(`
    INSERT INTO candidate_evidence (
      id, user_id, title, evidence_type, description, file_name, stored_filename, mime_type, file_size,
      verification_status, reviewer_note, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertEvidence.run(
    'ev_t1',
    'user_cand_tariq',
    'Amman Commercial Solar PV Commissioning Dossier (Demo)',
    'Project Portfolio',
    'Load calculation schematics, insulation resistance test logs, and signed commissioning sign-off for a 120kW commercial array.',
    'amman_solar_commissioning_demo.pdf',
    'demo_placeholder',
    'application/pdf',
    248910,
    'Verified by authorized reviewer',
    'Technical parameters and test measurements verified against IEC 60364 standards.',
    now
  );
  insertEvidence.run(
    'ev_n1',
    'user_cand_nadia',
    'Accessible Civic Portal Architecture Case Study (Demo)',
    'Work Sample',
    'System architecture diagram, TypeScript component audit, and automated Playwright accessibility verification report.',
    'civic_portal_architecture_demo.pdf',
    'demo_placeholder',
    'application/pdf',
    184220,
    'Assessed',
    'Code architecture and test suite structure evaluated positively.',
    now
  );
  insertEvidence.run(
    'ev_l1',
    'user_cand_layla',
    'Donor Audit Reconciliation & Procurement SOP (Demo)',
    'Reference Letter',
    'Signed operations attestation from Regional Director alongside anonymized procurement audit workbook.',
    'operations_reference_demo.pdf',
    'demo_placeholder',
    'application/pdf',
    142000,
    'Evidence submitted',
    'Queued for reviewer confirmation.',
    now
  );

  // 4 Practical Assessment Modules
  const insertModule = db.prepare(`
    INSERT INTO assessment_modules (
      id, category, title, description, duration_minutes, passing_score, questions_json, practical_prompt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertModule.run(
    'mod_electrical',
    'Electrical Installation',
    'Electrical Installation & Safety Standards',
    'Evaluates circuit protection, three-phase load balancing, insulation testing, lockout/tagout procedures, and fault diagnosis.',
    30,
    70,
    JSON.stringify([
      {
        id: 'eq1',
        question: 'Before performing live troubleshooting or replacing a 400V three-phase breaker, what is the mandatory first sequence?',
        options: [
          'Isolate power source, apply Lockout/Tagout (LOTO), and verify zero energy with a proved voltage tester',
          'Wear insulated gloves and disconnect the neutral conductor first',
          'Notify the site supervisor after removing the distribution cover',
          'Measure earth loop impedance while the load remains connected',
        ],
        correctIndex: 0,
      },
      {
        id: 'eq2',
        question: 'Under IEC 60364, what is the primary function of a 30mA Residual Current Device (RCD) on socket-outlet circuits?',
        options: [
          'Protecting against sustained phase-to-phase thermal overload',
          'Regulating voltage fluctuations in inductive motor loads',
          'Providing rapid disconnection for shock protection against earth leakage faults',
          'Replacing the main earthing terminal in TN-C-S installations',
        ],
        correctIndex: 2,
      },
      {
        id: 'eq3',
        question: 'During insulation resistance testing at 500V DC on a new 230V final circuit, what must be ensured prior to measurement?',
        options: [
          'All sensitive electronic equipment and surge arresters are disconnected or isolated',
          'The main supply breaker remains closed to stabilize reference voltage',
          'Only the protective earth conductor is disconnected from the bar',
          'Testing is conducted exclusively at 50V AC',
        ],
        correctIndex: 0,
      },
      {
        id: 'eq4',
        question: 'Why must a 3-phase commercial distribution board balance single-phase loads across L1, L2, and L3?',
        options: [
          'To eliminate the need for circuit breakers on lighting circuits',
          'To minimize neutral current return, reduce voltage drop, and prevent phase overloading',
          'To allow smaller earth electrodes outside the building',
          'To double the line-to-neutral nominal voltage',
        ],
        correctIndex: 1,
      },
    ]),
    'Describe step-by-step how you diagnose a recurring RCD trip on a damp commercial workshop circuit, including isolation checks, insulation resistance testing, and customer safety sign-off.'
  );

  insertModule.run(
    'mod_software',
    'Software Development',
    'Full-Stack Software Development & API Design',
    'Evaluates TypeScript safety, relational database modeling, REST authorization boundaries, state management, and practical debugging.',
    35,
    70,
    JSON.stringify([
      {
        id: 'sq1',
        question: 'What is the most effective defense against SQL injection in a Node.js backend interacting with a relational database?',
        options: [
          'Stripping single quotes using regex before string interpolation',
          'Using parameterized queries / prepared statements for all dynamic values',
          'Encoding user input as Base64 inside SQL template strings',
          'Disabling error messages in production API responses',
        ],
        correctIndex: 1,
      },
      {
        id: 'sq2',
        question: 'When implementing role-based access control (RBAC) in a full-stack application, where must permissions ultimately be enforced?',
        options: [
          'Only in the React router so unauthorized links are hidden',
          'Inside browser localStorage flags set during login',
          'On the server-side API route middleware and resource ownership checks',
          'In CSS media queries and component prop types',
        ],
        correctIndex: 2,
      },
      {
        id: 'sq3',
        question: 'Which React pattern prevents stale state bugs when updating state based on its previous value across rapid asynchronous events?',
        options: [
          'Passing a functional updater callback to setState (e.g., setItems(prev => ...))',
          'Calling forceUpdate inside useEffect without dependencies',
          'Storing mutable arrays inside component render variables',
          'Duplicating state in both props and window globals',
        ],
        correctIndex: 0,
      },
      {
        id: 'sq4',
        question: 'Why should foreign keys and explicit status constraints be defined at the database schema level?',
        options: [
          'To eliminate the need for HTTP status codes',
          'To enforce referential integrity and prevent orphaned or invalid records across concurrent requests',
          'To automatically generate frontend Tailwind classes',
          'To bypass authentication checks for read queries',
        ],
        correctIndex: 1,
      },
    ]),
    'Outline how you would structure an API endpoint and database transaction for submitting a candidate application, ensuring duplicate applications are prevented and private contact details require explicit candidate consent.'
  );

  insertModule.run(
    'mod_business',
    'Business Administration',
    'Business Administration & Financial Operations',
    'Evaluates budget reconciliation, procurement controls, stakeholder communication, compliance documentation, and operational prioritization.',
    30,
    70,
    JSON.stringify([
      {
        id: 'bq1',
        question: 'What is the core purpose of a three-way match in accounts payable and procurement?',
        options: [
          'Comparing three different currencies on a single invoice',
          'Verifying consistency across the Purchase Order, Goods Received Note, and Vendor Invoice before payment',
          'Obtaining three verbal approvals over the phone',
          'Splitting an invoice into three monthly installments',
        ],
        correctIndex: 1,
      },
      {
        id: 'bq2',
        question: 'When an organization faces a 12% variance between projected and actual monthly operating expenses, what is the first analytical step?',
        options: [
          'Delete the original baseline budget to match actuals',
          'Segment fixed vs. variable cost lines and trace specific vendor or volume drivers',
          'Delay all payroll processing until the next quarter',
          'Reclassify operating costs as capital assets without audit notes',
        ],
        correctIndex: 1,
      },
      {
        id: 'bq3',
        question: 'Which practice best protects audit integrity in multi-stakeholder grant or departmental reporting?',
        options: [
          'Maintaining timestamped source receipts, clear approval trails, and versioned ledger reconciliations',
          'Summarizing totals verbally during weekly team meetings',
          'Combining personal and organizational expense reimbursements in one spreadsheet',
          'Rounding all line items to the nearest thousand before submission',
        ],
        correctIndex: 0,
      },
      {
        id: 'bq4',
        question: 'When selecting a new logistics supplier under strict compliance standards, which criteria balance reliability and governance?',
        options: [
          'Lowest quoted unit price regardless of delivery history or legal registration',
          'Transparent scoring across legal registration, delivery SLA, total cost, and conflict-of-interest checks',
          'Selecting the vendor recommended informally without documentation',
          'Evaluating only logo presentation and website design',
        ],
        correctIndex: 1,
      },
    ]),
    'Describe how you handle a month-end reconciliation discrepancy where two vendor invoices appear missing from the ERP ledger while donor reporting is due in 48 hours.'
  );

  insertModule.run(
    'mod_healthcare',
    'Healthcare Support',
    'Healthcare Support & Clinical Safety',
    'Evaluates infection prevention, patient confidentiality, vital-sign escalation protocols, and compassionate care coordination.',
    30,
    70,
    JSON.stringify([
      {
        id: 'hq1',
        question: 'Under clinical infection control guidelines, when must hand hygiene be performed?',
        options: [
          'Only at the start and end of an eight-hour shift',
          'Before and after every patient contact, after body fluid exposure risk, and after touching patient surroundings',
          'Only when visible contamination is present on gloves',
          'Exclusively inside surgical operating theaters',
        ],
        correctIndex: 1,
      },
      {
        id: 'hq2',
        question: 'If a patient exhibits sudden shortness of breath and a drop in oxygen saturation during routine support care, what is the immediate action?',
        options: [
          'Document the observation for the next morning handover',
          'Escalate immediately to the supervising nurse or clinician on duty while staying with and monitoring the patient',
          'Ask the patient to walk to the waiting room',
          'Administer unprescribed medication from another room',
        ],
        correctIndex: 1,
      },
      {
        id: 'hq3',
        question: 'How should patient health records and personal displacement backgrounds be protected in care settings?',
        options: [
          'Discussed openly at reception desks for faster coordination',
          'Shared only on a strict need-to-know basis with authorized care team members and stored securely',
          'Photographed on personal mobile phones for convenience',
          'Posted on shared public shift whiteboards with full diagnostic details',
        ],
        correctIndex: 1,
      },
      {
        id: 'hq4',
        question: 'Why does accurate, objective documentation matter in healthcare support workflows?',
        options: [
          'It ensures continuity of care, legal accountability, and early detection of clinical changes',
          'It replaces the need for licensed physicians to review care plans',
          'It is only used for marketing brochures',
          'It prevents patients from asking questions',
        ],
        correctIndex: 0,
      },
    ]),
    'Explain how you support an anxious elderly patient with limited local language proficiency during intake and routine vital-sign checks while preserving dignity and clinical accuracy.'
  );

  // Sample Assessment Attempts
  const insertAttempt = db.prepare(`
    INSERT INTO assessment_attempts (
      id, user_id, module_id, mcq_answers_json, mcq_score, practical_response, experience_response,
      portfolio_link, total_score, status, reviewer_feedback, reviewed_by, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  insertAttempt.run(
    'att_tariq_1',
    'user_cand_tariq',
    'mod_electrical',
    JSON.stringify([0, 2, 0, 1]),
    100,
    'Isolated main 3-phase isolator with LOTO padlock, verified zero potential with Fluke T150, split sub-circuits to isolate neutral-to-earth fault in outdoor conduit box, tested 500V DC insulation (>200 MOhm after moisture remediation), and recorded test certificate.',
    'Led commissioning on 40+ commercial solar and distribution installations with zero safety incidents over 8 years.',
    'https://portfolio.example.org/tariq-electrical-demo',
    88,
    'Verified by authorized reviewer',
    'Strong grasp of IEC 60364 isolation and LOTO sequencing. Practical fault isolation procedure is clear and safe. Note: German Meister/IHK formal recognition guidance applies before independent utility grid sign-off.',
    'user_admin_claire',
    now
  );

  insertAttempt.run(
    'att_nadia_1',
    'user_cand_nadia',
    'mod_software',
    JSON.stringify([1, 2, 0, 1]),
    100,
    'Implemented UNIQUE(opportunity_id, candidate_id) constraint, server-side role verification via Bearer JWT, parameterized SQL statements, and explicit consent_share_contact gating before returning candidate email to employers.',
    'Architected public civic services portal in Kyiv supporting accessible WCAG AA forms and automated Playwright regression tests.',
    'https://github.com/nadia-demo/civic-access-portal',
    91,
    'Assessed',
    'Excellent relational modeling and privacy-first API design. Passed technical and practical benchmarks.',
    'user_admin_claire',
    now
  );

  // Employer Profile
  db.prepare(`
    INSERT INTO employer_profiles (
      user_id, organization_name, industry, country, city, website, description, hiring_focus, inclusion_pledge, verified_partner
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `).run(
    'user_emp_nordgrid',
    'NordGrid Technical & Civic Partners (Demo)',
    'Clean Energy & Civic Infrastructure',
    'Germany',
    'Berlin',
    'https://nordgrid-demo.example.org',
    'Demonstration inclusive employer partner connecting skilled technicians, software engineers, and operations specialists with skills-first pathways across Europe and remote hubs.',
    'Skills-first hiring, paid technical onboarding, language-supported apprenticeships',
    // verified_partner = 1
  );

  // 6 Demonstration Opportunities covering all types
  const insertOpp = db.prepare(`
    INSERT INTO opportunities (
      id, employer_id, title, organization_name, opportunity_type, location, remote_option, country,
      description, required_skills, preferred_qualifications, min_experience_years,
      compensation_info, visa_support_note, status, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 1, ?)
  `);

  insertOpp.run(
    'opp_demo_1',
    'user_emp_nordgrid',
    'Solar PV & Commercial Electrical Technician (Demonstration)',
    'NordGrid Technical & Civic Partners (Demo)',
    'Employment',
    'Berlin, Germany',
    'On-site',
    'Germany',
    'Join an inclusive commercial solar installation crew with structured German technical terminology support and guided pathway toward local IHK skills recognition.',
    JSON.stringify(['Three-Phase Industrial Wiring', 'Solar PV & Inverter Commissioning', 'IEC 60364 Testing & Fault Diagnostics', 'Lockout/Tagout & Arc-Flash Safety']),
    JSON.stringify(['Practical Electrical Assessment Verified', 'German A2/B1 or willingness to enroll in employer-funded course']),
    3,
    'EUR 42,000 - 48,000 / year (Demo benchmark)',
    'Supports §24 residence permit onboarding and IHK credential recognition coaching.',
    now
  );

  insertOpp.run(
    'opp_demo_2',
    'user_emp_nordgrid',
    'Full-Stack TypeScript Civic Platform Engineer (Demonstration)',
    'NordGrid Technical & Civic Partners (Demo)',
    'Remote work',
    'Amsterdam / Remote EU',
    'Remote',
    'Netherlands',
    'Build accessible digital public infrastructure and multilingual onboarding interfaces with an internationally distributed engineering team.',
    JSON.stringify(['TypeScript & React', 'Node.js & REST API Design', 'PostgreSQL & Relational Modeling', 'WCAG Accessibility Standards']),
    JSON.stringify(['Software Development Practical Assessment', 'Automated Testing experience']),
    3,
    'EUR 56,000 - 65,000 / year (Demo benchmark)',
    'Remote contract compliant with EU Temporary Protection and Netherlands highly skilled migrant pathways.',
    now
  );

  insertOpp.run(
    'opp_demo_3',
    'user_emp_nordgrid',
    'Operations & Grants Finance Associate (Demonstration)',
    'CivicBridge Relief & Integration (Demo)',
    'Fellowship',
    'Toronto, Canada',
    'Hybrid',
    'Canada',
    'Six-month paid fellowship designed for displaced finance and administration professionals transitioning into Canadian nonprofit and municipal operations.',
    JSON.stringify(['Financial Reconciliation & Budgeting', 'Vendor Procurement & Compliance', 'ERP & Spreadsheet Modeling']),
    JSON.stringify(['Open Work Permit or Canadian work authorization', 'Bilingual reporting experience']),
    2,
    'CAD 52,000 pro-rata + mentorship stipend (Demo benchmark)',
    'Includes local Canadian accounting terminology mentorship and reference building.',
    now
  );

  insertOpp.run(
    'opp_demo_4',
    'user_emp_nordgrid',
    'Industrial Automation & Grid Apprenticeship (Demonstration)',
    'RheinTech Energy Systems (Demo)',
    'Apprenticeship',
    'Munich, Germany',
    'On-site',
    'Germany',
    'Paid 12-month dual technical bridge apprenticeship pairing experienced displaced electricians with certified master supervisors for German regulatory readiness.',
    JSON.stringify(['Three-Phase Industrial Wiring', 'PLC Panel Assembly', 'Lockout/Tagout & Arc-Flash Safety']),
    JSON.stringify(['Prior electrical field experience even without original paper diplomas']),
    1,
    'EUR 2,400 / month training allowance (Demo benchmark)',
    'Eligible for vocational recognition bridge (§16d AufenthG / local chamber support).',
    now
  );

  insertOpp.run(
    'opp_demo_5',
    'user_emp_nordgrid',
    'Clinical Care Support & Language Bridge Internship (Demonstration)',
    'MercyCare Regional Clinic Network (Demo)',
    'Internship',
    'London, United Kingdom',
    'On-site',
    'United Kingdom',
    'Structured 16-week clinical support internship helping internationally trained health assistants gain UK NHS-aligned documentation and patient care experience.',
    JSON.stringify(['Infection Prevention & Control', 'Patient Intake & Vital Monitoring', 'Clinical Documentation']),
    JSON.stringify(['Healthcare Support Assessment completion', 'DBS clearance support provided']),
    0,
    'GBP 13.50 / hour London Living Wage (Demo benchmark)',
    'Includes Care Certificate mentorship and occupational English support.',
    now
  );

  insertOpp.run(
    'opp_demo_6',
    'user_emp_nordgrid',
    'European Credential Recognition & Cloud Certification Scholarship (Demonstration)',
    'Global Skills Solidarity Fund (Demo)',
    'Scholarship & Training',
    'Online / Europe & MENA',
    'Remote',
    'Germany',
    'Full tuition and exam fee scholarship covering cloud engineering, electrical safety certification prep, and credential translation grants for displaced professionals.',
    JSON.stringify(['TypeScript & React', 'IEC 60364 Testing & Fault Diagnostics', 'Financial Reconciliation & Budgeting']),
    JSON.stringify(['Completed TalentBridge Digital Skills Passport']),
    0,
    '100% tuition + exam voucher + EUR 400 study grant (Demo)',
    'Open globally to displaced professionals with verified refugee or temporary protection status.',
    now
  );

  // Sample Applications
  const insertApp = db.prepare(`
    INSERT INTO applications (id, opportunity_id, candidate_id, cover_note, match_score, status, employer_note, is_demo, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  insertApp.run(
    'app_demo_1',
    'opp_demo_1',
    'user_cand_tariq',
    'I have 8 years of industrial three-phase and solar PV commissioning experience and have completed the TalentBridge Electrical Safety practical assessment.',
    94,
    'Shortlisted',
    'Strong practical assessment score (88%) and direct solar PV commissioning portfolio. Invited for technical walkthrough.',
    now,
    now
  );

  insertApp.run(
    'app_demo_2',
    'opp_demo_2',
    'user_cand_nadia',
    'Bringing 5 years of accessible TypeScript/React civic software architecture. Happy to share my verified architecture case study.',
    92,
    'Interview',
    'Technical interview scheduled for next Tuesday with Lead Frontend Architect.',
    now,
    now
  );

  insertApp.run(
    'app_demo_3',
    'opp_demo_3',
    'user_cand_layla',
    'Experienced in multi-donor procurement and reconciliation; transitioning skills to Toronto operations.',
    86,
    'Under Review',
    'Reviewing submitted NGO procurement SOP and availability.',
    now,
    now
  );

  // Mentor Profiles
  const insertMentor = db.prepare(`
    INSERT INTO mentor_profiles (
      user_id, title, organization, country, expertise, industries, languages, bio, availability_slots, max_mentees, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertMentor.run(
    'user_mentor_elena',
    'VP of Engineering & Technical Transition Mentor',
    'Nordic Cloud Systems (Demo)',
    'Germany',
    JSON.stringify(['Technical CV & Portfolio Review', 'Engineering Interviews', 'European Tech Hiring Culture', 'Electrical & Systems Transition']),
    JSON.stringify(['Software Engineering', 'Clean Energy Tech', 'Civic Infrastructure']),
    JSON.stringify(['English', 'German', 'Swedish']),
    '15 years leading European engineering teams and advising displaced engineers on translating international experience into local competency portfolios.',
    'Tuesdays & Thursdays 16:00–19:00 CET',
    6
  );

  insertMentor.run(
    'user_mentor_samuel',
    'Clinical Integration Director & Healthcare Licensing Advisor',
    'Thames Valley Health Trust (Demo)',
    'United Kingdom',
    JSON.stringify(['Healthcare Support Pathways', 'Clinical Communication', 'UK Care Certificate Prep', 'Credential Recognition Navigation']),
    JSON.stringify(['Healthcare Support', 'Public Health']),
    JSON.stringify(['English', 'French']),
    'Helps internationally trained healthcare workers understand non-licensed support roles while preparing for formal regulatory licensing.',
    'Wednesdays 14:00–18:00 GMT',
    5
  );

  insertMentor.run(
    'user_mentor_amira',
    'Senior Operations & Financial Inclusion Advisor',
    'Maple Civic Finance (Demo)',
    'Canada',
    JSON.stringify(['Business & Finance Careers', 'Canadian Workplace Readiness', 'Procurement & ERP Coaching', 'Banking & Credit Building']),
    JSON.stringify(['Business Administration', 'Nonprofit Operations', 'FinTech']),
    JSON.stringify(['Arabic', 'English', 'French']),
    'Former newcomer operations leader mentoring displaced business professionals across Toronto and remote North American roles.',
    'Mondays & Fridays 10:00–13:00 EST',
    6
  );

  // Mentorship Requests
  const insertMentorshipReq = db.prepare(`
    INSERT INTO mentorship_requests (
      id, mentor_id, candidate_id, topic, goals, preferred_slot, status, session_notes, progress_milestones, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  insertMentorshipReq.run(
    'mreq_demo_1',
    'user_mentor_elena',
    'user_cand_tariq',
    'Preparing for German technical interview & IHK equivalence pathway',
    'Translate my Amman solar PV commissioning projects into German technical terminology and rehearse interview questions.',
    'Tuesday 17:00 CET',
    'Scheduled',
    'Session 1 completed: Mapped Tariq’s IEC 60364 testing logs to German DGUV V3 terminology. Next session: mock technical panel.',
    JSON.stringify([
      { label: 'CV & Evidence Mapping', completed: true },
      { label: 'German Safety Terminology Prep', completed: true },
      { label: 'Mock Technical Interview', completed: false },
    ]),
    now,
    now
  );

  insertMentorshipReq.run(
    'mreq_demo_2',
    'user_mentor_elena',
    'user_cand_nadia',
    'Portfolio architecture review for EU remote senior roles',
    'Refine system design storytelling for upcoming NordGrid technical interview.',
    'Thursday 18:00 CET',
    'Accepted',
    'Reviewed civic portal case study; scheduled architecture walkthrough.',
    JSON.stringify([
      { label: 'Case Study Review', completed: true },
      { label: 'System Design Walkthrough', completed: false },
    ]),
    now,
    now
  );

  insertMentorshipReq.run(
    'mreq_demo_3',
    'user_mentor_amira',
    'user_cand_layla',
    'Canadian nonprofit operations transition & banking setup',
    'Review Canadian procurement terminology and prepare WES documentation plan.',
    'Monday 11:00 EST',
    'Requested',
    '',
    JSON.stringify([
      { label: 'Initial Discovery Call', completed: false },
      { label: 'Procurement Resume Alignment', completed: false },
    ]),
    now,
    now
  );

  // Country Legal & Financial Readiness Guides
  const insertGuide = db.prepare(`
    INSERT INTO country_readiness_guides (
      country_code, country_name, summary, work_auth_checklist, documentation_checklist,
      employer_compliance, banking_readiness, official_links, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertGuide.run(
    'DE',
    'Germany',
    'Guidance for displaced professionals holding §24 AufenthG temporary protection, asylum work permits, or vocational recognition pathways (Anerkennung).',
    JSON.stringify([
      { id: 'de_w1', title: 'Verify "Erwerbstätigkeit erlaubt" endorsement on residence permit (Aufenthaltstitel / Fiktionsbescheinigung)', detail: 'Confirm with local Ausländerbehörde whether employment or self-employment is explicitly permitted.' },
      { id: 'de_w2', title: 'Register residential address (Anmeldung) at local Bürgeramt', detail: 'Required to trigger Tax ID (Steuer-ID) issuance and bank onboarding.' },
      { id: 'de_w3', title: 'Obtain Tax Identification Number (Steuer-ID) & Social Security Number (Sozialversicherungsnummer)', detail: 'Employers need both numbers before running monthly payroll.' },
      { id: 'de_w4', title: 'Check regulated profession recognition requirements (IHK / HWK / Anerkennung in Deutschland)', detail: 'Regulated trades such as master electrician sign-off require formal recognition; assistant/technician roles may start earlier.' },
    ]),
    JSON.stringify([
      { id: 'de_d1', title: 'Certified translations of available diplomas or employer reference letters', detail: 'When originals are missing due to displacement, request a Qualifications Analysis (Qualifikationsanalyse) via local chamber.' },
      { id: 'de_d2', title: 'European Europass or German-format tabular CV (Lebenslauf)', detail: 'Include verifiable work samples and TalentBridge Digital Skills Passport.' },
      { id: 'de_d3', title: 'Public health insurance registration (GKV e.g. TK, AOK, Barmer)', detail: 'Required prior to employment start date.' },
    ]),
    JSON.stringify([
      'Employers must verify the candidate’s residence permit explicitly states "Erwerbstätigkeit erlaubt" or obtain Federal Employment Agency (BA) approval where applicable.',
      'For displaced persons without original certificates, employers may hire into non-regulated technical support roles while supporting a practical Qualifikationsanalyse.',
      'Minimum wage (Mindestlohn) and statutory social security contributions apply equally to all workers.',
    ]),
    JSON.stringify([
      'Basic Payment Account Right (Basiskonto): Under the German Payment Accounts Act (ZKG), every legal resident—including asylum seekers and §24 holders—has a statutory right to open a basic IBAN checking account.',
      'Acceptable ID for Sparkasse / public banks typically includes Aufenthaltsgestattung, Duldung, or §24 residence card plus Meldebescheinigung.',
      'Avoid informal cash-only payroll arrangements; always receive salary via traceable SEPA IBAN transfer.',
    ]),
    JSON.stringify([
      { label: 'Anerkennung in Deutschland (Official Recognition Portal)', url: 'https://www.anerkennung-in-deutschland.de/html/en/' },
      { label: 'Federal Employment Agency (Make it in Germany)', url: 'https://www.make-it-in-germany.com/en/' },
      { label: 'BaFin Basiskonto Consumer Guide', url: 'https://www.bafin.de/EN/Verbraucher/Bank/Konten/Basiskonto/basiskonto_node_en.html' },
    ]),
    now
  );

  insertGuide.run(
    'CA',
    'Canada',
    'Guidance for Open Work Permit holders, refugee claimants, and displaced professionals integrating into Canadian provinces.',
    JSON.stringify([
      { id: 'ca_w1', title: 'Confirm valid Open Work Permit or Permanent Resident status via IRCC', detail: 'Check expiry dates and any sector-specific medical exam conditions (e.g., healthcare/childcare).' },
      { id: 'ca_w2', title: 'Apply for a Social Insurance Number (SIN) via Service Canada', detail: 'Free to obtain; mandatory before receiving employment wages.' },
      { id: 'ca_w3', title: 'Review provincial trade/professional regulatory body (Red Seal, CPA, Engineering regulators)', detail: 'Distinguish regulated titles from non-regulated entry roles.' },
    ]),
    JSON.stringify([
      { id: 'ca_d1', title: 'Credential assessment plan (WES Gateway Program for displaced documents)', detail: 'WES offers specialized pathways when institutions cannot directly issue transcripts.' },
      { id: 'ca_d2', title: 'Canadian-style resume without photo or personal marital details', detail: 'Focus on measurable outcomes and transferable competencies.' },
    ]),
    JSON.stringify([
      'Employers verify valid SIN and work permit validity without retaining original identity documents.',
      'Human rights legislation prohibits discrimination based on origin or immigration status when authorized to work.',
    ]),
    JSON.stringify([
      'Major Canadian banks offer Newcomer Banking Packages with zero monthly fees for 12 months and starter secured credit cards to build Canadian credit history.',
      'Required documents generally include Passport/Travel Document, Work Permit (IMM 1442), and proof of address.',
    ]),
    JSON.stringify([
      { label: 'IRCC — Work Permits & Newcomer Services', url: 'https://www.canada.ca/en/immigration-refugees-citizenship.html' },
      { label: 'Service Canada — Apply for a SIN', url: 'https://www.canada.ca/en/employment-social-development/services/sin.html' },
      { label: 'WES Gateway Program (Displaced Credentials)', url: 'https://www.wes.org/ca/wes-gateway-program/' },
    ]),
    now
  );

  insertGuide.run(
    'GB',
    'United Kingdom',
    'Guidance for displaced professionals holding Refugee status, Humanitarian Protection, or Homes for Ukraine / BNO visas in the UK.',
    JSON.stringify([
      { id: 'gb_w1', title: 'Generate an online Right to Work Share Code via GOV.UK eVisa portal', detail: 'Employers verify work permission digitally using your 9-character share code.' },
      { id: 'gb_w2', title: 'Apply for a National Insurance (NI) number', detail: 'You can start working while your NI number application is processed.' },
      { id: 'gb_w3', title: 'Check UK ENIC (formerly NARIC) comparability statement', detail: 'Helps UK employers understand foreign diplomas alongside practical assessments.' },
    ]),
    JSON.stringify([
      { id: 'gb_d1', title: 'Proof of UK address or Jobcentre Plus letter for bank onboarding', detail: 'Digital fintechs and high-street banks accept alternative proof via refugee support charities.' },
      { id: 'gb_d2', title: 'DBS Check readiness for healthcare, education, or support roles', detail: 'Employers initiate Disclosure and Barring Service checks prior to start.' },
    ]),
    JSON.stringify([
      'Employers must perform an online Right to Work check using the candidate’s GOV.UK share code and retain a dated verification record.',
      'For regulated healthcare or electrical roles, employers should clearly separate supervised assistant roles from licensed sign-off roles.',
    ]),
    JSON.stringify([
      'UK Basic Bank Accounts are fee-free accounts available at major clearing banks without credit history checks.',
      'Partner refugee support organizations can provide formal address attestation letters if utility bills are unavailable.',
    ]),
    JSON.stringify([
      { label: 'GOV.UK — Prove Your Right to Work', url: 'https://www.gov.uk/prove-right-to-work' },
      { label: 'UK ENIC — International Qualification Statements', url: 'https://www.enic.org.uk/' },
      { label: 'GOV.UK — Apply for National Insurance Number', url: 'https://www.gov.uk/apply-national-insurance-number' },
    ]),
    now
  );

  insertGuide.run(
    'NL',
    'Netherlands',
    'Guidance for displaced professionals, status holders, and EU Temporary Protection residents in the Netherlands.',
    JSON.stringify([
      { id: 'nl_w1', title: 'Register at municipality (BRP) to receive Citizen Service Number (BSN)', detail: 'BSN is required for employment contracts, banking, and health insurance.' },
      { id: 'nl_w2', title: 'Verify IND work authorization sticker/card or O-document status', detail: 'Employers notify UWV where required for specific protection categories.' },
      { id: 'nl_w3', title: 'Request Nuffic / IDW credential evaluation (Waardering)', detail: 'Provides Dutch equivalence guidance for international diplomas.' },
    ]),
    JSON.stringify([
      { id: 'nl_d1', title: 'BSN confirmation letter and IND residence card', detail: 'Keep digital and physical copies ready for HR onboarding.' },
      { id: 'nl_d2', title: 'Dutch mandatory basic health insurance (Zorgverzekering)', detail: 'Must be arranged within 4 months of BRP registration.' },
    ]),
    JSON.stringify([
      'Dutch employers must verify valid identity and work permission on file and register employees with the Belastingdienst via BSN.',
      'For Ukrainian temporary protection workers, employers submit a simple UWV notification at least 2 days before start.',
    ]),
    JSON.stringify([
      'Dutch IBAN bank accounts require BSN + BRP registration; major Dutch banks provide dedicated newcomer onboarding desks.',
      'DigID activation after BSN enables access to tax, municipal, and pension records.',
    ]),
    JSON.stringify([
      { label: 'IND — Working in the Netherlands', url: 'https://ind.nl/en' },
      { label: 'IDW — International Credential Evaluation', url: 'https://idw.nl/en/' },
    ]),
    now
  );

  insertGuide.run(
    'JO',
    'Jordan',
    'Guidance for displaced professionals and host-community talent navigating Jordanian work permits, skills recognition, and financial inclusion.',
    JSON.stringify([
      { id: 'jo_w1', title: 'Verify Ministry of Labour work permit eligibility or UNHCR-linked sector permits', detail: 'Check current permitted sectors, flexible permits, and employer-sponsored categories.' },
      { id: 'jo_w2', title: 'Ensure Ministry of Interior (MOI) service card and UNHCR Asylum Seeker Certificate are valid', detail: 'Required for formal work permit registration and mobile wallet activation.' },
    ]),
    JSON.stringify([
      { id: 'jo_d1', title: 'Vocational Training Corporation (VTC) / CAQA skills certification', detail: 'Practical trade testing in Jordan can substitute missing diplomas in technical trades.' },
      { id: 'jo_d2', title: 'Employment contract registered with Ministry of Labour', detail: 'Protects social security (SSC) enrollment.' },
    ]),
    JSON.stringify([
      'Employers sponsoring formal roles register work permits through Ministry of Labour regional directorates and enroll workers in Social Security Corporation (SSC).',
      'Remote digital freelancing and international contractor engagements should review local tax and licensing requirements.',
    ]),
    JSON.stringify([
      'JoMoPay Mobile Wallets: Displaced residents with valid MOI card or UNHCR certificate can open regulated mobile wallets for salary receipt and bill payments.',
      'Traditional bank accounts may require formal work permit + residency proof; mobile wallets offer fast accessible inclusion.',
    ]),
    JSON.stringify([
      { label: 'UNHCR Jordan — Livelihoods & Work Permits', url: 'https://help.unhcr.org/jordan/en/' },
      { label: 'Central Bank of Jordan — Financial Inclusion (JoMoPay)', url: 'https://www.cbj.gov.jo/' },
    ]),
    now
  );

  // Sample User Readiness Progress
  db.prepare(`
    INSERT INTO user_readiness_progress (user_id, country_code, completed_items_json, updated_at)
    VALUES (?, ?, ?, ?)
  `).run('user_cand_tariq', 'DE', JSON.stringify(['de_w1', 'de_w2', 'de_w3', 'de_d1', 'de_d2']), now);

  // Sample Reported Opportunity (for Admin moderation workflow)
  db.prepare(`
    INSERT INTO opportunity_reports (id, opportunity_id, reporter_id, reason, details, status, admin_note, created_at)
    VALUES (?, ?, ?, ?, ?, 'Open', '', ?)
  `).run(
    'rep_demo_1',
    'opp_demo_4',
    'user_cand_tariq',
    'Clarify language prerequisite',
    'Listing does not specify whether A2 German is required before starting or included during the first 3 months.',
    now
  );

  // Sample Verification Log
  db.prepare(`
    INSERT INTO verification_logs (
      id, target_type, target_id, candidate_id, reviewer_id, previous_status, new_status, note, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'vlog_demo_1',
    'passport',
    'user_cand_tariq',
    'user_cand_tariq',
    'user_admin_claire',
    'Assessed',
    'Verified by authorized reviewer',
    'Confirmed electrical safety practical exam (88%) and Amman commissioning dossier.',
    now
  );
}
