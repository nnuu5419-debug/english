import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { Certificate, Lang, Lesson, ProgressSnapshot, PublicUser, TestResult } from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { api } from '../api';

function getSafeEmbedUrl(raw: string): { kind: 'iframe' | 'video' | 'none'; src: string } {
  const urlStr = raw.trim();
  if (!urlStr) return { kind: 'none', src: '' };
  if (/^\/api\/uploads\/[a-f0-9-]{36}\.(mp4|webm|ogg|mov)$/i.test(urlStr)) {
    return { kind: 'video', src: urlStr };
  }
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { kind: 'none', src: '' };
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const vid = u.searchParams.get('v');
      if (vid && /^[a-zA-Z0-9_-]{6,15}$/.test(vid)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${vid}` };
      }
      if (u.pathname.startsWith('/embed/')) {
        return { kind: 'iframe', src: u.toString() };
      }
    }
    if (host === 'youtu.be') {
      const vid = u.pathname.replace('/', '');
      if (/^[a-zA-Z0-9_-]{6,15}$/.test(vid)) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${vid}` };
      }
    }
    if (host === 'vimeo.com') {
      const vid = u.pathname.replace('/', '');
      if (/^\d+$/.test(vid)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${vid}` };
      }
    }
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(u.pathname)) {
      return { kind: 'video', src: u.toString() };
    }
    return { kind: 'none', src: '' };
  } catch {
    return { kind: 'none', src: '' };
  }
}

interface LessonPageProps {
  lesson: Lesson;
  nextLesson: Lesson | null;
  lang: Lang;
  user: PublicUser | null;
  progress: ProgressSnapshot | null;
  onBack: () => void;
  onOpenLesson: (lesson: Lesson) => void;
  onProgressUpdate: (p: ProgressSnapshot) => void;
  onRequireLogin: () => void;
}

export function LessonPage({
  lesson,
  nextLesson,
  lang,
  user,
  progress,
  onBack,
  onOpenLesson,
  onProgressUpdate,
  onRequireLogin,
}: LessonPageProps) {
  const t = UI_TEXT[lang];
  const [tab, setTab] = useState<'video' | 'theory' | 'practice' | 'quiz'>('video');

  // Interactive slide player state (used when no external video URL is attached)
  const playerRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  // Practice state
  const [practiceInputs, setPracticeInputs] = useState<Record<string, string>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<Record<string, 'ok' | 'bad'>>({});
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [wordOrders, setWordOrders] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<TestResult | null>(null);
  const [earnedCert, setEarnedCert] = useState<Certificate | null>(null);
  const [quizError, setQuizError] = useState('');

  // Reset states when lesson changes
  useEffect(() => {
    setTab('video');
    setPlaying(false);
    setSlideIdx(0);
    setPracticeInputs({});
    setPracticeFeedback({});
    setShowHints({});
    setAnswers({});
    setWordOrders({});
    setQuizResult(null);
    setEarnedCert(null);
    setQuizError('');
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, [lesson.id]);

  const slides = useMemo(
    () => [
      {
        label: '01',
        heading: tLoc(lesson.title, lang),
        body: tLoc(lesson.summary, lang),
        accent: `${lesson.level} · ${lesson.durationMinutes} min`,
      },
      {
        label: '02',
        heading: t.lesson.grammarTitle,
        body: `${tLoc(lesson.grammarTitle, lang)} — ${tLoc(lesson.grammarRule, lang)}`,
        accent: 'Grammar Focus',
      },
      {
        label: '03',
        heading: t.lesson.vocabTitle,
        body: lesson.vocabulary.map((v) => `${v.word} (${tLoc(v.translation, lang)})`).join('  ·  '),
        accent: `${lesson.vocabulary.length} words`,
      },
      {
        label: '04',
        heading: t.lesson.examplesTitle,
        body: lesson.examples.map((e) => e.en).join('  /  '),
        accent: 'Speaking Practice',
      },
    ],
    [lesson, lang, t]
  );

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => {
        if (prev + 1 >= slides.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [playing, slides.length]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  const videoSource = getSafeEmbedUrl(lesson.videoUrl);
  const isWatched = Boolean(progress?.watchedVideoLessonIds.includes(lesson.id));

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = 0.92;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const handleToggleFullscreen = () => {
    const el = playerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      el.requestFullscreen?.().catch(() => undefined);
    }
  };

  const handleMarkWatched = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    try {
      const res = await api.markVideoWatched(lesson.id);
      onProgressUpdate(res.progress);
    } catch {
      // handled silently
    }
  };

  const handleWordClick = (qId: string, word: string, idxKey: string) => {
    const current = wordOrders[qId] || [];
    if (current.includes(idxKey)) return;
    const next = [...current, idxKey];
    setWordOrders({ ...wordOrders, [qId]: next });
    const built = next.map((k) => k.split('::')[0]).join(' ');
    setAnswers({ ...answers, [qId]: built });
  };

  const handleResetWords = (qId: string) => {
    setWordOrders({ ...wordOrders, [qId]: [] });
    setAnswers({ ...answers, [qId]: '' });
  };

  const handleSubmitQuiz = async () => {
    if (!user) {
      onRequireLogin();
      return;
    }
    setQuizError('');
    setSubmitting(true);
    try {
      const res = await api.submitQuiz(lesson.id, answers);
      setQuizResult(res.result);
      setEarnedCert(res.issuedCertificate);
      onProgressUpdate(res.progress);
    } catch (err: unknown) {
      setQuizError(err instanceof Error ? err.message : 'Quiz submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 animate-fade-up">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0B1224] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.lesson.backToCourses}
      </button>

      <header className="mb-8">
        <div className="text-xs font-mono text-[#4338CA] font-semibold mb-2 tabular-nums">
          {lesson.level} · {lesson.durationMinutes} min · {t.lesson.quizSubtitle}: {lesson.passScore}%
        </div>
        <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#0B1224] tracking-tight">
          {tLoc(lesson.title, lang)}
        </h1>
        <p className="text-slate-600 mt-2 max-w-2xl">{tLoc(lesson.summary, lang)}</p>
      </header>

      {/* Section tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[#EEF2FF]/90 p-1.5 rounded-xl w-fit mb-8 border border-indigo-100">
        {(
          [
            ['video', t.lesson.videoTab],
            ['theory', t.lesson.theoryTab],
            ['practice', t.lesson.practiceTab],
            ['quiz', t.lesson.quizTab],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 cursor-pointer whitespace-nowrap btn-press ${
              tab === id
                ? 'bg-white text-[#4338CA] shadow-sm ring-1 ring-indigo-100'
                : 'text-slate-600 hover:text-[#0B1224] hover:bg-white/60'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* VIDEO TAB */}
      {tab === 'video' && (
        <div key="video" className="space-y-6 animate-fade-up">
          <div
            ref={playerRef}
            className="bg-[#060B18] rounded-3xl overflow-hidden shadow-xl shadow-indigo-950/20 border border-indigo-950/60"
          >
            {videoSource.kind === 'iframe' ? (
              <div className="aspect-video">
                <iframe
                  src={videoSource.src}
                  title={tLoc(lesson.title, lang)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : videoSource.kind === 'video' ? (
              <video
                src={videoSource.src}
                poster={lesson.thumbnailUrl || undefined}
                controls
                playsInline
                className="w-full aspect-video bg-black"
              />
            ) : (
              <div>
                <div className="aspect-video p-6 sm:p-12 flex flex-col justify-between bg-midnight-aurora text-white">
                  <div className="flex items-center justify-between text-xs font-mono text-[#22D3EE]">
                    <span>
                      FLUENTUP · {slides[slideIdx].label} / 0{slides.length}
                    </span>
                    <span>{slides[slideIdx].accent}</span>
                  </div>
                  <div key={slideIdx} className="my-auto py-4 max-w-2xl animate-fade-up">
                    <h2 className="font-display font-bold text-xl sm:text-3xl mb-3">
                      {slides[slideIdx].heading}
                    </h2>
                    <p className="text-slate-200 text-sm sm:text-lg leading-relaxed">
                      {slides[slideIdx].body}
                    </p>
                  </div>
                  <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#4F46E5] via-[#2563EB] to-[#22D3EE] rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${((slideIdx + 1) / slides.length) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="px-4 sm:px-6 py-3 bg-[#0B1224] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (slideIdx + 1 >= slides.length && !playing) setSlideIdx(0);
                        setPlaying((p) => !p);
                      }}
                      className="btn-aurora inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold cursor-pointer"
                    >
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {playing ? t.lesson.pause : t.lesson.play}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSlideIdx(0);
                        setPlaying(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t.lesson.replay}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (speaking) {
                          window.speechSynthesis?.cancel();
                          setSpeaking(false);
                        } else {
                          speakText(
                            `${lesson.title.en}. ${lesson.explanation.en} Example: ${lesson.examples
                              .map((e) => e.en)
                              .join('. ')}`
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                    >
                      {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {speaking ? t.lesson.stopAudio : t.lesson.narrateLesson}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    {t.lesson.fullscreen}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80">
            <p className="text-xs text-slate-600 max-w-xl leading-relaxed">{t.lesson.videoHint}</p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleMarkWatched}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer btn-press ${
                  isWatched
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-[#EEF2FF] text-[#4338CA] hover:bg-indigo-100'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isWatched ? t.lesson.watched : t.lesson.markWatched}
              </button>
              <button
                type="button"
                onClick={() => setTab('theory')}
                className="btn-aurora inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-white cursor-pointer"
              >
                {t.lesson.theoryTab}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* THEORY & VOCABULARY TAB */}
      {tab === 'theory' && (
        <div key="theory" className="space-y-6 animate-fade-up">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
            <h2 className="font-display font-bold text-xl text-[#0B1224] mb-3">
              {tLoc(lesson.title, lang)}
            </h2>
            <p className="text-slate-700 leading-relaxed">{tLoc(lesson.explanation, lang)}</p>
          </div>

          <div className="bg-ice-mesh rounded-2xl border border-indigo-200/70 p-6 sm:p-8">
            <div className="text-xs font-mono text-[#4338CA] font-semibold mb-1">
              {t.lesson.grammarTitle}
            </div>
            <h3 className="font-display font-bold text-lg text-[#0B1224] mb-2">
              {tLoc(lesson.grammarTitle, lang)}
            </h3>
            <p className="text-slate-700 leading-relaxed">{tLoc(lesson.grammarRule, lang)}</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="font-display font-bold text-lg text-[#0B1224]">
                {t.lesson.vocabTitle}
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {lesson.vocabulary.map((item, idx) => (
                <div
                  key={idx}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#0B1224]">{item.word}</span>
                      {item.pronunciation && (
                        <span className="text-xs font-mono text-slate-500">
                          {item.pronunciation}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => speakText(item.word)}
                        className="p-1 text-[#4338CA] hover:bg-[#EEF2FF] rounded cursor-pointer"
                        aria-label={`Pronounce ${item.word}`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 italic">{item.example}</p>
                  </div>
                  <div className="text-sm font-medium text-[#4338CA]">
                    {tLoc(item.translation, lang)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
            <h3 className="font-display font-bold text-lg text-[#0B1224] mb-4">
              {t.lesson.examplesTitle}
            </h3>
            <div className="space-y-4">
              {lesson.examples.map((ex, i) => (
                <div
                  key={i}
                  className="pb-4 border-b border-slate-100 last:border-0 last:pb-0 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="font-medium text-[#0B1224]">{ex.en}</p>
                    <p className="text-sm text-slate-600 mt-0.5">{tLoc(ex.translation, lang)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(ex.en)}
                    className="p-2 text-[#4338CA] hover:bg-[#EEF2FF] rounded-lg shrink-0 cursor-pointer"
                    aria-label="Listen example"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTab('practice')}
              className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
            >
              {t.lesson.practiceTab}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* PRACTICE TAB */}
      {tab === 'practice' && (
        <div key="practice" className="space-y-5 animate-fade-up">
          {lesson.practiceTasks.map((task, idx) => {
            const val = practiceInputs[task.id] || '';
            const fb = practiceFeedback[task.id];
            return (
              <div
                key={task.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4"
              >
                <div className="text-xs font-mono text-slate-500">
                  {t.lesson.practiceTitle} · {idx + 1}
                </div>
                <p className="font-medium text-[#0B1224]">{tLoc(task.prompt, lang)}</p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => setPracticeInputs({ ...practiceInputs, [task.id]: e.target.value })}
                    placeholder={t.lesson.fillPlaceholder}
                    className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const norm = (s: string) => s.toLowerCase().replace(/[.!?,]/g, '').trim();
                      setPracticeFeedback({
                        ...practiceFeedback,
                        [task.id]: norm(val) === norm(task.answer) ? 'ok' : 'bad',
                      });
                    }}
                    className="btn-aurora px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
                  >
                    {t.lesson.checkAnswer}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHints({ ...showHints, [task.id]: !showHints[task.id] })}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    {t.lesson.showHint}
                  </button>
                </div>
                {showHints[task.id] && (
                  <p className="text-xs text-[#4338CA]">{tLoc(task.hint, lang)}</p>
                )}
                {fb === 'ok' && (
                  <p className="text-sm font-medium text-emerald-700 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {t.lesson.correct}
                  </p>
                )}
                {fb === 'bad' && (
                  <p className="text-sm font-medium text-red-700 inline-flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" />
                    {t.lesson.tryAgain}
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTab('quiz')}
              className="btn-aurora inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white rounded-xl cursor-pointer"
            >
              {t.lesson.takeQuizBtn}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* QUIZ TAB */}
      {tab === 'quiz' && (
        <div key="quiz" className="space-y-6 animate-fade-up">
          {!user && (
            <div className="p-4 rounded-xl bg-[#EEF2FF] border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-sm text-[#0B1224]">{t.lesson.loginToSave}</span>
              <button
                type="button"
                onClick={onRequireLogin}
                className="btn-aurora px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer shrink-0 btn-press"
              >
                {t.nav.login}
              </button>
            </div>
          )}

          {quizResult ? (
            <div className="space-y-6 animate-scale-in">
              {earnedCert && (
                <div className="p-5 rounded-2xl bg-midnight-aurora text-white flex items-center gap-3 shadow-lg">
                  <Award className="w-6 h-6 text-[#22D3EE] shrink-0" />
                  <span className="text-sm font-semibold">{t.lesson.certEarnedBanner}</span>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
                <h2 className="font-display font-bold text-2xl text-[#0B1224] mb-2">
                  {t.lesson.resultsTitle}
                </h2>
                <p className={`text-sm font-medium mb-6 ${quizResult.passed ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {quizResult.passed ? t.lesson.passedMsg : t.lesson.failedMsg}
                </p>

                <div className="grid grid-cols-3 gap-4 pb-6 border-b border-slate-200">
                  <div>
                    <div className="font-mono text-3xl font-bold text-emerald-700 tabular-nums">
                      {quizResult.correctCount}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">{t.lesson.correctCount}</div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-red-700 tabular-nums">
                      {quizResult.wrongCount}
                    </div>
                    <div className="text-xs text-slate-600 mt-1">{t.lesson.wrongCount}</div>
                  </div>
                  <div>
                    <div className="font-mono text-3xl font-bold text-[#4338CA] tabular-nums">
                      {quizResult.score}%
                    </div>
                    <div className="text-xs text-slate-600 mt-1">{t.lesson.totalScore}</div>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {quizResult.details.map((d, i) => (
                    <div
                      key={d.questionId}
                      className={`p-4 rounded-xl border ${
                        d.isCorrect
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-red-50/50 border-red-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-[#0B1224]">
                          {i + 1}. {tLoc(d.prompt, lang)}
                        </span>
                        {d.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-700 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-700 mt-1">
                        {t.lesson.yourAnswer}: <strong>{d.userAnswer || '—'}</strong>
                        {!d.isCorrect && (
                          <>
                            {' · '}
                            {t.lesson.correctAnswer}: <strong className="text-emerald-800">{d.correctAnswer}</strong>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 mt-1.5">
                        {t.lesson.explanation}: {tLoc(d.explanation, lang)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setQuizResult(null);
                      setAnswers({});
                      setWordOrders({});
                    }}
                    className="px-5 py-2.5 text-sm font-semibold text-[#0B1224] bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    {t.lesson.retakeQuiz}
                  </button>
                  {quizResult.passed && nextLesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(nextLesson)}
                      className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
                    >
                      {t.lesson.nextLesson}: {tLoc(nextLesson.title, lang)}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {quizError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {quizError}
                </div>
              )}

              {lesson.quiz.map((q, idx) => (
                <div
                  key={q.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs"
                >
                  <div className="text-xs font-mono text-slate-500 mb-2">
                    {idx + 1} / {lesson.quiz.length} · {t.lesson.qTypeLabels[q.type]}
                  </div>
                  <h3 className="font-display font-semibold text-base text-[#0B1224] mb-4">
                    {tLoc(q.prompt, lang)}
                  </h3>

                  {q.type === 'fill_blank' ? (
                    <input
                      type="text"
                      value={answers[q.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      placeholder={t.lesson.fillPlaceholder}
                      className="w-full max-w-md px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                    />
                  ) : q.type === 'word_order' && q.words ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500">{t.lesson.wordOrderHint}</p>
                      <div className="min-h-[48px] p-3 rounded-xl bg-[#F4F6FD] border border-dashed border-indigo-200 flex flex-wrap gap-2 items-center">
                        {(wordOrders[q.id] || []).length === 0 ? (
                          <span className="text-xs text-slate-400">...</span>
                        ) : (
                          (wordOrders[q.id] || []).map((k) => (
                            <span
                              key={k}
                              className="px-3 py-1.5 text-sm font-medium bg-gradient-to-r from-[#4338CA] to-[#2563EB] text-white rounded-lg"
                            >
                              {k.split('::')[0]}
                            </span>
                          ))
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {q.words.map((w, wi) => {
                          const key = `${w}::${wi}`;
                          const used = (wordOrders[q.id] || []).includes(key);
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={used}
                              onClick={() => handleWordClick(q.id, w, key)}
                              className={`px-3.5 py-2 text-sm font-medium rounded-lg border transition-all duration-150 btn-press ${
                                used
                                  ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-default'
                                  : 'bg-white text-[#0B1224] border-slate-300 hover:border-[#4338CA] hover:bg-[#EEF2FF] cursor-pointer'
                              }`}
                            >
                              {w}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => handleResetWords(q.id)}
                          className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#0B1224] cursor-pointer btn-press"
                        >
                          {t.lesson.resetWords}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(q.options || []).map((opt) => {
                        const selected = answers[q.id] === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers({ ...answers, [q.id]: opt })}
                            className={`p-3.5 text-left text-sm font-medium rounded-xl border transition-all duration-150 cursor-pointer btn-press ${
                              selected
                                ? 'bg-[#EEF2FF] border-[#4338CA] text-[#4338CA] shadow-xs ring-1 ring-[#4338CA]/20'
                                : 'bg-white border-slate-200 text-[#0B1224] hover:border-indigo-300 hover:bg-[#F5F7FF]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}

              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitQuiz}
                className="btn-aurora px-7 py-3.5 text-sm font-semibold text-white disabled:opacity-60 rounded-xl cursor-pointer"
              >
                {submitting ? '...' : t.lesson.submitQuiz}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
