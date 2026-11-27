import { GoogleGenAI, Type } from '@google/genai';

export interface CandidateContextForAI {
  full_name: string;
  headline: string;
  bio: string;
  current_location: string;
  target_country: string;
  years_experience: number;
  career_interests: string[];
  skills: Array<{ skill_name: string; category: string; proficiency: string; verified_by_assessment: number }>;
  education: Array<{ degree: string; field_of_study: string; institution: string; document_missing: number }>;
  experience: Array<{ role_title: string; organization: string; country: string; summary: string }>;
  assessments: Array<{ title: string; total_score: number; status: string }>;
}

export interface CareerPlanResponse {
  mode: 'live_gemini' | 'demonstration_fallback';
  disclaimer: string;
  suggested_career_paths: Array<{
    title: string;
    rationale: string;
    readiness_level: string;
  }>;
  missing_skills: Array<{
    skill: string;
    priority: string;
    why_it_matters: string;
  }>;
  training_recommendations: Array<{
    pathway: string;
    provider_type: string;
    estimated_duration: string;
  }>;
  cv_improvements: string[];
  interview_questions: Array<{
    question: string;
    coaching_tip: string;
  }>;
  development_plan_90_days: Array<{
    phase: string;
    focus: string;
    action_items: string[];
  }>;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function buildFallbackCareerPlan(ctx: CandidateContextForAI, focusGoal: string): CareerPlanResponse {
  const topSkills = ctx.skills.slice(0, 4).map((s) => s.skill_name);
  const primaryInterest = ctx.career_interests[0] || ctx.headline || 'Skilled Technical Pathways';
  const hasMissingDoc = ctx.education.some((e) => e.document_missing === 1);

  return {
    mode: 'demonstration_fallback',
    disclaimer:
      'Demonstration Career Guidance Mode (offline profile-grounded guidance). AI-generated suggestions are advisory only and are distinct from official TalentBridge skills assessments or legal credential recognition.',
    suggested_career_paths: [
      {
        title: `${primaryInterest} Specialist (${ctx.target_country})`,
        rationale: `Builds directly on your ${ctx.years_experience} years of experience and verified core skills (${topSkills.join(', ') || 'documented technical profile'}).`,
        readiness_level: ctx.assessments.length > 0 ? 'High Readiness — Evidence Available' : 'Moderate Readiness — Complete Practical Assessment',
      },
      {
        title: `Bridge Apprenticeship / Technical Onboarding Track`,
        rationale: `Designed for internationally experienced professionals transitioning into ${ctx.target_country} regulatory and workplace terminology.`,
        readiness_level: 'Immediate Entry Pathway',
      },
      {
        title: 'Remote Cross-Border Specialist / Project Coordinator',
        rationale: 'Leverages transferable expertise while local licensing or document recognition processes progress.',
        readiness_level: 'Strong Parallel Option',
      },
    ],
    missing_skills: [
      {
        skill: `${ctx.target_country} Industry Standards & Local Terminology`,
        priority: 'High',
        why_it_matters: `Employers in ${ctx.target_country} look for familiarity with local safety, compliance, or documentation conventions.`,
      },
      {
        skill: 'Quantified Evidence Portfolio Storytelling',
        priority: 'Medium',
        why_it_matters: hasMissingDoc
          ? 'Structured work samples compensate for missing original paper certificates during skills-first screening.'
          : 'Concrete project metrics accelerate employer shortlisting.',
      },
      {
        skill: focusGoal ? `Targeted Focus: ${focusGoal}` : 'Structured Technical Interview Readiness',
        priority: 'Medium',
        why_it_matters: 'Prepares clear, concise examples linking international projects to host-country employer outcomes.',
      },
    ],
    training_recommendations: [
      {
        pathway: `${ctx.target_country} Workplace Terminology & Compliance Micro-Credential`,
        provider_type: 'Public Chamber / Accredited Online Bridge Course',
        estimated_duration: '4–6 weeks',
      },
      {
        pathway: 'TalentBridge Practical Competency Assessment & Portfolio Verification',
        provider_type: 'Platform Evidence Verification',
        estimated_duration: '1–2 hours',
      },
      {
        pathway: '1-on-1 Sector Mentorship Mock Interview Track',
        provider_type: 'TalentBridge Mentor Network',
        estimated_duration: '3 sessions',
      },
    ],
    cv_improvements: [
      `Lead your summary with quantified impact from your ${ctx.years_experience} years in ${ctx.experience[0]?.role_title || primaryInterest} rather than chronological gaps.`,
      'Pair every listed technical competency with a concrete deliverable (e.g., equipment standards, team size, system scale, or audit outcomes).',
      hasMissingDoc
        ? 'Reference your TalentBridge Digital Skills Passport and practical assessment score directly in your CV header to address unavailable physical transcripts transparently.'
        : 'Highlight verified educational credentials alongside practical assessment scores.',
    ],
    interview_questions: [
      {
        question: 'Can you walk us through a complex technical or operational problem you solved under resource constraints?',
        coaching_tip: 'Use Situation → Action → Measured Result, emphasizing safety, quality standards, and collaboration.',
      },
      {
        question: `How have you adapted your international experience to standards in ${ctx.target_country}?`,
        coaching_tip: 'Reference specific local codes, terminology study, or practical assessments you have completed.',
      },
      {
        question: 'How do you document and verify quality in your daily work?',
        coaching_tip: 'Mention checklists, testing logs, peer reviews, or audit trails from your past roles.',
      },
    ],
    development_plan_90_days: [
      {
        phase: 'Days 1–30: Evidence & Readiness Foundation',
        focus: 'Complete practical assessment & local compliance checklist',
        action_items: [
          'Upload at least 2 project work samples or reference attestations to your Digital Skills Passport.',
          `Complete the ${ctx.target_country} Legal & Financial Readiness checklist.`,
          'Book an initial CV alignment session in the Mentorship Marketplace.',
        ],
      },
      {
        phase: 'Days 31–60: Targeted Upskilling & Networking',
        focus: 'Close local terminology & certification gaps',
        action_items: [
          `Study ${ctx.target_country} sector standards and complete one recommended bridge course.`,
          'Run 2 mock interviews with a sector mentor.',
          'Apply to 4 high-match skills-first opportunities or fellowships.',
        ],
      },
      {
        phase: 'Days 61–90: Employer Conversion & Onboarding',
        focus: 'Technical interviews & recognition planning',
        action_items: [
          'Share verified Digital Skills Passport PDF with shortlisted employers.',
          'Confirm work authorization & banking onboarding details prior to offer signing.',
        ],
      },
    ],
  };
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastErr;
}

export async function generateCareerPlan(
  ctx: CandidateContextForAI,
  focusGoal: string
): Promise<CareerPlanResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    return buildFallbackCareerPlan(ctx, focusGoal);
  }

  const prompt = `
You are an expert international refugee career counselor and workforce transition advisor on TalentBridge AI.
Analyze this displaced professional's real profile and create a structured, realistic, dignified, skills-first career plan.
IMPORTANT: Clearly keep suggestions advisory—never claim AI suggestions grant official legal recognition or professional licensing.

Candidate Profile:
- Name: ${ctx.full_name}
- Headline: ${ctx.headline}
- Bio: ${ctx.bio}
- Current Location: ${ctx.current_location}
- Target Country: ${ctx.target_country}
- Years of Experience: ${ctx.years_experience}
- Career Interests: ${ctx.career_interests.join(', ') || 'Not specified'}
- Skills: ${ctx.skills.map((s) => `${s.skill_name} (${s.proficiency}, assessed: ${s.verified_by_assessment ? 'yes' : 'no'})`).join('; ') || 'None listed'}
- Education: ${ctx.education.map((e) => `${e.degree} in ${e.field_of_study} at ${e.institution} (docs missing: ${e.document_missing ? 'yes' : 'no'})`).join('; ') || 'None listed'}
- Work Experience: ${ctx.experience.map((w) => `${w.role_title} at ${w.organization} (${w.country}): ${w.summary}`).join(' | ') || 'None listed'}
- Completed Assessments: ${ctx.assessments.map((a) => `${a.title}: ${a.total_score}% (${a.status})`).join('; ') || 'None yet'}
- Candidate's Specific Goal / Prompt: ${focusGoal || 'General transition and employment readiness'}
`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    config: {
      systemInstruction:
        'Respond strictly with valid JSON matching the requested schema. Keep advice practical, respectful, culturally informed, and specific to the candidate profile.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggested_career_paths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                rationale: { type: Type.STRING },
                readiness_level: { type: Type.STRING },
              },
              required: ['title', 'rationale', 'readiness_level'],
            },
          },
          missing_skills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
                why_it_matters: { type: Type.STRING },
              },
              required: ['skill', 'priority', 'why_it_matters'],
            },
          },
          training_recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pathway: { type: Type.STRING },
                provider_type: { type: Type.STRING },
                estimated_duration: { type: Type.STRING },
              },
              required: ['pathway', 'provider_type', 'estimated_duration'],
            },
          },
          cv_improvements: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          interview_questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                coaching_tip: { type: Type.STRING },
              },
              required: ['question', 'coaching_tip'],
            },
          },
          development_plan_90_days: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING },
                focus: { type: Type.STRING },
                action_items: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['phase', 'focus', 'action_items'],
            },
          },
        },
        required: [
          'suggested_career_paths',
          'missing_skills',
          'training_recommendations',
          'cv_improvements',
          'interview_questions',
          'development_plan_90_days',
        ],
      },
    },
  }));

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<CareerPlanResponse, 'mode' | 'disclaimer'>;
  return {
    mode: 'live_gemini',
    disclaimer:
      'AI-generated career recommendations powered by Gemini. These suggestions are advisory career coaching only and do not constitute official skill verification, credential recognition, or legal advice.',
    ...parsed,
  };
}

