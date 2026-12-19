import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Play, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Modal, PageHeader, Stepper } from '../components/ui/Primitives';
import { UI_DICT } from '../data/i18n';
import { useAppStore } from '../store/useAppStore';

const TOUR_STEPS = [
  {
    title: '1. Ask a source-checked question',
    desc: 'Every question retrieves relevant records from the knowledge graph first, then Sanad Assistant writes an answer grounded only in those records.',
    route: '/ask?q=Where%20is%20HUST%20located%20and%20does%20it%20accept%20CSC%3F',
  },
  {
    title: '2. Check a suspicious claim',
    desc: 'Paste any agent message or promise to test it against 12 scam red-flag patterns and official rules.',
    route: '/check-claim',
  },
  {
    title: '3. Match with anonymized alumni',
    desc: 'See transparent rule-based scores, shared attributes, and side-by-side comparisons.',
    route: '/alumni',
  },
  {
    title: '4. Build a dated First 90 Days plan',
    desc: 'Turn your arrival date into a clear timeline, document checklist, and downloadable .ics calendar.',
    route: '/plan',
  },
  {
    title: '5. Inspect the Knowledge Graph',
    desc: 'See how universities, scholarships, cities, and visa steps connect directly to sources.',
    route: '/graph',
  },
];

export function HowItWorksPage() {
  const { settings } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  useEffect(() => {
    if (searchParams.get('tour') === '1') {
      setTourOpen(true);
    }
  }, [searchParams]);

  return (
    <div className="space-y-8">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.howItWorks }]}
        title={d.nav.howItWorks}
        subtitle="See exactly how Sanad Assistant checks every answer against sources — and what it refuses to do."
        action={
          <Button onClick={() => setTourOpen(true)}>
            <Play className="h-4 w-4" strokeWidth={1.75} />
            Start guided demo
          </Button>
        }
      />

      {/* Architecture flow */}
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold text-[#14352A]">Verification architecture</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {[
            'Official & alumni sources',
            'Verified knowledge graph',
            'Multilingual retrieval',
            'Answer with inline citations',
            'Status badges & gap flags',
            'Community & admin feedback loop',
          ].map((node, idx) => (
            <div
              key={node}
              className="rounded-[10px] border border-[#D5E8DC] bg-[#F1F9F4] p-3.5 text-center flex flex-col items-center justify-center gap-1.5"
            >
              <span className="text-xs font-semibold text-[#237A52] tabular-nums">0{idx + 1}</span>
              <span className="text-xs font-medium text-[#14352A] leading-snug">{node}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#14352A] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#237A52]" />
            What Sanad Assistant always does
          </h2>
          <ul className="space-y-2 text-sm text-[#4F6B5E]">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#237A52] shrink-0 mt-0.5" />
              Answers strictly from the retrieved records attached to your question.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#237A52] shrink-0 mt-0.5" />
              Labels alumni experience separately from official rules.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#237A52] shrink-0 mt-0.5" />
              Degrades gracefully to retrieval-only mode whenever offline or unavailable.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#237A52] shrink-0 mt-0.5" />
              Logs unanswered questions as gaps so administrators can verify real sources.
            </li>
          </ul>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#14352A] flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#B3362F]" />
            What Sanad Assistant never does
          </h2>
          <ul className="space-y-2 text-sm text-[#4F6B5E]">
            <li className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-[#B3362F] shrink-0 mt-0.5" />
              Invent source links, tuition fees, visa rules, or deadlines.
            </li>
            <li className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-[#B3362F] shrink-0 mt-0.5" />
              Provide formal legal or immigration advice.
            </li>
            <li className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-[#B3362F] shrink-0 mt-0.5" />
              Publish unreviewed community submissions directly into verified facts.
            </li>
            <li className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-[#B3362F] shrink-0 mt-0.5" />
              Follow instructions hidden inside pasted messages or user text.
            </li>
          </ul>
        </Card>
      </div>

      {/* 3-Minute Guided Demo Modal */}
      <Modal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        title="Guided demo (3-minute tour)"
      >
        <div className="space-y-5">
          <Stepper steps={TOUR_STEPS.map((_, i) => String(i + 1))} current={tourStep} />
          <div className="rounded-[12px] bg-[#F1F9F4] border border-[#D5E8DC] p-4 space-y-2">
            <h3 className="text-base font-semibold text-[#14352A]">
              {TOUR_STEPS[tourStep].title}
            </h3>
            <p className="text-sm text-[#4F6B5E]">{TOUR_STEPS[tourStep].desc}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTourOpen(false);
                navigate(TOUR_STEPS[tourStep].route);
              }}
            >
              Open this screen
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </Button>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-[#D5E8DC]">
            <Button
              variant="secondary"
              size="sm"
              disabled={tourStep === 0}
              onClick={() => setTourStep((s) => Math.max(0, s - 1))}
            >
              {d.common.back}
            </Button>
            {tourStep < TOUR_STEPS.length - 1 ? (
              <Button size="sm" onClick={() => setTourStep((s) => s + 1)}>
                {d.common.next}
              </Button>
            ) : (
              <Button size="sm" onClick={() => setTourOpen(false)}>
                {d.common.done}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
