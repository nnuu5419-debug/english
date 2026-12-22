import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Image as ImageIcon, Loader2, Plus, Trash2, Upload, Video, X } from 'lucide-react';
import type {
  CefrLevel,
  Course,
  Lang,
  Lesson,
  QuestionType,
  QuizQuestion,
} from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { api } from '../api';

interface AdminLessonEditorProps {
  lang: Lang;
  courses: Course[];
  editingLessonId: string | null;
  initialForm: Omit<Lesson, 'id' | 'createdAt'>;
  onCancel: () => void;
  onSave: (cleaned: Omit<Lesson, 'id' | 'createdAt'>) => Promise<void>;
}

const QUESTION_TYPES: QuestionType[] = [
  'multiple_choice',
  'fill_blank',
  'word_order',
  'en_to_kg',
  'kg_to_en',
  'grammar',
];

const LABELS = {
  kg: {
    basic: 'Негизги, сүрөт жана видео',
    vocab: 'Сөздүк',
    examples: 'Мисалдар',
    practice: 'Практика',
    quiz: 'Тест суроолору',
    addWord: 'Сөз кошуу',
    addExample: 'Мисал кошуу',
    addPractice: 'Тапшырма кошуу',
    addQuestion: 'Суроо кошуу',
    courseSelect: 'Курс',
    level: 'Деңгээл',
    order: 'Тартиби',
    videoDuration: 'Видео узактыгы (мм:сс)',
    optionsLabel: 'Варианттар (ар бир жолдо 1 вариант)',
    wordsLabel: 'Сөздөр (үтүр же боштук менен)',
    correctAnswer: 'Туура жооп',
    remove: 'Өчүрүү',
    saving: 'Сакталууда...',
    uploadVideo: 'Видео жүктөө (.mp4, .webm, .mov)',
    uploadingVideo: 'Видео жүктөлүүдө...',
    uploadImage: 'Сүрөт жүктөө (.jpg, .png, .webp)',
    uploadingImage: 'Сүрөт жүктөлүүдө...',
    lessonThumbLabel: 'Сабактын мукаба сүрөтү (каалоо боюнча)',
    hintVideo: 'Түз телефондон/компьютерден видео жүктөңүз (макс. 80 MB) же YouTube, Vimeo, .mp4 шилтемесин коюңуз.',
    hintImage: 'Сүрөт жүктөп же https:// шилтемесин коюңуз (макс. 12 MB).',
    emptyQuiz: 'Азырынча суроо жок. «Суроо кошуу» баскычын басыңыз.',
    emptyVocab: 'Азырынча сөз жок.',
    emptyPractice: 'Азырынча практикалык тапшырма жок.',
    needTitle: 'Кеминде бир тилде сабактын аталышын жазыңыз.',
    mediaUploaded: 'Файл ийгиликтүү жүктөлдү!',
  },
  ru: {
    basic: 'Основное, фото и видео',
    vocab: 'Словарь',
    examples: 'Примеры',
    practice: 'Практика',
    quiz: 'Вопросы теста',
    addWord: 'Добавить слово',
    addExample: 'Добавить пример',
    addPractice: 'Добавить задание',
    addQuestion: 'Добавить вопрос',
    courseSelect: 'Курс',
    level: 'Уровень',
    order: 'Порядок',
    videoDuration: 'Длительность видео (мм:сс)',
    optionsLabel: 'Варианты (по одному на строку)',
    wordsLabel: 'Слова (через запятую)',
    correctAnswer: 'Правильный ответ',
    remove: 'Удалить',
    saving: 'Сохранение...',
    uploadVideo: 'Загрузить видео (.mp4, .webm, .mov)',
    uploadingVideo: 'Загрузка видео...',
    uploadImage: 'Загрузить фото (.jpg, .png, .webp)',
    uploadingImage: 'Загрузка фото...',
    lessonThumbLabel: 'Обложка урока (необязательно)',
    hintVideo: 'Загрузите видео с устройства (до 80 МБ) или вставьте ссылку на YouTube, Vimeo или .mp4.',
    hintImage: 'Загрузите изображение или вставьте ссылку https:// (до 12 МБ).',
    emptyQuiz: 'Вопросов пока нет. Нажмите «Добавить вопрос».',
    emptyVocab: 'Слов пока нет.',
    emptyPractice: 'Практических заданий пока нет.',
    needTitle: 'Укажите название урока хотя бы на одном языке.',
    mediaUploaded: 'Файл успешно загружен!',
  },
  en: {
    basic: 'Basics, Image & Video',
    vocab: 'Vocabulary',
    examples: 'Examples',
    practice: 'Practice',
    quiz: 'Quiz Builder',
    addWord: 'Add Word',
    addExample: 'Add Example',
    addPractice: 'Add Task',
    addQuestion: 'Add Question',
    courseSelect: 'Course',
    level: 'Level',
    order: 'Order',
    videoDuration: 'Video duration (mm:ss)',
    optionsLabel: 'Options (one per line)',
    wordsLabel: 'Words (comma-separated)',
    correctAnswer: 'Correct answer',
    remove: 'Remove',
    saving: 'Saving...',
    uploadVideo: 'Upload Video (.mp4, .webm, .mov)',
    uploadingVideo: 'Uploading video...',
    uploadImage: 'Upload Image (.jpg, .png, .webp)',
    uploadingImage: 'Uploading image...',
    lessonThumbLabel: 'Lesson cover image (optional)',
    hintVideo: 'Upload a video directly from your device (max 80 MB) or paste a YouTube, Vimeo, or .mp4 URL.',
    hintImage: 'Upload an image file or paste an https:// URL (max 12 MB).',
    emptyQuiz: 'No quiz questions yet. Click "Add Question".',
    emptyVocab: 'No vocabulary items yet.',
    emptyPractice: 'No practice tasks yet.',
    needTitle: 'Please enter a lesson title in at least one language.',
    mediaUploaded: 'File uploaded successfully!',
  },
} as const;

