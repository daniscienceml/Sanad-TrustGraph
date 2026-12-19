import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  Compass,
  Globe2,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HERO_IMAGE } from '../data/seedData';
import { UI_DICT, formatNum, localizeText } from '../data/i18n';
import { getCoverageStats } from '../logic/retrieval';
import { useAppStore } from '../store/useAppStore';
import {
  Button,
  Card,
  ProgressBar,
  SearchWithSuggestions,
  Select,
  StatusBadge,
} from '../components/ui/Primitives';

export function HomePage() {
  const { settings, dataset, updateSettings } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const coverage = getCoverageStats(dataset.facts, dataset.sources);
  const recentFacts = [...dataset.facts]
    .sort((a, b) => b.lastVerified.localeCompare(a.lastVerified))
    .slice(0, 4);

  const sampleSuggestions =
    lang === 'ur'
      ? [
          'ووہان میں HUST کہاں واقع ہے؟',
          'X1 ویزا کے لیے کون سی دستاویزات چاہئیں؟',
          'رہائشی پرمٹ کتنے دن میں بنوانا ہوتا ہے؟',
          'بینک اکاؤنٹ کھولنے کا طریقہ کیا ہے؟',
        ]
      : lang === 'zh'
        ? [
            '华中科技大学在哪个城市？',
            'X1 签证通常需要哪些材料？',
            '入境后多久要办理居留许可？',
            '武汉学生办理银行卡需要带什么？',
          ]
        : [
            'Where is HUST located and does it accept CSC?',
            'What documents are required for the X1 student visa?',
            'How soon do I need to convert X1 to a residence permit?',
            'What is needed to open a student bank account in Wuhan?',
          ];

  const handleAsk = (q: string) => {
    navigate(`/ask?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        className="sanad-hero-bg rounded-[16px] border border-[#D5E8DC] overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center gap-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#237A52]">
              <span>{d.brandSub}</span>
              <span aria-hidden="true">·</span>
              <span>{d.home.corridorActive}</span>
            </div>

            <h1 className="text-[32px] sm:text-[42px] font-semibold tracking-tight text-[#14352A] leading-[1.18] max-w-xl [text-wrap:balance]">
              {d.home.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-[#4F6B5E] max-w-[60ch]">
              {d.home.heroSubtitle}
            </p>

            <div className="pt-1">
              <SearchWithSuggestions
                value={question}
                onChange={setQuestion}
                onSubmit={handleAsk}
                suggestions={sampleSuggestions}
                placeholder={d.home.askPlaceholder}
                buttonLabel={d.home.askButton}
                large
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2">
                <label htmlFor="corridor-select" className="text-xs font-medium text-[#4F6B5E]">
                  {d.home.corridorLabel}
                </label>
                <Select
                  id="corridor-select"
                  value={settings.corridor}
                  onChange={(e) => updateSettings({ corridor: e.target.value })}
                  className="w-auto min-h-[38px] py-1.5 text-xs font-medium"
                >
                  <option value="PK-CN">{d.home.corridorActive}</option>
                  <option value="PK-UK" disabled>
                    Pakistan → UK ({d.common.comingSoon})
                  </option>
                  <option value="PK-DE" disabled>
                    Pakistan → Germany ({d.common.comingSoon})
                  </option>
                </Select>
              </div>
              <Link
                to="/how-it-works?tour=1"
                className="text-xs font-semibold text-[#237A52] hover:underline inline-flex items-center gap-1"
              >
                {d.home.guidedDemo}
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" strokeWidth={1.75} />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full bg-[#E3F3E9]">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE}
                alt="Sunlit green university campus walkway in Wuhan"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-[#237A52]">
                <img
                  src="/assets/aistudio/Sanad-Tu-Concept1-Calligraphic__1__39c4c535.png"
                  alt="Sanad 信途 logo"
                  className="h-20 w-20 object-contain rounded-[12px] bg-white p-2 border border-[#D5E8DC]"
                />
                <span className="text-sm font-medium">{d.brand}</span>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Three Trust Principles */}
      <section aria-labelledby="principles-heading" className="space-y-5">
        <h2 id="principles-heading" className="text-[22px] sm:text-[26px] font-semibold text-[#14352A]">
          {d.home.principlesTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { Icon: ShieldCheck, title: d.home.principle1Title, desc: d.home.principle1Desc },
            { Icon: AlertCircle, title: d.home.principle2Title, desc: d.home.principle2Desc },
            { Icon: Globe2, title: d.home.principle3Title, desc: d.home.principle3Desc },
          ].map(({ Icon, title, desc }) => (
            <Card key={title} className="space-y-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E3F3E9] text-[#237A52]">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <h3 className="text-base font-semibold text-[#14352A]">{title}</h3>
              <p className="text-sm text-[#4F6B5E] leading-relaxed">{desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Quick-Start Cards */}
      <section aria-labelledby="quick-heading" className="space-y-5">
        <h2 id="quick-heading" className="text-[22px] sm:text-[26px] font-semibold text-[#14352A]">
          {d.home.quickTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { to: '/ask', Icon: MessageSquare, title: d.home.quickAskTitle, desc: d.home.quickAskDesc },
            { to: '/check-claim', Icon: ShieldAlert, title: d.home.quickCheckTitle, desc: d.home.quickCheckDesc },
            { to: '/alumni', Icon: Users, title: d.home.quickAlumniTitle, desc: d.home.quickAlumniDesc },
            { to: '/plan', Icon: CalendarCheck, title: d.home.quickPlanTitle, desc: d.home.quickPlanDesc },
            { to: '/explore/universities', Icon: Compass, title: d.home.quickExploreTitle, desc: d.home.quickExploreDesc },
          ].map(({ to, Icon, title, desc }) => (
            <Link
              key={to}
              to={to}
              className="group rounded-[12px] border border-[#D5E8DC] bg-white p-5 shadow-[0_1px_2px_rgba(20,53,42,0.06)] hover:border-[#3FAE7A] hover:bg-[#F1F9F4]/60 transition-colors flex flex-col gap-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EEF7F1] text-[#237A52]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <ArrowRight
                  className="h-4 w-4 text-[#4F6B5E] group-hover:text-[#237A52] transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
                  strokeWidth={1.75}
                />
              </div>
              <h3 className="text-base font-semibold text-[#14352A] mt-1">{title}</h3>
              <p className="text-sm text-[#4F6B5E]">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Coverage Meter & Recently Reviewed Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card soft className="lg:col-span-4 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-[#14352A]">{d.home.coverageTitle}</h2>
            <p className="text-sm text-[#4F6B5E]">{d.home.coverageDesc}</p>
          </div>
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-semibold text-[#14352A] tabular-nums">
                {formatNum(coverage.officialCoveragePct, lang, settings.urduNumerals)}%
              </span>
              <span className="text-xs text-[#4F6B5E] tabular-nums">
                {formatNum(coverage.officialSourceCount, lang, settings.urduNumerals)} /{' '}
                {formatNum(coverage.totalFacts, lang, settings.urduNumerals)} entries
              </span>
            </div>
            <ProgressBar percent={coverage.officialCoveragePct} />
            <p className="text-xs text-[#4F6B5E] tabular-nums">
              Verified: {formatNum(coverage.verifiedCount, lang, settings.urduNumerals)} · Sample:{' '}
              {formatNum(coverage.sampleCount, lang, settings.urduNumerals)}
            </p>
          </div>
          <Link to="/graph">
            <Button variant="secondary" size="sm" className="w-full">
              {d.nav.graph}
            </Button>
          </Link>
        </Card>

        <Card className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[#14352A]">{d.home.recentTitle}</h2>
            <Link to="/ask" className="text-sm font-medium text-[#237A52] hover:underline">
              {d.nav.ask}
            </Link>
          </div>
          <div className="divide-y divide-[#EEF7F1]">
            {recentFacts.map((fact) => (
              <div key={fact.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    status={fact.status}
                    language={lang}
                    isSample={fact.isSample}
                    corroboratingCount={fact.corroboratingCount}
                    urduNumerals={settings.urduNumerals}
                  />
                  <span className="text-xs text-[#4F6B5E] tabular-nums">{fact.lastVerified}</span>
                </div>
                <p className="text-sm text-[#14352A]">{localizeText(fact.statement, lang)}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Three-Step How It Works */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[22px] sm:text-[26px] font-semibold text-[#14352A]">
            {d.home.howTitle}
          </h2>
          <Link to="/how-it-works">
            <Button variant="ghost" size="sm">
              {d.nav.howItWorks}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { t: d.home.step1Title, d: d.home.step1Desc },
            { t: d.home.step2Title, d: d.home.step2Desc },
            { t: d.home.step3Title, d: d.home.step3Desc },
          ].map((step) => (
            <div key={step.t} className="rounded-[12px] border border-[#D5E8DC] bg-[#F1F9F4]/70 p-5 space-y-2">
              <h3 className="text-base font-semibold text-[#14352A]">{step.t}</h3>
              <p className="text-sm text-[#4F6B5E] leading-relaxed">{step.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
