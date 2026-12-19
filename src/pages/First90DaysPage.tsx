import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { CitationDrawer, type CitationTarget } from '../components/layout/CitationDrawer';
import {
  Button,
  Card,
  Checkbox,
  Chip,
  Input,
  PageHeader,
  ProgressRing,
  Select,
  Tabs,
  TaskCard,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT, formatNum, localizeText } from '../data/i18n';
import {
  buildArrivalSchedule,
  buildDocumentsChecklist,
  generateIcsCalendar,
} from '../logic/planner';
import { useAppStore } from '../store/useAppStore';
import type { ArrivalPhase } from '../types/domain';

export function First90DaysPage() {
  const {
    settings,
    plan,
    dataset,
    updatePlan,
    toggleTaskComplete,
    toggleDocumentChecked,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [tab, setTab] = useState<'tasks' | 'docs'>('tasks');
  const [phaseFilter, setPhaseFilter] = useState<'all' | ArrivalPhase>('all');
  const [citationTarget, setCitationTarget] = useState<CitationTarget | null>(null);

  const universities = dataset.entities.filter((e) => e.type === 'university');
  const cities = dataset.entities.filter((e) => e.type === 'city');

  const schedule = useMemo(
    () => buildArrivalSchedule(dataset.arrivalTasks, plan),
    [dataset.arrivalTasks, plan],
  );

  const docs = useMemo(() => buildDocumentsChecklist(schedule, lang), [schedule, lang]);

  const completedCount = schedule.filter((s) => s.isCompleted).length;
  const progressPct = schedule.length > 0 ? Math.round((completedCount / schedule.length) * 100) : 0;
  const next3 = schedule.filter((s) => !s.isCompleted).slice(0, 3);
  const filtered =
    phaseFilter === 'all' ? schedule : schedule.filter((s) => s.task.phase === phaseFilter);

  const toggleNeed = (need: 'family' | 'health' | 'dietary' | 'banking') => {
    const exists = plan.needs.includes(need);
    updatePlan({
      needs: exists ? plan.needs.filter((n) => n !== need) : [...plan.needs, need],
    });
  };

  const handleDownloadIcs = () => {
    const ics = generateIcsCalendar(schedule, lang);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sanad-first-90-days.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast('Calendar (.ics) downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.plan.title }]}
        title={d.plan.title}
        subtitle={d.plan.subtitle}
        action={
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" strokeWidth={1.75} />
              {d.common.print}
            </Button>
            <Button size="sm" onClick={handleDownloadIcs}>
              <Download className="h-4 w-4" strokeWidth={1.75} />
              {d.plan.exportIcs}
            </Button>
          </div>
        }
      />

      {/* Inputs + Progress Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">{d.plan.city}</label>
              <Select value={plan.city} onChange={(e) => updatePlan({ city: e.target.value })}>
                {cities.map((c) => (
                  <option key={c.id} value={c.name.en}>
                    {localizeText(c.name, lang)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                {d.plan.university}
              </label>
              <Select
                value={plan.universityId}
                onChange={(e) => updatePlan({ universityId: e.target.value })}
              >
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {localizeText(u.name, lang)}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                {d.plan.arrivalDate}
              </label>
              <Input
                type="date"
                value={plan.arrivalDate}
                onChange={(e) => updatePlan({ arrivalDate: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#4F6B5E]">{d.plan.needs}</p>
            <div className="flex flex-wrap gap-2">
              {(['banking', 'health', 'dietary', 'family'] as const).map((need) => (
                <Chip key={need} active={plan.needs.includes(need)} onClick={() => toggleNeed(need)}>
                  <span className="capitalize">{need}</span>
                </Chip>
              ))}
            </div>
          </div>
        </Card>

        <Card soft className="lg:col-span-4 flex items-center gap-5">
          <ProgressRing
            percent={progressPct}
            size={92}
            label={`${formatNum(progressPct, lang, settings.urduNumerals)}%`}
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#14352A]">{d.plan.progress}</p>
            <p className="text-xs text-[#4F6B5E] tabular-nums">
              {formatNum(completedCount, lang, settings.urduNumerals)} /{' '}
              {formatNum(schedule.length, lang, settings.urduNumerals)} tasks done
            </p>
            <p className="text-xs text-[#4F6B5E] tabular-nums">
              {formatNum(docs.length, lang, settings.urduNumerals)} documents tracked
            </p>
          </div>
        </Card>
      </div>

      {/* Next 3 Actions */}
      {next3.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold text-[#14352A]">{d.plan.next3}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {next3.map((item) => (
              <div
                key={item.task.id}
                className="rounded-[10px] border border-[#D5E8DC] bg-[#F1F9F4] p-3.5 flex flex-col gap-1.5"
              >
                <span className="text-xs text-[#4F6B5E] tabular-nums">{item.dueDateLabel}</span>
                <p className="text-sm font-semibold text-[#14352A]">
                  {localizeText(item.task.title, lang)}
                </p>
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(item.task.id)}
                  className="mt-auto text-xs font-semibold text-[#237A52] hover:underline self-start cursor-pointer"
                >
                  Mark complete
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Tabs
        tabs={[
          { value: 'tasks', label: d.plan.tasksTab, count: schedule.length },
          { value: 'docs', label: d.plan.docsTab, count: docs.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'tasks' ? (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap gap-1.5">
            {(['all', 'pre_arrival', 'week_1', 'month_1', 'month_3'] as const).map((phase) => (
              <Chip
                key={phase}
                active={phaseFilter === phase}
                onClick={() => setPhaseFilter(phase)}
              >
                {d.plan.phases[phase]}
              </Chip>
            ))}
          </div>
          <div className="space-y-3">
            {filtered.map((item) => (
              <TaskCard
                key={item.task.id}
                task={item.task}
                dueDateLabel={item.dueDateLabel}
                isCompleted={item.isCompleted}
                isOverdue={item.isOverdue}
                isUpcoming={item.isUpcoming}
                language={lang}
                onToggle={() => toggleTaskComplete(item.task.id)}
                onOpenSources={(sourceIds) => setCitationTarget({ factIds: [], sourceIds })}
              />
            ))}
          </div>
        </div>
      ) : (
        <Card className="divide-y divide-[#EEF7F1]">
          {docs.map((doc) => {
            const checked = plan.checkedDocuments.includes(doc.key);
            return (
              <div key={doc.key} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <Checkbox
                  checked={checked}
                  onChange={() => toggleDocumentChecked(doc.key)}
                  label={
                    <span className={checked ? 'line-through text-[#4F6B5E]' : 'text-[#14352A]'}>
                      {doc.label}
                    </span>
                  }
                />
                <span className="text-xs text-[#4F6B5E] tabular-nums shrink-0">
                  {doc.taskIds.length} task(s)
                </span>
              </div>
            );
          })}
        </Card>
      )}

      <CitationDrawer target={citationTarget} onClose={() => setCitationTarget(null)} />
    </div>
  );
}
