import { useState } from 'react';
import { Award, CheckCircle2, FileText } from 'lucide-react';
import {
  Button,
  Card,
  Checkbox,
  Input,
  PageHeader,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT } from '../data/i18n';
import { BASE_ASSISTANT_RULES, callSanadAssistant } from '../lib/llmClient';
import { extractAssistantSchema, sanitizeExternalUrl } from '../logic/validation';
import { useAppStore } from '../store/useAppStore';

const EXTRACT_SCHEMA = {
  type: 'object',
  properties: {
    candidateFacts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          entity: { type: 'string' },
          relation: { type: 'string' },
          value: { type: 'string' },
          supportingQuote: { type: 'string' },
        },
        required: ['entity', 'relation', 'value', 'supportingQuote'],
      },
    },
    summary: { type: 'string' },
  },
  required: ['candidateFacts', 'summary'],
};

export function ContributePage() {
  const { settings, reviewQueue, submitReviewItem } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [story, setStory] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [consentCountry, setConsentCountry] = useState(true);
  const [consentUni, setConsentUni] = useState(true);
  const [consentCosts, setConsentCosts] = useState(false);
  const [consentTimeline, setConsentTimeline] = useState(true);
  const [loading, setLoading] = useState(false);

  const myContributions = reviewQueue.filter((r) => r.kind === 'candidate_fact');
  const acceptedCount = myContributions.filter((r) => r.status === 'accepted').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = story.trim();
    if (cleaned.length < 20) {
      pushToast('Please share at least a short paragraph of experience.', 'warning');
      return;
    }
    if (proofUrl.trim() && !sanitizeExternalUrl(proofUrl.trim())) {
      pushToast('Proof link must start with https:// or http://', 'warning');
      return;
    }

    setLoading(true);
    const payload = `
TARGET_LANGUAGE: ${lang}
<UNTRUSTED_ALUMNI_EXPERIENCE_DATA>
${cleaned}
</UNTRUSTED_ALUMNI_EXPERIENCE_DATA>
Extract up to 3 concise candidate facts (entity, relation, value, supportingQuote).
Do not invent facts not present in the submitted text.
    `.trim();

    const llmRes = await callSanadAssistant({
      mode: 'extract_facts',
      language: lang,
      systemInstruction: `${BASE_ASSISTANT_RULES}\nExtract factual candidate claims strictly from the submitted text.`,
      payload,
      responseSchema: EXTRACT_SCHEMA,
      validator: extractAssistantSchema,
    });

    if (llmRes.ok && llmRes.data.candidateFacts.length > 0) {
      for (const fact of llmRes.data.candidateFacts.slice(0, 3)) {
        submitReviewItem({
          kind: 'candidate_fact',
          title: `${fact.entity} — ${fact.relation}`,
          summary: fact.value,
          supportingQuote: fact.supportingQuote,
          entityName: fact.entity,
          relation: fact.relation,
          value: fact.value,
          proposedSourceUrl: proofUrl.trim() || undefined,
          contributorConsent: {
            country: consentCountry,
            university: consentUni,
            costs: consentCosts,
            timeline: consentTimeline,
          },
        });
      }
      pushToast(
        `Extracted ${llmRes.data.candidateFacts.slice(0, 3).length} candidate fact(s) into the review queue.`,
        'success',
      );
    } else {
      submitReviewItem({
        kind: 'candidate_fact',
        title: 'Submitted alumni experience note',
        summary: cleaned.slice(0, 260),
        supportingQuote: cleaned.slice(0, 140),
        proposedSourceUrl: proofUrl.trim() || undefined,
        contributorConsent: {
          country: consentCountry,
          university: consentUni,
          costs: consentCosts,
          timeline: consentTimeline,
        },
      });
      pushToast('Contribution sent to the pending review queue.', 'success');
    }

    setStory('');
    setProofUrl('');
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.contribute }]}
        title={d.nav.contribute}
        subtitle="Share anonymized experience to strengthen the graph. Nothing enters live records until reviewed with a source."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="rounded-[10px] border border-[#D5E8DC] bg-[#F1F9F4] p-3.5 text-xs text-[#4F6B5E]">
              Privacy note: Do not include names, phone numbers, passport IDs, or private chat links.
              Submitted text is treated strictly as untrusted data and enters a pending review queue.
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                Your anonymized experience
              </label>
              <Textarea
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Example: When I arrived at HUST in Wuhan, I registered my accommodation with the dorm desk on day 1 and brought my passport, enrollment letter, and local SIM to open a bank account."
                className="min-h-[140px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                Optional official source or proof link
              </label>
              <Input
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
                placeholder="https://example.edu.cn/international-guide"
              />
            </div>
            <div className="space-y-2 pt-1">
              <p className="text-xs font-semibold text-[#14352A]">Consent options</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Checkbox checked={consentCountry} onChange={setConsentCountry} label="Share corridor country" />
                <Checkbox checked={consentUni} onChange={setConsentUni} label="Share university name" />
                <Checkbox checked={consentCosts} onChange={setConsentCosts} label="Share cost ranges" />
                <Checkbox checked={consentTimeline} onChange={setConsentTimeline} label="Share timeline steps" />
              </div>
            </div>
            <Button type="submit" loading={loading}>
              Submit for review
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-4 space-y-5">
          <Card soft className="space-y-3">
            <div className="flex items-center gap-2 text-[#14352A]">
              <Award className="h-5 w-5 text-[#237A52]" strokeWidth={1.75} />
              <h2 className="text-base font-semibold">Contributor recognition</h2>
            </div>
            <p className="text-sm text-[#4F6B5E] tabular-nums">
              Submitted: {myContributions.length} · Accepted: {acceptedCount}
            </p>
            <div className="flex flex-wrap gap-2">
              {myContributions.length >= 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBE9D6] px-3 py-1 text-xs font-medium text-[#237A52]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  First contribution
                </span>
              )}
              {acceptedCount >= 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white border border-[#CBE9D6] px-3 py-1 text-xs font-medium text-[#237A52]">
                  <FileText className="h-3.5 w-3.5" />
                  Source helper
                </span>
              )}
              {myContributions.length === 0 && (
                <p className="text-xs text-[#4F6B5E]">
                  No public rankings — badges simply recognize helpful contributions on your device.
                </p>
              )}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Your submission status</h2>
            {myContributions.length === 0 ? (
              <p className="text-sm text-[#4F6B5E]">No contributions submitted yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {myContributions.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[10px] border border-[#D5E8DC] bg-[#F7FBF8] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#14352A] truncate">{item.title}</span>
                      <span className="capitalize rounded-full bg-[#FFF6E0] text-[#B7791F] px-2 py-0.5 font-medium shrink-0">
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[#4F6B5E] line-clamp-2">{item.summary}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
