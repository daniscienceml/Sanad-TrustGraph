import { addDays, format } from 'date-fns';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { SEED_DATASET, SEED_THREADS } from '../data/seedData';
import type {
  AuthorRole,
  CommunityThread,
  Conversation,
  ConversationMessage,
  Fact,
  GapRequest,
  GraphDataset,
  Language,
  NotificationItem,
  PlanSettings,
  ReviewItem,
  SafetyContact,
  SavedAnswer,
  Source,
  SurveyResponse,
  UsageEvent,
  UserProfile,
  UserSettings,
} from '../types/domain';

const memoryStore = new Map<string, string>();

const safeLocalStorage: StateStorage = {
  getItem: (name: string) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return memoryStore.get(name) ?? null;
    }
  },
  setItem: (name: string, value: string) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      memoryStore.set(name, value);
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      memoryStore.delete(name);
    }
  },
};

export interface IntroRequest {
  id: string;
  alumniId: string;
  alumniName: string;
  createdAt: string;
  note: string;
}

export interface AppState {
  onboardingDone: boolean;
  adminMode: boolean;
  settings: UserSettings;
  profile: UserProfile;
  plan: PlanSettings;
  dataset: GraphDataset;
  threads: CommunityThread[];
  conversations: Conversation[];
  activeConversationId: string | null;
  savedAnswers: SavedAnswer[];
  savedAlumniIds: string[];
  savedScholarshipIds: string[];
  introRequests: IntroRequest[];
  personalNotes: string;
  reviewQueue: ReviewItem[];
  gapRequests: GapRequest[];
  notifications: NotificationItem[];
  usageEvents: UsageEvent[];
  surveyResponses: SurveyResponse[];
  followedTopics: string[];

  // Actions
  completeOnboarding: (prefs?: Partial<UserProfile>) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  updateProfile: (partial: Partial<UserProfile>) => void;
  updatePlan: (partial: Partial<PlanSettings>) => void;
  toggleTaskComplete: (taskId: string) => void;
  toggleDocumentChecked: (docKey: string) => void;
  toggleAdminMode: () => void;

  // Ask & Saved
  addMessageToConversation: (convId: string | null, message: ConversationMessage) => string;
  deleteConversation: (convId: string) => void;
  setActiveConversation: (convId: string | null) => void;
  setMessageFeedback: (convId: string, messageId: string, helpful: boolean, comment?: string) => void;
  saveAnswer: (ans: SavedAnswer) => void;
  removeSavedAnswer: (id: string) => void;
  toggleSaveAlumni: (id: string) => void;
  toggleSaveScholarship: (id: string) => void;
  requestAlumniIntro: (alumniId: string, alumniName: string, note: string) => void;
  setPersonalNotes: (text: string) => void;

  // Community
  addThread: (title: string, body: string, tags: string[], role: AuthorRole, authorLabel: string) => void;
  addAnswer: (threadId: string, body: string, role: AuthorRole, authorLabel: string, sourceIds: string[]) => void;
  upvoteAnswer: (threadId: string, answerId: string) => void;
  acceptAnswer: (threadId: string, answerId: string) => void;
  flagThread: (threadId: string, reason: string) => void;

  // Contribute / Review / Gaps / Admin
  submitReviewItem: (item: Omit<ReviewItem, 'id' | 'submittedAt' | 'status'>) => void;
  updateReviewStatus: (id: string, status: ReviewItem['status'], note?: string) => void;
  approveCandidateFact: (
    reviewId: string,
    statementText: string,
    subjectId: string,
    relation: string,
    sourceId: string,
  ) => void;
  logGapRequest: (question: string) => void;
  resolveGap: (id: string) => void;
  addFactDirect: (fact: Fact) => void;
  updateFactStatus: (factId: string, status: Fact['status']) => void;
  addSourceDirect: (source: Source) => void;
  updateSafetyContact: (id: string, value: string, notesText: string) => void;
  importGraphData: (sources: Source[], entities: GraphDataset['entities'], facts: Fact[]) => void;

