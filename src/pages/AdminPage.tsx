import { useMemo, useState } from 'react';
import { differenceInDays, parseISO } from 'date-fns';
import { AlertTriangle, CheckCircle2, Download, Plus, Upload } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Switch,
  Tabs,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT, localizeText } from '../data/i18n';
import { graphImportSchema } from '../logic/validation';
import { useAppStore } from '../store/useAppStore';
import type { Fact } from '../types/domain';

export function AdminPage() {
  const {
    settings,
    adminMode,
    dataset,
    reviewQueue,
    gapRequests,
    toggleAdminMode,
    approveCandidateFact,
    updateReviewStatus,
    resolveGap,
    addFactDirect,
    updateFactStatus,
    importGraphData,
    updateSafetyContact,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [tab, setTab] = useState<'queue' | 'data' | 'health' | 'gaps' | 'contacts'>('queue');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [bulkFilter, setBulkFilter] = useState<'all' | Fact['status']>('all');
  const [selectedSourceByRev, setSelectedSourceByRev] = useState<Record<string, string>>({});

  // Create fact modal (for gaps)
  const [gapModalOpen, setGapModalOpen] = useState(false);
  const [gapIdTarget, setGapIdTarget] = useState<string | null>(null);
  const [newFactText, setNewFactText] = useState('');
  const [newFactEntity, setNewFactEntity] = useState(dataset.entities[0]?.id ?? '');
  const [newFactSource, setNewFactSource] = useState(dataset.sources[0]?.id ?? '');

  const staleSources = useMemo(() => {
    const now = new Date();
    return dataset.sources
      .map((src) => ({
        src,
        ageDays: differenceInDays(now, parseISO(src.lastVerified)),
      }))
      .filter((s) => Number.isFinite(s.ageDays) && s.ageDays > 90)
      .sort((a, b) => b.ageDays - a.ageDays);
  }, [dataset.sources]);

  const rankedGaps = useMemo(
    () => [...gapRequests].sort((a, b) => b.count - a.count),
    [gapRequests],
  );

  const filteredFacts = useMemo(
    () =>
      bulkFilter === 'all'
        ? dataset.facts
        : dataset.facts.filter((f) => f.status === bulkFilter),
    [bulkFilter, dataset.facts],
  );

  const handleExportGraph = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { sources: dataset.sources, entities: dataset.entities, facts: dataset.facts },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sanad-knowledge-graph.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('Graph JSON exported.', 'success');
  };

  const handleImportGraph = () => {
    setImportError(null);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(importText);
    } catch {
      setImportError('Invalid JSON syntax. Please check commas, quotes, and brackets.');
      return;
    }
    const check = graphImportSchema.safeParse(parsedJson);
    if (!check.success) {
      const firstIssue = check.error.issues[0];
      setImportError(
        `Validation failed at "${firstIssue?.path.join('.') || 'root'}": ${firstIssue?.message}`,
      );
      return;
    }
    importGraphData(check.data.sources, check.data.entities, check.data.facts);
    setImportText('');
    pushToast('Validated graph JSON imported successfully.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.admin }]}
        title={d.nav.admin}
        subtitle="Demo administration workspace for reviewing contributions, importing verified JSON, and checking source health."
        action={
          <div className="flex items-center gap-2.5 rounded-[10px] border border-[#D5E8DC] bg-white px-3.5 py-2">
            <span className="text-sm font-medium text-[#14352A]">Admin mode</span>
            <Switch checked={adminMode} onChange={toggleAdminMode} label="Toggle Admin mode" />
          </div>
        }
      />

      {!adminMode && (
        <Card soft className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm text-[#4F6B5E]">
            Admin mode is currently off. Turn on the demo toggle above to approve review items, edit facts, or import verified data.
          </p>
          <Button size="sm" onClick={toggleAdminMode}>
            Enable Admin mode
          </Button>
        </Card>
      )}

      <Tabs
        tabs={[
          { value: 'queue', label: 'Review queue', count: reviewQueue.length },
          { value: 'data', label: 'Data & import', count: dataset.facts.length },
          { value: 'health', label: 'Source health', count: staleSources.length },
          { value: 'gaps', label: 'Gaps list', count: rankedGaps.filter((g) => !g.resolved).length },
          { value: 'contacts', label: 'Safety contacts' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'queue' && (
        <div className="space-y-3">
          {reviewQueue.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Review queue is empty"
              description="Submitted alumni contributions, reported scam claims, and community flags appear here."
            />
          ) : (
            reviewQueue.map((item) => {
              const chosenSource = selectedSourceByRev[item.id] ?? '';
              return (
                <Card key={item.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-[#237A52]">
                      {item.kind.replace('_', ' ')}
                    </span>
                    <span className="rounded-full bg-[#EEF7F1] px-2.5 py-0.5 text-xs font-medium capitalize text-[#14352A]">
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#14352A]">{item.title}</h3>
                  <p className="text-sm text-[#4F6B5E]">{item.summary}</p>
                  {item.supportingQuote && (
                    <blockquote className="rounded-[8px] bg-[#F7FBF8] p-3 text-xs text-[#4F6B5E] italic">
                      “{item.supportingQuote}”
                    </blockquote>
                  )}
                  {adminMode && item.status !== 'accepted' && item.status !== 'rejected' && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EEF7F1]">
                      {item.kind === 'candidate_fact' && (
                        <Select
                          value={chosenSource}
                          onChange={(e) =>
                            setSelectedSourceByRev((p) => ({ ...p, [item.id]: e.target.value }))
                          }
                          className="sm:w-64"
                        >
                          <option value="">Attach required source…</option>
                          {dataset.sources.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                            </option>
                          ))}
                        </Select>
                      )}
                      {item.kind === 'candidate_fact' && (
                        <Button
                          size="sm"
                          disabled={!chosenSource}
                          onClick={() => {
                            approveCandidateFact(
                              item.id,
                              item.summary,
                              dataset.entities[0]?.id ?? 'uni_hust',
                              item.relation ?? 'alumni_note',
                              chosenSource,
                            );
                            pushToast('Approved into graph as verified fact.', 'success');
                          }}
                        >
                          Approve with source
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          updateReviewStatus(item.id, 'needs_changes');
                          pushToast('Marked as needs changes.', 'info');
                        }}
                      >
                        Needs changes
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          updateReviewStatus(item.id, 'rejected');
                          pushToast('Item rejected.', 'info');
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'data' && (
        <div className="space-y-5">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#14352A]">Import / Export Graph JSON</h2>
              <Button variant="secondary" size="sm" onClick={handleExportGraph}>
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
            </div>
            <Textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='Paste validated JSON containing { "sources": [...], "entities": [...], "facts": [...] }'
              className="min-h-[120px] font-mono text-xs"
            />
            {importError && (
              <div className="rounded-[10px] border border-[#E8B1AD] bg-[#FDECEA] p-3 text-xs text-[#8B241F]">
                {importError}
              </div>
            )}
            <Button disabled={!adminMode || !importText.trim()} onClick={handleImportGraph}>
              <Upload className="h-4 w-4" />
              Validate & import
            </Button>
          </Card>

          <Card className="space-y-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#14352A]">Bulk facts table</h2>
              <Select
                value={bulkFilter}
                onChange={(e) => setBulkFilter(e.target.value as 'all' | Fact['status'])}
                className="w-auto min-h-[36px] py-1"
              >
                <option value="all">All statuses</option>
                <option value="verified">Verified</option>
                <option value="alumni_reported">Alumni-reported</option>
                <option value="needs_review">Needs review</option>
                <option value="disputed">Disputed</option>
              </Select>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#D5E8DC] text-start text-xs text-[#4F6B5E]">
                  <th className="py-2 pe-3 text-start">Statement</th>
                  <th className="py-2 px-3 text-start">Status</th>
                  <th className="py-2 px-3 text-start">Last checked</th>
                  <th className="py-2 ps-3 text-end">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF7F1]">
                {filteredFacts.map((fact) => (
                  <tr key={fact.id}>
                    <td className="py-2.5 pe-3 text-[#14352A] max-w-md">
                      {localizeText(fact.statement, lang)}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={fact.status} language={lang} isSample={fact.isSample} />
                    </td>
                    <td className="py-2.5 px-3 text-xs text-[#4F6B5E] tabular-nums whitespace-nowrap">
                      {fact.lastVerified}
                    </td>
                    <td className="py-2.5 ps-3 text-end">
                      <Select
                        disabled={!adminMode}
                        value={fact.status}
                        onChange={(e) => {
                          updateFactStatus(fact.id, e.target.value as Fact['status']);
                          pushToast('Fact status updated.', 'success');
                        }}
                        className="w-auto min-h-[32px] py-0.5 text-xs"
                      >
                        <option value="verified">Verified</option>
                        <option value="alumni_reported">Alumni-reported</option>
                        <option value="needs_review">Needs review</option>
                        <option value="disputed">Disputed</option>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === 'health' && (
        <div className="space-y-3">
          {staleSources.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="All sources checked within 90 days"
              description="Sources older than 90 days appear here automatically for re-verification."
            />
          ) : (
            staleSources.map(({ src, ageDays }) => (
              <Card key={src.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#14352A]">{src.title}</p>
                  <p className="text-xs text-[#4F6B5E]">
                    {src.publisher} · Last checked: {src.lastVerified}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF6E0] text-[#B7791F] px-3 py-1 text-xs font-semibold tabular-nums">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {ageDays} days old
                </span>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'gaps' && (
        <div className="space-y-3">
          {rankedGaps.length === 0 ? (
            <EmptyState
              icon={<Plus className="h-5 w-5" />}
              title="No unanswered gaps logged yet"
              description="When users click Request this answer on unverified questions, they are ranked here."
            />
          ) : (
            rankedGaps.map((gap) => (
              <Card key={gap.id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[#14352A]">{gap.question}</p>
                  <p className="text-xs text-[#4F6B5E] tabular-nums">
                    Asked {gap.count} time(s) · Language: {gap.language.toUpperCase()}
                  </p>
                </div>
                {gap.resolved ? (
                  <span className="text-xs font-semibold text-[#237A52]">Resolved</span>
                ) : (
                  <Button
                    size="sm"
                    disabled={!adminMode}
                    onClick={() => {
                      setGapIdTarget(gap.id);
                      setNewFactText(gap.question);
                      setGapModalOpen(true);
                    }}
                  >
                    Create fact
                  </Button>
                )}
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'contacts' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dataset.safetyContacts.map((c) => (
            <ContactEditor
              key={c.id}
              label={localizeText(c.label, lang)}
              initialValue={c.value}
              initialNotes={localizeText(c.notes, lang)}
              disabled={!adminMode}
              onSave={(val, notes) => {
                updateSafetyContact(c.id, val, notes);
                pushToast('Safety contact saved as verified.', 'success');
              }}
            />
          ))}
        </div>
      )}

      <Modal open={gapModalOpen} onClose={() => setGapModalOpen(false)} title="Create verified fact from gap">
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Verified statement</label>
            <Textarea value={newFactText} onChange={(e) => setNewFactText(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Subject entity</label>
            <Select value={newFactEntity} onChange={(e) => setNewFactEntity(e.target.value)}>
              {dataset.entities.map((e) => (
                <option key={e.id} value={e.id}>{e.name.en}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Required source</label>
            <Select value={newFactSource} onChange={(e) => setNewFactSource(e.target.value)}>
              {dataset.sources.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setGapModalOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                addFactDirect({
                  id: `fact_gap_${Date.now()}`,
                  statement: { en: newFactText, ur: newFactText, zh: newFactText },
                  subjectId: newFactEntity,
                  relation: 'verified_answer',
                  sourceIds: [newFactSource],
                  status: 'verified',
                  confidence: 0.9,
                  lastVerified: new Date().toISOString().slice(0, 10),
                  corridor: 'PK-CN',
                  isSample: false,
                });
                if (gapIdTarget) resolveGap(gapIdTarget);
                setGapModalOpen(false);
                pushToast('Fact added and gap marked resolved.', 'success');
              }}
            >
              Publish verified fact
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ContactEditor({
  label,
  initialValue,
  initialNotes,
  disabled,
  onSave,
}: {
  label: string;
  initialValue: string;
  initialNotes: string;
  disabled: boolean;
  onSave: (val: string, notes: string) => void;
}) {
  const [val, setVal] = useState(initialValue);
  const [notes, setNotes] = useState(initialNotes);
  return (
    <Card className="space-y-3">
      <p className="text-sm font-semibold text-[#14352A]">{label}</p>
      <Input disabled={disabled} value={val} onChange={(e) => setVal(e.target.value)} />
      <Textarea disabled={disabled} value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[72px]" />
      <Button size="sm" disabled={disabled} onClick={() => onSave(val, notes)}>
        Save verified contact
      </Button>
    </Card>
  );
}
