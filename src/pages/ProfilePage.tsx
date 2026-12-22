import { useState, type FormEvent } from 'react';
import { CheckCircle2, LogOut } from 'lucide-react';
import type { Lang, PublicUser } from '../types';
import { UI_TEXT } from '../i18n';
import { api } from '../api';

interface ProfilePageProps {
  lang: Lang;
  user: PublicUser;
  onUpdateUser: (u: PublicUser) => void;
  onLangChange: (l: Lang) => void;
  onLogout: () => void;
}

export function ProfilePage({ lang, user, onUpdateUser, onLangChange, onLogout }: ProfilePageProps) {
  const t = UI_TEXT[lang];
  const [fullName, setFullName] = useState(user.fullName);
  const [bio, setBio] = useState(user.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [preferredLang, setPreferredLang] = useState<Lang>(user.preferredLang || lang);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const res = await api.updateProfile({ fullName, bio, avatarUrl, preferredLang });
      onUpdateUser(res.user);
      onLangChange(preferredLang);
      setSaved(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#152428]">{t.profile.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.profile.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-xl cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          {t.nav.logout}
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-teal-900/12 shadow-sm p-6 sm:p-8">
        <div className="flex flex-wrap gap-6 pb-6 mb-6 border-b border-teal-900/5 text-xs text-slate-600">
          <div>
            <span className="text-slate-400">{t.profile.roleLabel}: </span>
            <strong className="text-[#0F6A6E] uppercase">{user.role}</strong>
          </div>
          <div>
            <span className="text-slate-400">{t.dashboard.currentLevel}: </span>
            <strong className="text-[#152428]">{user.currentLevel}</strong>
          </div>
          <div>
            <span className="text-slate-400">{t.profile.joinedLabel}: </span>
            <strong className="text-[#152428]">
              {new Date(user.joinedAt).toLocaleDateString()}
            </strong>
          </div>
        </div>

        {saved && (
          <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 animate-pop-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>{t.profile.savedMsg}</span>
          </div>
        )}
        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#152428] mb-1.5">
              {t.auth.fullName}
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#152428] mb-1.5">
              {t.auth.email}
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#152428] mb-1.5">
              {t.profile.avatarUrl}
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#152428] mb-1.5">
              {t.profile.bio}
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#152428] mb-1.5">
              {t.profile.preferredLang}
            </label>
            <select
              value={preferredLang}
              onChange={(e) => setPreferredLang(e.target.value as Lang)}
              className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none bg-white"
            >
              <option value="kg">Кыргызча (KG)</option>
              <option value="ru">Русский (RU)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-aurora px-6 py-3 text-sm font-semibold text-white disabled:opacity-60 rounded-xl cursor-pointer"
          >
            {saving ? '...' : t.profile.saveBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
