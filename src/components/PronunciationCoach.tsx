import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  AlertCircle,
  MessageSquareText,
} from 'lucide-react';
import type { Lang, Lesson, ProgressSnapshot, PronunciationEvaluation, PronunciationWordFeedback } from '../types';
import { api } from '../api';
import { triggerCelebration } from '../utils/celebration';

interface PronunciationCoachProps {
  lesson: Lesson;
  lang: Lang;
  onProgressUpdate?: (p: ProgressSnapshot) => void;
}

const COPY = {
  kg: {
    eyebrow: 'AI АЙТЫЛЫШ МАШЫКТЫРГЫЧЫ',
    title: 'Үнүңүздү жаздырып, айтылышыңызды текшериңиз',
    subtitle: 'Сүйлөмдү тандаңыз, угуп көрүңүз, анан микрофонду басып окуп бериңиз. AI сизге так баа жана кеп-кеңеш берет.',
    phrasesLabel: 'Сабактан сүйлөм тандаңыз',
    customLabel: 'Же өз сүйлөмүңүздү жазыңыз',
    customPlaceholder: 'Мисалы: I am learning English every day.',
    listenNormal: 'Угуу',
    listenSlow: 'Жай угуу',
    record: 'Жаздырууну баштоо',
    stop: 'Токтотуу жана текшерүү',
    recording: 'Жазылып жатат...',
    analyzing: 'AI айтылышыңызды баалап жатат...',
    rescore: 'Кайра текшерүү',
    playMine: 'Өз жазмамды угуу',
    overall: 'Жалпы баа',
    accuracy: 'Тактык',
    fluency: 'Шыдырлык',
    completeness: 'Толуктук',
    heard: 'Угулган текст',
    wordsTitle: 'Сөзмө-сөз талдоо (угуу үчүн сөздү басыңыз)',
    tipTitle: 'Жакшыртуу боюнча кеңеш',
    excellent: 'Эң сонун!',
    good: 'Жакшы жыйынтык!',
    practice: 'Дагы бир жолу аракет кылыңыз',
    dailyBonus: '+1 күнүмдүк айтылыш жана +2 мүнөт максатка кошулду',
    micUnsupported: 'Бул браузерде үн жаздыруу колдоого алынбайт. Chrome же Safari колдонуп көрүңүз.',
    micDenied: 'Микрофонго уруксат берилген жок. Браузердин жөндөөсүнөн микрофонду иштетиңиз.',
    emptyPhrase: 'Адегенде англисче сүйлөм тандаңыз же жазыңыз.',
    tooShort: 'Жазма өтө кыска болуп калды. Сүйлөмдү такыраак окуп, кайра аракет кылыңыз.',
    statusCorrect: 'Так',
    statusMinor: 'Бир аз оңдоо керек',
    statusIssue: 'Кайра машыгыңыз',
    maxSec: 'Макс. 20 сек',
  },
  ru: {
    eyebrow: 'AI-ТРЕНЕР ПРОИЗНОШЕНИЯ',
    title: 'Запишите голос и получите оценку произношения',
    subtitle: 'Выберите фразу из урока, послушайте образец и прочитайте её в микрофон. AI оценит точность и даст советы.',
    phrasesLabel: 'Выберите фразу из урока',
    customLabel: 'Или введите свою фразу',
    customPlaceholder: 'Например: I am learning English every day.',
    listenNormal: 'Слушать',
    listenSlow: 'Медленно',
    record: 'Начать запись',
    stop: 'Стоп и проверить',
    recording: 'Идёт запись...',
    analyzing: 'AI оценивает произношение...',
    rescore: 'Оценить снова',
    playMine: 'Послушать себя',
    overall: 'Общий балл',
    accuracy: 'Точность',
    fluency: 'Беглость',
    completeness: 'Полнота',
    heard: 'Распознано',
    wordsTitle: 'Разбор по словам (нажмите, чтобы прослушать)',
    tipTitle: 'Совет для улучшения',
    excellent: 'Отлично!',
    good: 'Хороший результат!',
    practice: 'Попробуйте ещё раз',
    dailyBonus: '+1 проверка и +2 мин добавлены в ежедневные цели',
    micUnsupported: 'Запись аудио не поддерживается в этом браузере. Попробуйте Chrome или Safari.',
    micDenied: 'Нет доступа к микрофону. Разрешите микрофон в настройках браузера.',
    emptyPhrase: 'Сначала выберите или введите английскую фразу.',
    tooShort: 'Запись слишком короткая. Прочитайте фразу целиком и попробуйте снова.',
    statusCorrect: 'Чётко',
    statusMinor: 'Чуть лучше',
    statusIssue: 'Повторить',
    maxSec: 'Макс. 20 сек',
  },
  en: {
    eyebrow: 'AI PRONUNCIATION COACH',
    title: 'Record your voice for instant AI pronunciation scoring',
    subtitle: 'Pick a phrase from this lesson, listen to the model, and read it aloud. AI evaluates accuracy, fluency, and every word.',
    phrasesLabel: 'Choose a phrase from the lesson',
    customLabel: 'Or type your own English phrase',
    customPlaceholder: 'Example: I am learning English every day.',
    listenNormal: 'Listen',
    listenSlow: 'Slow',
    record: 'Start recording',
    stop: 'Stop & score',
    recording: 'Recording...',
    analyzing: 'AI is scoring your pronunciation...',
    rescore: 'Re-score',
    playMine: 'Play my recording',
    overall: 'Overall Score',
    accuracy: 'Accuracy',
    fluency: 'Fluency',
    completeness: 'Completeness',
    heard: 'Heard transcript',
    wordsTitle: 'Word-by-word breakdown (tap a word to listen)',
    tipTitle: 'Coaching tip',
    excellent: 'Excellent!',
    good: 'Good job!',
    practice: 'Keep practicing',
    dailyBonus: '+1 pronunciation check and +2 min added to your daily goals',
    micUnsupported: 'Audio recording is not supported in this browser. Try Chrome or Safari.',
    micDenied: 'Microphone permission was denied. Please enable your microphone in browser settings.',
    emptyPhrase: 'Please select or enter an English phrase first.',
    tooShort: 'Recording was too short. Please read the full phrase and try again.',
    statusCorrect: 'Clear',
    statusMinor: 'Minor tweak',
    statusIssue: 'Practice again',
    maxSec: 'Max 20s',
  },
} as const;

function pickPreferredMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio recording.'));
    reader.readAsDataURL(blob);
  });
}

export function PronunciationCoach({ lesson, lang, onProgressUpdate }: PronunciationCoachProps) {
  const c = COPY[lang];

  const presetPhrases = useMemo(() => {
    const items: string[] = [];
    for (const ex of lesson.examples || []) {
      if (ex.en?.trim() && !items.includes(ex.en.trim())) items.push(ex.en.trim());
    }
    for (const v of lesson.vocabulary || []) {
      if (v.example?.trim() && !items.includes(v.example.trim())) items.push(v.example.trim());
    }
    return items.slice(0, 6);
  }, [lesson]);

  const [targetText, setTargetText] = useState<string>(presetPhrases[0] || '');
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(null);
  const [selectedWord, setSelectedWord] = useState<PronunciationWordFeedback | null>(null);
  const [bonusLogged, setBonusLogged] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setTargetText(presetPhrases[0] || '');
    setEvaluation(null);
    setSelectedWord(null);
    setError('');
    setBonusLogged(false);
    setLastPayload(null);
    setRecordedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [lesson.id, presetPhrases]);

  const cleanupStream = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setAudioLevel(0);
  };

  useEffect(() => {
    return () => {
      cleanupStream();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      window.speechSynthesis?.cancel();
    };
  }, [recordedUrl]);

  const speakModel = (text: string, rate = 0.94) => {
    if (!text.trim() || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate;
    window.speechSynthesis.speak(utter);
  };

  const evaluateAudio = async (base64: string, mimeType: string) => {
    if (!targetText.trim()) {
      setError(c.emptyPhrase);
      return;
    }
    setAnalyzing(true);
    setError('');
    setBonusLogged(false);
    try {
      const res = await api.scorePronunciation({
        audioBase64: base64,
        mimeType,
        targetText: targetText.trim(),
        level: lesson.level,
        lang,
      });
      setEvaluation(res.evaluation);
      setSelectedWord(null);
      if (res.progress && onProgressUpdate) {
        onProgressUpdate(res.progress);
        setBonusLogged(true);
      }
      if (res.evaluation.overallScore >= 85) {
        triggerCelebration('quiz');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Pronunciation check failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const startRecording = async () => {
    setError('');
    setEvaluation(null);
    setSelectedWord(null);
    setBonusLogged(false);
    if (!targetText.trim()) {
      setError(c.emptyPhrase);
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError(c.micUnsupported);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup lightweight live audio level visualizer
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) sum += data[i];
            const avg = sum / data.length / 255;
            setAudioLevel(Math.min(1, avg * 2.8));
            rafRef.current = window.requestAnimationFrame(tick);
          };
          tick();
        } catch {
          // visualizer is optional
        }
      }

      const preferred = pickPreferredMimeType();
      const recorder = preferred
        ? new MediaRecorder(stream, { mimeType: preferred })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        cleanupStream();
        setIsRecording(false);
        const mimeType = (recorder.mimeType || preferred || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 800) {
          setError(c.tooShort);
          return;
        }
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        try {
          const base64 = await blobToBase64(blob);
          setLastPayload({ base64, mimeType });
          await evaluateAudio(base64, mimeType);
        } catch (err: unknown) {
          setError(err instanceof Error ? err.message : 'Failed to process audio.');
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setElapsedSec(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev + 1 >= 20) {
            recorderRef.current?.stop();
            return 20;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      cleanupStream();
      setIsRecording(false);
      setError(c.micDenied);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const scoreRingColor =
    !evaluation
      ? '#0F6A6E'
      : evaluation.overallScore >= 85
      ? '#2A9D8F'
      : evaluation.overallScore >= 65
      ? '#D97736'
      : '#C95F5F';
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dashOffset = evaluation ? circ - (evaluation.overallScore / 100) * circ : circ;

  const verdictLabel =
    evaluation?.verdict === 'excellent'
      ? c.excellent
      : evaluation?.verdict === 'good'
      ? c.good
      : c.practice;

  return (
    <section className="rounded-3xl bg-white border border-teal-900/12 p-6 sm:p-7 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0F6A6E] mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#D97736]" />
            {c.eyebrow}
          </div>
          <h2 className="font-display font-bold text-xl text-[#152428]">{c.title}</h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{c.subtitle}</p>
        </div>
        <span className="text-[11px] font-mono text-slate-500 bg-[#EBF4F2] border border-teal-900/12 px-2.5 py-1 rounded-lg shrink-0">
          {c.maxSec}
        </span>
      </div>

      {/* Phrase selector */}
      {presetPhrases.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600">{c.phrasesLabel}</div>
          <div className="flex flex-wrap gap-2">
            {presetPhrases.map((phrase) => {
              const active = targetText.trim() === phrase;
              return (
                <button
                  key={phrase}
                  type="button"
                  disabled={isRecording || analyzing}
                  onClick={() => {
                    setTargetText(phrase);
                    setEvaluation(null);
                    setSelectedWord(null);
                    setError('');
                  }}
                  className={`btn-press px-3 py-1.5 text-xs font-medium rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'bg-[#0F6A6E] text-white border-[#0F6A6E] shadow-xs'
                      : 'bg-[#F5F7F4] text-[#152428] border-teal-900/12 hover:border-[#0F6A6E] hover:bg-[#EBF4F2]'
                  }`}
                >
                  {phrase}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Target phrase input + model audio */}
      <div className="rounded-2xl bg-ice-mesh border border-teal-700/16 p-4 sm:p-5 space-y-3">
        <label className="block text-xs font-semibold text-slate-600">{c.customLabel}</label>
        <input
          type="text"
          value={targetText}
          disabled={isRecording || analyzing}
          onChange={(e) => {
            setTargetText(e.target.value);
            setEvaluation(null);
            setSelectedWord(null);
          }}
          placeholder={c.customPlaceholder}
          className="w-full px-4 py-2.5 text-sm sm:text-base font-medium rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => speakModel(targetText, 0.94)}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/20 rounded-xl cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {c.listenNormal}
          </button>
          <button
            type="button"
            onClick={() => speakModel(targetText, 0.65)}
            className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/20 rounded-xl cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            {c.listenSlow}
          </button>

          {!isRecording ? (
            <button
              type="button"
              disabled={analyzing}
              onClick={startRecording}
              className="btn-aurora inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
            >
              {analyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
              {analyzing ? c.analyzing : c.record}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="btn-press inline-flex items-center gap-2 px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C95F5F] hover:bg-[#B24D4D] rounded-xl cursor-pointer shadow-sm"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              {c.stop}
            </button>
          )}

          {recordedUrl && !isRecording && (
            <button
              type="button"
              onClick={() => {
                if (playbackRef.current) {
                  playbackRef.current.currentTime = 0;
                  playbackRef.current.play().catch(() => undefined);
                }
              }}
              className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {c.playMine}
            </button>
          )}

          {lastPayload && !isRecording && !analyzing && (
            <button
              type="button"
              onClick={() => evaluateAudio(lastPayload.base64, lastPayload.mimeType)}
              className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F6A6E] hover:bg-white rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {c.rescore}
            </button>
          )}
        </div>

        {recordedUrl && <audio ref={playbackRef} src={recordedUrl} className="hidden" />}

        {/* Live Recording Bar */}
        {isRecording && (
          <div className="flex items-center gap-3 pt-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#C95F5F] animate-pulse shrink-0" />
            <span className="text-xs font-mono font-semibold text-[#C95F5F] tabular-nums shrink-0">
              {c.recording} 0:{String(elapsedSec).padStart(2, '0')}
            </span>
            <div className="flex-1 h-2 bg-white/80 rounded-full overflow-hidden border border-teal-900/12">
              <div
                className="h-full bg-gradient-to-r from-[#0F6A6E] via-[#2A9D8F] to-[#E49752] rounded-full transition-all duration-100"
                style={{ width: `${Math.max(8, Math.round(audioLevel * 100))}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {analyzing && (
        <div className="p-6 rounded-2xl bg-[#F5F7F4] border border-teal-900/12 flex items-center justify-center gap-3 text-sm font-medium text-[#0F6A6E]">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{c.analyzing}</span>
        </div>
      )}

      {evaluation && !analyzing && (
        <div className="space-y-5 animate-scale-in">
          {bonusLogged && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {c.dailyBonus}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-2xl bg-[#F5F7F4] border border-teal-900/12 p-5">
            {/* Circular overall gauge */}
            <div className="md:col-span-4 flex items-center gap-4">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-[#D5E6E3]"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={r}
                    fill="none"
                    stroke={scoreRingColor}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono font-extrabold text-2xl text-[#152428] tabular-nums leading-none">
                    {evaluation.overallScore}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500 mt-0.5">/ 100</span>
                </div>
              </div>
              <div>
                <div className="text-xs font-mono text-slate-500">{c.overall}</div>
                <div className="font-display font-bold text-lg text-[#152428] mt-0.5">
                  {verdictLabel}
                </div>
              </div>
            </div>

            {/* Sub-scores */}
            <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: c.accuracy, value: evaluation.accuracyScore },
                { label: c.fluency, value: evaluation.fluencyScore },
                { label: c.completeness, value: evaluation.completenessScore },
              ].map((m) => (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600">{m.label}</span>
                    <span className="font-mono text-[#0F6A6E] tabular-nums">{m.value}%</span>
                  </div>
                  <div className="h-2 bg-white rounded-full overflow-hidden border border-teal-900/10">
                    <div
                      className="h-full bg-gradient-to-r from-[#0F6A6E] to-[#2A9D8F] rounded-full transition-all duration-500"
                      style={{ width: `${m.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary & transcript */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-[#152428]">{evaluation.summaryFeedback}</p>
            {evaluation.transcript && (
              <div className="text-xs text-slate-600 inline-flex items-start gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2">
                <MessageSquareText className="w-3.5 h-3.5 text-[#0F6A6E] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-700">{c.heard}:</strong> “{evaluation.transcript}”
                </span>
              </div>
            )}
          </div>

          {/* Word-by-word chips */}
          {evaluation.words.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-600">{c.wordsTitle}</div>
              <div className="flex flex-wrap gap-2">
                {evaluation.words.map((w, idx) => {
                  const chipStyle =
                    w.status === 'correct'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : w.status === 'minor'
                      ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';
                  return (
                    <button
                      key={`${w.word}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSelectedWord(w);
                        speakModel(w.word, 0.72);
                      }}
                      className={`btn-press px-3 py-1.5 rounded-xl border text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer ${chipStyle}`}
                    >
                      <span>{w.word}</span>
                      <Volume2 className="w-3 h-3 opacity-70" />
                    </button>
                  );
                })}
              </div>
              {selectedWord && (
                <div className="p-3.5 rounded-xl bg-[#EBF4F2] border border-teal-700/20 text-xs text-[#152428] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="font-semibold mr-2">{selectedWord.word}</strong>
                    <span className="text-slate-600">
                      (
                      {selectedWord.status === 'correct'
                        ? c.statusCorrect
                        : selectedWord.status === 'minor'
                        ? c.statusMinor
                        : c.statusIssue}
                      ) — {selectedWord.note}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakModel(selectedWord.word, 0.65)}
                    className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#0F6A6E] font-semibold border border-teal-700/20 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    {c.listenSlow}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tip */}
          {evaluation.tip && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <strong className="font-semibold block text-xs font-mono uppercase tracking-wide mb-1">
                {c.tipTitle}
              </strong>
              <span>{evaluation.tip}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
