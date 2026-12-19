import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  Bookmark,
  CalendarCheck,
  ChevronDown,
  Download,
  FlaskConical,
  HelpCircle,
  Home,
  LineChart,
  Menu,
  MessageSquare,
  Network,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Users,
  WifiOff,
} from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LANGUAGE_LABELS, UI_DICT, localizeText } from '../../data/i18n';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { useAppStore } from '../../store/useAppStore';
import type { Language } from '../../types/domain';
import { Modal } from '../ui/Primitives';
import { CommandPalette } from './CommandPalette';
import { OnboardingModal } from './OnboardingModal';

export function AppShell({ children }: { children: ReactNode }) {
  const {
    settings,
    adminMode,
    dataset,
    notifications,
    updateSettings,
    toggleAdminMode,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppStore();
  const lang = settings.language;
  const d = UI_DICT[lang];
  const location = useLocation();
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasSampleData = dataset.facts.some((f) => f.isSample);

  // Sync HTML attributes for RTL, lang, text size, contrast, reduced motion
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ur' ? 'rtl' : 'ltr';
    html.dataset.textSize = settings.textSize;
    html.classList.toggle('high-contrast', settings.highContrast);
    html.classList.toggle('reduce-motion', settings.reducedMotion);
  }, [lang, settings.highContrast, settings.reducedMotion, settings.textSize]);

  // Ctrl/Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setExploreOpen(false);
        setProfileOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setExploreOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const primaryLinks = [
    { to: '/ask', label: d.nav.ask },
    { to: '/check-claim', label: d.nav.check },
    { to: '/alumni', label: d.nav.alumni },
    { to: '/plan', label: d.nav.plan },
  ];

  const exploreItems = [
    { to: '/explore/universities', label: d.nav.universities },
    { to: '/explore/scholarships', label: d.nav.scholarships },
    { to: '/explore/cities', label: d.nav.cities },
    { to: '/explore/costs', label: d.nav.costs },
    { to: '/explore/glossary', label: d.nav.glossary },
    { to: '/explore/compare', label: d.nav.compare },
    { to: '/community', label: d.nav.community },
    { to: '/graph', label: d.nav.graph },
    { to: '/how-it-works', label: d.nav.howItWorks },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sanad-bg)] text-[var(--sanad-text)]">
      <a href="#main-content" className="skip-link">
        {d.skipToContent}
      </a>

      {/* Top Navigation Bar */}
      <header className="no-print sticky top-0 z-40 border-b border-[#D5E8DC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Brand mark */}
          <Link
            to="/"
            className="flex items-center gap-2 text-[#14352A] font-semibold tracking-tight whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/Sanad-Tu-Concept1-Calligraphic__1__39c4c535.png"
              alt="Sanad 信途 logo"
              className="h-9 w-9 rounded-[9px] bg-white border border-[#D5E8DC] object-contain p-0.5 shrink-0"
            />
            <span className="text-base">{d.brand}</span>
          </Link>

          {/* Zone 2: Desktop primary navigation */}
          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#237A52] text-[#237A52]'
                      : 'border-transparent text-[#4F6B5E] hover:text-[#14352A]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            <div className="relative">
              <button
                type="button"
                aria-expanded={exploreOpen}
                onClick={() => {
                  setExploreOpen((v) => !v);
                  setProfileOpen(false);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 text-[#4F6B5E] hover:text-[#14352A] cursor-pointer"
              >
                <span>{d.nav.explore}</span>
                <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
              </button>
              {exploreOpen && (
                <div className="absolute top-full start-0 mt-2 w-56 rounded-[12px] border border-[#D5E8DC] bg-white p-1.5 shadow-[0_8px_24px_rgba(20,53,42,0.1)] z-50">
                  {exploreItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setExploreOpen(false)}
                      className="block rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Search, Language Switcher, Notifications, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={d.common.search}
              className="inline-flex h-10 w-10 sm:w-auto sm:px-3 items-center justify-center gap-2 rounded-[10px] border border-[#D5E8DC] bg-[#F7FBF8] text-sm text-[#4F6B5E] hover:bg-[#EEF7F1] cursor-pointer"
            >
              <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="hidden xl:inline">{d.common.search}</span>
            </button>

            {/* Always visible Language Switcher */}
            <div
              role="group"
              aria-label="Language switcher"
              className="inline-flex items-center rounded-[10px] border border-[#D5E8DC] bg-[#EEF7F1] p-0.5"
            >
              {(['en', 'ur', 'zh'] as Language[]).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => updateSettings({ language: code })}
                    aria-pressed={active}
                    className={`px-2 py-1 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer min-h-[32px] whitespace-nowrap ${
                      active ? 'bg-white text-[#237A52] shadow-sm' : 'text-[#4F6B5E] hover:text-[#14352A]'
                    }`}
                  >
                    {code === 'en' ? 'EN' : code === 'ur' ? 'اردو' : '中文'}
                  </button>
                );
              })}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                  setExploreOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-[10px] text-[#4F6B5E] hover:bg-[#EEF7F1] cursor-pointer"
              >
                <Bell className="h-5 w-5" strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 end-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#237A52] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute top-full end-0 mt-2 w-80 max-w-[90vw] rounded-[12px] border border-[#D5E8DC] bg-white shadow-[0_8px_24px_rgba(20,53,42,0.12)] z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#D5E8DC] px-4 py-2.5">
                    <span className="text-sm font-semibold text-[#14352A]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs font-medium text-[#237A52] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#EEF7F1]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-sm text-[#4F6B5E]">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            navigate(n.route);
                            setNotifOpen(false);
                          }}
                          className={`block w-full text-start px-4 py-3 hover:bg-[#F7FBF8] cursor-pointer ${
                            n.read ? 'opacity-70' : 'bg-[#F1F9F4]/60'
                          }`}
                        >
                          <p className="text-sm font-medium text-[#14352A]">
                            {localizeText(n.title, lang)}
                          </p>
                          <p className="text-xs text-[#4F6B5E] mt-0.5 line-clamp-2">
                            {localizeText(n.body, lang)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu (Desktop) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                aria-label="Account and tools menu"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                  setExploreOpen(false);
                }}
                className="flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#D5E8DC] bg-[#EEF7F1] text-[#237A52] hover:bg-[#E3F3E9] cursor-pointer"
              >
                <User className="h-5 w-5" strokeWidth={1.75} />
              </button>
              {profileOpen && (
                <div className="absolute top-full end-0 mt-2 w-56 rounded-[12px] border border-[#D5E8DC] bg-white p-1.5 shadow-[0_8px_24px_rgba(20,53,42,0.1)] z-50">
                  <Link to="/my-space" className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]">
                    <Bookmark className="h-4 w-4 text-[#4F6B5E]" />
                    {d.nav.mySpace}
                  </Link>
                  <Link to="/contribute" className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]">
                    <Users className="h-4 w-4 text-[#4F6B5E]" />
                    {d.nav.contribute}
                  </Link>
                  <Link to="/safety" className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]">
                    <ShieldAlert className="h-4 w-4 text-[#4F6B5E]" />
                    {d.nav.safety}
                  </Link>
                  <Link to="/insights" className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]">
                    <LineChart className="h-4 w-4 text-[#4F6B5E]" />
                    {d.nav.insights}
                  </Link>
                  <Link to="/settings" className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm text-[#14352A] hover:bg-[#EEF7F1]">
                    <Settings className="h-4 w-4 text-[#4F6B5E]" />
                    {d.nav.settings}
                  </Link>
                  <div className="my-1 border-t border-[#D5E8DC]" />
                  <button
                    type="button"
                    onClick={() => {
                      toggleAdminMode();
                      if (!adminMode) navigate('/admin');
                      setProfileOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-sm font-medium text-[#14352A] hover:bg-[#EEF7F1] cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4 text-[#237A52]" />
                      {d.nav.admin}
                    </span>
                    <span className="text-xs text-[#237A52]">{adminMode ? 'On' : 'Off'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Polite persistent Sample Data banner */}
      {hasSampleData && (
        <div className="no-print border-b border-[#D5E8DC] bg-[#EEF7F1]">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 py-2 text-xs sm:text-sm text-[#4F6B5E]">
            <div className="flex items-center gap-2 min-w-0">
              <FlaskConical className="h-4 w-4 shrink-0 text-[#4F6B5E]" strokeWidth={1.75} />
              <span className="truncate">{d.sampleBanner}</span>
            </div>
            <Link to="/admin" className="font-medium text-[#237A52] hover:underline whitespace-nowrap shrink-0">
              {d.nav.admin}
            </Link>
          </div>
        </div>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div className="no-print bg-[#FFF6E0] border-b border-[#E7C981]">
          <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-4 sm:px-6 py-2 text-xs font-medium text-[#7A4F0F]">
            <WifiOff className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{d.offlineBanner}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="flex-1 w-full mx-auto max-w-[1200px] px-4 sm:px-6 py-6 sm:py-8 pb-24 lg:pb-12">
        {children}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-[#D5E8DC] bg-white mb-16 lg:mb-0">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-3">
              <img
                src="/assets/aistudio/Sanad-Tu-Concept1-Calligraphic__1__39c4c535.png"
                alt="Sanad 信途 logo"
                className="h-10 w-10 rounded-[10px] bg-white border border-[#D5E8DC] object-contain p-0.5 shrink-0"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#14352A]">
                  {d.brand} · {d.brandSub}
                </p>
                <p className="text-xs text-[#4F6B5E] max-w-xl">{d.footerNote}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#4F6B5E]">
              <Link to="/how-it-works" className="hover:text-[#237A52]">{d.nav.howItWorks}</Link>
              <Link to="/safety" className="hover:text-[#237A52]">{d.nav.safety}</Link>
              <Link to="/graph" className="hover:text-[#237A52]">{d.nav.graph}</Link>
              <Link to="/settings" className="hover:text-[#237A52]">{d.nav.settings}</Link>
              {!isInstalled && isInstallable && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex items-center gap-1.5 font-medium text-[#237A52] hover:underline cursor-pointer"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  {d.installApp}
                </button>
              )}
              {!isInstalled && !isInstallable && isIOS && (
                <button
                  type="button"
                  onClick={() => setIosGuideOpen(true)}
                  className="inline-flex items-center gap-1.5 font-medium text-[#237A52] hover:underline cursor-pointer"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} />
                  {d.installApp}
                </button>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#D5E8DC] bg-white/95 backdrop-blur-sm"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { to: '/', label: d.nav.home, Icon: Home },
            { to: '/ask', label: 'Ask', Icon: MessageSquare },
            { to: '/plan', label: 'Plan', Icon: CalendarCheck },
            { to: '/alumni', label: d.nav.alumni, Icon: Users },
          ].map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[44px] ${
                  isActive ? 'text-[#237A52]' : 'text-[#4F6B5E]'
                }`
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.75} />
              <span className="truncate max-w-[64px]">{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[#4F6B5E] min-h-[44px] cursor-pointer"
          >
            <Menu className="h-5 w-5" strokeWidth={1.75} />
            <span>{d.nav.more}</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Sheet */}
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title={d.nav.more}>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { to: '/check-claim', label: d.nav.check, Icon: ShieldAlert },
            { to: '/explore/universities', label: d.nav.universities, Icon: ShieldCheck },
            { to: '/explore/scholarships', label: d.nav.scholarships, Icon: Bookmark },
            { to: '/explore/cities', label: d.nav.cities, Icon: Home },
            { to: '/explore/costs', label: d.nav.costs, Icon: LineChart },
            { to: '/explore/glossary', label: d.nav.glossary, Icon: HelpCircle },
            { to: '/explore/compare', label: d.nav.compare, Icon: SlidersHorizontal },
            { to: '/community', label: d.nav.community, Icon: MessageSquare },
            { to: '/contribute', label: d.nav.contribute, Icon: Users },
            { to: '/graph', label: d.nav.graph, Icon: Network },
            { to: '/safety', label: d.nav.safety, Icon: ShieldAlert },
            { to: '/my-space', label: d.nav.mySpace, Icon: Bookmark },
            { to: '/admin', label: d.nav.admin, Icon: SlidersHorizontal },
            { to: '/insights', label: d.nav.insights, Icon: LineChart },
            { to: '/how-it-works', label: d.nav.howItWorks, Icon: HelpCircle },
            { to: '/settings', label: d.nav.settings, Icon: Settings },
          ].map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMoreOpen(false)}
              className="flex items-center gap-2 rounded-[10px] border border-[#D5E8DC] bg-[#F7FBF8] px-3 py-3 text-sm font-medium text-[#14352A] hover:bg-[#EEF7F1] min-h-[48px]"
            >
              <Icon className="h-4 w-4 text-[#237A52] shrink-0" strokeWidth={1.75} />
              <span className="truncate">{label}</span>
            </Link>
          ))}
        </div>
        <div className="mt-4 pt-3 border-t border-[#D5E8DC] flex items-center justify-between">
          <span className="text-xs text-[#4F6B5E]">Language: {LANGUAGE_LABELS[lang]}</span>
          <button
            type="button"
            onClick={() => {
              setPaletteOpen(true);
              setMoreOpen(false);
            }}
            className="text-sm font-medium text-[#237A52]"
          >
            {d.common.search}
          </button>
        </div>
      </Modal>

      {/* iOS install guide */}
      <Modal open={iosGuideOpen} onClose={() => setIosGuideOpen(false)} title={d.installApp}>
        <p className="text-sm text-[#4F6B5E] leading-relaxed">
          To install Sanad on your device: tap the <strong>Share</strong> button in your browser toolbar, then select <strong>Add to Home Screen</strong>.
        </p>
      </Modal>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <OnboardingModal />
    </div>
  );
}
