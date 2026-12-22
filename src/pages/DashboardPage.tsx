import { useState } from 'react';
import {
  Award,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  Loader2,
  Mic,
  Plus,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react';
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
import { api } from '../api';
import { downloadCertificatePdf } from '../utils/pdfCertificate';
import { triggerCelebration } from '../utils/celebration';
import { ResilientImage } from '../components/Brand';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const TARGET_OPTIONS = [10, 15, 20, 30, 45, 60];

const STREAK_COPY = {
  kg: {
    title: 'Күнүмдүк окуу сериясы',
    subtitle: 'Күн сайын аз-аздан машыгып, максатыңызга жетиңиз.',
    days: 'күн',
    bestStreak: 'Эң узун серия',
    todayGoal: 'Бүгүнкү максат',
    goalReached: 'Максат аткарылды!',
    remaining: 'калды',
    min: 'мүн',
    logLabel: 'Машыгуу кошуу',
    targetLabel: 'Күндүк максат',
    last7Days: 'Акыркы 7 күн',
  },
  ru: {
    title: 'Серия ежедневных занятий',
    subtitle: 'Занимайтесь каждый день и поддерживайте стабильный ритм.',
    days: 'дн.',
    bestStreak: 'Лучшая серия',
    todayGoal: 'Цель на сегодня',
    goalReached: 'Цель выполнена!',
    remaining: 'осталось',
    min: 'мин',
    logLabel: 'Отметить практику',
    targetLabel: 'Цель в день',
    last7Days: 'Последние 7 дней',
  },
  en: {
    title: 'Daily Study Streak',
    subtitle: 'Stay consistent every day and hit your practice target.',
    days: 'days',
    bestStreak: 'Best streak',
    todayGoal: 'Today’s Goal',
    goalReached: 'Goal reached!',
    remaining: 'left',
    min: 'min',
    logLabel: 'Log practice',
    targetLabel: 'Daily target',
    last7Days: 'Last 7 days',
  },
} as const;

const DAILY_GOALS_COPY = {
  kg: {
    eyebrow: 'КҮНҮМДҮК МАКСАТТАР',
    title: 'Бүгүнкү план жана жеке максаттар',
    subtitle: 'Окуу максаттарыңызды белгилеңиз — сабактар, үн машыгуулар жана өз тапшырмаларыңыз.',
    lessonsTitle: 'Сабактар',
    pronTitle: 'AI Айтылыш',
    minutesTitle: 'Мүнөттөр',
    completedBadge: 'Аткарылды',
    customTitle: 'Өз күнүмдүк максаттарыңыз',
    customPlaceholder: 'Мисалы: 10 жаңы сөз жаттоо',
    targetCount: 'Максат',
    addBtn: 'Кошуу',
    emptyCustom: 'Азырынча жеке максат жок. Жогорудан кошуп алыңыз.',
    doneLabel: 'Баары аткарылды!',
  },
  ru: {
    eyebrow: 'ЕЖЕДНЕВНЫЕ ЦЕЛИ',
    title: 'План на сегодня и личные цели',
    subtitle: 'Настройте дневную норму уроков, проверок произношения и добавьте свои задачи.',
    lessonsTitle: 'Уроки',
    pronTitle: 'AI Произношение',
    minutesTitle: 'Минуты',
    completedBadge: 'Выполнено',
    customTitle: 'Мои ежедневные цели',
    customPlaceholder: 'Например: Выучить 10 новых слов',
    targetCount: 'Раз',
    addBtn: 'Добавить',
    emptyCustom: 'Пока нет своих целей. Добавьте первую выше.',
    doneLabel: 'Все цели выполнены!',
  },
  en: {
    eyebrow: 'DAILY GOALS',
    title: 'Today’s study plan & custom checklist',
    subtitle: 'Set daily targets for lessons, voice checks, and add your own study tasks.',
    lessonsTitle: 'Lessons',
    pronTitle: 'AI Speaking',
    minutesTitle: 'Minutes',
    completedBadge: 'Done',
    customTitle: 'My Daily Checklist',
    customPlaceholder: 'Example: Learn 10 new words',
    targetCount: 'Target',
    addBtn: 'Add goal',
    emptyCustom: 'No custom goals yet. Add your first goal for today above.',
    doneLabel: 'All goals completed!',
  },
} as const;

interface DashboardProps {
  lang: Lang;
  user: PublicUser;
  progress: ProgressSnapshot;
  lessons: Lesson[];
  onNavigate: (r: PageRoute) => void;
  onOpenLesson: (lesson: Lesson) => void;
  onProgressUpdate: (p: ProgressSnapshot) => void;
}

export function DashboardPage({
  lang,
  user,
  progress,
  lessons,
  onNavigate,
  onOpenLesson,
  onProgressUpdate,
}: DashboardProps) {
  const t = UI_TEXT[lang];
  const sc = STREAK_COPY[lang];
  const dg = DAILY_GOALS_COPY[lang];
  const [loggingMin, setLoggingMin] = useState<number | null>(null);
  const [savingTarget, setSavingTarget] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState(1);
  const [addingGoal, setAddingGoal] = useState(false);
  const [busyGoalId, setBusyGoalId] = useState<string | null>(null);

  const streak = progress.studyStreak || {
    currentStreak: 0,
    longestStreak: 0,
    dailyTargetMinutes: 20,
    todayMinutes: 0,
    dailyTargetLessons: 1,
    todayLessons: 0,
    dailyTargetPronunciations: 3,
    todayPronunciations: 0,
    dailyChecklist: [],
    weeklyDays: [],
  };

  const todayLessons = streak.todayLessons || 0;
  const targetLessons = streak.dailyTargetLessons || 1;
  const todayPron = streak.todayPronunciations || 0;
  const targetPron = streak.dailyTargetPronunciations || 3;
  const dailyChecklist = streak.dailyChecklist || [];

  const goalPct = Math.min(
    100,
    Math.round((streak.todayMinutes / Math.max(1, streak.dailyTargetMinutes)) * 100)
  );
  const goalMet = streak.todayMinutes >= streak.dailyTargetMinutes;
  const remainingMin = Math.max(0, streak.dailyTargetMinutes - streak.todayMinutes);
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (goalPct / 100) * ringCircumference;

  const coreGoalsDone =
    (goalMet ? 1 : 0) +
    (todayLessons >= targetLessons ? 1 : 0) +
    (todayPron >= targetPron ? 1 : 0);

  const handleLogPractice = async (mins: number) => {
    setLoggingMin(mins);
    try {
      const wasMet = goalMet;
      const res = await api.logPracticeMinutes(mins);
      onProgressUpdate(res.progress);
      if (
        !wasMet &&
        res.progress.studyStreak.todayMinutes >= res.progress.studyStreak.dailyTargetMinutes
      ) {
        triggerCelebration('quiz');
      }
    } catch {
      // keep current state
    } finally {
      setLoggingMin(null);
    }
  };

  const handleTargetChange = async (nextTarget: number) => {
    setSavingTarget(true);
    try {
      const res = await api.updateStudyGoal({ dailyTargetMinutes: nextTarget });
      onProgressUpdate(res.progress);
    } catch {
      // keep current state
    } finally {
      setSavingTarget(false);
    }
  };

  const handleUpdateTargetField = async (payload: {
    dailyTargetLessons?: number;
    dailyTargetPronunciations?: number;
  }) => {
    setSavingTarget(true);
    try {
      const res = await api.updateStudyGoal(payload);
      onProgressUpdate(res.progress);
    } catch {
      // keep current state
    } finally {
      setSavingTarget(false);
    }
  };

  const handleAddCustomGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newGoalTitle.trim();
    if (title.length < 2 || addingGoal) return;
    setAddingGoal(true);
    try {
      const res = await api.addCustomDailyGoal({ title, target: newGoalTarget });
      onProgressUpdate(res.progress);
      setNewGoalTitle('');
      setNewGoalTarget(1);
    } catch {
      // keep form text
    } finally {
      setAddingGoal(false);
    }
  };

  const handleUpdateCustomGoal = async (id: string, nextCurrent: number, target: number) => {
    setBusyGoalId(id);
    try {
      const res = await api.updateCustomDailyGoal(id, { current: Math.max(0, Math.min(target, nextCurrent)) });
      onProgressUpdate(res.progress);
      if (nextCurrent >= target) {
        triggerCelebration('quiz');
      }
    } catch {
      // ignore
    } finally {
      setBusyGoalId(null);
    }
  };

  const handleDeleteCustomGoal = async (id: string) => {
    setBusyGoalId(id);
    try {
      const res = await api.deleteCustomDailyGoal(id);
      onProgressUpdate(res.progress);
    } catch {
      // ignore
    } finally {
      setBusyGoalId(null);
    }
  };

  const shortDayLabel = (isoDate: string) => {
    const d = new Date(`${isoDate}T00:00:00Z`);
    const locale = lang === 'kg' ? 'ky-KG' : lang === 'ru' ? 'ru-RU' : 'en-US';
    return d.toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' }).slice(0, 2);
  };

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
      <div className="bg-aurora-hero rounded-3xl border border-teal-900/12 shadow-xs p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 animate-fade-up">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <ResilientImage
              src={user.avatarUrl}
              alt={user.fullName}
              fallbackTitle={initials}
              className="w-16 h-16 rounded-2xl object-cover shrink-0 border-2 border-white shadow-md"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#0F6A6E] via-[#1E7580] to-[#2A9D8F] text-white font-display font-bold text-xl flex items-center justify-center shrink-0 shadow-md shadow-teal-800/25">
              {initials}
            </div>
          )}
          <div>
            <p className="text-xs font-mono text-[#0F6A6E] font-semibold">
              {t.dashboard.welcome} · {user.role.toUpperCase()}
            </p>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#152428]">
              {user.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
              {t.dashboard.currentLevel}: <strong>{progress.currentLevel}</strong> ·{' '}
              {t.dashboard.overallProgress}: <strong>{progress.overallPercent}%</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('flashcards')}
            className="btn-press inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/22 rounded-xl cursor-pointer shadow-xs whitespace-nowrap"
          >
            <Layers className="w-4 h-4" />
            {t.nav.flashcards}
          </button>
          <button
            type="button"
            onClick={() => (nextLesson ? onOpenLesson(nextLesson) : onNavigate('courses'))}
            className="btn-aurora group inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl cursor-pointer whitespace-nowrap"
          >
            {t.dashboard.continueBtn}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs card-lift animate-fade-up stagger-1">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.currentLevel}</div>
          <div className="font-mono text-3xl font-bold text-gradient-brand tabular-nums">
            {progress.currentLevel}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs card-lift animate-fade-up stagger-2">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.completedLessons}</div>
          <div className="font-mono text-3xl font-bold text-[#152428] tabular-nums">
            {progress.completedLessonIds.length}
            <span className="text-base text-slate-400 font-medium"> / {lessons.length}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs card-lift animate-fade-up stagger-3">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.completedTests}</div>
          <div className="font-mono text-3xl font-bold text-[#152428] tabular-nums">
            {progress.testResults.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs card-lift animate-fade-up stagger-4">
          <div className="text-xs text-slate-500 mb-1">{t.dashboard.avgScore}</div>
          <div className="font-mono text-3xl font-bold text-[#2A9D8F] tabular-nums">
            {progress.averageScore}%
          </div>
        </div>
      </div>

      {/* Daily Study Streak & Target Practice Minutes Widget */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-teal-900/12 p-6 sm:p-7 shadow-xs animate-fade-up stagger-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Progress Ring + Today Minutes */}
          <div className="lg:col-span-4 flex items-center gap-5">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-[#D5E6E3]"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke={goalMet ? '#10B981' : 'url(#streakRingGrad)'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
                <defs>
                  <linearGradient id="streakRingGrad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0F6A6E" />
                    <stop offset="55%" stopColor="#1E7580" />
                    <stop offset="100%" stopColor="#2A9D8F" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono font-bold text-xl text-[#152428] tabular-nums leading-none">
                  {streak.todayMinutes}
                </span>
                <span className="text-[10px] font-mono text-slate-500 mt-0.5 tabular-nums">
                  / {streak.dailyTargetMinutes} {sc.min}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0F6A6E] mb-1">
                <Target className="w-3.5 h-3.5" />
                {sc.todayGoal}
              </div>
              <h2 className="font-display font-bold text-lg text-[#152428]">
                {sc.title}
              </h2>
              <p
                className={`text-xs font-semibold mt-1 inline-flex items-center gap-1 ${
                  goalMet ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {goalMet ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    {sc.goalReached}
                  </>
                ) : (
                  <>
                    {remainingMin} {sc.min} {sc.remaining}
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Streak Counter + 7-day rolling tracker */}
          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col justify-center gap-4 lg:border-x border-teal-900/12 lg:px-6">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                  streak.currentStreak > 0
                    ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white'
                    : 'bg-[#EBF4F2] text-[#0F6A6E]'
                }`}
              >
                <Flame className="w-6 h-6" />
              </div>
              <div>
                <div className="font-mono text-2xl font-extrabold text-[#152428] tabular-nums leading-tight">
                  {streak.currentStreak} <span className="text-sm font-semibold text-slate-500">{sc.days}</span>
                </div>
                <div className="text-xs text-slate-500">
                  {sc.bestStreak}: <strong className="font-mono text-[#0F6A6E] tabular-nums">{streak.longestStreak}</strong> {sc.days}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-500 mb-2">{sc.last7Days}</div>
              <div className="grid grid-cols-7 gap-1.5">
                {streak.weeklyDays.map((day) => {
                  const pct = Math.min(
                    100,
                    Math.round((day.minutes / Math.max(1, streak.dailyTargetMinutes)) * 100)
                  );
                  return (
                    <div key={day.date} className="flex flex-col items-center gap-1" title={`${day.date}: ${day.minutes} ${sc.min}`}>
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold transition-all ${
                          pct >= 100
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : day.active
                            ? 'bg-gradient-to-br from-[#0F6A6E] to-[#2A9D8F] text-white'
                            : 'bg-[#EBF4F2] text-slate-400'
                        }`}
                      >
                        {pct >= 100 ? <Check className="w-3.5 h-3.5" /> : day.minutes > 0 ? day.minutes : '·'}
                      </div>
                      <span className="text-[10px] text-slate-400 uppercase">{shortDayLabel(day.date)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Log Buttons + Daily Target Picker */}
          <div className="lg:col-span-4 space-y-3.5">
            <div>
              <div className="text-xs font-semibold text-[#152428] mb-2">{sc.logLabel}</div>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={loggingMin !== null}
                    onClick={() => handleLogPractice(m)}
                    className="btn-press inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#EBF4F2] hover:bg-[#0F6A6E] text-[#0F6A6E] hover:text-white border border-teal-700/22 cursor-pointer disabled:opacity-50"
                  >
                    {loggingMin === m ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    {m} {sc.min}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#152428]">{sc.targetLabel}</span>
                {savingTarget && <Loader2 className="w-3 h-3 animate-spin text-[#0F6A6E]" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={savingTarget}
                    onClick={() => handleTargetChange(opt)}
                    className={`btn-press px-2.5 py-1 text-xs font-mono font-semibold rounded-lg border cursor-pointer transition-all ${
                      streak.dailyTargetMinutes === opt
                        ? 'bg-[#0F6A6E] text-white border-[#0F6A6E]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-teal-600/35 hover:text-[#0F6A6E]'
                    }`}
                  >
                    {opt}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Goals Tracker & Custom Checklist */}
      <div className="rounded-3xl bg-white border border-teal-900/12 p-6 sm:p-7 shadow-xs space-y-6 animate-fade-up stagger-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0F6A6E] mb-1">
              <Target className="w-3.5 h-3.5 text-[#D97736]" />
              {dg.eyebrow}
            </div>
            <h2 className="font-display font-bold text-xl text-[#152428]">{dg.title}</h2>
            <p className="text-sm text-slate-600 mt-1">{dg.subtitle}</p>
          </div>
          <span
            className={`px-3 py-1 rounded-xl text-xs font-mono font-bold tabular-nums border ${
              coreGoalsDone === 3
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-[#EBF4F2] text-[#0F6A6E] border-teal-700/18'
            }`}
          >
            {coreGoalsDone === 3 ? dg.doneLabel : `${coreGoalsDone} / 3`}
          </span>
        </div>

        {/* 3 Core Daily Goal Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Minutes Goal */}
          <div className="rounded-2xl bg-[#F5F7F4] border border-teal-900/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#152428]">
                <Target className="w-4 h-4 text-[#0F6A6E]" />
                {dg.minutesTitle}
              </span>
              <span className={`font-mono text-sm font-bold tabular-nums ${goalMet ? 'text-emerald-700' : 'text-[#0F6A6E]'}`}>
                {streak.todayMinutes}/{streak.dailyTargetMinutes}
              </span>
            </div>
            <div className="h-2 rounded-full bg-white border border-teal-900/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  goalMet ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#0F6A6E] to-[#2A9D8F]'
                }`}
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              {goalMet ? dg.completedBadge : `${remainingMin} ${sc.min} ${sc.remaining}`}
            </div>
          </div>

          {/* Lessons Goal */}
          {(() => {
            const pct = Math.min(100, Math.round((todayLessons / Math.max(1, targetLessons)) * 100));
            const done = todayLessons >= targetLessons;
            return (
              <div className="rounded-2xl bg-[#F5F7F4] border border-teal-900/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#152428]">
                    <BookOpen className="w-4 h-4 text-[#0F6A6E]" />
                    {dg.lessonsTitle}
                  </span>
                  <span className={`font-mono text-sm font-bold tabular-nums ${done ? 'text-emerald-700' : 'text-[#0F6A6E]'}`}>
                    {todayLessons}/{targetLessons}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white border border-teal-900/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      done ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#0F6A6E] to-[#2A9D8F]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 5].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={savingTarget}
                      onClick={() => handleUpdateTargetField({ dailyTargetLessons: opt })}
                      className={`btn-press px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                        targetLessons === opt
                          ? 'bg-[#0F6A6E] text-white border-[#0F6A6E]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-[#0F6A6E]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* AI Pronunciation Checks Goal */}
          {(() => {
            const pct = Math.min(100, Math.round((todayPron / Math.max(1, targetPron)) * 100));
            const done = todayPron >= targetPron;
            return (
              <div className="rounded-2xl bg-[#F5F7F4] border border-teal-900/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#152428]">
                    <Mic className="w-4 h-4 text-[#D97736]" />
                    {dg.pronTitle}
                  </span>
                  <span className={`font-mono text-sm font-bold tabular-nums ${done ? 'text-emerald-700' : 'text-[#0F6A6E]'}`}>
                    {todayPron}/{targetPron}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white border border-teal-900/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      done ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#D97736] to-[#E49752]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {[3, 5, 10, 15].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={savingTarget}
                      onClick={() => handleUpdateTargetField({ dailyTargetPronunciations: opt })}
                      className={`btn-press px-2 py-0.5 text-[11px] font-mono font-semibold rounded-md border cursor-pointer ${
                        targetPron === opt
                          ? 'bg-[#0F6A6E] text-white border-[#0F6A6E]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-[#0F6A6E]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Custom Daily Goals Checklist */}
        <div className="pt-4 border-t border-teal-900/10 space-y-3">
          <h3 className="text-sm font-semibold text-[#152428]">{dg.customTitle}</h3>
          <form onSubmit={handleAddCustomGoal} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder={dg.customPlaceholder}
              maxLength={100}
              className="flex-1 px-4 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-[#F5F7F4] border border-teal-900/10 rounded-xl px-3 py-2 shrink-0">
                <span>{dg.targetCount}:</span>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={newGoalTarget}
                  onChange={(e) => setNewGoalTarget(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                  className="w-12 text-center font-mono font-semibold text-[#152428] bg-transparent focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={addingGoal || newGoalTitle.trim().length < 2}
                className="btn-aurora inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-50 shrink-0"
              >
                {addingGoal ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                {dg.addBtn}
              </button>
            </div>
          </form>

          {dailyChecklist.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">{dg.emptyCustom}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {dailyChecklist.map((goal) => {
                const done = goal.current >= goal.target;
                const busy = busyGoalId === goal.id;
                return (
                  <div
                    key={goal.id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border transition-all ${
                      done
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-[#F5F7F4] border-teal-900/10'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleUpdateCustomGoal(
                          goal.id,
                          done ? 0 : goal.target === 1 ? 1 : Math.min(goal.target, goal.current + 1),
                          goal.target
                        )
                      }
                      className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer disabled:opacity-60"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                          done
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'bg-white border-teal-700/25 text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                      <span
                        className={`text-sm font-medium truncate ${
                          done ? 'line-through text-slate-500' : 'text-[#152428]'
                        }`}
                      >
                        {goal.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      {goal.target > 1 && (
                        <button
                          type="button"
                          disabled={busy || done}
                          onClick={() => handleUpdateCustomGoal(goal.id, goal.current + 1, goal.target)}
                          className="btn-press px-2 py-0.5 text-[11px] font-mono font-bold rounded-md bg-white border border-teal-900/12 text-[#0F6A6E] hover:bg-[#EBF4F2] cursor-pointer disabled:opacity-50"
                        >
                          {goal.current}/{goal.target} +
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteCustomGoal(goal.id)}
                        className="p-1 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer disabled:opacity-50"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Progress Chart + Certificates snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-teal-900/12 p-6 shadow-xs animate-fade-up stagger-2">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display font-bold text-lg text-[#152428]">
              {t.dashboard.levelChartTitle}
            </h2>
            <span className="text-xs font-mono font-semibold text-[#0F6A6E] tabular-nums">
              {progress.overallPercent}%
            </span>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D5E6E3" vertical={false} />
                <XAxis dataKey="level" tick={{ fill: '#334155', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  formatter={(value) => [`${value ?? 0}%`, t.dashboard.overallProgress]}
                  contentStyle={{ borderRadius: '14px', border: '1px solid #D5E6E3', fontSize: '12px', boxShadow: '0 12px 28px -12px rgba(17, 48, 54,0.22)' }}
                />
                <Bar dataKey="percent" fill="#0F6A6E" radius={[10, 10, 0, 0]} maxBarSize={50} animationDuration={800} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-teal-900/12 p-6 shadow-xs flex flex-col animate-fade-up stagger-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg text-[#152428]">
              {t.dashboard.certificatesTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('certificates')}
              className="text-xs font-semibold text-[#0F6A6E] hover:text-[#2A9D8F] transition-colors cursor-pointer"
            >
              {t.nav.certificates}
            </button>
          </div>
          {progress.certificates.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-500">
              <Award className="w-8 h-8 text-teal-200 mb-2" />
              <p className="text-sm">{t.dashboard.noCerts}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {progress.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="p-4 rounded-2xl bg-ice-mesh border border-teal-700/16 flex items-center justify-between gap-3 card-lift"
                >
                  <div>
                    <div className="font-mono text-xs font-semibold text-[#0F6A6E]">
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
        <div className="lg:col-span-7 bg-white rounded-3xl border border-teal-900/12 overflow-hidden shadow-xs animate-fade-up stagger-3">
          <div className="px-6 py-4 border-b border-teal-900/5">
            <h2 className="font-display font-bold text-lg text-[#152428]">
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
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F3F6F4]/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#152428] truncate">
                        {lesson ? tLoc(lesson.title, lang) : res.lessonId}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {res.level} · {res.correctCount}/{res.totalQuestions} ·{' '}
                        {new Date(res.completedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#152428] tabular-nums">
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

        <div className="lg:col-span-5 bg-white rounded-3xl border border-teal-900/12 overflow-hidden shadow-xs animate-fade-up stagger-4">
          <div className="px-6 py-4 border-b border-teal-900/5">
            <h2 className="font-display font-bold text-lg text-[#152428]">
              {t.dashboard.recentActivity}
            </h2>
          </div>
          {progress.activities.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t.dashboard.noActivity}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {progress.activities.slice(0, 8).map((act) => (
                <div key={act.id} className="px-6 py-3.5 hover:bg-[#F3F6F4]/60 transition-colors">
                  <p className="text-sm text-[#152428]">{tLoc(act.message, lang)}</p>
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
