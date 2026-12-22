import { Award, Download, Sparkles } from 'lucide-react';
import type { Certificate, Lang, PageRoute, PublicUser } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { downloadCertificatePdf } from '../utils/pdfCertificate';
import { triggerCelebration } from '../utils/celebration';

interface CertificatesPageProps {
  lang: Lang;
  user: PublicUser | null;
  certificates: Certificate[];
  onNavigate: (r: PageRoute) => void;
}

export function CertificatesPage({ lang, user, certificates, onNavigate }: CertificatesPageProps) {
  const t = UI_TEXT[lang];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#152428] tracking-tight">
          {t.certificates.title}
        </h1>
        <p className="text-slate-600 mt-2 max-w-2xl">{t.certificates.subtitle}</p>
      </div>

      {!user ? (
        <div className="bg-white rounded-3xl border border-teal-900/12 p-10 text-center max-w-lg mx-auto shadow-sm animate-scale-in">
          <Award className="w-10 h-10 text-[#0F6A6E] mx-auto mb-3" />
          <p className="text-sm text-slate-600 mb-5">{t.lesson.loginToSave}</p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="btn-aurora px-6 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
          >
            {t.nav.login}
          </button>
        </div>
      ) : certificates.length === 0 ? (
        <div className="bg-white rounded-3xl border border-teal-900/12 p-10 text-center max-w-lg mx-auto shadow-sm animate-scale-in">
          <Award className="w-10 h-10 text-teal-200 mx-auto mb-3" />
          <h2 className="font-display font-bold text-xl text-[#152428] mb-2">
            {t.certificates.emptyTitle}
          </h2>
          <p className="text-sm text-slate-600 mb-6">{t.certificates.emptyBody}</p>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="btn-aurora px-6 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
          >
            {t.hero.viewCoursesBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {certificates.map((cert, idx) => (
            <div
              key={cert.id}
              className={`bg-aurora-hero rounded-3xl border border-teal-700/18 shadow-sm p-6 sm:p-8 flex flex-col justify-between card-lift animate-fade-up stagger-${Math.min(idx + 1, 5)}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-teal-900/12">
                  <span className="font-display font-extrabold text-lg text-[#152428]">
                    Easy <span className="text-gradient-brand">English</span>
                  </span>
                  <span className="font-mono text-xs text-[#0F6A6E] font-semibold">
                    CEFR {cert.level}
                  </span>
                </div>
                <div className="py-6">
                  <h2 className="font-display font-bold text-2xl text-[#152428]">
                    {cert.userFullName}
                  </h2>
                  <p className="text-sm text-slate-600 mt-2">{tLoc(cert.courseTitle, lang)}</p>
                  <div className="grid grid-cols-2 gap-4 mt-5 text-xs text-slate-600 tabular-nums">
                    <div>
                      <div className="text-slate-400">{t.certificates.issuedDate}</div>
                      <div className="font-medium text-[#152428] mt-0.5">
                        {new Date(cert.issuedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">{t.certificates.scoreLabel}</div>
                      <div className="font-mono font-semibold text-[#0F6A6E] mt-0.5">
                        {cert.averageScore}%
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-xs font-mono text-slate-500">
                    {t.certificates.certNumber}: {cert.certificateNumber}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadCertificatePdf(cert, lang)}
                  className="btn-aurora inline-flex items-center justify-center gap-2 flex-1 py-3 text-sm font-semibold text-white rounded-xl cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {t.certificates.downloadPdf}
                </button>
                <button
                  type="button"
                  onClick={() => triggerCelebration('level')}
                  className="btn-press inline-flex items-center justify-center px-3.5 py-3 text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/22 rounded-xl cursor-pointer shrink-0 shadow-xs"
                  title={lang === 'kg' ? 'Куттуктоо' : lang === 'ru' ? 'Салют' : 'Celebrate'}
                  aria-label="Replay celebration"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
