import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  Copy,
  History,
  MessageSquarePlus,
  Printer,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { CitationDrawer, type CitationTarget } from '../components/layout/CitationDrawer';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT, localizeText } from '../data/i18n';
import { BASE_ASSISTANT_RULES, callSanadAssistant } from '../lib/llmClient';
import { retrieveRelevantFacts } from '../logic/retrieval';
import { askAssistantSchema } from '../logic/validation';
import { useAppStore } from '../store/useAppStore';
import type { AskResult, ConversationMessage } from '../types/domain';

const ASK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    answerText: { type: 'string' },
    claims: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          factIds: { type: 'array', items: { type: 'string' } },
          sourceIds: { type: 'array', items: { type: 'string' } },
          status: {
            type: 'string',
            enum: ['verified', 'alumni_reported', 'needs_review', 'disputed'],
          },
        },
        required: ['text', 'factIds', 'sourceIds', 'status'],
      },
    },
    unsupportedParts: { type: 'array', items: { type: 'string' } },
    followUpQuestions: { type: 'array', items: { type: 'string' } },
    confidenceNote: { type: 'string' },
    canVerify: { type: 'boolean' },
  },
  required: [
    'answerText',
    'claims',
    'unsupportedParts',
    'followUpQuestions',
    'confidenceNote',
    'canVerify',
  ],
};

