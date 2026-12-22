import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Globe2,
  MessageSquareText,
  Mic,
  Sparkles,
} from 'lucide-react';
import type { CefrLevel, Course, Lang, Lesson, PageRoute, SiteImages } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { ResilientImage } from '../components/Brand';

const DEFAULT_HERO_IMG = '/src/assets/images/hero_fluentup_students_1797841373765.jpg';
const DEFAULT_ABOUT_IMG = '/src/assets/images/about_campus_study_1797841374281.jpg';
const DEFAULT_AI_IMG = '/src/assets/images/course_b1_intermediate_1797841373198.jpg';

const AI_SHOWCASE_COPY = {
  kg: {
    heroBtn: 'ИИ жардамчы',
    badge: '24/7 ИИ ЖАРДАМЧЫ · KG · RU · EN',
    title: 'Англис тилиндеги жеке ИИ мугалимиңиз дайыма жаныңызда',
    subtitle:
      'Татаал грамматиканы жөнөкөй кыргызча, орусча же англисче түшүндүрөт, сүйлөмдөгү каталарды оңдойт, жаңы сөздөрдү которот жана айтылышыңызды баалайт.',
    openBtn: 'ИИ жардамчыны ачуу',
    features: [
      'Грамматиканы кадам-кадам түшүндүрөт',
      'Каталарды жумшак оңдоп, мисал берет',
      'Кыргызча · Орусча · Англисче эркин сүйлөйт',
    ],
    promptsLabel: 'Азыр эле сурап көрүңүз:',
    prompts: [
      'Present Perfect качан колдонулат?',
      '«Мен бүгүн англис тилин үйрөнүп жатам» деп которуп бер',
      'I go to school yesterday — кайсы жери ката?',
    ],
    sampleQ: 'I go to school yesterday — туурабы?',
    sampleA: 'Туурасы: «I went to school yesterday.» — өткөн чакта (yesterday) «go» эмес, «went» колдонулат.',
    liveLabel: 'Онлайн · заматта жооп',
  },
  ru: {
    heroBtn: 'AI-помощник',
    badge: '24/7 AI-ПОМОЩНИК · KG · RU · EN',
    title: 'Ваш личный AI-репетитор английского всегда рядом',
    subtitle:
      'Объясняет сложную грамматику простым языком на русском, кыргызском или английском, исправляет ошибки, переводит фразы и помогает с произношением.',
    openBtn: 'Открыть AI-помощника',
    features: [
      'Пошаговое объяснение правил грамматики',
      'Мягкое исправление ошибок с примерами',
      'Работает на KG · RU · EN',
    ],
    promptsLabel: 'Попробуйте спросить прямо сейчас:',
    prompts: [
      'Когда используется Present Perfect?',
      'Переведи: «Я учу английский каждый день»',
      'I go to school yesterday — в чём ошибка?',
    ],
    sampleQ: 'I go to school yesterday — верно?',
    sampleA: 'Правильно: «I went to school yesterday.» — с yesterday используется прошедшая форма went.',
    liveLabel: 'Онлайн · мгновенный ответ',
  },
  en: {
    heroBtn: 'AI Tutor',
    badge: '24/7 AI ASSISTANT · KG · RU · EN',
    title: 'Your personal AI English tutor is always ready',
    subtitle:
      'Get clear grammar explanations in Kyrgyz, Russian, or English, gentle error corrections, instant translations, and voice pronunciation coaching.',
    openBtn: 'Open AI Tutor',
    features: [
      'Step-by-step grammar breakdowns',
      'Instant corrections with natural examples',
      'Fluent across KG · RU · EN',
    ],
    promptsLabel: 'Try asking right now:',
    prompts: [
      'When should I use Present Perfect?',
      'Explain the difference between make and do',
      'I go to school yesterday — fix my sentence',
    ],
    sampleQ: 'Is “I go to school yesterday” correct?',
    sampleA: 'Try: “I went to school yesterday.” — use past tense “went” with “yesterday”.',
    liveLabel: 'Online · instant answers',
  },
} as const;

interface LandingProps {
  lang: Lang;
  courses: Course[];
  lessons: Lesson[];
  siteImages?: SiteImages;
  isAuthenticated: boolean;
  onNavigate: (r: PageRoute) => void;
  onOpenLevel: (level: CefrLevel) => void;
  onOpenAiPrompt?: (prompt: string) => void;
}