  // Notifications / Events / Survey
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  recordEvent: (type: UsageEvent['type'], metadata?: UsageEvent['metadata']) => void;
  addSurveyResponse: (scores: [number, number, number, number, number], comment?: string) => void;
  mergeInsightsData: (events: UsageEvent[], surveys: SurveyResponse[]) => { addedEvents: number; addedSurveys: number };
  toggleFollowTopic: (topic: string) => void;

  // Reset
  clearPersonalData: () => void;
  resetAll: () => void;
}

const defaultArrival = format(addDays(new Date(), 40), 'yyyy-MM-dd');

const initialState = {
  onboardingDone: false,
  adminMode: false,
  settings: {
    language: 'en' as Language,
    textSize: 'normal' as const,
    highContrast: false,
    reducedMotion: false,
    urduNumerals: false,
    browserNotifications: false,
    corridor: 'PK-CN',
  },
  profile: {
    originCountry: 'Pakistan',
    targetCountry: 'China',
    level: 'masters' as const,
    field: 'Computer Science',
    gpaBand: '3_5_to_3_7' as const,
    budgetBand: 'scholarship_only' as const,
    languageLevel: 'none' as const,
    scholarshipNeed: true,
  },
  plan: {
    city: 'Wuhan',
    universityId: 'uni_hust',
    arrivalDate: defaultArrival,
    needs: ['banking' as const, 'health' as const],
    completedTaskIds: [] as string[],
    checkedDocuments: [] as string[],
  },
  dataset: SEED_DATASET,
  threads: SEED_THREADS,
  conversations: [] as Conversation[],
  activeConversationId: null as string | null,
  savedAnswers: [] as SavedAnswer[],
  savedAlumniIds: [] as string[],
  savedScholarshipIds: [] as string[],
  introRequests: [] as IntroRequest[],
  personalNotes: '',
  reviewQueue: [] as ReviewItem[],
  gapRequests: [] as GapRequest[],
  notifications: [
    {
      id: 'notif_welcome',
      title: {
        en: 'Welcome to Sanad sample dataset',
        ur: 'سند کے نمونہ ڈیٹا سیٹ میں خوش آمدید',
        zh: '欢迎体验 Sanad 示例数据集',
      },
      body: {
        en: 'Replace sample entries with verified sources inside Admin Mode before publishing.',
        ur: 'شائع کرنے سے پہلے ایڈمن موڈ میں نمونہ ڈیٹا کو مصدقہ ماخذات سے تبدیل کریں۔',
        zh: '正式使用前请在管理模式中将示例条目替换为已核验来源。',
      },
      timestamp: new Date().toISOString(),
      read: false,
      route: '/how-it-works',
      category: 'fact' as const,
    },
  ] as NotificationItem[],
  usageEvents: [] as UsageEvent[],
  surveyResponses: [] as SurveyResponse[],
  followedTopics: ['visa', 'scholarship'] as string[],
};

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialState,

      completeOnboarding: (prefs) =>
        set((state) => ({
          onboardingDone: true,
          profile: prefs ? { ...state.profile, ...prefs } : state.profile,
        })),

      updateSettings: (partial) =>
        set((state) => ({ settings: { ...state.settings, ...partial } })),

      updateProfile: (partial) =>
        set((state) => ({ profile: { ...state.profile, ...partial } })),

      updatePlan: (partial) =>
        set((state) => ({ plan: { ...state.plan, ...partial } })),

      toggleTaskComplete: (taskId) => {
        const exists = get().plan.completedTaskIds.includes(taskId);
        set((state) => ({
          plan: {
            ...state.plan,
            completedTaskIds: exists
              ? state.plan.completedTaskIds.filter((id) => id !== taskId)
              : [...state.plan.completedTaskIds, taskId],
          },
        }));
        if (!exists) {
          get().recordEvent('plan_task_completed', { taskId });
        }
      },

      toggleDocumentChecked: (docKey) =>
        set((state) => {
          const exists = state.plan.checkedDocuments.includes(docKey);
          return {
            plan: {
              ...state.plan,
              checkedDocuments: exists
                ? state.plan.checkedDocuments.filter((k) => k !== docKey)
                : [...state.plan.checkedDocuments, docKey],
            },
          };
        }),

      toggleAdminMode: () => set((state) => ({ adminMode: !state.adminMode })),

      addMessageToConversation: (convId, message) => {
        const targetId = convId ?? uid('conv');
        set((state) => {
          const existing = state.conversations.find((c) => c.id === targetId);
          if (existing) {
            return {
              activeConversationId: targetId,
              conversations: state.conversations.map((c) =>
                c.id === targetId
                  ? {
                      ...c,
                      updatedAt: message.timestamp,
                      messages: [...c.messages, message],
                    }
                  : c,
              ),
            };
          }
          const created: Conversation = {
            id: targetId,
            title: message.question.slice(0, 60),
            updatedAt: message.timestamp,
            messages: [message],
          };
          return {
            activeConversationId: targetId,
            conversations: [created, ...state.conversations],
          };
        });
        return targetId;
      },

      deleteConversation: (convId) =>
        set((state) => {
          const next = state.conversations.filter((c) => c.id !== convId);
          return {
            conversations: next,
            activeConversationId:
              state.activeConversationId === convId ? next[0]?.id ?? null : state.activeConversationId,
          };
        }),

      setActiveConversation: (convId) => set({ activeConversationId: convId }),

      setMessageFeedback: (convId, messageId, helpful, comment) => {
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId ? { ...m, feedback: { helpful, comment } } : m,
                  ),
                }
              : c,
          ),
        }));
        get().recordEvent('answer_feedback', { helpful, hasComment: Boolean(comment?.trim()) });
      },

      saveAnswer: (ans) =>
        set((state) => {
          if (state.savedAnswers.some((s) => s.id === ans.id)) return state;
          return { savedAnswers: [ans, ...state.savedAnswers] };
        }),

      removeSavedAnswer: (id) =>
        set((state) => ({
          savedAnswers: state.savedAnswers.filter((s) => s.id !== id),
        })),

      toggleSaveAlumni: (id) =>
        set((state) => ({
          savedAlumniIds: state.savedAlumniIds.includes(id)
            ? state.savedAlumniIds.filter((x) => x !== id)
            : [...state.savedAlumniIds, id],
        })),

      toggleSaveScholarship: (id) =>
        set((state) => ({
          savedScholarshipIds: state.savedScholarshipIds.includes(id)
            ? state.savedScholarshipIds.filter((x) => x !== id)
            : [...state.savedScholarshipIds, id],
        })),

      requestAlumniIntro: (alumniId, alumniName, note) => {
        set((state) => ({
          introRequests: [
            {
              id: uid('intro'),
              alumniId,
              alumniName,
              note,
              createdAt: new Date().toISOString(),
            },
            ...state.introRequests,
          ],
        }));
        get().pushNotification({
          title: {
            en: 'Simulated intro request logged',
            ur: 'تعارف کی مصنوعی درخواست محفوظ ہوئی',
            zh: '已记录模拟引荐请求',
          },
          body: {
            en: `Saved locally for ${alumniName}. No contact data leaves your device.`,
            ur: `${alumniName} کے لیے مقامی طور پر محفوظ کر لی گئی۔`,
            zh: `已为 ${alumniName} 在本地记录，未外发任何联系方式。`,
          },
          route: '/my-space',
          category: 'intro',
        });
      },

      setPersonalNotes: (text) => set({ personalNotes: text }),

      addThread: (title, body, tags, role, authorLabel) =>
        set((state) => ({
          threads: [
            {
              id: uid('thr'),
              title: title.trim(),
              body: body.trim(),
              language: state.settings.language,
              tags,
              authorRole: role,
              authorLabel: authorLabel.trim() || 'Anonymous',
              answers: [],
              status: 'open',
              flagCount: 0,
              createdAt: format(new Date(), 'yyyy-MM-dd'),
              isSample: false,
            },
            ...state.threads,
          ],
        })),

      addAnswer: (threadId, body, role, authorLabel, sourceIds) =>
        set((state) => ({
          threads: state.threads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  status: t.status === 'flagged' ? 'flagged' : 'answered',
                  answers: [
                    ...t.answers,
                    {
                      id: uid('ans'),
                      authorRole: role,
                      authorLabel: authorLabel.trim() || 'Community Member',
                      body: body.trim(),
                      sourceIds,
                      helpfulCount: 0,
                      isAccepted: false,
                      createdAt: format(new Date(), 'yyyy-MM-dd'),
                    },
                  ],
                }
              : t,
          ),
        })),

      upvoteAnswer: (threadId, answerId) =>
        set((state) => ({
          threads: state.threads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  answers: t.answers.map((a) =>
                    a.id === answerId ? { ...a, helpfulCount: a.helpfulCount + 1 } : a,
                  ),
                }
              : t,
          ),
        })),

      acceptAnswer: (threadId, answerId) =>
        set((state) => ({
          threads: state.threads.map((t) =>
            t.id === threadId
              ? {
                  ...t,
                  answers: t.answers.map((a) => ({
                    ...a,
                    isAccepted: a.id === answerId,
                  })),
                }
              : t,
          ),
        })),

      flagThread: (threadId, reason) => {
        set((state) => ({
          threads: state.threads.map((t) =>
            t.id === threadId
              ? { ...t, flagCount: t.flagCount + 1, status: 'flagged' }
              : t,
          ),
        }));
        get().submitReviewItem({
          kind: 'community_flag',
          title: `Community thread flagged (${threadId})`,
          summary: reason || 'Flagged for moderation review',
          linkedThreadId: threadId,
        });
      },

      submitReviewItem: (item) => {
        const entry: ReviewItem = {
          ...item,
          id: uid('rev'),
          status: 'received',
          submittedAt: new Date().toISOString(),
        };
        set((state) => ({ reviewQueue: [entry, ...state.reviewQueue] }));
        if (item.kind === 'candidate_fact') {
          get().recordEvent('contribution_submitted', { kind: item.kind });
        }
        get().pushNotification({
          title: {
            en: 'Review item queued',
            ur: 'جائزہ آئٹم قطار میں شامل ہوا',
            zh: '审核条目已入队',
          },
          body: {
            en: item.title,
            ur: item.title,
            zh: item.title,
          },
          route: '/contribute',
          category: 'review',
        });
      },

      updateReviewStatus: (id, status, note) =>
        set((state) => ({
          reviewQueue: state.reviewQueue.map((item) =>
            item.id === id ? { ...item, status, reviewerNote: note ?? item.reviewerNote } : item,
          ),
        })),

      approveCandidateFact: (reviewId, statementText, subjectId, relation, sourceId) => {
        const newFact: Fact = {
          id: uid('fact'),
          statement: {
            en: statementText,
            ur: statementText,
            zh: statementText,
          },
          subjectId,
          relation,
          sourceIds: [sourceId],
          status: 'verified',
          confidence: 0.9,
          lastVerified: format(new Date(), 'yyyy-MM-dd'),
          corridor: 'PK-CN',
          isSample: false,
        };
        set((state) => ({
          dataset: {
            ...state.dataset,
            facts: [newFact, ...state.dataset.facts],
          },
          reviewQueue: state.reviewQueue.map((r) =>
            r.id === reviewId ? { ...r, status: 'accepted' } : r,
          ),
        }));
      },

      logGapRequest: (question) => {
        const trimmed = question.trim();
        if (!trimmed) return;
        set((state) => {
          const existing = state.gapRequests.find(
            (g) => g.question.toLowerCase() === trimmed.toLowerCase(),
          );
          if (existing) {
            return {
              gapRequests: state.gapRequests.map((g) =>
                g.id === existing.id
                  ? { ...g, count: g.count + 1, lastAskedAt: new Date().toISOString() }
                  : g,
              ),
            };
          }
          return {
            gapRequests: [
              {
                id: uid('gap'),
                question: trimmed,
                language: state.settings.language,
                count: 1,
                lastAskedAt: new Date().toISOString(),
                resolved: false,
              },
              ...state.gapRequests,
            ],
          };
        });
        get().recordEvent('gap_requested', { length: trimmed.length });
      },

      resolveGap: (id) =>
        set((state) => ({
          gapRequests: state.gapRequests.map((g) =>
            g.id === id ? { ...g, resolved: true } : g,
          ),
        })),

      addFactDirect: (fact) =>
        set((state) => ({
          dataset: {
            ...state.dataset,
            facts: [fact, ...state.dataset.facts],
          },
        })),

      updateFactStatus: (factId, status) =>
        set((state) => ({
          dataset: {
            ...state.dataset,
            facts: state.dataset.facts.map((f) =>
              f.id === factId
                ? {
                    ...f,
                    status,
                    lastVerified: format(new Date(), 'yyyy-MM-dd'),
                    isSample: status === 'verified' ? false : f.isSample,
                  }
                : f,
            ),
          },
        })),

      addSourceDirect: (source) =>
        set((state) => ({
          dataset: {
            ...state.dataset,
            sources: [source, ...state.dataset.sources],
          },
        })),

      updateSafetyContact: (id, value, notesText) =>
        set((state) => ({
          dataset: {
            ...state.dataset,
            safetyContacts: state.dataset.safetyContacts.map((c: SafetyContact) =>
              c.id === id
                ? {
                    ...c,
                    value,
                    notes: { en: notesText, ur: notesText, zh: notesText },
                    status: 'verified',
                    isSample: false,
                  }
                : c,
            ),
          },
        })),

      importGraphData: (sources, entities, facts) =>
        set((state) => ({
          dataset: {
            ...state.dataset,
            sources,
            entities,
            facts,
          },
        })),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),

      pushNotification: (item) =>
        set((state) => ({
          notifications: [
            {
              ...item,
              id: uid('notif'),
              timestamp: new Date().toISOString(),
              read: false,
            },
            ...state.notifications,
          ].slice(0, 40),
        })),

      recordEvent: (type, metadata = {}) =>
        set((state) => ({
          usageEvents: [
            {
              id: uid('evt'),
              type,
              timestamp: new Date().toISOString(),
              language: state.settings.language,
              metadata,
            },
            ...state.usageEvents,
          ].slice(0, 1000),
        })),

      addSurveyResponse: (scores, comment) => {
        const response: SurveyResponse = {
          id: uid('srv'),
          timestamp: new Date().toISOString(),
          language: get().settings.language,
          scores,
          comment: comment?.trim() || undefined,
        };
        set((state) => ({
          surveyResponses: [response, ...state.surveyResponses],
        }));
        get().recordEvent('survey_submitted', {
          avg: Number((scores.reduce((a, b) => a + b, 0) / 5).toFixed(2)),
        });
      },

      mergeInsightsData: (events, surveys) => {
        let addedEvents = 0;
        let addedSurveys = 0;
        set((state) => {
          const eventIds = new Set(state.usageEvents.map((e) => e.id));
          const freshEvents = events.filter((e) => !eventIds.has(e.id));
          addedEvents = freshEvents.length;

          const surveyIds = new Set(state.surveyResponses.map((s) => s.id));
          const freshSurveys = surveys.filter((s) => !surveyIds.has(s.id));
          addedSurveys = freshSurveys.length;

          return {
            usageEvents: [...freshEvents, ...state.usageEvents],
            surveyResponses: [...freshSurveys, ...state.surveyResponses],
          };
        });
        return { addedEvents, addedSurveys };
      },

      toggleFollowTopic: (topic) =>
        set((state) => ({
          followedTopics: state.followedTopics.includes(topic)
            ? state.followedTopics.filter((t) => t !== topic)
            : [...state.followedTopics, topic],
        })),

      clearPersonalData: () =>
        set({
          conversations: [],
          activeConversationId: null,
          savedAnswers: [],
          savedAlumniIds: [],
          savedScholarshipIds: [],
          introRequests: [],
          personalNotes: '',
          plan: {
            ...initialState.plan,
            completedTaskIds: [],
            checkedDocuments: [],
          },
          usageEvents: [],
          surveyResponses: [],
        }),

      resetAll: () => set({ ...initialState }),
    }),
    {
      name: 'sanad-trustgraph-v1',
      storage: createJSONStorage(() => safeLocalStorage),
      version: 1,
    },
  ),
);
