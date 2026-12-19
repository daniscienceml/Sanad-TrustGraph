import { useMemo, useState } from 'react';
import { Scale } from 'lucide-react';
import {
  AlumniCard,
  Button,
  Card,
  Checkbox,
  Modal,
  PageHeader,
  Select,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { UI_DICT } from '../data/i18n';
import { rankAlumniMatches } from '../logic/alumniMatch';
import { useAppStore } from '../store/useAppStore';
import type { UserProfile } from '../types/domain';

export function AlumniMatchPage() {
  const {
    settings,
    profile,
    dataset,
    savedAlumniIds,
    updateProfile,
    toggleSaveAlumni,
    requestAlumniIntro,
    recordEvent,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const ranked = useMemo(
    () => rankAlumniMatches(profile, dataset.alumniJourneys, lang),
    [profile, dataset.alumniJourneys, lang],
  );

  const comparedAlumni = dataset.alumniJourneys.filter((a) => compareIds.includes(a.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        pushToast('You can compare up to 3 alumni side by side.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.alumni.title }]}
        title={d.alumni.title}
        subtitle={d.alumni.subtitle}
        action={
          compareIds.length > 0 && (
            <Button onClick={() => setCompareOpen(true)}>
              <Scale className="h-4 w-4" strokeWidth={1.75} />
              {d.alumni.compareSelected} ({compareIds.length})
            </Button>
          )
        }
      />

      {/* Profile Form */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#14352A]">{d.alumni.profileHeading}</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              recordEvent('alumni_matched', { level: profile.level, field: profile.field });
              pushToast('Matches updated from your profile rules.', 'success');
            }}
          >
            Refresh match order
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Home country</label>
            <Select
              value={profile.originCountry}
              onChange={(e) => updateProfile({ originCountry: e.target.value })}
            >
              <option value="Pakistan">Pakistan</option>
              <option value="Other">Other</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Target country</label>
            <Select
              value={profile.targetCountry}
              onChange={(e) => updateProfile({ targetCountry: e.target.value })}
            >
              <option value="China">China</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Degree level</label>
            <Select
              value={profile.level}
              onChange={(e) => updateProfile({ level: e.target.value as UserProfile['level'] })}
            >
              <option value="bachelors">Bachelor’s</option>
              <option value="masters">Master’s</option>
              <option value="phd">PhD</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Field</label>
            <Select value={profile.field} onChange={(e) => updateProfile({ field: e.target.value })}>
              <option value="Computer Science">Computer Science</option>
              <option value="Clinical Medicine">Clinical Medicine</option>
              <option value="Data Science">Data Science</option>
              <option value="Software Engineering">Software Engineering</option>
              <option value="Engineering">Engineering</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">GPA band</label>
            <Select
              value={profile.gpaBand}
              onChange={(e) => updateProfile({ gpaBand: e.target.value as UserProfile['gpaBand'] })}
            >
              <option value="3_8_plus">3.8+</option>
              <option value="3_5_to_3_7">3.5 – 3.7</option>
              <option value="3_0_to_3_4">3.0 – 3.4</option>
              <option value="below_3">Below 3.0</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Budget band</label>
            <Select
              value={profile.budgetBand}
              onChange={(e) =>
                updateProfile({ budgetBand: e.target.value as UserProfile['budgetBand'] })
              }
            >
              <option value="scholarship_only">Scholarship only</option>
              <option value="low">Low budget</option>
              <option value="medium">Moderate budget</option>
              <option value="flexible">Flexible budget</option>
            </Select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Chinese language</label>
            <Select
              value={profile.languageLevel}
              onChange={(e) =>
                updateProfile({ languageLevel: e.target.value as UserProfile['languageLevel'] })
              }
            >
              <option value="none">None yet</option>
              <option value="basic">Basic phrases</option>
              <option value="hsk3_4">HSK 3–4</option>
              <option value="hsk5_plus">HSK 5+</option>
            </Select>
          </div>
          <div className="flex items-end pb-1">
            <Checkbox
              checked={profile.scholarshipNeed}
              onChange={(v) => updateProfile({ scholarshipNeed: v })}
              label="Scholarship needed"
            />
          </div>
        </div>
      </Card>

      {/* Ranked Alumni Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {ranked.map((item) => (
          <AlumniCard
            key={item.alumni.id}
            alumni={item.alumni}
            matchPct={item.matchPct}
            sharedChips={item.sharedChips}
            differenceSummary={item.differenceSummary}
            language={lang}
            isSaved={savedAlumniIds.includes(item.alumni.id)}
            isCompared={compareIds.includes(item.alumni.id)}
            onSave={() => {
              toggleSaveAlumni(item.alumni.id);
              pushToast(
                savedAlumniIds.includes(item.alumni.id)
                  ? 'Removed from saved alumni.'
                  : 'Saved to My Space.',
                'info',
              );
            }}
            onCompare={() => toggleCompare(item.alumni.id)}
            onRequestIntro={() => {
              requestAlumniIntro(
                item.alumni.id,
                item.alumni.displayName,
                `Interested in ${item.alumni.university} (${item.alumni.field})`,
              );
              pushToast(d.alumni.introSent, 'success');
            }}
          />
        ))}
      </div>

      {/* Side-by-side Compare Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title={d.alumni.compareSelected}
        maxWidth="max-w-4xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#D5E8DC] text-start">
                <th className="py-2.5 pe-4 text-start text-xs font-semibold text-[#4F6B5E]">Attribute</th>
                {comparedAlumni.map((a) => (
                  <th key={a.id} className="py-2.5 px-3 text-start font-semibold text-[#14352A]">
                    {a.displayName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF7F1]">
              {[
                { label: 'University', fn: (a: (typeof comparedAlumni)[0]) => a.university },
                { label: 'City', fn: (a: (typeof comparedAlumni)[0]) => a.city },
                { label: 'Level', fn: (a: (typeof comparedAlumni)[0]) => a.level },
                { label: 'Field', fn: (a: (typeof comparedAlumni)[0]) => a.field },
                { label: 'Scholarship', fn: (a: (typeof comparedAlumni)[0]) => a.scholarship },
                { label: 'Tuition range', fn: (a: (typeof comparedAlumni)[0]) => a.costRanges.tuitionPerYear },
                { label: 'Monthly living', fn: (a: (typeof comparedAlumni)[0]) => a.costRanges.livingPerMonth },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pe-4 text-xs font-medium text-[#4F6B5E] whitespace-nowrap">
                    {row.label}
                  </td>
                  {comparedAlumni.map((a) => (
                    <td key={a.id} className="py-2.5 px-3 text-[#14352A] tabular-nums">
                      {row.fn(a)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