export function AskSanadPage() {
  const {
    settings,
    dataset,
    conversations,
    activeConversationId,
    addMessageToConversation,
    deleteConversation,
    setActiveConversation,
    setMessageFeedback,
    saveAnswer,
    logGapRequest,
    recordEvent,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('');
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [citationTarget, setCitationTarget] = useState<CitationTarget | null>(null);
  const [expandedTraceIds, setExpandedTraceIds] = useState<Record<string, boolean>>({});
  const [feedbackCommentFor, setFeedbackCommentFor] = useState<string | null>(null);
  const [feedbackComment, setFeedbackComment] = useState('');

  const handledQueryRef = useRef<string | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.question.toLowerCase().includes(q)),
    );
  }, [conversations, historyFilter]);

  const askQuestion = useCallback(
    async (rawQuestion: string) => {
      const q = rawQuestion.trim();
      if (!q || loading) return;
      setLoading(true);
      setInput('');
      const started = performance.now();

      const retrieved = retrieveRelevantFacts(q, dataset.facts, dataset.entities, lang, 6);
      const sourceIdsSet = new Set(retrieved.flatMap((r) => r.fact.sourceIds));
      const matchedSources = dataset.sources.filter((s) => sourceIdsSet.has(s.id));

      const reasoningSteps = [
        `Matched ${retrieved.length} graph record(s) using keyword, entity, and multilingual synonym scoring.`,
        `Attached ${matchedSources.length} source record(s) for citation lookup.`,
      ];

      let result: AskResult;

      if (retrieved.length === 0) {
        reasoningSteps.push('No records met the minimum evidence threshold; returning gap notice.');
        result = {
          answerText: d.ask.cannotVerifyDesc,
          claims: [],
          unsupportedParts: [q],
          followUpQuestions:
            lang === 'ur'
              ? ['ووہان میں HUST کہاں ہے؟', 'X1 ویزا دستاویزات کون سی ہیں؟']
              : lang === 'zh'
                ? ['华中科技大学在哪个城市？', 'X1 签证通常需要哪些材料？']
                : [
                    'Where is HUST located?',
                    'What documents are needed for the X1 student visa?',
                  ],
          confidenceNote: d.common.confirmOfficial,
          canVerify: false,
          mode: 'retrieval_only',
          retrievedFactIds: [],
          reasoningSteps,
          responseTimeMs: Math.round(performance.now() - started),
        };
      } else {
        const evidenceBlock = retrieved.map((r) => ({
          factId: r.fact.id,
          statement: localizeText(r.fact.statement, lang),
          status: r.fact.status,
          isSample: r.fact.isSample,
          sourceIds: r.fact.sourceIds,
          lastVerified: r.fact.lastVerified,
        }));

        const payload = `
TARGET_LANGUAGE: ${lang}
<USER_QUESTION_DATA>
${q}
</USER_QUESTION_DATA>
<RETRIEVED_GRAPH_FACTS>
${JSON.stringify(evidenceBlock, null, 2)}
</RETRIEVED_GRAPH_FACTS>
        `.trim();

        const llmRes = await callSanadAssistant({
          mode: 'ask',
          language: lang,
          systemInstruction: `${BASE_ASSISTANT_RULES}\nRespond in language code: ${lang}.`,
          payload,
          responseSchema: ASK_JSON_SCHEMA,
          validator: askAssistantSchema,
        });

        const elapsed = Math.round(performance.now() - started);
        if (llmRes.ok) {
          reasoningSteps.push('Synthesized grounded response strictly from retrieved records.');
          result = {
            ...llmRes.data,
            mode: 'live',
            retrievedFactIds: retrieved.map((r) => r.fact.id),
            reasoningSteps,
            responseTimeMs: elapsed,
          };
        } else {
          reasoningSteps.push(`Fallback mode active: ${llmRes.message}`);
          result = {
            answerText: retrieved
              .slice(0, 3)
              .map((r) => localizeText(r.fact.statement, lang))
              .join(' '),
            claims: retrieved.slice(0, 4).map((r) => ({
              text: localizeText(r.fact.statement, lang),
              factIds: [r.fact.id],
              sourceIds: r.fact.sourceIds,
              status: r.fact.status,
            })),
            unsupportedParts: [],
            followUpQuestions:
              lang === 'ur'
                ? ['رہائشی پرمٹ کب بنوانا ہوتا ہے؟', 'بینک اکاؤنٹ کے لیے کیا درکار ہے؟']
                : lang === 'zh'
                  ? ['入境后多久需要办理居留许可？', '办理银行卡需要带什么？']
                  : [
                      'How soon must I apply for a residence permit after arrival?',
                      'What do I need to open a local bank account?',
                    ],
            confidenceNote: `${d.ask.retrievalFallbackNote} ${d.common.confirmOfficial}`,
            canVerify: true,
            mode: 'retrieval_only',
            retrievedFactIds: retrieved.map((r) => r.fact.id),
            reasoningSteps,
            responseTimeMs: elapsed,
          };
        }
      }

      const msg: ConversationMessage = {
        id: `msg_${Date.now()}`,
        question: q,
        timestamp: new Date().toISOString(),
        language: lang,
        result,
      };
      addMessageToConversation(activeConversationId, msg);
      recordEvent('question_asked', {
        canVerify: result.canVerify,
        hasSources: result.claims.some((c) => c.sourceIds.length > 0),
        mode: result.mode,
        responseTimeMs: result.responseTimeMs,
      });
      setLoading(false);
    },
    [
      activeConversationId,
      addMessageToConversation,
      d.ask.cannotVerifyDesc,
      d.ask.retrievalFallbackNote,
      d.common.confirmOfficial,
      dataset.entities,
      dataset.facts,
      dataset.sources,
      lang,
      loading,
      recordEvent,
    ],
  );

  // Trigger query when arriving via ?q=
  useEffect(() => {
    const q = searchParams.get('q');
    if (q && handledQueryRef.current !== q) {
      handledQueryRef.current = q;
      setSearchParams({}, { replace: true });
      void askQuestion(q);
    }
  }, [askQuestion, searchParams, setSearchParams]);

  const copyText = (text: string, toastMsg: string = d.common.copied) => {
    navigator.clipboard?.writeText(text).then(
      () => pushToast(toastMsg, 'success'),
      () => pushToast('Could not copy automatically.', 'warning'),
    );
  };

  const historyList = (
    <div className="space-y-3">
      <Button
        variant="secondary"
        size="sm"
        className="w-full"
        onClick={() => {
          setActiveConversation(null);
          setMobileHistoryOpen(false);
        }}
      >
        <MessageSquarePlus className="h-4 w-4" strokeWidth={1.75} />
        {d.ask.newChat}
      </Button>
      <Input
        value={historyFilter}
        onChange={(e) => setHistoryFilter(e.target.value)}
        placeholder={`${d.common.search} ${d.ask.history.toLowerCase()}…`}
        className="min-h-[38px] py-1.5 text-xs"
      />
      <div className="space-y-1 max-h-[55vh] overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <p className="text-xs text-[#4F6B5E] py-4 text-center">No saved conversations yet.</p>
        ) : (
          filteredConversations.map((c) => {
            const active = c.id === activeConversationId;
            return (
              <div
                key={c.id}
                className={`flex items-center gap-1 rounded-[10px] px-2.5 py-2 text-sm transition-colors ${
                  active ? 'bg-[#E3F3E9] text-[#14352A] font-medium' : 'hover:bg-[#EEF7F1] text-[#4F6B5E]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveConversation(c.id);
                    setMobileHistoryOpen(false);
                  }}
                  className="flex-1 text-start truncate cursor-pointer"
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  aria-label="Delete conversation"
                  onClick={() => deleteConversation(c.id)}
                  className="p-1 rounded hover:bg-[#FDECEA] hover:text-[#B3362F] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.ask.title }]}
        title={d.ask.title}
        subtitle={d.ask.subtitle}
        action={
          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileHistoryOpen(true)}
          >
            <History className="h-4 w-4" strokeWidth={1.75} />
            {d.ask.history}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop History Drawer */}
        <aside className="no-print hidden lg:block lg:col-span-3 rounded-[12px] border border-[#D5E8DC] bg-white p-4">
          <h2 className="text-sm font-semibold text-[#14352A] mb-3">{d.ask.history}</h2>
          {historyList}
        </aside>

        {/* Main Chat / Answer Panel */}
        <div className="lg:col-span-9 space-y-5 min-w-0">
          <Card>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askQuestion(input);
              }}
              className="space-y-3"
            >
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={d.ask.placeholder}
                aria-label={d.ask.placeholder}
                className="min-h-[84px]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    lang === 'ur'
                      ? 'X1 ویزا دستاویزات'
                      : lang === 'zh'
                        ? 'X1 签证需要什么材料？'
                        : 'X1 visa documents?',
                    lang === 'ur'
                      ? 'ووہان رہائشی اخراجات'
                      : lang === 'zh'
                        ? '武汉留学每月生活费？'
                        : 'Wuhan monthly costs?',
                    lang === 'ur'
                      ? 'رہائشی پرمٹ مدت'
                      : lang === 'zh'
                        ? '居留许可办理期限'
                        : 'Residence permit deadline?',
                  ].map((chip) => (
                    <Chip key={chip} onClick={() => void askQuestion(chip)}>
                      {chip}
                    </Chip>
                  ))}
                </div>
                <Button type="submit" loading={loading} disabled={!input.trim()}>
                  {d.ask.send}
                </Button>
              </div>
            </form>
          </Card>

          {loading && (
            <Card className="space-y-3">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-16 w-full" />
            </Card>
          )}

          {!loading && (!activeConv || activeConv.messages.length === 0) && (
            <EmptyState
              icon={<MessageSquarePlus className="h-5 w-5" />}
              title={d.ask.title}
              description={d.ask.subtitle}
              action={
                <Button onClick={() => void askQuestion('Where is HUST located and does it accept CSC?')}>
                  Try a sample question
                </Button>
              }
            />
          )}

          {activeConv?.messages
            .slice()
            .reverse()
            .map((msg) => {
              const res = msg.result;
              const isTraceOpen = Boolean(expandedTraceIds[msg.id]);
              const relatedFacts = dataset.facts.filter((f) =>
                res.retrievedFactIds.includes(f.id),
              );
              return (
                <Card key={msg.id} className="space-y-4">
                  <div className="border-b border-[#D5E8DC] pb-3 flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-[#14352A]">{msg.question}</h2>
                    <span className="text-xs text-[#4F6B5E] tabular-nums">
                      {res.mode === 'live' ? 'Source-grounded reply' : 'Retrieval mode'} · {res.responseTimeMs} ms
                    </span>
                  </div>

                  {!res.canVerify ? (
                    <div className="rounded-[12px] border border-[#E7C981] bg-[#FFF6E0] p-4 space-y-3">
                      <div className="flex items-start gap-2.5 text-[#7A4F0F]">
                        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.75} />
                        <div>
                          <h3 className="text-sm font-semibold">{d.ask.cannotVerifyTitle}</h3>
                          <p className="text-sm mt-1">{res.answerText}</p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          logGapRequest(msg.question);
                          pushToast(d.ask.gapLogged, 'info');
                        }}
                      >
                        {d.ask.requestAnswer}
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-base text-[#14352A] leading-relaxed">{res.answerText}</p>

                      {res.claims.length > 0 && (
                        <div className="space-y-2.5">
                          {res.claims.map((claim, idx) => (
                            <div
                              key={`${msg.id}-c-${idx}`}
                              className="rounded-[10px] border border-[#D5E8DC] bg-[#F7FBF8] p-3.5 space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <StatusBadge
                                  status={claim.status}
                                  language={lang}
                                  isSample={claim.factIds.some(
                                    (id) => dataset.facts.find((f) => f.id === id)?.isSample,
                                  )}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCitationTarget({
                                      factIds: claim.factIds,
                                      sourceIds: claim.sourceIds,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#237A52] hover:underline cursor-pointer"
                                >
                                  <span>{d.common.source}</span>
                                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E3F3E9] px-1 tabular-nums">
                                    {idx + 1}
                                  </span>
                                </button>
                              </div>
                              <p className="text-sm text-[#14352A]">{claim.text}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {res.unsupportedParts.length > 0 && (
                        <div className="rounded-[10px] border border-[#E7C981] bg-[#FFF6E0] p-3 text-xs text-[#7A4F0F]">
                          <strong>Could not verify parts:</strong> {res.unsupportedParts.join('; ')}
                        </div>
                      )}

                      <p className="text-xs text-[#4F6B5E]">
                        {res.confidenceNote} {d.common.guidanceOnly}
                      </p>
                    </div>
                  )}

                  {/* Show how this was verified */}
                  <div className="border-t border-[#EEF7F1] pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedTraceIds((prev) => ({
                          ...prev,
                          [msg.id]: !prev[msg.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#237A52] hover:underline cursor-pointer"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${isTraceOpen ? 'rotate-180' : ''}`}
                      />
                      {isTraceOpen ? d.ask.hideVerification : d.ask.showVerification}
                    </button>
                    {isTraceOpen && (
                      <div className="mt-3 rounded-[10px] bg-[#F1F9F4] p-3.5 space-y-2 text-xs text-[#4F6B5E]">
                        <ul className="list-disc ps-4 space-y-1">
                          {res.reasoningSteps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ul>
                        {relatedFacts.length > 0 && (
                          <div className="pt-2 border-t border-[#D5E8DC] space-y-1">
                            <p className="font-semibold text-[#14352A]">Retrieved graph facts:</p>
                            {relatedFacts.map((f) => (
                              <p key={f.id}>
                                • [{f.id}] {localizeText(f.statement, lang)}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action bar */}
                  <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF7F1] pt-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6B5E]">
                      <span>{d.ask.wasSourceCorrect}</span>
                      <button
                        type="button"
                        aria-label="Thumbs up"
                        onClick={() => {
                          if (activeConv) setMessageFeedback(activeConv.id, msg.id, true);
                          pushToast(d.ask.feedbackThanks, 'success');
                        }}
                        className={`p-1.5 rounded-[8px] border cursor-pointer ${
                          msg.feedback?.helpful === true
                            ? 'bg-[#E3F3E9] border-[#237A52] text-[#237A52]'
                            : 'border-[#D5E8DC] hover:bg-[#EEF7F1]'
                        }`}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Thumbs down"
                        onClick={() => setFeedbackCommentFor(msg.id)}
                        className={`p-1.5 rounded-[8px] border cursor-pointer ${
                          msg.feedback?.helpful === false
                            ? 'bg-[#FDECEA] border-[#B3362F] text-[#B3362F]'
                            : 'border-[#D5E8DC] hover:bg-[#EEF7F1]'
                        }`}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          saveAnswer({
                            id: msg.id,
                            question: msg.question,
                            answerText: res.answerText,
                            claims: res.claims,
                            language: msg.language,
                            savedAt: new Date().toISOString(),
                          });
                          pushToast(d.ask.savedToSpace, 'success');
                        }}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        {d.common.save}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => copyText(res.answerText)}>
                        <Copy className="h-3.5 w-3.5" />
                        {d.common.copy}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => window.print()}>
                        <Printer className="h-3.5 w-3.5" />
                        {d.common.print}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const url = `${window.location.origin}/ask?q=${encodeURIComponent(msg.question)}`;
                          copyText(url, d.ask.copiedLink);
                        }}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        {d.common.share}
                      </Button>
                    </div>
                  </div>

                  {feedbackCommentFor === msg.id && (
                    <div className="no-print flex flex-col sm:flex-row gap-2 pt-2">
                      <Input
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Optional comment: what was missing or incorrect?"
                      />
                      <Button
                        size="sm"
                        onClick={() => {
                          if (activeConv) {
                            setMessageFeedback(activeConv.id, msg.id, false, feedbackComment);
                          }
                          setFeedbackCommentFor(null);
                          setFeedbackComment('');
                          pushToast(d.ask.feedbackThanks, 'info');
                        }}
                      >
                        Submit
                      </Button>
                    </div>
                  )}

                  {res.followUpQuestions.length > 0 && (
                    <div className="no-print pt-2 space-y-2">
                      <p className="text-xs font-semibold text-[#4F6B5E]">{d.ask.followUps}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {res.followUpQuestions.map((fq) => (
                          <Chip key={fq} onClick={() => void askQuestion(fq)}>
                            {fq}
                          </Chip>
                        ))}
                      </div>
                    </div>
                  )}
                </Card>
              );
            })}
        </div>
      </div>

      <Modal
        open={mobileHistoryOpen}
        onClose={() => setMobileHistoryOpen(false)}
        title={d.ask.history}
      >
        {historyList}
      </Modal>

      <CitationDrawer target={citationTarget} onClose={() => setCitationTarget(null)} />
    </div>
  );
}
