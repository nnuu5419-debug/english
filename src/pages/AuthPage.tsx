import { useState, type FormEvent } from 'react';
import { Lock, Mail, User } from 'lucide-react';
import type { Lang, PageRoute, PublicUser } from '../types';
import { UI_TEXT } from '../i18n';
import { api } from '../api';
import { signInWithGooglePopup } from '../lib/firebase';
import { FluentUpLogo } from '../components/Brand';

interface AuthPageProps {
  mode: 'login' | 'register';
  lang: Lang;
  onSuccess: (token: string, user: PublicUser) => void;
  onNavigate: (r: PageRoute) => void;
}

export function AuthPage({ mode, lang, onSuccess, onNavigate }: AuthPageProps) {
  const t = UI_TEXT[lang];
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const isRegister = mode === 'register';

  const googleBtnLabel =
    lang === 'kg'
      ? 'Google аркылуу кирүү'
      : lang === 'ru'
      ? 'Войти через Google'
      : 'Continue with Google';

  const orLabel = lang === 'kg' ? 'же' : lang === 'ru' ? 'или' : 'or';

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleBusy(true);
    try {
      const idToken = await signInWithGooglePopup();
      const res = await api.loginWithGoogle({ idToken, preferredLang: lang });
      onSuccess(res.token, res.user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed';
      if (!message.includes('popup-closed-by-user')) {
        setError(message);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (isRegister) {
      if (password.length < 6) {
        setError(t.auth.passwordTooShort);
        return;
      }
      if (password !== confirmPassword) {
        setError(t.auth.passwordMismatch);
        return;
      }
    }
    setLoading(true);
    try {
      const res = isRegister
        ? await api.register({ fullName, email, password, preferredLang: lang })
        : await api.login({ email, password });
      onSuccess(res.token, res.user);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-aurora-hero bg-edu-grid relative overflow-hidden min-h-[calc(100vh-140px)] flex items-center py-12 lg:py-16">
      <div
        aria-hidden="true"
        className="aurora-orb-1 absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#64CBBF]/20 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="aurora-orb-2 absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#147A7E]/20 blur-3xl pointer-events-none"
      />
      <div className="relative w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white/92 backdrop-blur-lg rounded-3xl border border-teal-900/12 shadow-xl shadow-teal-950/10 p-6 sm:p-8 animate-scale-in">
          <div className="mb-6">
            <FluentUpLogo compact />
            <h1 className="font-display font-bold text-2xl text-[#152428] mt-5">
              {isRegister ? t.auth.registerTitle : t.auth.loginTitle}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isRegister ? t.auth.registerSubtitle : t.auth.loginSubtitle}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleBusy || loading}
            className="w-full py-3 px-4 mb-5 inline-flex items-center justify-center gap-3 text-sm font-semibold text-[#152428] bg-white hover:bg-[#F3F6F4] disabled:opacity-60 border border-teal-700/22 rounded-xl shadow-xs cursor-pointer btn-press"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{googleBusy ? '...' : googleBtnLabel}</span>
          </button>

          <div className="relative flex items-center justify-center mb-5">
            <div className="w-full border-t border-slate-200" />
            <span className="bg-white px-3 text-xs text-slate-400 uppercase absolute">
              {orLabel}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-sm font-medium text-[#152428] mb-1.5">
                  {t.auth.fullName}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    placeholder="Айбек Токтосунов"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#152428] mb-1.5">
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                  placeholder="name@gmail.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#152428] mb-1.5">
                {t.auth.password}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={isRegister ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-sm font-medium text-[#152428] mb-1.5">
                  {t.auth.confirmPassword}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleBusy}
              className="btn-aurora w-full py-3 px-4 text-sm font-semibold text-white disabled:opacity-60 rounded-xl cursor-pointer"
            >
              {loading ? '...' : isRegister ? t.auth.registerBtn : t.auth.loginBtn}
            </button>
          </form>

          <p className="mt-4 text-xs text-slate-500 text-center">{t.auth.securityNote}</p>

          <div className="mt-6 pt-5 border-t border-slate-200 text-sm text-center text-slate-600">
            {isRegister ? t.auth.hasAccount : t.auth.noAccount}{' '}
            <button
              type="button"
              onClick={() => onNavigate(isRegister ? 'login' : 'register')}
              className="font-semibold text-[#0F6A6E] hover:text-[#2A9D8F] transition-colors cursor-pointer"
            >
              {isRegister ? t.nav.login : t.nav.register}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
