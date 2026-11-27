import { jsPDF } from 'jspdf';
import type { CandidateBundle } from '../types.ts';

export function downloadDigitalSkillsPassportPdf(bundle: CandidateBundle): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(16, 36, 58);
    doc.text(title.toUpperCase(), margin, y);
    y += 6;
    doc.setDrawColor(13, 148, 136);
    doc.setLineWidth(1);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addWrapped = (text: string, fontSize = 9.5, color: [number, number, number] = [23, 43, 67], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += fontSize + 4;
    }
  };

  // Navy Header Block
  doc.setFillColor(16, 36, 58);
  doc.rect(0, 0, pageWidth, 92, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('TALENTBRIDGE AI — DIGITAL SKILLS PASSPORT', margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  const demoTag = bundle.user.is_demo ? 'DEMONSTRATION RECORD' : 'PLATFORM RECORD';
  doc.text(
    `Holder: ${bundle.user.full_name}  |  Status: ${bundle.profile.passport_verification_status}  |  ${demoTag}`,
    margin,
    56
  );
  doc.text(
    `Passport ID: TB-${bundle.user.id.slice(-8).toUpperCase()}  |  Generated: ${new Date().toISOString().slice(0, 10)}`,
    margin,
    72
  );

  y = 112;

  // Important Verification & Licensing Disclaimer
  doc.setFillColor(243, 246, 250);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, maxWidth, 44, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(16, 36, 58);
  doc.text('VERIFICATION & REGULATORY NOTICE', margin + 10, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const noticeLines = doc.splitTextToSize(
    'Uploaded certificates are not automatically legally recognized. Platform assessments document practical readiness and do not substitute for statutory professional licensing.',
    maxWidth - 20
  ) as string[];
  doc.text(noticeLines, margin + 10, y + 28);
  y += 58;

  // Profile Summary
  addSectionTitle('1. Professional Profile');
  addWrapped(`${bundle.user.full_name} — ${bundle.profile.headline || 'Skilled Professional'}`, 10.5, [16, 36, 58], true);
  addWrapped(
    `Location: ${bundle.profile.current_location || 'Not specified'}  |  Target Country: ${bundle.profile.target_country}  |  Experience: ${bundle.profile.years_experience} years`
  );
  addWrapped(`Languages: ${bundle.profile.languages.join(', ') || 'Not listed'}`);
  addWrapped(`Career Interests: ${bundle.profile.career_interests.join(', ') || 'Not listed'}`);
  addWrapped(`Work Authorization Context: ${bundle.profile.work_authorization_status || 'Pending assessment'}`);
  if (bundle.profile.bio) {
    y += 4;
    addWrapped(bundle.profile.bio);
  }
  if (bundle.profile.passport_reviewer_note) {
    addWrapped(`Reviewer Note: ${bundle.profile.passport_reviewer_note}`, 9, [13, 148, 136], true);
  }

  // Skills
  addSectionTitle('2. Technical & Professional Competencies');
  if (bundle.skills.length === 0) {
    addWrapped('No skills recorded yet.');
  } else {
    for (const sk of bundle.skills) {
      addWrapped(
        `• ${sk.skill_name} (${sk.category}) — ${sk.proficiency}, ${sk.years_used} yrs [${sk.verified_by_assessment ? 'Assessed on Platform' : 'Self-Reported'}]`
      );
    }
  }

  // Assessments
  addSectionTitle('3. Practical Skills Assessments');
  if (bundle.assessments.length === 0) {
    addWrapped('No skills assessments completed yet.');
  } else {
    for (const att of bundle.assessments) {
      addWrapped(`${att.module_title} — Score: ${att.total_score}% | Status: ${att.status}`, 9.5, [16, 36, 58], true);
      if (att.reviewer_feedback) {
        addWrapped(`Feedback: ${att.reviewer_feedback}`, 9, [71, 85, 105]);
      }
      y += 2;
    }
  }

  // Work Experience
  addSectionTitle('4. Work Experience');
  if (bundle.experience.length === 0) {
    addWrapped('No work experience entries recorded.');
  } else {
    for (const exp of bundle.experience) {
      addWrapped(
        `${exp.role_title} — ${exp.organization} (${exp.country}) | ${exp.start_date} to ${exp.is_current ? 'Present' : exp.end_date} [${exp.verification_status}]`,
        9.5,
        [16, 36, 58],
        true
      );
      if (exp.summary) addWrapped(exp.summary);
      y += 2;
    }
  }

  // Education
  addSectionTitle('5. Education & Qualifications');
  if (bundle.education.length === 0) {
    addWrapped('No formal education entries recorded.');
  } else {
    for (const edu of bundle.education) {
      const docStatus = edu.document_missing ? 'Original document displaced/missing — alternative evidence pathway' : 'Document record on file';
      addWrapped(
        `${edu.degree} in ${edu.field_of_study} — ${edu.institution} (${edu.country}, ${edu.start_year}–${edu.end_year})`,
        9.5,
        [16, 36, 58],
        true
      );
      addWrapped(`Status: ${edu.verification_status} | ${docStatus}`);
      if (edu.reviewer_note) addWrapped(`Note: ${edu.reviewer_note}`, 9, [71, 85, 105]);
      y += 2;
    }
  }

  // Portfolio Evidence
  addSectionTitle('6. Portfolio & Supporting Evidence');
  if (bundle.evidence.length === 0) {
    addWrapped('No supporting evidence uploaded yet.');
  } else {
    for (const ev of bundle.evidence) {
      addWrapped(`${ev.title} (${ev.evidence_type}) — ${ev.verification_status}`, 9.5, [16, 36, 58], true);
      addWrapped(`File: ${ev.file_name} | ${ev.description}`);
      y += 2;
    }
  }

  const safeSlug = bundle.user.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`TalentBridge_Skills_Passport_${safeSlug}.pdf`);
}