export function LandingPage({
  lang,
  courses,
  lessons,
  siteImages,
  isAuthenticated,
  onNavigate,
  onOpenLevel,
  onOpenAiPrompt,
}: LandingProps) {
  const t = UI_TEXT[lang];
  const aiCopy = AI_SHOWCASE_COPY[lang];
  const benefitIcons = [CheckCircle2, Globe2, BookOpen, MessageSquareText];

  const heroImg = siteImages?.heroImageUrl || DEFAULT_HERO_IMG;
  const aboutImg = siteImages?.aboutImageUrl || DEFAULT_ABOUT_IMG;
  const aiImg = siteImages?.aiImageUrl || DEFAULT_AI_IMG;

  return (
    <div>
      {/* Hero Split with drifting aurora orbs & subtle architectural grid */}
      <section className="relative overflow-hidden bg-aurora-hero border-b border-teal-900/10">
        <div className="bg-edu-grid absolute inset-0 opacity-65 pointer-events-none" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="aurora-orb-1 absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#64CBBF]/30 via-[#1E7580]/20 to-transparent blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="aurora-orb-2 absolute -bottom-28 -left-24 w-[380px] h-[380px] rounded-full bg-gradient-to-tr from-[#147A7E]/25 via-[#2A9D8F]/15 to-transparent blur-3xl pointer-events-none"
        />

        <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="animate-fade-up stagger-1 text-sm font-semibold text-[#0F6A6E] mb-3 tracking-wide">
                {t.hero.eyebrow}
              </p>
              <h1 className="animate-fade-up stagger-2 font-display font-extrabold text-[#152428] text-3xl sm:text-5xl leading-[1.08] tracking-tight mb-5">
                {t.hero.title}
              </h1>
              <p className="animate-fade-up stagger-3 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                {t.hero.subtitle}
              </p>
              <div className="animate-fade-up stagger-4 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'register')}
                  className="btn-aurora group inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white rounded-xl cursor-pointer whitespace-nowrap"
                >
                  {t.hero.startBtn}
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai')}
                  className="btn-press inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] border border-teal-700/20 rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  {aiCopy.heroBtn}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="btn-press inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#152428] bg-white/90 hover:bg-[#EBF4F2] border border-teal-700/18 rounded-xl shadow-xs cursor-pointer whitespace-nowrap"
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
                className="hidden sm:block absolute -bottom-3.5 -right-3.5 w-full h-full rounded-3xl bg-gradient-to-br from-[#147A7E]/20 via-[#1E7580]/15 to-[#2A9D8F]/25 pointer-events-none"
              />
              <div className="animate-scale-in stagger-2 animate-float-slow relative h-full min-h-[280px] sm:min-h-[400px] rounded-3xl overflow-hidden shadow-[0_28px_56px_-22px_rgba(17,48,54,0.3)] ring-1 ring-white/90 bg-[#EBF4F2]">
                <ResilientImage
                  src={heroImg}
                  alt="Easy English students learning English together"
                  fallbackTitle="Easy English"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.04]"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column metric strip below split */}
          <div className="animate-fade-up stagger-4 mt-14 lg:mt-18 pt-8 border-t border-teal-700/16 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {t.hero.metrics.map((m, idx) => (
              <div key={idx} className="group">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#152428] tabular-nums transition-all duration-200 group-hover:text-gradient-brand">
                  {m.value}
                </div>
                <div className="text-sm text-slate-600 mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Prominent AI Assistant Showcase Section (Right below Hero!) */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-20">
        <div className="relative overflow-hidden rounded-3xl bg-white border border-teal-700/18 shadow-sm p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Clear explanation, starter prompts, and primary CTA */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EBF4F2] border border-teal-700/18 text-xs font-mono font-semibold text-[#0F6A6E]">
                <Sparkles className="w-3.5 h-3.5 text-[#D97736]" />
                {aiCopy.badge}
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#152428] tracking-tight leading-tight">
                {aiCopy.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {aiCopy.subtitle}
              </p>

              <ul className="space-y-2.5 pt-1">
                {aiCopy.features.map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5 text-sm font-medium text-[#152428]">
                    <CheckCircle2 className="w-4 h-4 text-[#2A9D8F] shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 space-y-2.5">
                <div className="text-xs font-semibold text-slate-500">{aiCopy.promptsLabel}</div>
                <div className="flex flex-wrap gap-2">
                  {aiCopy.prompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        if (onOpenAiPrompt) {
                          onOpenAiPrompt(prompt);
                        } else {
                          onNavigate('ai');
                        }
                      }}
                      className="btn-press px-3 py-1.5 text-xs font-medium text-[#0F6A6E] bg-[#F5F7F4] hover:bg-[#EBF4F2] border border-teal-700/18 rounded-xl cursor-pointer text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('ai')}
                  className="btn-aurora inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  {aiCopy.openBtn}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500">
                  <Mic className="w-3.5 h-3.5 text-[#D97736]" />
                  {aiCopy.liveLabel}
                </span>
              </div>
            </div>

            {/* Right: Customizable AI image + live chat preview */}
            <div className="lg:col-span-6 space-y-4">
              <div className="aspect-video rounded-2xl overflow-hidden bg-[#EBF4F2] border border-teal-900/12 shadow-xs">
                <ResilientImage
                  src={aiImg}
                  alt="Easy English AI Assistant"
                  fallbackTitle="AI Tutor"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="rounded-2xl bg-[#F5F7F4] border border-teal-900/12 p-4 space-y-3">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[#0F6A6E] text-white px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xs">
                    {aiCopy.sampleQ}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0F6A6E] to-[#2A9D8F] text-white flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-white border border-teal-900/12 px-4 py-2.5 text-xs sm:text-sm text-[#152428] leading-relaxed shadow-xs">
                    {aiCopy.sampleA}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Courses / Levels Section */}
      <section id="courses-preview" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#152428] tracking-tight">
              {t.landing.levelsTitle}
            </h2>
            <p className="text-slate-600 mt-2 max-w-2xl">{t.landing.levelsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="group text-sm font-semibold text-[#0F6A6E] hover:text-[#1E7580] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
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
                className={`animate-fade-up ${staggerClass} group card-lift bg-white rounded-3xl border border-teal-900/11 shadow-xs overflow-hidden flex flex-col cursor-pointer`}
              >
                <div className="aspect-video overflow-hidden bg-[#EBF4F2] relative">
                  <ResilientImage
                    src={course.imageUrl}
                    alt={tLoc(course.title, lang)}
                    fallbackTitle={course.level}
                    className="w-full h-full object-cover transition-transform duration-600 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#152428]/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <div className="text-xs font-mono text-[#0F6A6E] font-semibold mb-2 tabular-nums">
                    {course.level} · {count} {t.landing.lessonsUnit} · {course.estimatedHours} {t.landing.hoursUnit}
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#152428] mb-2 group-hover:text-[#0F6A6E] transition-colors">
                    {tLoc(course.title, lang)}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                    {tLoc(course.description, lang)}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6A6E] group-hover:text-[#2A9D8F] transition-colors mt-auto">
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
      <section className="relative bg-ice-mesh border-y border-teal-900/10 overflow-hidden">
        <div className="bg-edu-grid absolute inset-0 opacity-50 pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#152428] tracking-tight">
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
                  className={`group card-lift glass-panel rounded-3xl p-6 border border-teal-900/12 shadow-xs animate-fade-up stagger-${Math.min(i + 1, 5)}`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EBF4F2] to-[#D5E6E3] text-[#0F6A6E] flex items-center justify-center mb-4 transition-all duration-300 group-hover:from-[#0F6A6E] group-hover:to-[#2A9D8F] group-hover:text-white group-hover:scale-105 group-hover:rotate-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-[#152428] mb-2">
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
            <div className="group h-full min-h-[260px] rounded-3xl overflow-hidden shadow-[0_22px_44px_-20px_rgba(17,48,54,0.28)] bg-[#EBF4F2] ring-1 ring-teal-100">
              <ResilientImage
                src={aboutImg}
                alt="Easy English modern study environment"
                fallbackTitle="Easy English"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
            </div>
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#152428] tracking-tight mb-4">
              {t.landing.aboutTitle}
            </h2>
            <p className="text-slate-600 leading-relaxed mb-7">{t.landing.aboutBody}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="btn-press px-5 py-2.5 text-sm font-semibold text-[#152428] bg-white hover:bg-[#EBF4F2] border border-teal-700/18 rounded-xl cursor-pointer shadow-xs"
              >
                {t.nav.about}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="btn-press px-5 py-2.5 text-sm font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] border border-teal-700/18 rounded-xl cursor-pointer"
              >
                {t.hero.viewCoursesBtn}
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
            className="aurora-orb-1 absolute -right-20 -top-20 w-72 h-72 rounded-full bg-[#2A9D8F]/25 blur-3xl pointer-events-none"
          />
          <div className="max-w-xl relative">
            <div className="inline-flex items-center gap-2 text-[#64CBBF] text-sm font-medium mb-3">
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
            className="btn-press group relative inline-flex items-center gap-2 px-7 py-3.5 text-sm font-semibold text-[#152428] bg-white hover:bg-[#EBF4F2] rounded-xl shadow-md cursor-pointer shrink-0 whitespace-nowrap"
          >
            {t.landing.ctaBtn}
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </section>
    </div>
  );
}
