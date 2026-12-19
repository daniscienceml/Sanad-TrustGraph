export type Language = 'en' | 'ur' | 'zh';

export type VerificationStatus =
  | 'verified'
  | 'alumni_reported'
  | 'needs_review'
  | 'disputed';

export type SourceType =
  | 'official'
  | 'government'
  | 'university'
  | 'alumni'
  | 'community'
  | 'media';

export type EntityType =
  | 'university'
  | 'program'
  | 'scholarship'
  | 'visa_step'
  | 'city'
  | 'task'
  | 'alumni'
  | 'organization'
  | 'cost_item'
  | 'glossary_term';

export type ArrivalPhase = 'pre_arrival' | 'week_1' | 'month_1' | 'month_3';

export type AuthorRole = 'student' | 'alumni' | 'admin';

export interface LocalizedText {
  en: string;
  ur: string;
  zh: string;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  type: SourceType;
  language: Language;
  lastVerified: string; // ISO date
  isSample?: boolean;
}

export interface Entity {
  id: string;
  type: EntityType;
  name: LocalizedText;
  description: LocalizedText;
  attributes: Record<string, string | number | boolean | string[]>;
  isSample?: boolean;
}

export interface Fact {
  id: string;
  statement: LocalizedText;
  subjectId: string;
  relation: string;
  objectId?: string;
  sourceIds: string[];
  status: VerificationStatus;
  corroboratingCount?: number;
  confidence: number; // 0 to 1
  lastVerified: string; // ISO date
  corridor: string;
  isSample: boolean;
}

export interface AlumniTimelineStep {
  label: LocalizedText;
  period: string;
}

export interface AlumniJourney {
  id: string;
  displayName: string;
  originCountry: string;
  destinationCountry: string;
  universityId: string;
  university: string;
  city: string;
  level: 'bachelors' | 'masters' | 'phd';
  field: string;
  gpaBand: 'below_3' | '3_0_to_3_4' | '3_5_to_3_7' | '3_8_plus';
  budgetBand: 'scholarship_only' | 'low' | 'medium' | 'flexible';
  languageLevel: 'none' | 'basic' | 'hsk3_4' | 'hsk5_plus';
  scholarship: string;
  scholarshipId?: string;
  timeline: AlumniTimelineStep[];
  costRanges: {
    tuitionPerYear: string;
    livingPerMonth: string;
    initialSetup: string;
  };
  lessons: LocalizedText[];
  consentConfirmed: true;
  sourceId: string;
  isSample: boolean;
  status: VerificationStatus;
}

export interface ArrivalTask {
  id: string;
  phase: ArrivalPhase;
  title: LocalizedText;
  description: LocalizedText;
  daysFromArrival: number;
  requiredDocuments: LocalizedText[];
  sourceIds: string[];
  appliesTo: ('all' | 'family' | 'health' | 'dietary' | 'banking')[];
  isSample: boolean;
  status: VerificationStatus;
}

export interface CommunityAnswer {
  id: string;
  authorRole: AuthorRole;
  authorLabel: string;
  body: string;
  sourceIds: string[];
  helpfulCount: number;
  isAccepted: boolean;
  createdAt: string;
}

export interface CommunityThread {
  id: string;
  title: string;
  body: string;
  language: Language;
  tags: string[];
  authorRole: AuthorRole;
  authorLabel: string;
  answers: CommunityAnswer[];
  status: 'open' | 'answered' | 'flagged';
  flagCount: number;
  createdAt: string;
  isSample: boolean;
}

export interface GlossaryTerm {
  id: string;
  chinese: string;
  pinyin: string;
  meaningByLanguage: LocalizedText;
  usageExample: {
    chinese: string;
    pinyin: string;
    meaning: LocalizedText;
  };
  category:
    | 'university'
    | 'visa'
    | 'banking'
    | 'housing'
    | 'health'
    | 'daily';
  isSample: boolean;
  status: VerificationStatus;
}

export interface CostItem {
  id: string;
  category:
    | 'housing'
    | 'food'
    | 'transport'
    | 'utilities'
    | 'connectivity'
    | 'insurance'
    | 'academics';
  label: LocalizedText;
  rangeLow: number;
  rangeHigh: number;
  currency: 'CNY';
  city: string;
  period: 'month' | 'year' | 'one_time';
  sourceIds: string[];
  isSample: boolean;
  status: VerificationStatus;
}

export interface ScamRedFlag {
  id: string;
  title: LocalizedText;
  pattern: LocalizedText;
  explanation: LocalizedText;
  keywords: string[];
  severity: 'high' | 'medium';
  sourceIds: string[];
  isSample: boolean;
  status: VerificationStatus;
}

