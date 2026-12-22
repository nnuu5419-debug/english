import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Lock, PlayCircle } from 'lucide-react';
import type { CefrLevel, Course, Lang, Lesson, ProgressSnapshot, PublicUser } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { ResilientImage } from '../components/Brand';

const LEVELS: (CefrLevel | 'ALL')[] = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'];

interface CoursesPageProps {
  lang: Lang;
  courses: Course[];
  lessons: Lesson[];
  selectedLevel: CefrLevel | 'ALL';
  onSelectLevel: (level: CefrLevel | 'ALL') => void;
  onOpenLesson: (lesson: Lesson) => void;
  user: PublicUser | null;
  progress: ProgressSnapshot | null;
  onBack?: () => void;
}

export function CoursesPage({
  lang,
  courses,
  lessons,
  selectedLevel,
  onSelectLevel,
  onOpenLesson,
  user,
  progress,
  onBack,
}: CoursesPageProps) {
  const t = UI_TEXT[lang];
  const orderedLessons = [...lessons].sort((a, b) => {
    const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
    return order.indexOf(a.level) - order.indexOf(b.level) || a.order - b.order;
  });

  const visibleCourses =
    selectedLevel === 'ALL' ? courses : courses.filter((c) => c.level === selectedLevel);

  const isLessonUnlocked = (lesson: Lesson): boolean => {
    if (!user || user.role === 'admin' || user.role === 'teacher') return true;
    const idx = orderedLessons.findIndex((l) => l.id === lesson.id);
    if (idx <= 0) return true;
    const prev = orderedLessons[idx - 1];
    return Boolean(progress?.completedLessonIds.includes(prev.id));
  };

  const backLabel =
    selectedLevel !== 'ALL'
      ? lang === 'kg'
        ? 'Бардык даражаларга артка'
        : lang === 'ru'
        ? 'Назад ко всем уровням'
        : 'Back to all levels'
      : lang === 'kg'
      ? 'Башкы бетке артка'
      : lang === 'ru'
      ? 'На главную'
      : 'Back to home';

  const shortBack = lang === 'kg' ? 'Артка' : lang === 'ru' ? 'Назад' : 'Back';

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="mb-6">
        <button
          type="button"
          onClick={() => {
            if (selectedLevel !== 'ALL') {
              onSelectLevel('ALL');
            } else if (onBack) {
              onBack();
            }
          }}
          className="btn-press inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-900/12 rounded-xl shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{backLabel}</span>
        </button>
      </div>

      <div className="mb-8">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#152428] tracking-tight">
          {t.courses.title}
        </h1>
        <p className="text-slate-600 mt-2">{t.courses.subtitle}</p>
        {!user && (
          <p className="mt-3 text-sm text-[#0F6A6E] font-medium">{t.courses.unlockAllNotice}</p>
        )}
      </div>

      {/* Level Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[#EBF4F2]/90 p-1.5 rounded-xl w-fit mb-10 border border-teal-900/12">
        {LEVELS.map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() => onSelectLevel(lvl)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap btn-press ${
              selectedLevel === lvl
                ? 'bg-white text-[#0F6A6E] shadow-sm ring-1 ring-teal-100'
                : 'text-slate-600 hover:text-[#152428] hover:bg-white/60'
            }`}
          >
            {lvl === 'ALL' ? t.courses.allLevels : lvl}
          </button>
        ))}
      </div>

      <div className="space-y-10">
        {visibleCourses.map((course, cIdx) => {
          const courseLessons = orderedLessons.filter((l) => l.level === course.level);
          const lvlProg = progress?.levelProgress[course.level];
          const staggerClass = `stagger-${Math.min(cIdx + 1, 5)}`;
          return (
            <section
              key={course.id}
              className={`group bg-white rounded-3xl border border-teal-900/11 shadow-xs overflow-hidden card-lift animate-fade-up ${staggerClass}`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-teal-900/10">
                <div className="lg:col-span-4 aspect-video lg:aspect-auto bg-[#EBF4F2] overflow-hidden">
                  <ResilientImage
                    src={course.imageUrl}
                    alt={tLoc(course.title, lang)}
                    fallbackTitle={course.level}
                    className="w-full h-full object-cover transition-transform duration-600 ease-out group-hover:scale-[1.05]"
                  />
                </div>
                <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="text-xs font-mono text-[#0F6A6E] font-semibold tabular-nums">
                        {course.level} · {courseLessons.length} {t.landing.lessonsUnit} ·{' '}
                        {course.estimatedHours} {t.landing.hoursUnit}
                      </div>
                      {selectedLevel !== 'ALL' && (
                        <button
                          type="button"
                          onClick={() => onSelectLevel('ALL')}
                          className="btn-press inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] border border-teal-700/18 rounded-lg cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{shortBack}</span>
                        </button>
                      )}
                    </div>
                    <h2 className="font-display font-bold text-2xl text-[#152428] mb-2">
                      {tLoc(course.title, lang)}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                      {tLoc(course.description, lang)}
                    </p>
                  </div>
                  {user && lvlProg && (
                    <div className="mt-6">
                      <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                        <span>
                          {lvlProg.completed} / {lvlProg.total} {t.landing.lessonsUnit}
                        </span>
                        <span className="font-semibold text-[#0F6A6E]">{lvlProg.percent}%</span>
                      </div>
                      <div className="h-2 bg-[#EBF4F2] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0F6A6E] via-[#1E7580] to-[#2A9D8F] rounded-full animate-progress-grow transition-all duration-500"
                          style={{ width: `${lvlProg.percent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {courseLessons.length === 0 ? (
                  <p className="p-6 text-sm text-slate-500">{t.courses.noLessons}</p>
                ) : (
                  courseLessons.map((lesson, idx) => {
                    const completed = Boolean(progress?.completedLessonIds.includes(lesson.id));
                    const unlocked = isLessonUnlocked(lesson);
                    return (
                      <div
                        key={lesson.id}
                        className="group/row p-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F3F6F4]/80 transition-colors duration-200"
                      >
                        <div className="flex items-start gap-4">
                          {lesson.thumbnailUrl ? (
                            <ResilientImage
                              src={lesson.thumbnailUrl}
                              alt={tLoc(lesson.title, lang)}
                              fallbackTitle={String(idx + 1).padStart(2, '0')}
                              className="w-20 h-14 rounded-xl object-cover shrink-0 border border-teal-900/12 shadow-xs"
                            />
                          ) : (
                            <span className="font-mono text-sm font-semibold text-[#2A9D8F]/80 group-hover/row:text-[#0F6A6E] transition-colors tabular-nums mt-0.5 w-6 shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          )}
                          <div>
                            <h3 className="font-display font-semibold text-base text-[#152428] group-hover/row:text-[#0F6A6E] transition-colors">
                              {tLoc(lesson.title, lang)}
                            </h3>
                            <p className="text-sm text-slate-600 mt-0.5">
                              {tLoc(lesson.summary, lang)}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-2 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {lesson.durationMinutes} min
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <PlayCircle className="w-3.5 h-3.5" />
                                {lesson.videoDuration}
                              </span>
                              <span>·</span>
                              <span>{lesson.quiz.length} Q</span>
                              {completed && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    {t.courses.completed}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onOpenLesson(lesson)}
                          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 btn-press ${
                            unlocked
                              ? completed
                                ? 'bg-[#EBF4F2] text-[#0F6A6E] hover:bg-[#D5E6E3] cursor-pointer'
                                : 'btn-aurora text-white cursor-pointer'
                              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {unlocked ? (
                            <>
                              {completed ? t.courses.reviewLesson : t.courses.openLesson}
                              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/row:translate-x-0.5" />
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              {t.courses.locked}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
