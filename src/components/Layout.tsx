import { useEffect, useRef, useState } from 'react';
import { Menu, Moon, Sun, UserPlus, X } from 'lucide-react';
import type { Lang, PageRoute, PublicUser } from '../types';
import { UI_TEXT } from '../i18n';
import { FluentUpLogo } from './Brand';

interface HeaderProps {
  route: PageRoute;
  lang: Lang;
  theme: 'light' | 'dark';
  user: PublicUser | null;
  onNavigate: (r: PageRoute) => void;
  onLangChange: (l: Lang) => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

export function AppHeader({
  route,
  lang,
  theme,
  user,
  onNavigate,
  onLangChange,
  onToggleTheme,
  onLogout,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const clickTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);
  const t = UI_TEXT[lang];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
    };
  }, []);

  // Hidden Admin entry: NO visible admin links anywhere.
  // Single click/tap on the emblem navigates home; double click/tap opens Admin Panel.
  const openHiddenAdmin = () => {
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
      clickTimerRef.current = null;
    }
    setMobileOpen(false);
    onNavigate('admin');
  };

  const handleEmblemClick = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 380) {
      lastTapRef.current = 0;
      openHiddenAdmin();
      return;
    }
    lastTapRef.current = now;
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      setMobileOpen(false);
      onNavigate('home');
    }, 260);
  };

  const primaryLinks: { id: PageRoute; label: string }[] = user
    ? [
        { id: 'courses', label: t.nav.courses },
        { id: 'flashcards', label: t.nav.flashcards },
        { id: 'dashboard', label: t.nav.dashboard },
        { id: 'ai', label: t.nav.ai },
        { id: 'certificates', label: t.nav.certificates },
      ]
    : [
        { id: 'courses', label: t.nav.courses },
        { id: 'flashcards', label: t.nav.flashcards },
        { id: 'ai', label: t.nav.ai },
        { id: 'about', label: t.nav.about },
        { id: 'contact', label: t.nav.contact },
      ];

  const go = (r: PageRoute) => {
    setMobileOpen(false);
    onNavigate(r);
  };

  return (
    <header
      className={`sticky top-0 z-40 header-aurora border-b transition-all duration-300 ${
        scrolled
          ? 'border-teal-700/18 shadow-[0_10px_30px_-14px_rgba(17,48,54,0.16)]'
          : 'border-teal-900/9'
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: Brand wordmark (double-click / double-tap opens hidden Admin Panel) */}
        <button
          type="button"
          onClick={handleEmblemClick}
          onDoubleClick={(e) => {
            e.preventDefault();
            openHiddenAdmin();
          }}
          className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F6A6E] rounded-lg shrink-0"
          aria-label="Easy English"
        >
          <FluentUpLogo compact />
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7" aria-label="Primary navigation">
          {primaryLinks.map((link) => {
            const active = route === link.id || (link.id === 'courses' && route === 'lesson');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className={`relative text-sm font-medium whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer group ${
                  active ? 'text-[#0F6A6E] font-semibold' : 'text-slate-600 hover:text-[#152428]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#0F6A6E] via-[#1E7580] to-[#2A9D8F] transition-transform duration-250 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 opacity-60'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language switcher + Register / Login right beside it + Theme toggle */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <div
            className="flex items-center bg-[#EBF4F2]/90 border border-teal-900/12 rounded-xl p-0.5"
            role="group"
            aria-label="Language"
          >
            {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`px-2.5 py-1 text-xs font-semibold uppercase rounded-lg whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer ${
                  lang === l
                    ? 'bg-white text-[#0F6A6E] shadow-xs ring-1 ring-teal-100'
                    : 'text-slate-500 hover:text-[#152428]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => go('profile')}
              className="btn-aurora px-4 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
            >
              {user.fullName.split(' ')[0]}
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => go('register')}
                className={`btn-aurora inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'register' ? 'ring-2 ring-[#64CBBF]/60 ring-offset-1' : ''
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                {t.nav.register}
              </button>
              <button
                type="button"
                onClick={() => go('login')}
                className={`btn-press px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer border ${
                  route === 'login'
                    ? 'bg-[#D5E6E3] text-[#0F6A6E] border-teal-700/25'
                    : 'bg-[#EBF4F2]/90 text-[#0F6A6E] border-teal-900/12 hover:bg-[#D5E6E3]/80'
                }`}
              >
                {t.nav.login}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-press p-2 rounded-xl bg-[#EBF4F2]/90 border border-teal-900/12 text-[#0F6A6E] hover:bg-teal-100/75 cursor-pointer shrink-0"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={
              theme === 'dark'
                ? lang === 'kg'
                  ? 'Жарык режим'
                  : lang === 'ru'
                  ? 'Светлая тема'
                  : 'Light mode'
                : lang === 'kg'
                ? 'Караңгы режим'
                : lang === 'ru'
                ? 'Тёмная тема'
                : 'Dark mode'
            }
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Tablet & Mobile controls */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <div className="flex items-center bg-[#EBF4F2] border border-teal-900/12 rounded-lg p-0.5">
            {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`px-1.5 py-1 text-[11px] font-semibold uppercase rounded-md cursor-pointer transition-all ${
                  lang === l ? 'bg-white text-[#0F6A6E] shadow-xs' : 'text-slate-500'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          {!user && (
            <button
              type="button"
              onClick={() => go('register')}
              className="hidden sm:inline-flex items-center gap-1.5 btn-aurora px-3 py-1.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 shrink-0" />
              {t.nav.register}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-press p-1.5 rounded-lg bg-[#EBF4F2] border border-teal-900/12 text-[#0F6A6E] cursor-pointer"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl text-[#152428] hover:bg-[#EBF4F2] transition-colors cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact top registration & login strip on phones so it stays visible without crowding the logo */}
      {!user && (
        <div className="sm:hidden border-t border-teal-900/8 bg-[#EBF4F2]/55 px-4 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => go('register')}
            className="btn-aurora flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 shrink-0" />
            {t.nav.register}
          </button>
          <button
            type="button"
            onClick={() => go('login')}
            className="btn-press flex-1 px-3 py-1.5 text-xs font-semibold text-[#0F6A6E] bg-white border border-teal-900/12 rounded-lg whitespace-nowrap cursor-pointer"
          >
            {t.nav.login}
          </button>
        </div>
      )}

      {/* Mobile navigation drawer (no visible Admin link) */}
      {mobileOpen && (
        <div className="lg:hidden animate-drop border-t border-teal-900/12 bg-white/95 backdrop-blur-lg px-4 py-4 space-y-1.5 shadow-xl shadow-teal-950/10">
          {primaryLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                route === link.id ? 'bg-[#EBF4F2] text-[#0F6A6E] font-semibold' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => go('contact')}
            className="block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {t.nav.contact}
          </button>
          <div className="pt-3 border-t border-teal-900/10 flex items-center gap-2">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => go('profile')}
                  className="btn-aurora flex-1 px-4 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
                >
                  {t.nav.profile}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogout();
                  }}
                  className="btn-press px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => go('login')}
                  className="btn-press flex-1 px-4 py-2.5 text-sm font-semibold text-[#0F6A6E] bg-[#EBF4F2] rounded-xl cursor-pointer"
                >
                  {t.nav.login}
                </button>
                <button
                  type="button"
                  onClick={() => go('register')}
                  className="btn-aurora flex-1 px-4 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
                >
                  {t.nav.register}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function AppFooter({
  lang,
  onNavigate,
}: {
  lang: Lang;
  onNavigate: (r: PageRoute) => void;
}) {
  const t = UI_TEXT[lang];
  const lastFooterTapRef = useRef<number>(0);

  const handleFooterLogoTap = () => {
    const now = Date.now();
    if (now - lastFooterTapRef.current < 380) {
      lastFooterTapRef.current = 0;
      onNavigate('admin');
      return;
    }
    lastFooterTapRef.current = now;
  };

  return (
    <footer className="bg-midnight-aurora text-slate-300 mt-auto relative overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-14 relative">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-white/10">
          <div>
            <button
              type="button"
              onClick={handleFooterLogoTap}
              onDoubleClick={() => onNavigate('admin')}
              className="mb-3 cursor-pointer focus:outline-none"
              aria-label="Easy English"
            >
              <FluentUpLogo compact light />
            </button>
            <p className="text-sm text-slate-300 max-w-xs leading-relaxed">
              {t.brandSlogan} — {t.footer.tagline}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t.nav.courses}</h3>
            <div className="flex flex-col items-start gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                A1 – C1 {t.nav.courses}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('flashcards')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.flashcards}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.ai}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('certificates')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.certificates}
              </button>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Easy English</h3>
            <div className="flex flex-col items-start gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.about}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-[#64CBBF] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.contact}
              </button>
            </div>
          </div>
        </div>
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>{t.footer.rights}</span>
          <span>KG · RU · EN</span>
        </div>
      </div>
    </footer>
  );
}
