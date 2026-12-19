import { z } from 'zod';

export function sanitizeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const localizedTextSchema = z.object({
  en: z.string().min(1),
  ur: z.string().min(1),
  zh: z.string().min(1),
});

const statusSchema = z.enum([
  'verified',
  'alumni_reported',
  'needs_review',
  'disputed',
]);

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.string().refine((u) => sanitizeExternalUrl(u) !== null, {
    message: 'URL must start with http:// or https://',
  }),
  type: z.enum([
    'official',
    'government',
    'university',
    'alumni',
    'community',
    'media',
  ]),
  language: z.enum(['en', 'ur', 'zh']),
  lastVerified: z.string().min(8),
  isSample: z.boolean().optional(),
});

export const entitySchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'university',
    'program',
    'scholarship',
    'visa_step',
    'city',
    'task',
    'alumni',
    'organization',
    'cost_item',
    'glossary_term',
  ]),
  name: localizedTextSchema,
  description: localizedTextSchema,
  attributes: z.record(
    z.string(),
    z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
  ),
  isSample: z.boolean().optional(),
});

export const factSchema = z.object({
  id: z.string().min(1),
  statement: localizedTextSchema,
  subjectId: z.string().min(1),
  relation: z.string().min(1),
  objectId: z.string().optional(),
  sourceIds: z.array(z.string()),
  status: statusSchema,
  corroboratingCount: z.number().optional(),
  confidence: z.number().min(0).max(1),
  lastVerified: z.string().min(8),
  corridor: z.string().min(1),
  isSample: z.boolean(),
});

export const graphImportSchema = z.object({
  sources: z.array(sourceSchema),
  entities: z.array(entitySchema),
  facts: z.array(factSchema),
});

export const askAssistantSchema = z.object({
  answerText: z.string(),
  claims: z.array(
    z.object({
      text: z.string(),
      factIds: z.array(z.string()),
      sourceIds: z.array(z.string()),
      status: statusSchema,
    }),
  ),
  unsupportedParts: z.array(z.string()),
  followUpQuestions: z.array(z.string()),
  confidenceNote: z.string(),
  canVerify: z.boolean(),
});

export const claimAssistantSchema = z.object({
  verdict: z.enum(['supported', 'contradicted', 'cannot_verify']),
  riskScore: z.number().min(0).max(100),
  summary: z.string(),
  redFlagReasons: z.array(
    z.object({
      id: z.string(),
      explanation: z.string(),
    }),
  ),
  officialSummary: z.string(),
  citedFactIds: z.array(z.string()),
  citedSourceIds: z.array(z.string()),
  nextSteps: z.array(z.string()),
});

export const extractAssistantSchema = z.object({
  candidateFacts: z.array(
    z.object({
      entity: z.string(),
      relation: z.string(),
      value: z.string(),
      supportingQuote: z.string(),
    }),
  ),
  summary: z.string(),
});

export const insightsExportSchema = z.object({
  exportedAt: z.string().optional(),
  usageEvents: z.array(
    z.object({
      id: z.string(),
      type: z.enum([
        'question_asked',
        'answer_feedback',
        'claim_checked',
        'alumni_matched',
        'plan_task_completed',
        'gap_requested',
        'contribution_submitted',
        'survey_submitted',
      ]),
      timestamp: z.string(),
      language: z.enum(['en', 'ur', 'zh']),
      metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
    }),
  ),
  surveyResponses: z
    .array(
      z.object({
        id: z.string(),
        timestamp: z.string(),
        language: z.enum(['en', 'ur', 'zh']),
        scores: z.tuple([
          z.number().min(1).max(5),
          z.number().min(1).max(5),
          z.number().min(1).max(5),
          z.number().min(1).max(5),
          z.number().min(1).max(5),
        ]),
        comment: z.string().optional(),
      }),
    )
    .optional(),
});
