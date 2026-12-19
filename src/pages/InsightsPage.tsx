import { useMemo, useState } from 'react';
import { BarChart3, Download, Upload } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT } from '../data/i18n';
import { buildArrivalSchedule } from '../logic/planner';
import { insightsExportSchema } from '../logic/validation';
import { useAppStore } from '../store/useAppStore';

const SURVEY_QUESTIONS = {
  en: [
    'It was clear whether an answer had a verified source.',
    'The language felt natural and easy to read.',
    'Checking a claim helped me spot potential risk.',
    'The First 90 Days plan felt practical and organized.',
    'Overall, I would trust this workflow for study-abroad checks.',
  ],
  ur: [
    'یہ واضح تھا کہ جواب کا مصدقہ ماخذ موجود ہے یا نہیں۔',
    'زبان قدرتی اور پڑھنے میں آسان تھی۔',
    'دعویٰ جانچنے سے خطرے کی نشاندہی میں مدد ملی۔',
    'پہلے 90 دن کا منصوبہ عملی اور منظم لگا۔',
    'مجموعی طور پر، میں اس طریقہ کار پر اعتماد کروں گا۔',
  ],
  zh: [
    '答案是否有来源核验一目了然。',
    '界面语言自然且易于阅读。',
    '声明核查功能帮助我识别了潜在风险。',
    '前90天计划实用且条理清晰。',
    '总体而言，我愿意信任并使用该核验流程。',
  ],
};