export interface SafetyContact {
  id: string;
  category: 'campus' | 'embassy' | 'emergency' | 'hotline';
  label: LocalizedText;
  value: string;
  notes: LocalizedText;
  sourceIds: string[];
  isSample: boolean;
  status: VerificationStatus;
}

export interface UsageEvent {
  id: string;
  type:
    | 'question_asked'
    | 'answer_feedback'
    | 'claim_checked'
    | 'alumni_matched'
    | 'plan_task_completed'
    | 'gap_requested'
    | 'contribution_submitted'
    | 'survey_submitted';
  timestamp: string;
  language: Language;
  metadata: Record<string, string | number | boolean>;
}

export interface SurveyResponse {
  id: string;
  timestamp: string;
  language: Language;
  scores: [number, number, number, number, number];
  comment?: string;
}

export interface AskClaim {
  text: string;
  factIds: string[];
  sourceIds: string[];
  status: VerificationStatus;
}

export interface AskResult {
  answerText: string;
  claims: AskClaim[];
  unsupportedParts: string[];
  followUpQuestions: string[];
  confidenceNote: string;
  canVerify: boolean;
  mode: 'live' | 'retrieval_only';
  retrievedFactIds: string[];
  reasoningSteps: string[];
  responseTimeMs: number;
}

export interface ConversationMessage {
  id: string;
  question: string;
  timestamp: string;
  language: Language;
  result: AskResult;
  feedback?: {
    helpful: boolean;
    comment?: string;
  };
}

export interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ConversationMessage[];
}

export interface SavedAnswer {
  id: string;
  question: string;
  answerText: string;
  claims: AskClaim[];
  language: Language;
  savedAt: string;
}

export interface ReviewItem {
  id: string;
  kind: 'candidate_fact' | 'scam_report' | 'community_flag';
  title: string;
  summary: string;
  supportingQuote?: string;
  entityName?: string;
  relation?: string;
  value?: string;
  proposedSourceUrl?: string;
  linkedThreadId?: string;
  status: 'received' | 'in_review' | 'accepted' | 'needs_changes' | 'rejected';
  submittedAt: string;
  contributorConsent?: {
    country: boolean;
    university: boolean;
    costs: boolean;
    timeline: boolean;
  };
  reviewerNote?: string;
}

export interface GapRequest {
  id: string;
  question: string;
  language: Language;
  count: number;
  lastAskedAt: string;
  resolved: boolean;
}

export interface NotificationItem {
  id: string;
  title: LocalizedText;
  body: LocalizedText;
  timestamp: string;
  read: boolean;
  route: string;
  category: 'deadline' | 'review' | 'fact' | 'intro';
}

export interface UserProfile {
  originCountry: string;
  targetCountry: string;
  level: 'bachelors' | 'masters' | 'phd';
  field: string;
  gpaBand: 'below_3' | '3_0_to_3_4' | '3_5_to_3_7' | '3_8_plus';
  budgetBand: 'scholarship_only' | 'low' | 'medium' | 'flexible';
  languageLevel: 'none' | 'basic' | 'hsk3_4' | 'hsk5_plus';
  scholarshipNeed: boolean;
}

export interface PlanSettings {
  city: string;
  universityId: string;
  arrivalDate: string; // ISO date yyyy-MM-dd
  needs: ('family' | 'health' | 'dietary' | 'banking')[];
  completedTaskIds: string[];
  checkedDocuments: string[];
}

export interface UserSettings {
  language: Language;
  textSize: 'normal' | 'large' | 'xlarge';
  highContrast: boolean;
  reducedMotion: boolean;
  urduNumerals: boolean;
  browserNotifications: boolean;
  corridor: string;
}

export interface GraphDataset {
  sources: Source[];
  entities: Entity[];
  facts: Fact[];
  alumniJourneys: AlumniJourney[];
  arrivalTasks: ArrivalTask[];
  glossaryTerms: GlossaryTerm[];
  costItems: CostItem[];
  scamRedFlags: ScamRedFlag[];
  safetyContacts: SafetyContact[];
}

export interface ClaimCheckResult {
  verdict: 'supported' | 'contradicted' | 'cannot_verify';
  riskScore: number;
  summary: string;
  redFlagReasons: { id: string; explanation: string }[];
  officialSummary: string;
  citedFactIds: string[];
  citedSourceIds: string[];
  nextSteps: string[];
  mode: 'live' | 'local_rules';
}
