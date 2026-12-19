import { useMemo, useState } from 'react';
import { CheckCircle2, Flag, MessageSquarePlus, ShieldCheck, ThumbsUp } from 'lucide-react';
import { CitationDrawer, type CitationTarget } from '../components/layout/CitationDrawer';
import {
  Button,
  Card,
  Chip,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT } from '../data/i18n';
import { useAppStore } from '../store/useAppStore';
import type { AuthorRole } from '../types/domain';

const SUGGESTED_TAGS = ['visa', 'scholarship', 'wuhan', 'banking', 'health', 'dietary', 'safety'];

export function CommunityPage() {
  const {
    settings,
    threads,
    dataset,
    addThread,
    addAnswer,
    upvoteAnswer,
    acceptAnswer,
    flagThread,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [tagFilter, setTagFilter] = useState('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTags, setNewTags] = useState<string[]>(['visa']);
  const [newRole, setNewRole] = useState<AuthorRole>('student');
  const [newLabel, setNewLabel] = useState('Student (Anonymous)');
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [answerSources, setAnswerSources] = useState<Record<string, string>>({});
  const [citationTarget, setCitationTarget] = useState<CitationTarget | null>(null);

  const duplicateSuggestions = useMemo(() => {
    const q = newTitle.trim().toLowerCase();
    if (q.length < 4) return [];
    const words = q.split(/\s+/).filter((w) => w.length >= 3);
    return threads.filter((t) =>
      words.some((w) => t.title.toLowerCase().includes(w)),
    );
  }, [newTitle, threads]);

  const filtered =
    tagFilter === 'all' ? threads : threads.filter((t) => t.tags.includes(tagFilter));

  const submitThread = () => {
    if (newTitle.trim().length < 6 || newBody.trim().length < 10) {
      pushToast('Please write a clear title and question.', 'warning');
      return;
    }
    addThread(newTitle, newBody, newTags, newRole, newLabel);
    setNewTitle('');
    setNewBody('');
    setComposeOpen(false);
    pushToast('Question posted to the community.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.community }]}
        title={d.nav.community}
        subtitle="Anonymized student questions and alumni answers. Answers with attached sources carry a Sourced badge."
        action={
          <Button onClick={() => setComposeOpen(true)}>
            <MessageSquarePlus className="h-4 w-4" strokeWidth={1.75} />
            Ask the community
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        <Chip active={tagFilter === 'all'} onClick={() => setTagFilter('all')}>
          {d.common.all}
        </Chip>
        {SUGGESTED_TAGS.map((tag) => (
          <Chip key={tag} active={tagFilter === tag} onClick={() => setTagFilter(tag)}>
            {tag}
          </Chip>
        ))}
      </div>

      <div className="space-y-5">
        {filtered.map((thread) => (
          <Card key={thread.id} className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6B5E]">
                  <span className="capitalize font-semibold text-[#237A52]">{thread.authorRole}</span>
                  <span>·</span>
                  <span>{thread.authorLabel}</span>
                  <span>·</span>
                  <span className="tabular-nums">{thread.createdAt}</span>
                </div>
                <h2 className="text-lg font-semibold text-[#14352A]">{thread.title}</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  flagThread(thread.id, 'User flagged for moderation');
                  pushToast('Flag sent to Admin moderation list.', 'info');
                }}
              >
                <Flag className="h-3.5 w-3.5" />
                Flag
              </Button>
            </div>

            <p className="text-sm text-[#4F6B5E]">{thread.body}</p>
            <div className="flex flex-wrap gap-1.5">
              {thread.tags.map((tag) => (
                <Chip key={tag}>{tag}</Chip>
              ))}
            </div>

            {/* Answers */}
            <div className="space-y-3 border-t border-[#EEF7F1] pt-3">
              {thread.answers.map((ans) => {
                const isSourced = ans.sourceIds.length > 0;
                return (
                  <div
                    key={ans.id}
                    className={`rounded-[10px] border p-3.5 space-y-2 ${
                      ans.isAccepted
                        ? 'border-[#A9DBBE] bg-[#F1F9F4]'
                        : 'border-[#D5E8DC] bg-[#F7FBF8]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold capitalize text-[#14352A]">
                          {ans.authorRole}
                        </span>
                        <span className="text-[#4F6B5E]">{ans.authorLabel}</span>
                        {isSourced ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F3E9] text-[#237A52] px-2 py-0.5 font-semibold">
                            <ShieldCheck className="h-3 w-3" />
                            Sourced
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3F8] text-[#2F6F8F] px-2 py-0.5 font-medium">
                            Experience only
                          </span>
                        )}
                        {ans.isAccepted && (
                          <span className="inline-flex items-center gap-1 text-[#237A52] font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accepted
                          </span>
                        )}
                      </div>
                      {isSourced && (
                        <button
                          type="button"
                          onClick={() =>
                            setCitationTarget({ factIds: [], sourceIds: ans.sourceIds })
                          }
                          className="text-xs font-semibold text-[#237A52] hover:underline cursor-pointer"
                        >
                          {d.common.sources} ({ans.sourceIds.length})
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-[#14352A]">{ans.body}</p>
                    <div className="flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => upvoteAnswer(thread.id, ans.id)}
                        className="inline-flex items-center gap-1 text-[#4F6B5E] hover:text-[#237A52] cursor-pointer tabular-nums"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        Helpful ({ans.helpfulCount})
                      </button>
                      {!ans.isAccepted && (
                        <button
                          type="button"
                          onClick={() => acceptAnswer(thread.id, ans.id)}
                          className="text-[#237A52] hover:underline cursor-pointer"
                        >
                          Mark accepted
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Add answer */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                <Input
                  value={answerDrafts[thread.id] ?? ''}
                  onChange={(e) =>
                    setAnswerDrafts((p) => ({ ...p, [thread.id]: e.target.value }))
                  }
                  placeholder="Write an anonymized answer…"
                  className="sm:col-span-6"
                />
                <Select
                  value={answerSources[thread.id] ?? ''}
                  onChange={(e) =>
                    setAnswerSources((p) => ({ ...p, [thread.id]: e.target.value }))
                  }
                  className="sm:col-span-4"
                >
                  <option value="">No source (Experience only)</option>
                  {dataset.sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      Attach: {s.title.slice(0, 32)}
                    </option>
                  ))}
                </Select>
                <Button
                  size="sm"
                  className="sm:col-span-2"
                  disabled={!(answerDrafts[thread.id] ?? '').trim()}
                  onClick={() => {
                    const text = answerDrafts[thread.id] ?? '';
                    const src = answerSources[thread.id];
                    addAnswer(
                      thread.id,
                      text,
                      'alumni',
                      'Alumni (Anonymous)',
                      src ? [src] : [],
                    );
                    setAnswerDrafts((p) => ({ ...p, [thread.id]: '' }));
                    pushToast('Answer posted.', 'success');
                  }}
                >
                  Post
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create Thread Modal with Duplicate Detection */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Ask the community"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#4F6B5E]">
            Do not include real names, phone numbers, passport numbers, or private chat links.
          </p>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Question title</label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., How do I verify a JW202 form?"
            />
          </div>
          {duplicateSuggestions.length > 0 && (
            <div className="rounded-[10px] border border-[#E7C981] bg-[#FFF6E0] p-3 text-xs text-[#7A4F0F] space-y-1">
              <p className="font-semibold">Similar existing threads found:</p>
              {duplicateSuggestions.slice(0, 3).map((t) => (
                <p key={t.id}>• {t.title}</p>
              ))}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Details</label>
            <Textarea
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Describe the situation clearly without personal identifiers…"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Role</label>
              <Select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as AuthorRole)}
              >
                <option value="student">Student</option>
                <option value="alumni">Alumni</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                Anonymized display label
              </label>
              <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_TAGS.map((tag) => {
              const active = newTags.includes(tag);
              return (
                <Chip
                  key={tag}
                  active={active}
                  onClick={() =>
                    setNewTags((prev) =>
                      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag],
                    )
                  }
                >
                  {tag}
                </Chip>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setComposeOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button onClick={submitThread}>Post question</Button>
          </div>
        </div>
      </Modal>

      <CitationDrawer target={citationTarget} onClose={() => setCitationTarget(null)} />
    </div>
  );
}