export default function InsightsPage() {
  const {
    settings,
    usageEvents,
    surveyResponses,
    dataset,
    plan,
    addSurveyResponse,
    mergeInsightsData,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [scores, setScores] = useState<[number, number, number, number, number]>([4, 4, 4, 4, 4]);
  const [comment, setComment] = useState('');
  const [mergeJson, setMergeJson] = useState('');

  const metrics = useMemo(() => {
    const questions = usageEvents.filter((e) => e.type === 'question_asked');
    const feedbacks = usageEvents.filter((e) => e.type === 'answer_feedback');
    const sourcedCount = questions.filter((q) => q.metadata.hasSources === true).length;
    const cannotVerifyCount = questions.filter((q) => q.metadata.canVerify === false).length;
    const avgMs =
      questions.length > 0
        ? Math.round(
            questions.reduce((acc, q) => acc + Number(q.metadata.responseTimeMs ?? 0), 0) /
              questions.length,
          )
        : 0;
    const avgHelpfulPct =
      feedbacks.length > 0
        ? Math.round(
            (feedbacks.filter((f) => f.metadata.helpful === true).length / feedbacks.length) * 100,
          )
        : null;
    const avgSurvey =
      surveyResponses.length > 0
        ? Number(
            (
              surveyResponses.reduce(
                (sum, r) => sum + r.scores.reduce((a, b) => a + b, 0) / 5,
                0,
              ) / surveyResponses.length
            ).toFixed(2),
          )
        : null;
    const langSplit = [
      { name: 'English', value: usageEvents.filter((e) => e.language === 'en').length, color: '#237A52' },
      { name: 'Urdu', value: usageEvents.filter((e) => e.language === 'ur').length, color: '#3FAE7A' },
      { name: 'Chinese', value: usageEvents.filter((e) => e.language === 'zh').length, color: '#2F6F8F' },
    ].filter((x) => x.value > 0);

    const schedule = buildArrivalSchedule(dataset.arrivalTasks, plan);
    const planPct =
      schedule.length > 0
        ? Math.round((schedule.filter((s) => s.isCompleted).length / schedule.length) * 100)
        : 0;

    return {
      totalEvents: usageEvents.length,
      questionsCount: questions.length,
      sourcedPct: questions.length > 0 ? Math.round((sourcedCount / questions.length) * 100) : null,
      cannotVerifyPct:
        questions.length > 0 ? Math.round((cannotVerifyCount / questions.length) * 100) : null,
      avgMs,
      avgHelpfulPct,
      avgSurvey,
      langSplit,
      planPct,
    };
  }, [dataset.arrivalTasks, plan, surveyResponses, usageEvents]);

  const exportJson = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { exportedAt: new Date().toISOString(), usageEvents, surveyResponses },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sanad-insights-session.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('Insights session JSON exported.', 'success');
  };

  const exportCsv = () => {
    const header = 'id,type,timestamp,language\n';
    const rows = usageEvents
      .map((e) => `${e.id},${e.type},${e.timestamp},${e.language}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sanad-insights-events.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('Insights events CSV exported.', 'success');
  };

  const handleMerge = () => {
    try {
      const parsed = JSON.parse(mergeJson);
      const checked = insightsExportSchema.safeParse(parsed);
      if (!checked.success) {
        pushToast('Invalid session JSON format.', 'warning');
        return;
      }
      const res = mergeInsightsData(
        checked.data.usageEvents,
        checked.data.surveyResponses ?? [],
      );
      setMergeJson('');
      pushToast(`Merged ${res.addedEvents} event(s) and ${res.addedSurveys} survey(s).`, 'success');
    } catch {
      pushToast('Could not parse JSON text.', 'warning');
    }
  };

  const eventBreakdown = [
    { name: 'Questions', count: usageEvents.filter((e) => e.type === 'question_asked').length },
    { name: 'Claims', count: usageEvents.filter((e) => e.type === 'claim_checked').length },
    { name: 'Gaps', count: usageEvents.filter((e) => e.type === 'gap_requested').length },
    { name: 'Tasks', count: usageEvents.filter((e) => e.type === 'plan_task_completed').length },
    { name: 'Stories', count: usageEvents.filter((e) => e.type === 'contribution_submitted').length },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.insights }]}
        title={d.nav.insights}
        subtitle="Real local session analytics only. No fabricated or simulated numbers are ever shown."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportJson}>
              <Download className="h-4 w-4" />
              JSON
            </Button>
            <Button variant="secondary" size="sm" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              CSV
            </Button>
          </div>
        }
      />

      {metrics.totalEvents === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No local usage data yet"
          description="Use Ask Sanad, Check a Claim, First 90 Days, or submit the usability survey below to generate real measurements."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Questions asked</p>
              <p className="text-2xl font-semibold text-[#14352A] tabular-nums">{metrics.questionsCount}</p>
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">With sources</p>
              <p className="text-2xl font-semibold text-[#237A52] tabular-nums">
                {metrics.sourcedPct !== null ? `${metrics.sourcedPct}%` : '—'}
              </p>
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Cannot verify</p>
              <p className="text-2xl font-semibold text-[#B7791F] tabular-nums">
                {metrics.cannotVerifyPct !== null ? `${metrics.cannotVerifyPct}%` : '—'}
              </p>
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Avg answer time</p>
              <p className="text-2xl font-semibold text-[#14352A] tabular-nums">
                {metrics.avgMs > 0 ? `${metrics.avgMs} ms` : '—'}
              </p>
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Helpful rating</p>
              <p className="text-2xl font-semibold text-[#14352A] tabular-nums">
                {metrics.avgHelpfulPct !== null ? `${metrics.avgHelpfulPct}%` : '—'}
              </p>
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Plan progress</p>
              <p className="text-2xl font-semibold text-[#14352A] tabular-nums">{metrics.planPct}%</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-[#14352A]">Activity breakdown</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={eventBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3F3E9" />
                    <XAxis dataKey="name" tick={{ fill: '#4F6B5E', fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fill: '#4F6B5E', fontSize: 12 }} />
                    <RechartsTooltip />
                    <Bar dataKey="count" fill="#237A52" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-semibold text-[#14352A]">Language split</h2>
              <div className="h-64 w-full">
                {metrics.langSplit.length === 0 ? (
                  <p className="text-sm text-[#4F6B5E] pt-8 text-center">No language events yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={metrics.langSplit} dataKey="value" nameKey="name" outerRadius={86} label>
                        {metrics.langSplit.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* 5-Question Usability Survey */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#14352A]">5-question usability survey</h2>
          {metrics.avgSurvey !== null && (
            <span className="text-sm font-semibold text-[#237A52] tabular-nums">
              Avg: {metrics.avgSurvey} / 5 ({surveyResponses.length} responses)
            </span>
          )}
        </div>
        <div className="space-y-3">
          {SURVEY_QUESTIONS[lang].map((q, idx) => (
            <div key={q} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EEF7F1] pb-2.5">
              <span className="text-sm text-[#14352A]">{q}</span>
              <div className="flex items-center gap-1 shrink-0">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      setScores((prev) => {
                        const next = [...prev] as [number, number, number, number, number];
                        next[idx] = n;
                        return next;
                      })
                    }
                    className={`h-9 w-9 rounded-[8px] border text-sm font-semibold tabular-nums cursor-pointer ${
                      scores[idx] === n
                        ? 'bg-[#237A52] border-[#237A52] text-white'
                        : 'bg-white border-[#D5E8DC] text-[#4F6B5E] hover:bg-[#EEF7F1]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional feedback comment…"
          className="min-h-[72px]"
        />
        <Button
          onClick={() => {
            addSurveyResponse(scores, comment);
            setComment('');
            pushToast('Survey response recorded locally.', 'success');
          }}
        >
          Submit survey
        </Button>
      </Card>

      {/* Import & Merge Multi-Session JSON */}
      <Card className="space-y-3">
        <h2 className="text-base font-semibold text-[#14352A]">Import & merge tester sessions</h2>
        <Textarea
          value={mergeJson}
          onChange={(e) => setMergeJson(e.target.value)}
          placeholder="Paste exported JSON from another tester session to merge results…"
          className="min-h-[90px] font-mono text-xs"
        />
        <Button variant="secondary" size="sm" disabled={!mergeJson.trim()} onClick={handleMerge}>
          <Upload className="h-4 w-4" />
          Merge session JSON
        </Button>
      </Card>
    </div>
  );
}
