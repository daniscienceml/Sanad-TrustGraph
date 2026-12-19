import { UI_DICT, localizeText } from '../../data/i18n';
import { useAppStore } from '../../store/useAppStore';
import { SideDrawer, SourceCard, StatusBadge } from '../ui/Primitives';

export interface CitationTarget {
  factIds: string[];
  sourceIds: string[];
}

export function CitationDrawer({
  target,
  onClose,
}: {
  target: CitationTarget | null;
  onClose: () => void;
}) {
  const { dataset, settings } = useAppStore();
  const lang = settings.language;

  if (!target) return null;

  const facts = dataset.facts.filter((f) => target.factIds.includes(f.id));
  const mergedSourceIds = Array.from(
    new Set([...target.sourceIds, ...facts.flatMap((f) => f.sourceIds)]),
  );
  const sources = dataset.sources.filter((s) => mergedSourceIds.includes(s.id));

  return (
    <SideDrawer open={Boolean(target)} onClose={onClose} title={UI_DICT[lang].common.sources}>
      <div className="space-y-5">
        {facts.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#4F6B5E] uppercase tracking-wider">
              Linked facts
            </h3>
            {facts.map((fact) => (
              <div
                key={fact.id}
                className="rounded-[12px] border border-[#D5E8DC] bg-[#F1F9F4] p-4 space-y-2"
              >
                <StatusBadge
                  status={fact.status}
                  language={lang}
                  corroboratingCount={fact.corroboratingCount}
                  isSample={fact.isSample}
                  urduNumerals={settings.urduNumerals}
                />
                <p className="text-sm text-[#14352A] leading-relaxed">
                  {localizeText(fact.statement, lang)}
                </p>
                <p className="text-xs text-[#4F6B5E] tabular-nums">
                  {UI_DICT[lang].common.lastVerified}: {fact.lastVerified}
                </p>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-[#4F6B5E] uppercase tracking-wider">
            {UI_DICT[lang].common.sources} ({sources.length})
          </h3>
          {sources.length === 0 ? (
            <p className="text-sm text-[#4F6B5E]">No attached source entries found.</p>
          ) : (
            sources.map((src) => <SourceCard key={src.id} source={src} language={lang} />)
          )}
        </section>

        <p className="text-xs text-[#4F6B5E] border-t border-[#D5E8DC] pt-3">
          {UI_DICT[lang].common.confirmOfficial} {UI_DICT[lang].common.guidanceOnly}
        </p>
      </div>
    </SideDrawer>
  );
}
