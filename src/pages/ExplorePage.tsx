import { useMemo, useState } from 'react';
import {
  Bookmark,
  Building2,
  Eye,
  GraduationCap,
  MapPin,
  Printer,
  Scale,
  Search,
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CitationDrawer, type CitationTarget } from '../components/layout/CitationDrawer';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  SegmentedControl,
  Select,
  StatusBadge,
  Tabs,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT, formatNum, localizeText } from '../data/i18n';
import { useAppStore } from '../store/useAppStore';
import type { GlossaryTerm } from '../types/domain';

type ExploreSection =
  | 'universities'
  | 'scholarships'
  | 'cities'
  | 'costs'
  | 'glossary'
  | 'compare';

export function ExplorePage({ section }: { section: ExploreSection }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    settings,
    dataset,
    savedScholarshipIds,
    toggleSaveScholarship,
    pushNotification,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [citationTarget, setCitationTarget] = useState<CitationTarget | null>(null);
  const [glossaryQuery, setGlossaryQuery] = useState(searchParams.get('q') ?? '');
  const [glossaryCategory, setGlossaryCategory] = useState('all');
  const [staffCardTerm, setStaffCardTerm] = useState<GlossaryTerm | null>(null);
  const [costCity, setCostCity] = useState('Wuhan');
  const [lifestyle, setLifestyle] = useState<'modest' | 'balanced' | 'comfortable'>('balanced');
  const [currencyLabel, setCurrencyLabel] = useState<'CNY' | 'PKR (label)' | 'USD (label)'>('CNY');
  const [schLevel, setSchLevel] = useState('all');
  const [compareKind, setCompareKind] = useState<'university' | 'scholarship'>('university');
  const [compareIds, setCompareIds] = useState<string[]>(['uni_hust', 'uni_tsinghua']);

  const universities = dataset.entities.filter((e) => e.type === 'university');
  const scholarships = dataset.entities.filter((e) => e.type === 'scholarship');
  const cities = dataset.entities.filter((e) => e.type === 'city');

  const sectionTabs: { value: ExploreSection; label: string }[] = [
    { value: 'universities', label: d.nav.universities },
    { value: 'scholarships', label: d.nav.scholarships },
    { value: 'cities', label: d.nav.cities },
    { value: 'costs', label: d.nav.costs },
    { value: 'glossary', label: d.nav.glossary },
    { value: 'compare', label: d.nav.compare },
  ];

  // Cost calculation
  const lifestyleFactor = lifestyle === 'modest' ? 0.9 : lifestyle === 'comfortable' ? 1.15 : 1;
  const filteredCosts = useMemo(
    () =>
      dataset.costItems.filter(
        (c) => (c.city === costCity || c.city === 'All') && c.period === 'month',
      ),
    [costCity, dataset.costItems],
  );
  const yearlyCosts = dataset.costItems.filter(
    (c) => (c.city === costCity || c.city === 'All') && c.period === 'year',
  );
  const monthlyLow = Math.round(
    filteredCosts.reduce((s, c) => s + c.rangeLow, 0) * lifestyleFactor,
  );
  const monthlyHigh = Math.round(
    filteredCosts.reduce((s, c) => s + c.rangeHigh, 0) * lifestyleFactor,
  );
  const yearlyInsuranceLow = yearlyCosts.reduce((s, c) => s + c.rangeLow, 0);
  const yearlyInsuranceHigh = yearlyCosts.reduce((s, c) => s + c.rangeHigh, 0);

  const chartData = filteredCosts.map((c) => ({
    name: c.category.charAt(0).toUpperCase() + c.category.slice(1),
    Low: Math.round(c.rangeLow * lifestyleFactor),
    High: Math.round(c.rangeHigh * lifestyleFactor),
  }));

  // Glossary filtering
  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return dataset.glossaryTerms.filter((t) => {
      if (glossaryCategory !== 'all' && t.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        t.chinese.toLowerCase().includes(q) ||
        t.pinyin.toLowerCase().includes(q) ||
        t.meaningByLanguage.en.toLowerCase().includes(q) ||
        t.meaningByLanguage.ur.toLowerCase().includes(q) ||
        t.meaningByLanguage.zh.toLowerCase().includes(q)
      );
    });
  }, [dataset.glossaryTerms, glossaryCategory, glossaryQuery]);

  // University detail view
  if (section === 'universities' && id) {
    const uni = universities.find((u) => u.id === id);
    if (!uni) {
      return (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="University not found"
          description="Return to the universities list to choose another profile."
          action={
            <Link to="/explore/universities">
              <Button>{d.nav.universities}</Button>
            </Link>
          }
        />
      );
    }
    const relatedFacts = dataset.facts.filter(
      (f) => f.subjectId === uni.id || f.objectId === uni.id,
    );
    const uniAlumni = dataset.alumniJourneys.filter((a) => a.universityId === uni.id);
    const programs = Array.isArray(uni.attributes.programs) ? uni.attributes.programs : [];
    const steps = Array.isArray(uni.attributes.admissionSteps)
      ? uni.attributes.admissionSteps
      : [];

    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: d.nav.home, to: '/' },
            { label: d.nav.universities, to: '/explore/universities' },
            { label: localizeText(uni.name, lang) },
          ]}
          title={localizeText(uni.name, lang)}
          subtitle={localizeText(uni.description, lang)}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setCitationTarget({
                  factIds: relatedFacts.map((f) => f.id),
                  sourceIds:
                    typeof uni.attributes.sourceId === 'string'
                      ? [uni.attributes.sourceId]
                      : [],
                })
              }
            >
              {d.common.sources}
            </Button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card soft>
            <p className="text-xs text-[#4F6B5E]">City</p>
            <p className="text-lg font-semibold text-[#14352A] mt-1">
              {String(uni.attributes.city ?? '')}
            </p>
          </Card>
          <Card soft>
            <p className="text-xs text-[#4F6B5E]">Tuition (sample placeholder)</p>
            <p className="text-lg font-semibold text-[#14352A] mt-1 tabular-nums">
              {String(uni.attributes.tuitionSample ?? '')}
            </p>
          </Card>
          <Card soft>
            <p className="text-xs text-[#4F6B5E]">Typical deadline (verify officially)</p>
            <p className="text-lg font-semibold text-[#14352A] mt-1">
              {String(uni.attributes.deadlineSample ?? '')}
            </p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Sample programs</h2>
            <div className="flex flex-wrap gap-2">
              {programs.map((p) => (
                <Chip key={p}>{p}</Chip>
              ))}
            </div>
          </Card>
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Admission steps outline</h2>
            <ol className="list-decimal ps-5 space-y-1.5 text-sm text-[#4F6B5E]">
              {steps.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ol>
          </Card>
        </div>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-[#14352A]">Related graph facts</h2>
          {relatedFacts.length === 0 ? (
            <p className="text-sm text-[#4F6B5E]">No linked facts yet.</p>
          ) : (
            <div className="space-y-2.5">
              {relatedFacts.map((fact) => (
                <div
                  key={fact.id}
                  className="rounded-[10px] border border-[#D5E8DC] bg-[#F7FBF8] p-3.5 space-y-1.5"
                >
                  <StatusBadge
                    status={fact.status}
                    language={lang}
                    isSample={fact.isSample}
                  />
                  <p className="text-sm text-[#14352A]">{localizeText(fact.statement, lang)}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {uniAlumni.length > 0 && (
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Alumni journeys at this campus</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {uniAlumni.map((a) => (
                <div key={a.id} className="rounded-[10px] border border-[#D5E8DC] p-3.5 space-y-1">
                  <p className="text-sm font-semibold text-[#14352A]">{a.displayName}</p>
                  <p className="text-xs text-[#4F6B5E]">
                    {a.level} · {a.field} · {a.scholarship}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <CitationDrawer target={citationTarget} onClose={() => setCitationTarget(null)} />
      </div>
    );
  }

  const comparePool = compareKind === 'university' ? universities : scholarships;
  const activeCompareItems = comparePool.filter((e) => compareIds.includes(e.id));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.explore }, { label: d.nav[section] }]}
        title={d.nav[section]}
        subtitle={
          section === 'costs'
            ? 'Monthly and yearly sample ranges anchored to source entries. Currency toggle relabels estimates only (no live exchange rates).'
            : section === 'glossary'
              ? 'Practical Chinese office and campus phrases with pinyin and large-text staff display cards.'
              : 'Browse sample corridor records with transparent status badges and source links.'
        }
      />

      <Tabs
        tabs={sectionTabs}
        value={section}
        onChange={(next) => navigate(`/explore/${next}`)}
      />

      {/* Universities */}
      {section === 'universities' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {universities.map((u) => (
            <Card key={u.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E3F3E9] text-[#237A52]">
                  <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <StatusBadge status="needs_review" language={lang} isSample={u.isSample} />
              </div>
              <h2 className="text-base font-semibold text-[#14352A] leading-snug">
                {localizeText(u.name, lang)}
              </h2>
              <p className="text-sm text-[#4F6B5E] line-clamp-3">
                {localizeText(u.description, lang)}
              </p>
              <p className="text-xs text-[#4F6B5E] mt-auto pt-2 border-t border-[#EEF7F1] tabular-nums">
                {String(u.attributes.city ?? '')} · {String(u.attributes.tuitionSample ?? '')}
              </p>
              <Link to={`/explore/universities/${u.id}`}>
                <Button variant="secondary" size="sm" className="w-full">
                  View details
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}

      {/* Scholarships */}
      {section === 'scholarships' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'bachelors', 'masters', 'phd'].map((lvl) => (
              <Chip key={lvl} active={schLevel === lvl} onClick={() => setSchLevel(lvl)}>
                <span className="capitalize">{lvl}</span>
              </Chip>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {scholarships
              .filter((s) => {
                if (schLevel === 'all') return true;
                const lvls = Array.isArray(s.attributes.levels) ? s.attributes.levels : [];
                return lvls.includes(schLevel);
              })
              .map((s) => {
                const saved = savedScholarshipIds.includes(s.id);
                const recipients = dataset.alumniJourneys.filter((a) => a.scholarshipId === s.id);
                return (
                  <Card key={s.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <StatusBadge status="needs_review" language={lang} isSample={s.isSample} />
                      <span className="text-xs font-medium text-[#4F6B5E] tabular-nums">
                        Sample deadline: {String(s.attributes.deadlineDate ?? 'TBA')}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-[#14352A]">
                      {localizeText(s.name, lang)}
                    </h2>
                    <p className="text-sm text-[#4F6B5E]">{localizeText(s.description, lang)}</p>
                    <p className="text-xs text-[#14352A]">
                      <strong>Eligibility (sample):</strong>{' '}
                      {String(s.attributes.eligibilitySample ?? '')}
                    </p>
                    <p className="text-xs text-[#14352A]">
                      <strong>Coverage (sample):</strong> {String(s.attributes.coverageSample ?? '')}
                    </p>
                    <p className="text-xs text-[#4F6B5E]">
                      Alumni recipients in sample archive: {recipients.map((r) => r.displayName).join(', ') || 'None'}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EEF7F1]">
                      <Button
                        variant={saved ? 'secondary' : 'primary'}
                        size="sm"
                        onClick={() => {
                          toggleSaveScholarship(s.id);
                          pushNotification({
                            title: {
                              en: 'Scholarship reminder updated',
                              ur: 'اسکالرشپ یاد دہانی اپ ڈیٹ ہوئی',
                              zh: '奖学金提醒已更新',
                            },
                            body: {
                              en: localizeText(s.name, 'en'),
                              ur: localizeText(s.name, 'ur'),
                              zh: localizeText(s.name, 'zh'),
                            },
                            route: '/explore/scholarships',
                            category: 'deadline',
                          });
                          pushToast(
                            saved ? 'Removed from saved scholarships.' : 'Added to your deadline tracker.',
                            'success',
                          );
                        }}
                      >
                        <Bookmark className="h-4 w-4" />
                        {saved ? d.common.saved : 'Add to my plan'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setCitationTarget({
                            factIds: [],
                            sourceIds:
                              typeof s.attributes.sourceId === 'string'
                                ? [s.attributes.sourceId]
                                : [],
                          })
                        }
                      >
                        {d.common.source}
                      </Button>
                    </div>
                  </Card>
                );
              })}
          </div>
        </div>
      )}

      {/* Cities */}
      {section === 'cities' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {cities.map((c) => {
            const img = typeof c.attributes.image === 'string' ? c.attributes.image : '';
            const neighborhoods = Array.isArray(c.attributes.neighborhoods)
              ? c.attributes.neighborhoods
              : [];
            const essentials = Array.isArray(c.attributes.essentials)
              ? c.attributes.essentials
              : [];
            return (
              <Card key={c.id} className="p-0 overflow-hidden flex flex-col">
                <div className="aspect-[4/3] w-full bg-[#E3F3E9] overflow-hidden">
                  {img ? (
                    <img
                      src={img}
                      alt={localizeText(c.name, lang)}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#237A52]">
                      <MapPin className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="p-5 space-y-2.5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-[#14352A]">
                      {localizeText(c.name, lang)}
                    </h2>
                    <span className="text-xs font-semibold text-[#237A52] tabular-nums">
                      {String(c.attributes.monthlyRangeSample ?? '')}
                    </span>
                  </div>
                  <p className="text-sm text-[#4F6B5E]">{localizeText(c.description, lang)}</p>
                  <p className="text-xs text-[#4F6B5E]">
                    <strong className="text-[#14352A]">Student areas:</strong>{' '}
                    {neighborhoods.join(' · ')}
                  </p>
                  <p className="text-xs text-[#4F6B5E]">
                    <strong className="text-[#14352A]">Essentials:</strong>{' '}
                    {essentials.join(' · ')}
                  </p>
                  <div className="mt-auto pt-3">
                    <Link to="/explore/costs">
                      <Button variant="secondary" size="sm" className="w-full">
                        Estimate living cost
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Cost Estimator */}
      {section === 'costs' && (
        <div className="space-y-5">
          <Card className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">City</label>
              <Select value={costCity} onChange={(e) => setCostCity(e.target.value)}>
                <option value="Wuhan">Wuhan</option>
                <option value="Beijing">Beijing</option>
                <option value="Chengdu">Chengdu</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Lifestyle</label>
              <SegmentedControl
                ariaLabel="Lifestyle selector"
                value={lifestyle}
                onChange={setLifestyle}
                options={[
                  { value: 'modest', label: 'Modest' },
                  { value: 'balanced', label: 'Balanced' },
                  { value: 'comfortable', label: 'Flexible' },
                ]}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4F6B5E] mb-1">
                Display label (no live FX)
              </label>
              <Select
                value={currencyLabel}
                onChange={(e) =>
                  setCurrencyLabel(e.target.value as 'CNY' | 'PKR (label)' | 'USD (label)')
                }
              >
                <option value="CNY">CNY (base sample figures)</option>
                <option value="PKR (label)">PKR label note only</option>
                <option value="USD (label)">USD label note only</option>
              </Select>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Estimated monthly range ({costCity})</p>
              <p className="text-2xl font-semibold text-[#14352A] mt-1 tabular-nums">
                CNY {formatNum(monthlyLow, lang, settings.urduNumerals)} –{' '}
                {formatNum(monthlyHigh, lang, settings.urduNumerals)}
              </p>
              {currencyLabel !== 'CNY' && (
                <p className="text-xs text-[#4F6B5E] mt-1">
                  Display note: convert CNY manually using your bank’s current rate for {currencyLabel}.
                </p>
              )}
            </Card>
            <Card soft>
              <p className="text-xs text-[#4F6B5E]">Estimated 12-month total (+ sample insurance)</p>
              <p className="text-2xl font-semibold text-[#14352A] mt-1 tabular-nums">
                CNY {formatNum(monthlyLow * 12 + yearlyInsuranceLow, lang, settings.urduNumerals)} –{' '}
                {formatNum(monthlyHigh * 12 + yearlyInsuranceHigh, lang, settings.urduNumerals)}
              </p>
              <Button variant="ghost" size="sm" className="no-print mt-2 -ms-2" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                {d.common.print}
              </Button>
            </Card>
          </div>

          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-[#14352A]">Monthly breakdown (CNY)</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3F3E9" />
                  <XAxis dataKey="name" tick={{ fill: '#4F6B5E', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#4F6B5E', fontSize: 12 }} />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="Low" fill="#A9DBBE" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="High" fill="#237A52" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="divide-y divide-[#EEF7F1]">
              {[...filteredCosts, ...yearlyCosts].map((item) => (
                <div key={item.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-[#14352A]">{localizeText(item.label, lang)}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-[#14352A] tabular-nums">
                      CNY {item.rangeLow}–{item.rangeHigh} / {item.period}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCitationTarget({ factIds: [], sourceIds: item.sourceIds })}
                      className="text-xs font-medium text-[#237A52] hover:underline cursor-pointer"
                    >
                      {d.common.source}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Glossary */}
      {section === 'glossary' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute top-3 start-3.5 h-4 w-4 text-[#4F6B5E]" />
              <Input
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search Chinese, pinyin, English, or Urdu…"
                className="ps-10"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['all', 'visa', 'university', 'banking', 'housing', 'health', 'daily'].map((cat) => (
                <Chip key={cat} active={glossaryCategory === cat} onClick={() => setGlossaryCategory(cat)}>
                  <span className="capitalize">{cat}</span>
                </Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGlossary.map((term) => (
              <Card key={term.id} className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-2xl font-semibold text-[#14352A]">{term.chinese}</p>
                    <p className="text-xs font-medium text-[#237A52]">{term.pinyin}</p>
                  </div>
                  <span className="text-xs capitalize text-[#4F6B5E]">{term.category}</span>
                </div>
                <p className="text-sm font-medium text-[#14352A]">
                  {localizeText(term.meaningByLanguage, lang)}
                </p>
                <p className="text-xs text-[#4F6B5E] bg-[#F7FBF8] rounded-[8px] p-2.5">
                  {term.usageExample.chinese}
                  <br />
                  <span className="opacity-80">{localizeText(term.usageExample.meaning, lang)}</span>
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-auto"
                  onClick={() => setStaffCardTerm(term)}
                >
                  <Eye className="h-4 w-4" />
                  Show this card to staff
                </Button>
              </Card>
            ))}
          </div>

          <Modal
            open={Boolean(staffCardTerm)}
            onClose={() => setStaffCardTerm(null)}
            title="Show this card to staff"
            maxWidth="max-w-xl"
          >
            {staffCardTerm && (
              <div className="py-6 text-center space-y-4">
                <p className="text-5xl font-bold text-[#14352A] tracking-wide">
                  {staffCardTerm.chinese}
                </p>
                <p className="text-xl font-medium text-[#237A52]">{staffCardTerm.pinyin}</p>
                <p className="text-lg text-[#4F6B5E]">
                  {localizeText(staffCardTerm.meaningByLanguage, lang)}
                </p>
                <div className="rounded-[12px] bg-[#EEF7F1] p-5 mt-4 space-y-2">
                  <p className="text-2xl font-semibold text-[#14352A]">
                    {staffCardTerm.usageExample.chinese}
                  </p>
                  <p className="text-sm text-[#4F6B5E]">{staffCardTerm.usageExample.pinyin}</p>
                </div>
              </div>
            )}
          </Modal>
        </div>
      )}

      {/* Compare */}
      {section === 'compare' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl
              ariaLabel="Compare type"
              value={compareKind}
              onChange={(val) => {
                setCompareKind(val);
                setCompareIds(
                  val === 'university'
                    ? universities.slice(0, 2).map((u) => u.id)
                    : scholarships.slice(0, 2).map((s) => s.id),
                );
              }}
              options={[
                { value: 'university', label: d.nav.universities },
                { value: 'scholarship', label: d.nav.scholarships },
              ]}
            />
            <div className="flex flex-wrap gap-1.5">
              {comparePool.map((item) => {
                const selected = compareIds.includes(item.id);
                return (
                  <Chip
                    key={item.id}
                    active={selected}
                    onClick={() =>
                      setCompareIds((prev) =>
                        prev.includes(item.id)
                          ? prev.filter((x) => x !== item.id)
                          : prev.length < 3
                            ? [...prev, item.id]
                            : prev,
                      )
                    }
                  >
                    <Scale className="h-3.5 w-3.5" />
                    {localizeText(item.name, lang).slice(0, 26)}
                  </Chip>
                );
              })}
            </div>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#D5E8DC]">
                  <th className="py-2.5 pe-4 text-start text-xs font-semibold text-[#4F6B5E]">Field</th>
                  {activeCompareItems.map((item) => (
                    <th key={item.id} className="py-2.5 px-3 text-start font-semibold text-[#14352A]">
                      {localizeText(item.name, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF7F1]">
                {compareKind === 'university' ? (
                  <>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">City</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A]">{String(i.attributes.city ?? '—')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Tuition (sample)</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A] tabular-nums">{String(i.attributes.tuitionSample ?? '—')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Deadline (sample)</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A]">{String(i.attributes.deadlineSample ?? '—')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Programs</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A]">
                          {Array.isArray(i.attributes.programs) ? i.attributes.programs.join(', ') : '—'}
                        </td>
                      ))}
                    </tr>
                  </>
                ) : (
                  <>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Deadline (sample)</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A] tabular-nums">{String(i.attributes.deadlineDate ?? '—')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Eligibility (sample)</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A]">{String(i.attributes.eligibilitySample ?? '—')}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pe-4 text-xs text-[#4F6B5E]">Coverage (sample)</td>
                      {activeCompareItems.map((i) => (
                        <td key={i.id} className="py-3 px-3 text-[#14352A]">{String(i.attributes.coverageSample ?? '—')}</td>
                      ))}
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      <CitationDrawer target={citationTarget} onClose={() => setCitationTarget(null)} />
    </div>
  );
}
