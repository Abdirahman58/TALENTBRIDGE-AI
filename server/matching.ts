export interface MatchEvaluation {
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  reasons: string[];
}

export interface CandidateMatchInput {
  skills: string[];
  years_experience: number;
  target_country: string;
  current_location: string;
  career_interests: string[];
  has_verified_assessment: boolean;
  education_count: number;
}

export interface OpportunityMatchInput {
  title: string;
  opportunity_type: string;
  location: string;
  remote_option: string;
  country: string;
  required_skills: string[];
  min_experience_years: number;
}

export function evaluateOpportunityMatch(
  candidate: CandidateMatchInput,
  opportunity: OpportunityMatchInput
): MatchEvaluation {
  const candidateSkillsLower = candidate.skills.map((s) => s.toLowerCase());
  const reqSkills = opportunity.required_skills || [];

  const matched_skills: string[] = [];
  const missing_skills: string[] = [];

  for (const req of reqSkills) {
    const reqLower = req.toLowerCase();
    const isMatched = candidateSkillsLower.some(
      (cs) => cs === reqLower || cs.includes(reqLower) || reqLower.includes(cs)
    );
    if (isMatched) {
      matched_skills.push(req);
    } else {
      missing_skills.push(req);
    }
  }

  const skillRatio = reqSkills.length > 0 ? matched_skills.length / reqSkills.length : 0.6;
  const skillPoints = Math.round(skillRatio * 55);

  let expPoints = 0;
  if (candidate.years_experience >= opportunity.min_experience_years) {
    expPoints = 20;
  } else if (opportunity.min_experience_years > 0) {
    expPoints = Math.round((candidate.years_experience / opportunity.min_experience_years) * 20);
  } else {
    expPoints = 15;
  }

  let locationPoints = 6;
  if (opportunity.remote_option === 'Remote') {
    locationPoints = 15;
  } else if (
    candidate.target_country.toLowerCase() === opportunity.country.toLowerCase() ||
    candidate.current_location.toLowerCase().includes(opportunity.country.toLowerCase())
  ) {
    locationPoints = 15;
  } else if (opportunity.remote_option === 'Hybrid') {
    locationPoints = 10;
  }

  let readinessPoints = 0;
  if (candidate.has_verified_assessment) readinessPoints += 6;
  if (candidate.education_count > 0) readinessPoints += 4;

  const interestMatch = candidate.career_interests.some((interest) => {
    const low = interest.toLowerCase();
    return (
      opportunity.title.toLowerCase().includes(low) ||
      opportunity.opportunity_type.toLowerCase().includes(low) ||
      reqSkills.some((r) => r.toLowerCase().includes(low))
    );
  });

  const rawScore = skillPoints + expPoints + locationPoints + readinessPoints + (interestMatch ? 4 : 0);
  const match_score = Math.max(18, Math.min(98, rawScore));

  const reasons: string[] = [];
  if (matched_skills.length > 0) {
    reasons.push(
      `Matches ${matched_skills.length} of ${reqSkills.length} listed skills (${matched_skills.slice(0, 3).join(', ')}).`
    );
  } else {
    reasons.push('Transferable foundation identified; targeted upskilling recommended for role-specific competencies.');
  }

  if (candidate.years_experience >= opportunity.min_experience_years) {
    reasons.push(
      `Experience (${candidate.years_experience} yrs) meets the ${opportunity.min_experience_years}-year baseline.`
    );
  } else {
    reasons.push(
      `Requires ${opportunity.min_experience_years} yrs experience; your profile lists ${candidate.years_experience} yrs.`
    );
  }

  if (opportunity.remote_option === 'Remote') {
    reasons.push('Remote format removes geographic relocation barriers.');
  } else if (
    candidate.target_country.toLowerCase() === opportunity.country.toLowerCase() ||
    candidate.current_location.toLowerCase().includes(opportunity.country.toLowerCase())
  ) {
    reasons.push(`Aligned with your target/current location in ${opportunity.country}.`);
  } else {
    reasons.push(`Located in ${opportunity.location} (${opportunity.remote_option}); review country readiness checklist.`);
  }

  if (candidate.has_verified_assessment) {
    reasons.push('Includes validated practical skills assessment evidence.');
  }

  return {
    match_score,
    matched_skills,
    missing_skills,
    reasons,
  };
}
