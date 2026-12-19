import { useState } from 'react';
import { Bookmark, Download, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  Tabs,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT, localizeText } from '../data/i18n';
import { buildArrivalSchedule } from '../logic/planner';
import { useAppStore } from '../store/useAppStore';

export function MySpacePage() {
  const {
    settings,
    dataset,
    savedAnswers,
    savedAlumniIds,
    savedScholarshipIds,
    introRequests,
    plan,
    personalNotes,
    removeSavedAnswer,
    toggleSaveAlumni,
    toggleSaveScholarship,
    setPersonalNotes,
    clearPersonalData,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [tab, setTab] = useState<'answers' | 'saved' | 'notes'>('answers');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const schedule = buildArrivalSchedule(dataset.arrivalTasks, plan);
  const doneCount = schedule.filter((s) => s.isCompleted).length;
  const pct = schedule.length > 0 ? Math.round((doneCount / schedule.length) * 100) : 0;

  const savedAlumni = dataset.alumniJourneys.filter((a) => savedAlumniIds.includes(a.id));
  const savedSchs = dataset.entities.filter((e) => savedScholarshipIds.includes(e.id));

  const exportPersonal = () => {
    const payload = JSON.stringify(
      { savedAnswers, savedAlumniIds, savedScholarshipIds, introRequests, personalNotes, plan },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sanad-my-space.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    pushToast('Personal workspace exported.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.mySpace }]}
        title={d.nav.mySpace}
        subtitle="Everything here stays locally on your device. Export anytime or clear all personal data."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportPersonal}>
              <Download className="h-4 w-4" />
              {d.common.export}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" />
              Delete all my data
            </Button>
          </div>
        }
      />

      <Card soft className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-[#14352A]">First 90 Days progress</span>
          <span className="tabular-nums font-medium text-[#237A52]">
            {doneCount} / {schedule.length} ({pct}%)
          </span>
        </div>
        <ProgressBar percent={pct} />
        <Link to="/plan" className="text-xs font-medium text-[#237A52] hover:underline inline-block pt-1">
          Open arrival planner
        </Link>
      </Card>

      <Tabs
        tabs={[
          { value: 'answers', label: 'Saved answers', count: savedAnswers.length },
          { value: 'saved', label: 'Alumni & scholarships', count: savedAlumni.length + savedSchs.length },
          { value: 'notes', label: 'Personal notes' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'answers' && (
        <div className="space-y-3">
          {savedAnswers.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-5 w-5" />}
              title="No saved answers yet"
              description="Click Save on any answer in Ask Sanad to keep it here for offline reading."
              action={
                <Link to="/ask">
                  <Button>{d.nav.ask}</Button>
                </Link>
              }
            />
          ) : (
            savedAnswers.map((ans) => (
              <Card key={ans.id} className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#14352A]">{ans.question}</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSavedAnswer(ans.id)}
                    aria-label="Remove saved answer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-[#4F6B5E]">{ans.answerText}</p>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Saved alumni ({savedAlumni.length})</h2>
            {savedAlumni.length === 0 ? (
              <p className="text-sm text-[#4F6B5E]">No alumni bookmarked yet.</p>
            ) : (
              savedAlumni.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 border-t border-[#EEF7F1] pt-2.5 first:border-0 first:pt-0">
                  <div>
                    <p className="text-sm font-semibold text-[#14352A]">{a.displayName}</p>
                    <p className="text-xs text-[#4F6B5E]">{a.university}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => toggleSaveAlumni(a.id)}>
                    Remove
                  </Button>
                </div>
              ))
            )}
            {introRequests.length > 0 && (
              <div className="pt-3 border-t border-[#D5E8DC] space-y-1.5">
                <p className="text-xs font-semibold text-[#4F6B5E]">Simulated intro requests</p>
                {introRequests.map((req) => (
                  <p key={req.id} className="text-xs text-[#14352A]">
                    • {req.alumniName} — {req.note}
                  </p>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Saved scholarships ({savedSchs.length})</h2>
            {savedSchs.length === 0 ? (
              <p className="text-sm text-[#4F6B5E]">No scholarships tracked yet.</p>
            ) : (
              savedSchs.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 border-t border-[#EEF7F1] pt-2.5 first:border-0 first:pt-0">
                  <div>
                    <p className="text-sm font-semibold text-[#14352A]">{localizeText(s.name, lang)}</p>
                    <p className="text-xs text-[#4F6B5E]">
                      Sample deadline: {String(s.attributes.deadlineDate ?? 'TBA')}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => toggleSaveScholarship(s.id)}>
                    Remove
                  </Button>
                </div>
              ))
            )}
          </Card>
        </div>
      )}

      {tab === 'notes' && (
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#14352A]">Personal notes (device-only)</h2>
          <Textarea
            value={personalNotes}
            onChange={(e) => setPersonalNotes(e.target.value)}
            placeholder="Jot down questions for the international office, document checklists, or appointment notes…"
            className="min-h-[200px]"
          />
          <p className="text-xs text-[#4F6B5E]">Saved automatically in browser storage.</p>
        </Card>
      )}

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete all personal data?"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#4F6B5E]">
            This clears your saved answers, bookmarks, history, notes, arrival progress, and usage insights stored on this device.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {d.common.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clearPersonalData();
                setConfirmDelete(false);
                pushToast('Personal data deleted from this device.', 'info');
              }}
            >
              Confirm delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
