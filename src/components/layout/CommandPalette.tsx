import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { UI_DICT, localizeText } from '../../data/i18n';
import { useAppStore } from '../../store/useAppStore';

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { settings, dataset } = useAppStore();
  const lang = settings.language;
  const nav = UI_DICT[lang].nav;

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const items = useMemo(() => {
    const pages = [
      { label: nav.home, route: '/', group: 'Pages' },
      { label: nav.ask, route: '/ask', group: 'Pages' },
      { label: nav.check, route: '/check-claim', group: 'Pages' },
      { label: nav.alumni, route: '/alumni', group: 'Pages' },
      { label: nav.plan, route: '/plan', group: 'Pages' },
      { label: nav.universities, route: '/explore/universities', group: 'Explore' },
      { label: nav.scholarships, route: '/explore/scholarships', group: 'Explore' },
      { label: nav.cities, route: '/explore/cities', group: 'Explore' },
      { label: nav.costs, route: '/explore/costs', group: 'Explore' },
      { label: nav.glossary, route: '/explore/glossary', group: 'Explore' },
      { label: nav.compare, route: '/explore/compare', group: 'Explore' },
      { label: nav.community, route: '/community', group: 'Pages' },
      { label: nav.contribute, route: '/contribute', group: 'Pages' },
      { label: nav.graph, route: '/graph', group: 'Pages' },
      { label: nav.safety, route: '/safety', group: 'Trust' },
      { label: nav.mySpace, route: '/my-space', group: 'Account' },
      { label: nav.admin, route: '/admin', group: 'Operations' },
      { label: nav.insights, route: '/insights', group: 'Operations' },
      { label: nav.howItWorks, route: '/how-it-works', group: 'Trust' },
      { label: nav.settings, route: '/settings', group: 'Account' },
    ];

    const entities = dataset.entities.map((e) => ({
      label: localizeText(e.name, lang),
      route:
        e.type === 'university'
          ? `/explore/universities/${e.id}`
          : e.type === 'scholarship'
            ? '/explore/scholarships'
            : e.type === 'city'
              ? '/explore/cities'
              : `/ask?q=${encodeURIComponent(localizeText(e.name, lang))}`,
      group: e.type.replace('_', ' '),
    }));

    const glossary = dataset.glossaryTerms.map((g) => ({
      label: `${g.chinese} (${g.pinyin}) — ${localizeText(g.meaningByLanguage, lang)}`,
      route: `/explore/glossary?q=${encodeURIComponent(g.chinese)}`,
      group: nav.glossary,
    }));

    return [...pages, ...entities, ...glossary];
  }, [dataset.entities, dataset.glossaryTerms, lang, nav]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items.filter((item) => item.label.toLowerCase().includes(q)).slice(0, 14);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[85] flex items-start justify-center bg-[#14352A]/35 backdrop-blur-[2px] pt-[12vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global search palette"
    >
      <div
        className="w-full max-w-xl rounded-[14px] border border-[#D5E8DC] bg-white shadow-[0_16px_40px_rgba(20,53,42,0.16)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[#D5E8DC] px-4 py-3">
          <Search className="h-5 w-5 text-[#4F6B5E] shrink-0" strokeWidth={1.75} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={UI_DICT[lang].common.searchPlaceholder}
            className="flex-1 bg-transparent text-sm text-[#14352A] focus:outline-none"
          />
          <kbd className="hidden sm:inline-block rounded bg-[#EEF7F1] px-2 py-0.5 text-xs text-[#4F6B5E]">
            Esc
          </kbd>
        </div>
        <ul className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-[#4F6B5E]">
              {UI_DICT[lang].common.noResults}
            </li>
          ) : (
            filtered.map((item, idx) => (
              <li key={`${item.route}-${idx}`}>
                <button
                  type="button"
                  onClick={() => {
                    navigate(item.route);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-start text-sm text-[#14352A] hover:bg-[#EEF7F1] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {item.group === 'Pages' ? (
                      <Compass className="h-4 w-4 text-[#237A52] shrink-0" strokeWidth={1.75} />
                    ) : (
                      <BookOpen className="h-4 w-4 text-[#4F6B5E] shrink-0" strokeWidth={1.75} />
                    )}
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-[#4F6B5E] shrink-0 capitalize">
                    {item.group}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