export async function askCareerAssistantChat(
  ctx: CandidateContextForAI,
  message: string,
  history: Array<{ role: 'user' | 'assistant'; text: string }>
): Promise<{ mode: 'live_gemini' | 'demonstration_fallback'; reply: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    const skillsList = ctx.skills.map((s) => s.skill_name).join(', ') || 'your documented skills';
    return {
      mode: 'demonstration_fallback',
      reply:
        `[Demonstration Career Guidance Mode — GEMINI_API_KEY not configured]\n\n` +
        `Based on your profile (${ctx.headline || ctx.full_name}, ${ctx.years_experience} yrs experience, targeting ${ctx.target_country}), here is tailored guidance for "${message}":\n\n` +
        `1. Leverage your strongest competencies (${skillsList}) in measurable STAR stories.\n` +
        `2. If original certificates are unavailable, attach practical work samples and your TalentBridge assessment record to your Digital Skills Passport.\n` +
        `3. Review the ${ctx.target_country} Legal & Financial Readiness checklist before final employer onboarding.\n\n` +
        `Note: This is AI/advisory guidance and does not replace official skills assessments or regulated licensing.`,
    };
  }

  const historyText = history
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Candidate' : 'Assistant'}: ${h.text}`)
    .join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Candidate Profile Context:
Name: ${ctx.full_name}
Headline: ${ctx.headline}
Target Country: ${ctx.target_country}
Experience: ${ctx.years_experience} years
Skills: ${ctx.skills.map((s) => s.skill_name).join(', ')}
Assessments: ${ctx.assessments.map((a) => `${a.title} (${a.total_score}%, ${a.status})`).join(', ') || 'None'}

Recent Conversation:
${historyText}

Candidate Question: ${message}`,
      config: {
        systemInstruction:
          'You are the TalentBridge AI Career Assistant helping a displaced professional. Be concise, practical, encouraging, and accurate. Clearly note when guidance is advisory rather than official credential recognition or legal advice.',
      },
    })
  );

  return {
    mode: 'live_gemini',
    reply: response.text ?? 'Unable to generate a response right now. Please try again.',
  };
}
