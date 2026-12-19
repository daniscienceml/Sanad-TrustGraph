import type { Entity, Fact, Language } from '../types/domain';

const SYNONYM_GROUPS: string[][] = [
  ['visa', 'x1', 'x2', 'jw202', 'jw201', 'ویزا', '签证', '学习签证'],
  ['scholarship', 'csc', 'funding', 'stipend', 'اسکالرشپ', 'وظیفہ', '奖学金', '资助'],
  ['hust', 'huazhong', 'wuhan', 'ہسٹ', 'ووہان', '华中科技大学', '华科', '武汉'],
  ['beijing', 'tsinghua', 'بیجنگ', 'سنگھوا', '北京', '清华', '清华大学'],
  ['chengdu', 'sichuan', 'چنگڈو', 'سیچوان', '成都', '四川大学'],
  ['cost', 'budget', 'fee', 'tuition', 'rent', 'living', 'اخراجات', 'فیس', 'کرایہ', 'بجٹ', '费用', '学费', '房租', '生活费'],
  ['medical', 'health', 'physical', 'exam', 'checkup', 'طبی', 'معائنہ', 'صحت', '体检', '健康'],
  ['residence', 'permit', 'police', 'registration', 'رہائشی', 'پرمٹ', 'پولیس', '居留许可', '住宿登记'],
  ['bank', 'account', 'sim', 'phone', 'wechat', 'alipay', 'بینک', 'سم', 'فون', '银行卡', '电话卡'],
  ['dorm', 'housing', 'accommodation', 'hostel', 'ہاسٹل', 'رہائش', 'کمرہ', '宿舍', '住宿'],
  ['admission', 'apply', 'deadline', 'document', 'offer', 'داخلہ', 'درخواست', 'آخری تاریخ', '申请', '录取', '截止'],
  ['halal', 'food', 'diet', 'canteen', 'حلال', 'کھانا', 'کینٹین', '清真', '饮食', '食堂'],
  ['scam', 'agent', 'fraud', 'guaranteed', 'فراڈ', 'دھوکہ', 'ایجنٹ', '诈骗', '中介', '保过'],
];

function tokenize(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[؟?!.,;:()[\]{}"'“”‘’、。，！？/\\]/g, ' ')
    .trim();
  const base = cleaned.split(/\s+/).filter((t) => t.length >= 2);
  // Also include 2-char Chinese bigrams for non-spaced CJK text
  const cjk = text.match(/[\u4e00-\u9fff]{2,}/g) || [];
  const bigrams: string[] = [];
  for (const run of cjk) {
    bigrams.push(run);
    for (let i = 0; i < run.length - 1; i++) {
      bigrams.push(run.slice(i, i + 2));
    }
  }
  return Array.from(new Set([...base, ...bigrams]));
}

export function expandQueryTokens(query: string): string[] {
  const tokens = tokenize(query);
  const expanded = new Set<string>(tokens);
  const qLower = query.toLowerCase();

  for (const group of SYNONYM_GROUPS) {
    const matched = group.some(
      (term) => expanded.has(term) || qLower.includes(term),
    );
    if (matched) {
      for (const term of group) expanded.add(term);
    }
  }

  return Array.from(expanded);
}

export interface RetrievedFact {
  fact: Fact;
  score: number;
  matchedTerms: string[];
  entityName?: string;
}

export function retrieveRelevantFacts(
  query: string,
  facts: Fact[],
  entities: Entity[],
  language: Language,
  limit = 6,
): RetrievedFact[] {
  const qTrim = query.trim();
  if (!qTrim) return [];

  const tokens = expandQueryTokens(qTrim);
  const entityMap = new Map(entities.map((e) => [e.id, e]));

  const scored: RetrievedFact[] = facts.map((fact) => {
    const subject = entityMap.get(fact.subjectId);
    const object = fact.objectId ? entityMap.get(fact.objectId) : undefined;
    const corpus = [
      fact.statement.en,
      fact.statement.ur,
      fact.statement.zh,
      fact.relation.replace(/_/g, ' '),
      subject?.name.en ?? '',
      subject?.name.ur ?? '',
      subject?.name.zh ?? '',
      subject?.description.en ?? '',
      object?.name.en ?? '',
      object?.name.zh ?? '',
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    const matchedTerms: string[] = [];

    for (const token of tokens) {
      if (token.length < 2) continue;
      if (corpus.includes(token)) {
        const isExactEntity =
          subject?.name.en.toLowerCase().includes(token) ||
          subject?.name.zh.toLowerCase().includes(token) ||
          subject?.name.ur.toLowerCase().includes(token);
        score += isExactEntity ? 4 : 2;
        if (matchedTerms.length < 6) matchedTerms.push(token);
      }
    }

    // Mild boost for verified records over disputed ones
    if (score > 0) {
      if (fact.status === 'verified') score += 1.5;
      else if (fact.status === 'alumni_reported') score += 0.8;
    }

    return {
      fact,
      score,
      matchedTerms,
      entityName: subject ? subject.name[language] || subject.name.en : undefined,
    };
  });

  return scored
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getCoverageStats(facts: Fact[], sources: { id: string; type: string }[]) {
  if (facts.length === 0) {
    return {
      totalFacts: 0,
      verifiedCount: 0,
      officialSourceCount: 0,
      officialCoveragePct: 0,
      sampleCount: 0,
    };
  }
  const sourceTypeMap = new Map(sources.map((s) => [s.id, s.type]));
  const officialTypes = new Set(['official', 'government', 'university']);

  let verifiedCount = 0;
  let officialSourceCount = 0;
  let sampleCount = 0;

  for (const fact of facts) {
    if (fact.status === 'verified') verifiedCount += 1;
    if (fact.isSample) sampleCount += 1;
    if (fact.sourceIds.some((id) => officialTypes.has(sourceTypeMap.get(id) ?? ''))) {
      officialSourceCount += 1;
    }
  }

  return {
    totalFacts: facts.length,
    verifiedCount,
    officialSourceCount,
    officialCoveragePct: Math.round((officialSourceCount / facts.length) * 100),
    sampleCount,
  };
}
