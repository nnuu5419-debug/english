import { ArrowRight, Award, BookOpen, CheckCircle2, Globe2, MessageSquareText } from 'lucide-react';
import type { CefrLevel, Course, Lang, Lesson, PageRoute } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { ResilientImage } from '../components/Brand';

interface LandingProps {
  lang: Lang;
  courses: Course[];
  lessons: Lesson[];
  isAuthenticated: boolean;
  onNavigate: (r: PageRoute) => void;
  onOpenLevel: (level: CefrLevel) => void;
}

export function LandingPage({
  lang,
  courses,
  lessons,
  isAuthenticated,
  onNavigate,
  onOpenLevel,
}: LandingProps) {
  const t = UI_TEXT[lang];
  const benefitIcons = [CheckCircle2, Globe2, BookOpen, MessageSquareText];

  return (
    <div>
      {/* Hero Split with drifting aurora orbs & subtle architectural grid */}
      <section className="relative overflow-hidden bg-aurora-hero border-b border-indigo-100/80">
        <div className="bg-edu-grid absolute inset-0 opacity-65 pointer-events-none" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="aurora-orb-1 absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#22D3EE]/30 via-[#2563EB]/20 to-transparent blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="aurora-orb-2 absolute -bottom-28 -left-24 w-[380px] h-[380px] rounded-full bg-gradient-to-tr from-[#4F46E5]/25 via-[#06B6D4]/15 to-transparent blur-3xl pointer-events-none"
        />

        <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="animate-fade-up stagger-1 text-sm font-semibold text-[#4338CA] mb-3 tracking-wide">
                {t.hero.eyebrow}
              </p>
              <h1 className="animate-fade-up stagger-2 font-display font-extrabold text-[#0B1224] text-3xl sm:text-5xl leading-[1.08] tracking-tight mb-5">
                {t.hero.title}
              </h1>
              <p className="animate-fade-up stagger-3 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                {t.hero.subtitle}
              </p>
              <div className="animate-fade-up stagger-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
                  className="btn-aurora group inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-white rounded-xl cursor-pointer whitespace-nowrap"
                >
                  {t.hero.startBtn}
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="btn-press inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#0B1224] bg-white/90 hover:bg-[#EEF2FF] border border-indigo-200/80 rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  {t.hero.viewCoursesBtn}
                </button>
              </div>
              <p className="animate-fade-up stagger-5 mt-6 text-xs font-mono text-slate-500">
                {t.brandSlogan} · KG · RU · EN
              </p>
            </div>

            <div className="lg:col-span-6 relative">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-3.5 -right-3.5 w-full h-full rounded-3xl bg-gradient-to-br from-[#4F46E5]/20 via-[#2563EB]/15 to-[#06B6D4]/25 pointer-events-none"
              />
              <div className="animate-scale-in stagger-2 animate-float-slow relative h-full min-h-[280px] sm:min-h-[400px] rounded-3xl overflow-hidden shadow-[0_28px_56px_-22px_rgba(30,27,75,0.3)] ring-1 ring-white/90 bg-[#EEF2FF]">
                <ResilientImage
                  src="/src/assets/images/hero_fluentup_students_1797841373765.jpg"
                  alt="FLUENTUP students learning English together"
                  fallbackTitle="FLUENTUP"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column metric strip below split */}
          <div className="animate-fade-up stagger-4 mt-14 lg:mt-18 pt-8 border-t border-indigo-200/70 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {t.hero.metrics.map((m, idx) => (
              <div key={idx} className="group">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0B1224] tabular-nums transition-all duration-200 group-hover:text-gradient-brand">
                  {m.value}
                </div>
                <div className="text-sm text-slate-600 mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Courses / Levels Section */}
      <section id="courses-preview" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#0B1224] tracking-tight">
              {t.landing.levelsTitle}
            </h2>
            <p className="text-slate-600 mt-2 max-w-2xl">{t.landing.levelsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="group text-sm font-semibold text-[#4338CA] hover:text-[#2563EB] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.hero.viewCoursesBtn}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course, idx) => {
            const count = lessons.filter((l) => l.level === course.level).length;
            const staggerClass = `stagger-${Math.min(idx + 1, 5)}`;
            return (
              <article
                key={course.id}
                onClick={() => onOpenLevel(course.level)}
                className={`animate-fade-up ${staggerClass} group card-lift bg-white rounded-3xl border border-indigo-100/90 shadow-xs overflow-hidden flex flex-col cursor-pointer`}
              >
                <div className="aspect-video overflow-hidden bg-[#EEF2FF] relative">
                  <ResilientImage
                    src={course.imageUrl}
                    alt={tLoc(course.title, lang)}
                    fallbackTitle={course.level}
                    className="w-full h-full object-cover transition-transform duration-600 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B1224]/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="text-xs font-mono text-[#4338CA] font-semibold mb-2 tabular-nums">
                    {course.level} · {count} {t.landing.lessonsUnit} · {course.estimatedHours} {t.landing.hoursUnit}
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0B1224] mb-2 group-hover:text-[#4338CA] transition-colors">
                    {tLoc(course.title, lang)}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                    {tLoc(course.description, lang)}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] group-hover:text-[#0891B2] transition-colors mt-auto">
                    {t.landing.exploreLevel}
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="relative bg-ice-mesh border-y border-indigo-100/80 overflow-hidden">
        <div className="bg-edu-grid absolute inset-0 opacity-50 pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#0B1224] tracking-tight">
              {t.landing.benefitsTitle}
            </h2>
            <p className="text-slate-600 mt-2">{t.landing.benefitsSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.landing.benefits.map((b, i) => {
              const Icon = benefitIcons[i % benefitIcons.length];
              return (
                <div
                  key={i}
                  className={`group card-lift glass-panel rounded-3xl p-6 border border-indigo-100 shadow-xs animate-fade-up stagger-${Math.min(i + 1, 5)}`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EEF2FF] to-[#CFFAFE] text-[#4338CA] flex items-center justify-center mb-4 transition-all duration-300 group-hover:from-[#4338CA] group-hover:to-[#06B6D4] group-hover:text-white group-hover:scale-105 group-hover:rotate-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0B1224] mb-2">
                    {b.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Highlight */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6">
            <div className="group h-full min-h-[260px] rounded-3xl overflow-hidden shadow-[0_22px_44px_-20px_rgba(30,27,75,0.28)] bg-[#EEF2FF] ring-1 ring-indigo-100">
              <ResilientImage
                src="/src/assets/images/about_campus_study_1797841374281.jpg"
                alt="FLUENTUP modern study environment"
                fallbackTitle="FLUENTUP"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </div>
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#0B1224] tracking-tight mb-4">
              {t.landing.aboutTitle}
            </h2>
            <p className="text-slate-600 leading-relaxed mb-7">{t.landing.aboutBody}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="btn-press px-5 py-2.5 text-sm font-semibold text-[#0B1224] bg-white hover:bg-indigo-50 border border-indigo-200/80 rounded-xl cursor-pointer shadow-xs"
              >
                {t.nav.about}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="btn-aurora px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
              >
                {t.nav.ai}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="bg-midnight-aurora relative overflow-hidden rounded-3xl p-8 sm:p-12 lg:p-14 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-[0_28px_56px_-22px_rgba(11,18,36,0.55)]">
          <div
            aria-hidden="true"
            className="aurora-orb-1 absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#06B6D4]/25 blur-3xl pointer-events-none"
          />
          <div className="max-w-xl relative">
            <div className="inline-flex items-center gap-2 text-[#22D3EE] text-sm font-medium mb-3">
              <Award className="w-4 h-4" />
              <span>A1 – C1 · PDF</span>
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl mb-3">
              {t.landing.ctaTitle}
            </h2>
            <p className="text-slate-300 text-sm sm:text-base">{t.landing.ctaBody}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isAuthenticated ? 'courses' : 'register')}
            className="btn-press group relative inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-[#0B1224] bg-white hover:bg-[#EEF2FF] rounded-xl shadow-md cursor-pointer shrink-0 whitespace-nowrap"
          >
            {t.landing.ctaBtn}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </section>
    </div>
  );
}