function fillLocalized(obj: { kg: string; ru: string; en: string }, fallback = '—') {
  const base = obj.kg.trim() || obj.ru.trim() || obj.en.trim() || fallback;
  return {
    kg: obj.kg.trim() || base,
    ru: obj.ru.trim() || base,
    en: obj.en.trim() || base,
  };
}

export function AdminLessonEditor({
  lang,
  courses,
  editingLessonId,
  initialForm,
  onCancel,
  onSave,
}: AdminLessonEditorProps) {
  const t = UI_TEXT[lang];
  const lb = LABELS[lang];
  const [section, setSection] = useState<'basic' | 'vocab' | 'examples' | 'practice' | 'quiz'>('basic');
  const [form, setForm] = useState<Omit<Lesson, 'id' | 'createdAt'>>(initialForm);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [mediaNotice, setMediaNotice] = useState('');
  const [formError, setFormError] = useState('');

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const handleCourseChange = (courseId: string) => {
    const matched = courses.find((c) => c.id === courseId);
    setForm({
      ...form,
      courseId,
      level: matched ? matched.level : form.level,
    });
  };

  const handleVideoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setMediaNotice('');
    setUploadingVideo(true);
    try {
      const res = await api.uploadMedia(file, 'video');
      setForm((prev) => ({ ...prev, videoUrl: res.url }));
      setMediaNotice(`${lb.mediaUploaded} (${(res.size / (1024 * 1024)).toFixed(1)} MB)`);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setMediaNotice('');
    setUploadingImage(true);
    try {
      const res = await api.uploadMedia(file, 'image');
      setForm((prev) => ({ ...prev, thumbnailUrl: res.url }));
      setMediaNotice(lb.mediaUploaded);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const hasTitle = form.title.kg.trim() || form.title.ru.trim() || form.title.en.trim();
    if (!hasTitle) {
      setSection('basic');
      setFormError(lb.needTitle);
      return;
    }

    setSaving(true);
    try {
      const title = fillLocalized(form.title);
      const summary = fillLocalized(form.summary, title.en);
      const explanation = fillLocalized(form.explanation, summary.en);
      const grammarTitle = fillLocalized(form.grammarTitle, title.en);
      const grammarRule = fillLocalized(form.grammarRule, explanation.en);

      const cleaned: Omit<Lesson, 'id' | 'createdAt'> = {
        ...form,
        title,
        summary,
        explanation,
        grammarTitle,
        grammarRule,
        videoUrl: form.videoUrl.trim(),
        thumbnailUrl: (form.thumbnailUrl || '').trim(),
        vocabulary: form.vocabulary
          .filter((v) => v.word.trim().length > 0)
          .map((v) => ({
            ...v,
            translation: fillLocalized(v.translation, v.word.trim()),
          })),
        examples: form.examples
          .filter((ex) => ex.en.trim().length > 0)
          .map((ex) => ({
            ...ex,
            translation: fillLocalized(ex.translation, ex.en.trim()),
          })),
        practiceTasks: form.practiceTasks
          .filter(
            (pt) =>
              pt.answer.trim().length > 0 &&
              (pt.prompt.kg.trim() || pt.prompt.ru.trim() || pt.prompt.en.trim())
          )
          .map((pt) => ({
            ...pt,
            prompt: fillLocalized(pt.prompt),
            hint: fillLocalized(pt.hint, ' '),
          })),
        quiz: form.quiz
          .filter(
            (q) =>
              q.correctAnswer.trim().length > 0 &&
              (q.prompt.kg.trim() || q.prompt.ru.trim() || q.prompt.en.trim())
          )
          .map((q) => ({
            ...q,
            prompt: fillLocalized(q.prompt),
            explanation: fillLocalized(q.explanation, q.correctAnswer),
            options:
              q.type === 'fill_blank' || q.type === 'word_order'
                ? undefined
                : (q.options || []).map((o) => o.trim()).filter(Boolean),
            words:
              q.type === 'word_order'
                ? (q.words || []).map((w) => w.trim()).filter(Boolean)
                : undefined,
          })),
      };
      await onSave(cleaned);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save lesson');
    } finally {
      setSaving(false);
    }
  };

  const addVocab = () => {
    setForm({
      ...form,
      vocabulary: [
        ...form.vocabulary,
        { word: '', pronunciation: '', translation: { kg: '', ru: '', en: '' }, example: '' },
      ],
    });
  };

  const addExample = () => {
    setForm({
      ...form,
      examples: [...form.examples, { en: '', translation: { kg: '', ru: '', en: '' } }],
    });
  };

  const addPractice = () => {
    setForm({
      ...form,
      practiceTasks: [
        ...form.practiceTasks,
        {
          id: `p-${Date.now()}-${Math.floor(Math.random() * 100)}`,
          prompt: { kg: '', ru: '', en: '' },
          answer: '',
          hint: { kg: '', ru: '', en: '' },
        },
      ],
    });
  };

  const addQuestion = () => {
    const newQ: QuizQuestion = {
      id: `q-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      type: 'multiple_choice',
      prompt: { kg: '', ru: '', en: '' },
      options: ['', '', '', ''],
      words: [],
      correctAnswer: '',
      explanation: { kg: '', ru: '', en: '' },
    };
    setForm({ ...form, quiz: [...form.quiz, newQ] });
  };

  const isDirectVideo =
    form.videoUrl.startsWith('/api/uploads/') || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(form.videoUrl);

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-teal-900/12 p-6 sm:p-8 shadow-lg shadow-teal-950/5 space-y-6 animate-scale-in"
    >
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="font-display font-bold text-xl text-[#152428]">
            {editingLessonId ? t.admin.editLesson : t.admin.addLesson}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {form.level} · {form.vocabulary.length} {lb.vocab.toLowerCase()} · {form.practiceTasks.length}{' '}
            {lb.practice.toLowerCase()} · {form.quiz.length} Q
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
          aria-label={t.admin.cancel}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {formError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm animate-pop-in">
          {formError}
        </div>
      )}
      {mediaNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm animate-pop-in">
          {mediaNotice}
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#EBF4F2]/90 border border-teal-900/12 p-1.5 rounded-xl w-fit">
        {(
          [
            ['basic', lb.basic],
            ['vocab', `${lb.vocab} (${form.vocabulary.length})`],
            ['examples', `${lb.examples} (${form.examples.length})`],
            ['practice', `${lb.practice} (${form.practiceTasks.length})`],
            ['quiz', `${lb.quiz} (${form.quiz.length})`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap btn-press ${
              section === id
                ? 'bg-white text-[#0F6A6E] shadow-xs ring-1 ring-teal-100'
                : 'text-slate-600 hover:text-[#152428]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SECTION: BASICS, IMAGE & VIDEO */}
      {section === 'basic' && (
        <div key="basic" className="space-y-5 animate-fade-up">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">{lb.courseSelect}</label>
              <select
                value={form.courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.level} — {tLoc(c.title, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{lb.level}</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value as CefrLevel })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
              >
                {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">{lb.order}</label>
              <input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) || 1 })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t.admin.passScoreLabel}
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={form.passScore}
                onChange={(e) => setForm({ ...form, passScore: Number(e.target.value) || 60 })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
              />
            </div>
          </div>

          {/* VIDEO LESSON UPLOADER + URL */}
          <div className="p-5 rounded-2xl bg-ice-mesh border border-teal-700/16 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#152428]">
                <Video className="w-4 h-4 text-[#0F6A6E]" />
                <span>{t.admin.videoUrlLabel}</span>
              </div>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/ogg,video/quicktime"
                onChange={handleVideoFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingVideo}
                onClick={() => videoInputRef.current?.click()}
                className="btn-aurora inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {uploadingVideo ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingVideo ? lb.uploadingVideo : lb.uploadVideo}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={form.videoUrl}
                  onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/watch?v=... or /api/uploads/..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
              <div>
                <input
                  type="text"
                  value={form.videoDuration}
                  onChange={(e) => setForm({ ...form, videoDuration: e.target.value })}
                  placeholder="06:30"
                  aria-label={lb.videoDuration}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white font-mono focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
              <div>
                <input
                  type="number"
                  min={1}
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) || 15 })}
                  aria-label={t.admin.durationLabel}
                  placeholder={t.admin.durationLabel}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
            </div>

            {form.videoUrl && isDirectVideo && (
              <div className="rounded-xl overflow-hidden bg-black max-w-md border border-teal-700/16 shadow-sm">
                <video src={form.videoUrl} controls playsInline className="w-full aspect-video" />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600">{lb.hintVideo}</p>
              {form.videoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, videoUrl: '' })}
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                >
                  {lb.remove}
                </button>
              )}
            </div>
          </div>

          {/* LESSON IMAGE / THUMBNAIL UPLOADER */}
          <div className="p-5 rounded-2xl bg-[#EBF4F2]/75 border border-teal-700/20 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#152428]">
                <ImageIcon className="w-4 h-4 text-[#2A9D8F]" />
                <span>{lb.lessonThumbLabel}</span>
              </div>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => imageInputRef.current?.click()}
                className="btn-press inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/22 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {uploadingImage ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                {uploadingImage ? lb.uploadingImage : lb.uploadImage}
              </button>
            </div>
            <input
              type="text"
              value={form.thumbnailUrl || ''}
              onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
              placeholder="https://... or /api/uploads/..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#2A9D8F] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
            />
            {form.thumbnailUrl && (
              <div className="flex items-center gap-4">
                <img
                  src={form.thumbnailUrl}
                  alt="Lesson cover preview"
                  className="w-36 aspect-video object-cover rounded-xl border border-teal-700/20 shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setForm({ ...form, thumbnailUrl: '' })}
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                >
                  {lb.remove}
                </button>
              </div>
            )}
            <p className="text-xs text-slate-600">{lb.hintImage}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
              <div
                key={l}
                className="space-y-3 bg-[#FAFAF7] p-4 rounded-2xl border border-teal-900/12"
              >
                <div className="text-xs font-mono font-bold text-[#0F6A6E] uppercase">{l}</div>
                <input
                  type="text"
                  placeholder={`Title (${l.toUpperCase()})`}
                  value={form.title[l]}
                  onChange={(e) =>
                    setForm({ ...form, title: { ...form.title, [l]: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder={`Summary (${l.toUpperCase()})`}
                  value={form.summary[l]}
                  onChange={(e) =>
                    setForm({ ...form, summary: { ...form.summary, [l]: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <textarea
                  rows={3}
                  placeholder={`Explanation (${l.toUpperCase()})`}
                  value={form.explanation[l]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      explanation: { ...form.explanation, [l]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder={`Grammar title (${l.toUpperCase()})`}
                  value={form.grammarTitle[l]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      grammarTitle: { ...form.grammarTitle, [l]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder={`Grammar rule (${l.toUpperCase()})`}
                  value={form.grammarRule[l]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      grammarRule: { ...form.grammarRule, [l]: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION: VOCABULARY */}
      {section === 'vocab' && (
        <div key="vocab" className="space-y-4 animate-fade-up">
          {form.vocabulary.length === 0 ? (
            <p className="text-sm text-slate-500">{lb.emptyVocab}</p>
          ) : (
            form.vocabulary.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#FAFAF7] border border-teal-900/12 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[#0F6A6E]">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        vocabulary: form.vocabulary.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {lb.remove}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Word (EN)"
                    value={item.word}
                    onChange={(e) => {
                      const next = [...form.vocabulary];
                      next[idx] = { ...item, word: e.target.value };
                      setForm({ ...form, vocabulary: next });
                    }}
                    className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="/pronunciation/"
                    value={item.pronunciation}
                    onChange={(e) => {
                      const next = [...form.vocabulary];
                      next[idx] = { ...item, pronunciation: e.target.value };
                      setForm({ ...form, vocabulary: next });
                    }}
                    className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Example sentence"
                    value={item.example}
                    onChange={(e) => {
                      const next = [...form.vocabulary];
                      next[idx] = { ...item, example: e.target.value };
                      setForm({ ...form, vocabulary: next });
                    }}
                    className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                    <input
                      key={l}
                      type="text"
                      placeholder={`Translation (${l.toUpperCase()})`}
                      value={item.translation[l]}
                      onChange={(e) => {
                        const next = [...form.vocabulary];
                        next[idx] = {
                          ...item,
                          translation: { ...item.translation, [l]: e.target.value },
                        };
                        setForm({ ...form, vocabulary: next });
                      }}
                      className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  ))}
                </div>
              </div>
            ))
          )}
          <button
            type="button"
            onClick={addVocab}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lb.addWord}
          </button>
        </div>
      )}

      {/* SECTION: EXAMPLES */}
      {section === 'examples' && (
        <div key="examples" className="space-y-4 animate-fade-up">
          {form.examples.map((ex, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-[#FAFAF7] border border-teal-900/12 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#0F6A6E]">#{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, examples: form.examples.filter((_, i) => i !== idx) })
                  }
                  className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {lb.remove}
                </button>
              </div>
              <input
                type="text"
                placeholder="English sentence"
                value={ex.en}
                onChange={(e) => {
                  const next = [...form.examples];
                  next[idx] = { ...ex, en: e.target.value };
                  setForm({ ...form, examples: next });
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                  <input
                    key={l}
                    type="text"
                    placeholder={`Translation (${l.toUpperCase()})`}
                    value={ex.translation[l]}
                    onChange={(e) => {
                      const next = [...form.examples];
                      next[idx] = { ...ex, translation: { ...ex.translation, [l]: e.target.value } };
                      setForm({ ...form, examples: next });
                    }}
                    className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  />
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={addExample}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lb.addExample}
          </button>
        </div>
      )}

      {/* SECTION: PRACTICE TASKS */}
      {section === 'practice' && (
        <div key="practice" className="space-y-4 animate-fade-up">
          {form.practiceTasks.length === 0 ? (
            <p className="text-sm text-slate-500">{lb.emptyPractice}</p>
          ) : (
            form.practiceTasks.map((pt, idx) => (
              <div
                key={pt.id}
                className="p-4 rounded-2xl bg-[#FAFAF7] border border-teal-900/12 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold text-[#0F6A6E]">#{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        practiceTasks: form.practiceTasks.filter((_, i) => i !== idx),
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {lb.remove}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                    <input
                      key={l}
                      type="text"
                      placeholder={`Prompt (${l.toUpperCase()})`}
                      value={pt.prompt[l]}
                      onChange={(e) => {
                        const next = [...form.practiceTasks];
                        next[idx] = { ...pt, prompt: { ...pt.prompt, [l]: e.target.value } };
                        setForm({ ...form, practiceTasks: next });
                      }}
                      className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  ))}
                </div>
                <input
                  type="text"
                  placeholder={lb.correctAnswer}
                  value={pt.answer}
                  onChange={(e) => {
                    const next = [...form.practiceTasks];
                    next[idx] = { ...pt, answer: e.target.value };
                    setForm({ ...form, practiceTasks: next });
                  }}
                  className="w-full max-w-sm px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                    <input
                      key={l}
                      type="text"
                      placeholder={`Hint (${l.toUpperCase()})`}
                      value={pt.hint[l]}
                      onChange={(e) => {
                        const next = [...form.practiceTasks];
                        next[idx] = { ...pt, hint: { ...pt.hint, [l]: e.target.value } };
                        setForm({ ...form, practiceTasks: next });
                      }}
                      className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  ))}
                </div>
              </div>
            ))
          )}
          <button
            type="button"
            onClick={addPractice}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lb.addPractice}
          </button>
        </div>
      )}

      {/* SECTION: QUIZ BUILDER (ALL 6 TYPES) */}
      {section === 'quiz' && (
        <div key="quiz" className="space-y-4 animate-fade-up">
          {form.quiz.length === 0 ? (
            <p className="text-sm text-slate-500">{lb.emptyQuiz}</p>
          ) : (
            form.quiz.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#FAFAF7] border border-teal-900/12 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-[#0F6A6E]">
                      Q{idx + 1}
                    </span>
                    <select
                      value={q.type}
                      onChange={(e) => {
                        const nextType = e.target.value as QuestionType;
                        const next = [...form.quiz];
                        next[idx] = {
                          ...q,
                          type: nextType,
                          options:
                            nextType === 'fill_blank' || nextType === 'word_order'
                              ? []
                              : q.options && q.options.length > 0
                              ? q.options
                              : ['', '', '', ''],
                          words: nextType === 'word_order' ? q.words || [] : undefined,
                        };
                        setForm({ ...form, quiz: next });
                      }}
                      className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white"
                    >
                      {QUESTION_TYPES.map((qt) => (
                        <option key={qt} value={qt}>
                          {t.lesson.qTypeLabels[qt]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, quiz: form.quiz.filter((_, i) => i !== idx) })
                    }
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {lb.remove}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                    <input
                      key={l}
                      type="text"
                      placeholder={`Question (${l.toUpperCase()})`}
                      value={q.prompt[l]}
                      onChange={(e) => {
                        const next = [...form.quiz];
                        next[idx] = { ...q, prompt: { ...q.prompt, [l]: e.target.value } };
                        setForm({ ...form, quiz: next });
                      }}
                      className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  ))}
                </div>

                {q.type === 'word_order' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      {lb.wordsLabel}
                    </label>
                    <input
                      type="text"
                      value={(q.words || []).join(', ')}
                      onChange={(e) => {
                        const next = [...form.quiz];
                        next[idx] = {
                          ...q,
                          words: e.target.value
                            .split(',')
                            .map((w) => w.trim())
                            .filter(Boolean),
                        };
                        setForm({ ...form, quiz: next });
                      }}
                      placeholder="I, am, a, student"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                ) : q.type !== 'fill_blank' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      {lb.optionsLabel}
                    </label>
                    <textarea
                      rows={3}
                      value={(q.options || []).join('\n')}
                      onChange={(e) => {
                        const next = [...form.quiz];
                        next[idx] = {
                          ...q,
                          options: e.target.value.split('\n'),
                        };
                        setForm({ ...form, quiz: next });
                      }}
                      placeholder={'Option A\nOption B\nOption C\nOption D'}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {lb.correctAnswer}
                  </label>
                  <input
                    type="text"
                    value={q.correctAnswer}
                    onChange={(e) => {
                      const next = [...form.quiz];
                      next[idx] = { ...q, correctAnswer: e.target.value };
                      setForm({ ...form, quiz: next });
                    }}
                    placeholder={q.type === 'word_order' ? 'I am a student' : lb.correctAnswer}
                    className="w-full max-w-md px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                    <input
                      key={l}
                      type="text"
                      placeholder={`Explanation (${l.toUpperCase()})`}
                      value={q.explanation[l]}
                      onChange={(e) => {
                        const next = [...form.quiz];
                        next[idx] = {
                          ...q,
                          explanation: { ...q.explanation, [l]: e.target.value },
                        };
                        setForm({ ...form, quiz: next });
                      }}
                      className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  ))}
                </div>
              </div>
            ))
          )}

          <button
            type="button"
            onClick={addQuestion}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lb.addQuestion}
          </button>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="btn-press px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
        >
          {t.admin.cancel}
        </button>
        <button
          type="submit"
          disabled={saving || uploadingVideo || uploadingImage}
          className="btn-aurora px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60 rounded-xl cursor-pointer"
        >
          {saving ? lb.saving : t.admin.saveLesson}
        </button>
      </div>
    </form>
  );
}
