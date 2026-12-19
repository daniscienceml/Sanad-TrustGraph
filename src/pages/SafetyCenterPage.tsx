import { AlertTriangle, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AccordionItem,
  Button,
  Card,
  PageHeader,
  StatusBadge,
} from '../components/ui/Primitives';
import { UI_DICT, localizeText } from '../data/i18n';
import { useAppStore } from '../store/useAppStore';

export function SafetyCenterPage() {
  const { settings, dataset } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];

  const guides = [
    {
      title: 'How to verify an offer letter',
      body: 'Log in directly to the university official admissions portal using your own account. Confirm the sender email ends in the university domain, never a free webmail address. Do not rely solely on forwarded PDF screenshots.',
    },
    {
      title: 'How to verify an education agent',
      body: 'Ask for written fee schedules, official refund terms, and direct links to university pages. Be cautious if an agent refuses to let you contact the international student office or insists on verbal-only promises.',
    },
    {
      title: 'What you should never send',
      body: 'Never share portal passwords, email logins, banking OTP codes, or original passports outside official consular submission steps. Never wire tuition or deposits to personal bank accounts or mobile wallets.',
    },
    {
      title: 'How to report a suspicious message',
      body: 'Paste the message into Check a Claim to evaluate known red flags and submit an anonymized pattern into the review queue so future students are alerted.',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.safety }]}
        title={d.nav.safety}
        subtitle="Practical scam-prevention guides, red-flag patterns, and emergency contact slots verified by administrators."
        action={
          <Link to="/check-claim">
            <Button>
              <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
              {d.nav.check}
            </Button>
          </Link>
        }
      />

      <Card>
        {guides.map((g, i) => (
          <AccordionItem key={g.title} title={g.title} defaultOpen={i === 0}>
            <p className="leading-relaxed">{g.body}</p>
          </AccordionItem>
        ))}
      </Card>

      {/* Emergency & Support Contacts */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#14352A] flex items-center gap-2">
          <Phone className="h-5 w-5 text-[#237A52]" strokeWidth={1.75} />
          Emergency & support information
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dataset.safetyContacts.map((c) => (
            <Card key={c.id} className="space-y-2">
              <StatusBadge status={c.status} language={lang} isSample={c.isSample} />
              <h3 className="text-sm font-semibold text-[#14352A]">
                {localizeText(c.label, lang)}
              </h3>
              <p className="text-base font-semibold text-[#237A52] tabular-nums">{c.value}</p>
              <p className="text-xs text-[#4F6B5E]">{localizeText(c.notes, lang)}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 12 Scam Red Flags Library */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#14352A] flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-[#B3362F]" strokeWidth={1.75} />
          Common scam patterns ({dataset.scamRedFlags.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {dataset.scamRedFlags.map((flag) => (
            <Card key={flag.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    flag.severity === 'high'
                      ? 'bg-[#FDECEA] text-[#B3362F]'
                      : 'bg-[#FFF6E0] text-[#B7791F]'
                  }`}
                >
                  {flag.severity === 'high' ? 'High risk' : 'Caution'}
                </span>
                <span className="text-xs text-[#4F6B5E]">Community-reported</span>
              </div>
              <h3 className="text-sm font-semibold text-[#14352A]">
                {localizeText(flag.title, lang)}
              </h3>
              <p className="text-xs text-[#4F6B5E]">{localizeText(flag.pattern, lang)}</p>
              <p className="text-xs text-[#14352A] pt-1 border-t border-[#EEF7F1] flex items-start gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#237A52] shrink-0 mt-0.5" />
                <span>{localizeText(flag.explanation, lang)}</span>
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
