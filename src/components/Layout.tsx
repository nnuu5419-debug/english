import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Lang, PageRoute, PublicUser } from '../types';
import { UI_TEXT } from '../i18n';
import { FluentUpLogo } from './Brand';

interface HeaderProps {
  route: PageRoute;
  lang: Lang;
  user: PublicUser | null;
  onNavigate: (r: PageRoute) => void;
  onLangChange: (l: Lang) => void;
  onLogout: () => void;
}

export function AppHeader({ route, lang, user, onNavigate, onLangChange, onLogout }: HeaderProps) {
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
        { id: 'dashboard', label: t.nav.dashboard },
        { id: 'ai', label: t.nav.ai },
        { id: 'certificates', label: t.nav.certificates },
        { id: 'about', label: t.nav.about },
      ]
    : [
        { id: 'courses', label: t.nav.courses },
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
          ? 'border-indigo-200/80 shadow-[0_10px_30px_-14px_rgba(30,27,75,0.16)]'
          : 'border-indigo-100/70'
      }`}
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark (double-click / double-tap opens hidden Admin Panel) */}
        <button
          type="button"
          onClick={handleEmblemClick}
          onDoubleClick={(e) => {
            e.preventDefault();
            openHiddenAdmin();
          }}
          className="cursor-pointer transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4338CA] rounded-lg"
          aria-label="FLUENTUP"
        >
          <FluentUpLogo compact />
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {primaryLinks.map((link) => {
            const active = route === link.id || (link.id === 'courses' && route === 'lesson');
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => go(link.id)}
                className={`relative text-sm font-medium whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer group ${
                  active ? 'text-[#4338CA] font-semibold' : 'text-slate-600 hover:text-[#0B1224]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#4338CA] via-[#2563EB] to-[#06B6D4] transition-transform duration-250 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 opacity-60'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language switcher + 1 primary action */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <div
            className="flex items-center bg-[#EEF2FF]/90 border border-indigo-100 rounded-xl p-0.5"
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
                    ? 'bg-white text-[#4338CA] shadow-xs ring-1 ring-indigo-100'
                    : 'text-slate-500 hover:text-[#0B1224]'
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
            <button
              type="button"
              onClick={() => go('login')}
              className="btn-aurora px-4 py-2 text-xs font-semibold text-white rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.login}
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <div className="flex lg:hidden items-center gap-2">
          <div className="flex items-center bg-[#EEF2FF] border border-indigo-100 rounded-lg p-0.5">
            {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onLangChange(l)}
                className={`px-1.5 py-1 text-[11px] font-semibold uppercase rounded-md cursor-pointer transition-all ${
                  lang === l ? 'bg-white text-[#4338CA] shadow-xs' : 'text-slate-500'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="p-2 rounded-xl text-[#0B1224] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer (no visible Admin link) */}
      {mobileOpen && (
        <div className="lg:hidden animate-drop border-t border-indigo-100 bg-white/95 backdrop-blur-lg px-4 py-4 space-y-1.5 shadow-xl shadow-indigo-950/10">
          {primaryLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => go(link.id)}
              className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                route === link.id ? 'bg-[#EEF2FF] text-[#4338CA] font-semibold' : 'text-slate-700 hover:bg-slate-50'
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
          <div className="pt-3 border-t border-indigo-100/80 flex items-center gap-2">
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
                  className="btn-press flex-1 px-4 py-2.5 text-sm font-semibold text-[#4338CA] bg-[#EEF2FF] rounded-xl cursor-pointer"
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
              aria-label="FLUENTUP"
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
                className="hover:text-[#22D3EE] hover:translate-x-1 transition-all cursor-pointer"
              >
                A1 – C1 {t.nav.courses}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="hover:text-[#22D3EE] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.ai}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('certificates')}
                className="hover:text-[#22D3EE] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.certificates}
              </button>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">FLUENTUP</h3>
            <div className="flex flex-col items-start gap-2.5 text-sm">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-[#22D3EE] hover:translate-x-1 transition-all cursor-pointer"
              >
                {t.nav.about}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-[#22D3EE] hover:translate-x-1 transition-all cursor-pointer"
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
