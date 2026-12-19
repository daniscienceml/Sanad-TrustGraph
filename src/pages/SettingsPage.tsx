import { useState } from 'react';
import { Keyboard, RotateCcw } from 'lucide-react';
import {
  Button,
  Card,
  Modal,
  PageHeader,
  SegmentedControl,
  Switch,
} from '../components/ui/Primitives';
import { useToast } from '../components/ui/ToastProvider';
import { LANGUAGE_LABELS, UI_DICT } from '../data/i18n';
import { useAppStore } from '../store/useAppStore';
import type { Language, UserSettings } from '../types/domain';

export function SettingsPage() {
  const { settings, updateSettings, resetAll } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const { pushToast } = useToast();
  const [confirmReset, setConfirmReset] = useState(false);

  const toggleBrowserNotifs = async (enabled: boolean) => {
    if (!enabled) {
      updateSettings({ browserNotifications: false });
      return;
    }
    if (typeof Notification === 'undefined') {
      pushToast('Browser notifications are not supported on this device.', 'warning');
      return;
    }
    const perm = await Notification.requestPermission();
    updateSettings({ browserNotifications: perm === 'granted' });
    pushToast(
      perm === 'granted' ? 'Browser notifications enabled.' : 'Permission was not granted.',
      perm === 'granted' ? 'success' : 'info',
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: d.nav.home, to: '/' }, { label: d.nav.settings }]}
        title={d.nav.settings}
        subtitle="Control language, reading comfort, contrast, motion, and local privacy."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-5">
          <h2 className="text-base font-semibold text-[#14352A]">Language & Display</h2>
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#14352A]">Language</p>
            <SegmentedControl<Language>
              ariaLabel="Language preference"
              value={settings.language}
              onChange={(val) => updateSettings({ language: val })}
              options={[
                { value: 'en', label: LANGUAGE_LABELS.en },
                { value: 'ur', label: LANGUAGE_LABELS.ur },
                { value: 'zh', label: LANGUAGE_LABELS.zh },
              ]}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-[#14352A]">Text size</p>
            <SegmentedControl<UserSettings['textSize']>
              ariaLabel="Text size"
              value={settings.textSize}
              onChange={(val) => updateSettings({ textSize: val })}
              options={[
                { value: 'normal', label: 'Standard' },
                { value: 'large', label: 'Large' },
                { value: 'xlarge', label: 'Extra large' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF7F1] pt-3">
            <div>
              <p className="text-sm font-medium text-[#14352A]">High contrast</p>
              <p className="text-xs text-[#4F6B5E]">Sharper borders and darker text contrast.</p>
            </div>
            <Switch
              checked={settings.highContrast}
              onChange={(v) => updateSettings({ highContrast: v })}
              label="High contrast"
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF7F1] pt-3">
            <div>
              <p className="text-sm font-medium text-[#14352A]">Reduced motion</p>
              <p className="text-xs text-[#4F6B5E]">Minimizes animations and transitions.</p>
            </div>
            <Switch
              checked={settings.reducedMotion}
              onChange={(v) => updateSettings({ reducedMotion: v })}
              label="Reduced motion"
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF7F1] pt-3">
            <div>
              <p className="text-sm font-medium text-[#14352A]">Urdu numerals</p>
              <p className="text-xs text-[#4F6B5E]">Use Urdu digits (۰-۹) when Urdu is active.</p>
            </div>
            <Switch
              checked={settings.urduNumerals}
              onChange={(v) => updateSettings({ urduNumerals: v })}
              label="Urdu numerals"
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#EEF7F1] pt-3">
            <div>
              <p className="text-sm font-medium text-[#14352A]">Browser notifications</p>
              <p className="text-xs text-[#4F6B5E]">Optional alerts for reminders.</p>
            </div>
            <Switch
              checked={settings.browserNotifications}
              onChange={(v) => void toggleBrowserNotifs(v)}
              label="Browser notifications"
            />
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A] flex items-center gap-2">
              <Keyboard className="h-4 w-4 text-[#237A52]" />
              Keyboard shortcuts
            </h2>
            <div className="divide-y divide-[#EEF7F1] text-sm">
              {[
                { key: 'Ctrl / Cmd + K', desc: 'Open global search command palette' },
                { key: 'Esc', desc: 'Close active menu, drawer, or modal' },
                { key: 'Tab', desc: 'Move focus across interactive controls' },
              ].map((s) => (
                <div key={s.key} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[#4F6B5E]">{s.desc}</span>
                  <kbd className="rounded bg-[#EEF7F1] border border-[#D5E8DC] px-2 py-0.5 text-xs font-medium text-[#14352A] shrink-0">
                    {s.key}
                  </kbd>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-semibold text-[#14352A]">Privacy & Reset</h2>
            <p className="text-sm text-[#4F6B5E]">
              Sanad stores personal notes, saved answers, plan tasks, and insights only in your browser. Resetting restores the clean sample dataset.
            </p>
            <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
              <RotateCcw className="h-4 w-4" />
              Reset the app
            </Button>
          </Card>
        </div>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset Sanad?">
        <div className="space-y-4">
          <p className="text-sm text-[#4F6B5E]">
            This clears all local edits, saved answers, plan progress, and settings back to defaults.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmReset(false)}>
              {d.common.cancel}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetAll();
                setConfirmReset(false);
                pushToast('App reset to initial sample state.', 'info');
              }}
            >
              Confirm reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
