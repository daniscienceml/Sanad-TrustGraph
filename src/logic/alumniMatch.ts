import type { AlumniJourney, Language, UserProfile } from '../types/domain';

export interface AlumniMatchResult {
  alumni: AlumniJourney;
  score: number;
  maxScore: number;
  matchPct: number;
  sharedChips: string[];
  differenceSummary: string;
}

const LEVEL_LABELS: Record<UserProfile['level'], Record<Language, string>> = {
  bachelors: { en: 'Bachelor’s', ur: 'بیچلرز', zh: '本科' },
  masters: { en: 'Master’s', ur: 'ماسٹرز', zh: '硕士' },
  phd: { en: 'PhD', ur: 'پی ایچ ڈی', zh: '博士' },
};

const BUDGET_LABELS: Record<UserProfile['budgetBand'], Record<Language, string>> = {
  scholarship_only: { en: 'Scholarship only', ur: 'صرف اسکالرشپ', zh: '仅奖学金' },
  low: { en: 'Low budget', ur: 'کم بجٹ', zh: '低预算' },
  medium: { en: 'Moderate budget', ur: 'درمیانہ بجٹ', zh: '中等预算' },
  flexible: { en: 'Flexible budget', ur: 'لچکدار بجٹ', zh: '预算灵活' },
};

export function scoreAlumniMatch(
  profile: UserProfile,
  alumni: AlumniJourney,
  language: Language,
): AlumniMatchResult {
  const weights = {
    corridor: 15,
    level: 25,
    field: 25,
    budget: 15,
    gpa: 10,
    language: 10,
  };

  let score = 0;
  const sharedChips: string[] = [];
  const diffs: string[] = [];

  // Corridor match
  if (
    profile.originCountry.toLowerCase() === alumni.originCountry.toLowerCase() &&
    profile.targetCountry.toLowerCase() === alumni.destinationCountry.toLowerCase()
  ) {
    score += weights.corridor;
    sharedChips.push(`${alumni.originCountry} → ${alumni.destinationCountry}`);
  } else {
    diffs.push(
      language === 'ur'
        ? `مختلف راہداری (${alumni.originCountry} → ${alumni.destinationCountry})`
        : language === 'zh'
          ? `不同通道（${alumni.originCountry} → ${alumni.destinationCountry}）`
          : `Different corridor (${alumni.originCountry} → ${alumni.destinationCountry})`,
    );
  }

  // Degree level
  if (profile.level === alumni.level) {
    score += weights.level;
    sharedChips.push(LEVEL_LABELS[alumni.level][language]);
  } else {
    diffs.push(
      language === 'ur'
        ? `ڈگری: ${LEVEL_LABELS[alumni.level].ur} (آپ کی: ${LEVEL_LABELS[profile.level].ur})`
        : language === 'zh'
          ? `学位为${LEVEL_LABELS[alumni.level].zh}（你选择了${LEVEL_LABELS[profile.level].zh}）`
          : `Studied ${LEVEL_LABELS[alumni.level].en} vs your ${LEVEL_LABELS[profile.level].en}`,
    );
  }

  // Field overlap
  const pf = profile.field.trim().toLowerCase();
  const af = alumni.field.toLowerCase();
  if (pf && (af.includes(pf) || pf.includes(af) || af.split(/\s+/).some((w) => w.length > 3 && pf.includes(w)))) {
    score += weights.field;
    sharedChips.push(alumni.field);
  } else if (pf) {
    diffs.push(
      language === 'ur'
        ? `شعبہ: ${alumni.field}`
        : language === 'zh'
          ? `专业方向为${alumni.field}`
          : `Field is ${alumni.field}`,
    );
  }

  // Budget band
  if (profile.budgetBand === alumni.budgetBand) {
    score += weights.budget;
    sharedChips.push(BUDGET_LABELS[alumni.budgetBand][language]);
  } else {
    diffs.push(
      language === 'ur'
        ? `بجٹ: ${BUDGET_LABELS[alumni.budgetBand].ur}`
        : language === 'zh'
          ? `预算档位为${BUDGET_LABELS[alumni.budgetBand].zh}`
          : `Budget band: ${BUDGET_LABELS[alumni.budgetBand].en}`,
    );
  }

  // GPA band
  if (profile.gpaBand === alumni.gpaBand) {
    score += weights.gpa;
    sharedChips.push(`GPA ${alumni.gpaBand.replace(/_/g, ' ')}`);
  }

  // Language level
  if (profile.languageLevel === alumni.languageLevel) {
    score += weights.language;
    sharedChips.push(alumni.languageLevel.toUpperCase());
  } else {
    diffs.push(
      language === 'ur'
        ? `چینی زبان کی سطح: ${alumni.languageLevel}`
        : language === 'zh'
          ? `汉语基础：${alumni.languageLevel}`
          : `Language level: ${alumni.languageLevel}`,
    );
  }

  const maxScore = 100;
  const differenceSummary =
    diffs.length === 0
      ? language === 'ur'
        ? 'آپ کا پروفائل اس سابق طالب علم کے تمام کلیدی معیارات سے مطابقت رکھتا ہے۔'
        : language === 'zh'
          ? '你的各项核心偏好均与该校友经历高度一致。'
          : 'Your profile aligns on all compared attributes listed on this card.'
      : diffs.join(' · ');

  return {
    alumni,
    score,
    maxScore,
    matchPct: Math.round((score / maxScore) * 100),
    sharedChips,
    differenceSummary,
  };
}

export function rankAlumniMatches(
  profile: UserProfile,
  journeys: AlumniJourney[],
  language: Language,
): AlumniMatchResult[] {
  return journeys
    .map((j) => scoreAlumniMatch(profile, j, language))
    .sort((a, b) => b.score - a.score);
}
