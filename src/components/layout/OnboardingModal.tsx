import { useState } from 'react';
import { Globe2, MapPin } from 'lucide-react';
import { LANGUAGE_LABELS, UI_DICT } from '../../data/i18n';
import { useAppStore } from '../../store/useAppStore';
import type { Language, UserProfile } from '../../types/domain';
import { Button, Select, Stepper } from '../ui/Primitives';

export function OnboardingModal() {
  const { onboardingDone, settings, profile, updateSettings, completeOnboarding } = useAppStore();
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState<UserProfile['level']>(profile.level);
  const [field, setField] = useState(profile.field);
  const [budgetBand, setBudgetBand] = useState<UserProfile['budgetBand']>(profile.budgetBand);

  if (onboardingDone) return null;

  const lang = settings.language;
  const d = UI_DICT[lang].onboarding;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#14352A]/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={d.welcome}
    >
      <div className="w-full max-w-lg rounded-[16px] border border-[#D5E8DC] bg-white p-6 shadow-[0_16px_40px_rgba(20,53,42,0.16)] space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/Sanad-Tu-Concept1-Calligraphic__1__39c4c535.png"
              alt="Sanad 信途 logo"
              className="h-10 w-10 rounded-[10px] bg-white border border-[#D5E8DC] object-contain p-0.5 shrink-0"
            />
            <div>
              <h2 className="text-lg font-semibold text-[#14352A]">{d.welcome}</h2>
              <p className="text-xs text-[#4F6B5E] tabular-nums">
                {d.stepLabel} {step + 1} {d.of} 3
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => completeOnboarding()}
            className="text-sm font-medium text-[#4F6B5E] hover:text-[#14352A] cursor-pointer px-2 py-1"
          >
            {UI_DICT[lang].common.skip}
          </button>
        </div>

        <Stepper steps={[d.step1Title, d.step2Title, d.step3Title]} current={step} />

        {step === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#14352A]">
              <Globe2 className="h-5 w-5 text-[#237A52]" strokeWidth={1.75} />
              <h3 className="text-base font-semibold">{d.step1Title}</h3>
            </div>
            <p className="text-sm text-[#4F6B5E]">{d.step1Desc}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['en', 'ur', 'zh'] as Language[]).map((code) => {
                const active = settings.language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => updateSettings({ language: code })}
                    className={`rounded-[12px] border p-3.5 text-center font-semibold transition-colors cursor-pointer min-h-[52px] ${
                      active
                        ? 'border-[#237A52] bg-[#E3F3E9] text-[#14352A]'
                        : 'border-[#D5E8DC] bg-white text-[#4F6B5E] hover:bg-[#F1F9F4]'
                    }`}
                  >
                    {LANGUAGE_LABELS[code]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#14352A]">
              <MapPin className="h-5 w-5 text-[#237A52]" strokeWidth={1.75} />
              <h3 className="text-base font-semibold">{d.step2Title}</h3>
            </div>
            <p className="text-sm text-[#4F6B5E]">{d.step2Desc}</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded-[12px] border border-[#237A52] bg-[#E3F3E9] px-4 py-3.5">
                <span className="text-sm font-semibold text-[#14352A]">
                  {UI_DICT[lang].home.corridorActive}
                </span>
                <span className="text-xs font-semibold text-[#237A52]">Active pilot</span>
              </div>
              <div className="flex items-center justify-between rounded-[12px] border border-[#D5E8DC] bg-[#F7FBF8] px-4 py-3 text-sm text-[#4F6B5E]">
                <span>Pakistan → UK / Germany / Malaysia</span>
                <span className="text-xs">{UI_DICT[lang].common.comingSoon}</span>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-[#14352A]">{d.step3Title}</h3>
            <p className="text-sm text-[#4F6B5E]">{d.step3Desc}</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Degree level</label>
                <Select value={level} onChange={(e) => setLevel(e.target.value as UserProfile['level'])}>
                  <option value="bachelors">Bachelor’s</option>
                  <option value="masters">Master’s</option>
                  <option value="phd">PhD</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Field of interest</label>
                <Select value={field} onChange={(e) => setField(e.target.value)}>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Clinical Medicine">Clinical Medicine</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Business">Business</option>
                </Select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4F6B5E] mb-1">Budget preference</label>
                <Select
                  value={budgetBand}
                  onChange={(e) => setBudgetBand(e.target.value as UserProfile['budgetBand'])}
                >
                  <option value="scholarship_only">Scholarship only</option>
                  <option value="low">Low budget</option>
                  <option value="medium">Moderate budget</option>
                  <option value="flexible">Flexible budget</option>
                </Select>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#D5E8DC]">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            {UI_DICT[lang].common.back}
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep((s) => s + 1)}>{UI_DICT[lang].common.next}</Button>
          ) : (
            <Button onClick={() => completeOnboarding({ level, field, budgetBand })}>
              {d.finish}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
