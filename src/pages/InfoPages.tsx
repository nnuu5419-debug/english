import { useState, type FormEvent } from 'react';
import { Award, CheckCircle2, Clock, Mail, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import type { Lang } from '../types';
import { UI_TEXT } from '../i18n';
import { api } from '../api';
import { ResilientImage } from '../components/Brand';

export function AboutPage({ lang, aboutImageUrl }: { lang: Lang; aboutImageUrl?: string }) {
  const t = UI_TEXT[lang];
  const icons = [Award, ShieldCheck, Sparkles];
  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 animate-fade-up">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#152428] tracking-tight">
          {t.about.title}
        </h1>
        <p className="text-slate-600 mt-3 text-lg leading-relaxed">{t.about.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-16">
        <div className="lg:col-span-6 rounded-3xl overflow-hidden shadow-lg shadow-teal-950/10 bg-[#EBF4F2] min-h-[280px] ring-1 ring-teal-100">
          <ResilientImage
            src={aboutImageUrl || '/src/assets/images/about_campus_study_1797841374281.jpg'}
            alt="Easy English learning space"
            fallbackTitle="Easy English"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 bg-white rounded-3xl border border-teal-900/12 p-8 flex flex-col justify-center shadow-xs">
          <h2 className="font-display font-bold text-2xl text-[#152428] mb-3">
            {t.about.missionTitle}
          </h2>
          <p className="text-slate-600 leading-relaxed mb-6">{t.about.missionBody}</p>
          <p className="text-xs font-mono text-[#0F6A6E] font-semibold">
            Easy English · {t.brandSlogan}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {t.about.pillars.map((p, i) => {
          const Icon = icons[i % icons.length];
          return (
            <div
              key={i}
              className={`group card-lift bg-white rounded-3xl border border-teal-900/12 p-6 shadow-xs animate-fade-up stagger-${i + 1}`}
            >
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#EBF4F2] to-[#CFFAFE] text-[#0F6A6E] flex items-center justify-center mb-4 transition-all duration-300 group-hover:from-[#0F6A6E] group-hover:to-[#2A9D8F] group-hover:text-white">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-[#152428] mb-2">{p.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ContactPage({ lang }: { lang: Lang }) {
  const t = UI_TEXT[lang];
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.sendContact({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 animate-fade-up">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#152428] tracking-tight">
          {t.contact.title}
        </h1>
        <p className="text-slate-600 mt-2">{t.contact.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-teal-900/12 p-6 sm:p-8 shadow-xs">
          {sent && (
            <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 animate-pop-in">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{t.contact.sentOk}</span>
            </div>
          )}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#152428] mb-1.5">
                  {t.contact.name}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#152428] mb-1.5">
                  {t.contact.email}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#152428] mb-1.5">
                {t.contact.subject}
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#152428] mb-1.5">
                {t.contact.message}
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none resize-y"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-aurora px-6 py-3 text-sm font-semibold text-white disabled:opacity-60 rounded-xl cursor-pointer"
            >
              {loading ? '...' : t.contact.sendBtn}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 bg-midnight-aurora text-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between shadow-lg">
          <div>
            <h2 className="font-display font-bold text-xl mb-6">{t.contact.infoTitle}</h2>
            <div className="space-y-5 text-sm text-slate-200">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#64CBBF] mt-0.5 shrink-0" />
                <span>{t.contact.city}</span>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#64CBBF] mt-0.5 shrink-0" />
                <span>support@easyenglish.academy</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#64CBBF] mt-0.5 shrink-0" />
                <span>{t.contact.hours}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-10">{t.brandSlogan}</p>
        </div>
      </div>
    </div>
  );
}
