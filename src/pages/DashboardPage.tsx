import { Award, ArrowRight, CheckCircle2, Download, XCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CefrLevel, Lang, Lesson, PageRoute, ProgressSnapshot, PublicUser } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { downloadCertificatePdf } from '../utils/pdfCertificate';
import { ResilientImage } from '../components/Brand';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

interface DashboardProps {
  lang: Lang;
  user: PublicUser;
  progress: ProgressSnapshot;
  lessons: Lesson[];
  onNavigate: (r: PageRoute) => void;
  onOpenLesson: (lesson: Lesson) => void;
}

export function DashboardPage({
  lang,
  user,
  progress,
  lessons,
  onNavigate,
  onOpenLesson,
}: DashboardProps) {
  const t = UI_TEXT[lang];

  const chartData = LEVELS.map((level) => ({
    level,
    percent: progress.levelProgress[level]?.percent || 0,
    avgScore: progress.levelProgress[level]?.avgScore || 0,
  }));

  const nextLesson = lessons.find((l) => !progress.completedLessonIds.includes(l.id)) || lessons[0];

  const initials = user.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up space-y-8">
      {/* Header Banner */}
      <div className="bg-aurora-hero rounded-3xl border border-indigo-100 shadow-xs p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-up">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <ResilientImage
              src={user.avatarUrl}
              alt={user.fullName}
              fallbackTitle={initials}
              className="w-16 h-16 rounded-2xl object-cover shrink-0 border-2 border-white shadow-md"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#4338CA] via-[#2563EB] to-[#06B6D4] text-white font-display font-bold text-xl flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/25">
              {initials}
            </div>
          )}
          <div>
            <p className="text-xs font-mono text-[#4338CA] font-semibold">
              {t.dashboard.welcome} · {user.role.toUpperCase()}
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0B1224]">
              {user.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
              {t.dashboard.currentLevel}: <strong>{progress.currentLevel}</strong> ·{' '}
              {t.dashboard.overallProgress}: <strong>{progress.overallPercent}%</strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (nextLesson ? onOpenLesson(nextLesson) : onNavigate('courses'))}
          className="btn-aurora group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl cursor-pointer shrink-0 whitespace-nowrap"
        >
          {t.dashboard.continueBtn}
          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs card-lift animate-fade-up stagger-1">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.currentLevel}</div>
          <div className="font-mono text-3xl font-bold text-gradient-brand tabular-nums">
            {progress.currentLevel}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs card-lift animate-fade-up stagger-2">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.completedLessons}</div>
          <div className="font-mono text-3xl font-bold text-[#0B1224] tabular-nums">
            {progress.completedLessonIds.length}
            <span className="text-base text-slate-400 font-medium"> / {lessons.length}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs card-lift animate-fade-up stagger-3">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.completedTests}</div>
          <div className="font-mono text-3xl font-bold text-[#0B1224] tabular-nums">
            {progress.testResults.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs card-lift animate-fade-up stagger-4">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.avgScore}</div>
          <div className="font-mono text-3xl font-bold text-[#0891B2] tabular-nums">
            {progress.averageScore}%
          </div>
        </div>
      </div>

      {/* Progress Chart + Certificates snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs animate-fade-up stagger-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-lg text-[#0B1224]">
              {t.dashboard.levelChartTitle}
            </h2>
            <span className="text-xs font-mono font-semibold text-[#4338CA] tabular-nums">
              {progress.overallPercent}%
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E0E7FF" vertical={false} />
                <XAxis dataKey="level" tick={{ fill: '#334155', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}%`, t.dashboard.overallProgress]}
                  contentStyle={{ borderRadius: '14px', border: '1px solid #E0E7FF', fontSize: '12px', boxShadow: '0 12px 28px -12px rgba(30,27,75,0.22)' }}
                />
                <Bar dataKey="percent" fill="#4338CA" radius={[10, 10, 0, 0]} maxBarSize={50} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-indigo-100 p-6 shadow-xs flex flex-col animate-fade-up stagger-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg text-[#0B1224]">
              {t.dashboard.certificatesTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="text-xs font-semibold text-[#4338CA] hover:text-[#0891B2] transition-colors cursor-pointer"
            >
              {t.nav.certificates}
            </button>
          </div>
          {progress.certificates.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-500">
              <Award className="w-8 h-8 text-indigo-200 mb-2" />
              <p className="text-sm">{t.dashboard.noCerts}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {progress.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="p-4 rounded-2xl bg-ice-mesh border border-indigo-200/70 flex items-center justify-between gap-3 card-lift"
                >
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#4338CA]">
                      {cert.level} · {cert.averageScore}%
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 font-mono">
                      {cert.certificateNumber}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadCertificatePdf(cert, lang)}
                    className="btn-aurora inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white rounded-lg cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Tests + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-indigo-100 overflow-hidden shadow-xs animate-fade-up stagger-3">
          <div className="px-6 py-4 border-b border-indigo-50">
            <h2 className="font-display font-bold text-lg text-[#0B1224]">
              {t.dashboard.recentTests}
            </h2>
          </div>
          {progress.testResults.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t.dashboard.noTests}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {progress.testResults.slice(0, 6).map((res) => {
                const lesson = lessons.find((l) => l.id === res.lessonId);
                return (
                  <div
                    key={res.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F5F7FF]/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#0B1224] truncate">
                        {lesson ? tLoc(lesson.title, lang) : res.lessonId}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {res.level} · {res.correctCount}/{res.totalQuestions} ·{' '}
                        {new Date(res.completedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#0B1224] tabular-nums">
                        {res.score}%
                      </span>
                      {res.passed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          {t.dashboard.passed}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <XCircle className="w-4 h-4" />
                          {t.dashboard.retry}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-indigo-100 overflow-hidden shadow-xs animate-fade-up stagger-4">
          <div className="px-6 py-4 border-b border-indigo-50">
            <h2 className="font-display font-bold text-lg text-[#0B1224]">
              {t.dashboard.recentActivity}
            </h2>
          </div>
          {progress.activities.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t.dashboard.noActivity}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {progress.activities.slice(0, 8).map((act) => (
                <div key={act.id} className="px-6 py-3.5 hover:bg-[#F5F7FF]/60 transition-colors">
                  <p className="text-sm text-[#0B1224]">{tLoc(act.message, lang)}</p>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    {new Date(act.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
