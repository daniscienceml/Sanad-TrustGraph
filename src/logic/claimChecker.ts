import type {
  ClaimCheckResult,
  Entity,
  Fact,
  Language,
  ScamRedFlag,
} from '../types/domain';
import { retrieveRelevantFacts } from './retrieval';

export function checkClaimLocally(
  claimText: string,
  facts: Fact[],
  entities: Entity[],
  redFlags: ScamRedFlag[],
  language: Language,
): ClaimCheckResult {
  const normalized = claimText.toLowerCase();
  const matchedFlags = redFlags.filter((flag) =>
    flag.keywords.some((kw) => normalized.includes(kw.toLowerCase())),
  );

  const retrieved = retrieveRelevantFacts(claimText, facts, entities, language, 5);
  const citedFactIds = retrieved.map((r) => r.fact.id);
  const citedSourceIds = Array.from(
    new Set(retrieved.flatMap((r) => r.fact.sourceIds)),
  );

  const hasHigh = matchedFlags.some((f) => f.severity === 'high');
  const riskScore = Math.min(
    100,
    matchedFlags.reduce((acc, f) => acc + (f.severity === 'high' ? 35 : 20), 0),
  );

  let verdict: ClaimCheckResult['verdict'] = 'cannot_verify';
  if (matchedFlags.length > 0 && hasHigh) {
    verdict = 'contradicted';
  } else if (retrieved.length > 0 && matchedFlags.length === 0 && retrieved[0].score >= 6) {
    verdict = retrieved[0].fact.status === 'disputed' ? 'contradicted' : 'supported';
  }

  const summaries: Record<Language, Record<ClaimCheckResult['verdict'], string>> = {
    en: {
      supported:
        'Parts of this statement align with entries currently loaded in the knowledge graph. Because seeded entries are sample records, confirm with official portals before acting.',
      contradicted:
        'This message matches known scam red flags or conflicts with standard official procedures. Pause before paying or sharing documents.',
      cannot_verify:
        'There is not enough verified information in the current knowledge graph to confirm or refute this claim.',
    },
    ur: {
      supported:
        'اس بیان کے کچھ حصے موجودہ نالج گراف کے اندراجات سے مطابقت رکھتے ہیں۔ عمل سے پہلے سرکاری ذرائع سے تصدیق کریں۔',
      contradicted:
        'اس پیغام میں فراڈ کی معروف علامات شامل ہیں یا یہ سرکاری طریقہ کار کے خلاف ہے۔ ادائیگی یا دستاویزات بھیجنے سے رک جائیں۔',
      cannot_verify:
        'موجودہ نالج گراف میں اس دعوے کی تصدیق یا تردید کے لیے کافی مصدقہ معلومات نہیں ہیں۔',
    },
    zh: {
      supported:
        '该说法的部分内容与当前图谱记录一致。由于示例条目尚未完成正式核验，请在行动前向官方渠道确认。',
      contradicted:
        '该消息命中已知诈骗风险信号，或与官方正规流程相冲突。请勿急于转账或发送证件。',
      cannot_verify:
        '当前知识图谱缺乏足够的已核验信息来证实或证伪此声明。',
    },
  };

  const nextStepsByLang: Record<Language, string[]> = {
    en: [
      'Do not transfer fees to personal bank accounts or mobile wallets.',
      'Verify admission notices directly on the university international office portal.',
      'Never send passport originals or banking passwords over chat apps.',
      'Report suspicious messages so administrators can review the pattern.',
    ],
    ur: [
      'ذاتی بینک اکاؤنٹس یا موبائل والٹ میں فیس منتقل نہ کریں۔',
      'داخلہ لیٹر کی تصدیق براہ راست یونیورسٹی کے بین الاقوامی دفتر سے کریں۔',
      'چیٹ ایپس پر اصل پاسپورٹ یا بینک پاس ورڈ کبھی نہ بھیجیں۔',
      'مشکوک پیغام کی رپورٹ کریں تاکہ ایڈمن جائزہ لے سکیں۔',
    ],
    zh: [
      '切勿向个人银行账户或移动钱包转账。',
      '请直接通过高校国际教育学院官网核实录取通知。',
      '切勿在聊天软件中发送护照原件照片或银行密码。',
      '举报可疑消息以便管理员记录该风险模式。',
    ],
  };

  const officialSummary =
    retrieved.length > 0
      ? retrieved
          .slice(0, 3)
          .map((r) => r.fact.statement[language] || r.fact.statement.en)
          .join(' ')
      : language === 'ur'
        ? 'متعلقہ سرکاری ریکارڈ فی الحال موجود نہیں ہیں۔'
        : language === 'zh'
          ? '当前未检索到相关官方条目。'
          : 'No closely matching records are loaded yet for this specific claim.';

  return {
    verdict,
    riskScore,
    summary: summaries[language][verdict],
    redFlagReasons: matchedFlags.map((flag) => ({
      id: flag.id,
      explanation: `${flag.title[language]}: ${flag.explanation[language]}`,
    })),
    officialSummary,
    citedFactIds,
    citedSourceIds,
    nextSteps: nextStepsByLang[language],
    mode: 'local_rules',
  };
}
