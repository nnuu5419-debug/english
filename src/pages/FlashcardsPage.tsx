import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CefrLevel,
  Flashcard,
  FlashcardStatus,
  Lang,
  Lesson,
  PageRoute,
  PublicUser,
} from '../types';
import { tLoc } from '../i18n';
import { api } from '../api';

interface FlashcardsPageProps {
  lang: Lang;
  user: PublicUser | null;
  lessons: Lesson[];
  onNavigate: (r: PageRoute) => void;
}

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const COPY = {
  kg: {
    eyebrow: 'Сөздүк тренажёру',
    title: 'Интерактивдүү карточка куруучу',
    subtitle:
      'Жаңы сөздөрдү кошуңуз, AI жардамы менен мисал сүйлөмдөрдү жана транскрипцияны жаратыңыз, үн менен угуп машыгыңыз.',
    guestNote: 'Жеке карточкаларды аккаунтуңузга сактоо үчүн кириңиз. Азыр да AI жана аудио менен сынап көрсөңүз болот.',
    signInBtn: 'Кирүү',
    statsTotal: 'Бардыгы',
    statsMastered: 'Өздөштүрүлдү',
    statsLearning: 'Үйрөнүүдө',
    statsDecks: 'Топтомдор',
    tabPractice: 'Машыгуу',
    tabDeck: 'Менин карточкаларым',
    tabLessons: 'Сабактардан кошуу',
    newCardBtn: 'Жаңы карточка',
    editCardTitle: 'Карточканы өзгөртүү',
    createCardTitle: 'Жаңы сөз кошуу',
    wordLabel: 'Англисче сөз же сөз айкашы',
    wordPlaceholder: 'мис., resilient',
    translationLabel: 'Котормосу',
    translationPlaceholder: 'мис., туруктуу, чыдамкай',
    levelLabel: 'Деңгээл',
    deckLabel: 'Топтом (Deck)',
    deckPlaceholder: 'General / Travel / Work',
    phoneticLabel: 'Айтылышы (IPA)',
    partOfSpeechLabel: 'Сөз түркүмү',
    exampleLabel: 'Мисал сүйлөм (EN)',
    exampleTransLabel: 'Мисалдын котормосу',
    tipLabel: 'Эстеп калуу кеңеши',
    aiGenerateBtn: 'AI мисал жаратуу',
    aiGenerating: 'AI жазууда...',
    aiHint: 'Сөздү жазып, AI баскычын бассаңыз: транскрипция, котормо, мисал сүйлөм жана кеңеш даяр болот.',
    saveCardBtn: 'Сактоо',
    cancelBtn: 'Жокко чыгаруу',
    listenNormal: 'Угуу',
    listenSlow: 'Жай',
    accentToggle: 'Акцент',
    flipHint: 'Оодаруу үчүн басыңыз (Space)',
    frontLabel: 'СӨЗ',
    backLabel: 'МААНИСИ ЖАНА МИСАЛ',
    stillLearningBtn: 'Дагы кайталоо',
    masteredBtn: 'Өздөштүрдүм',
    newAiExampleBtn: 'Жаңы AI мисал',
    shuffleBtn: 'Аралаштыруу',
    allDecks: 'Бардык топтомдор',
    allLevels: 'Бардыгы',
    allStatus: 'Баары',
    statusNew: 'Жаңы',
    statusLearning: 'Үйрөнүүдө',
    statusMastered: 'Өздөштүрүлдү',
    searchPlaceholder: 'Сөз же котормо издөө...',
    emptyPractice: 'Бул чыпка боюнча карточка жок. Жаңы сөз кошуңуз же сабактардан алыңыз.',
    emptyDeck: 'Сиздин сөздүгүңүз азырынча бош. «Жаңы карточка» же «Сабактардан кошуу» бөлүмүн колдонуңуз.',
    addedFromLesson: 'Кошулду',
    addFromLesson: 'Карточкага кошуу',
    savedToast: 'Карточка сакталды!',
    deletedToast: 'Карточка өчүрүлдү.',
    aiReadyToast: 'AI мисал сүйлөм даяр болду!',
    needWordFirst: 'Алгач англисче сөздү жазыңыз.',
    shortcuts: 'Ыкчам баскычтар: Space — оодаруу · ←/→ — кийинки/мурунку · A — угуу',
    lessonsSubtitle: 'Платформанын A1–C1 сабактарындагы сөздөрдү бир басуу менен өз карточкаңызга кошуңуз.',
    noSpeech: 'Бул браузер аудио айтылышты колдобойт.',
    confirmDelete: 'Өчүрүү',
    cardCountSuffix: 'сөз',
  },
  ru: {
    eyebrow: 'Тренажёр словаря',
    title: 'Интерактивный конструктор карточек',
    subtitle:
      'Добавляйте новые слова, генерируйте AI-примеры предложений и транскрипцию, слушайте произношение и тренируйтесь.',
    guestNote: 'Войдите, чтобы сохранять личный словарь в аккаунте. Попробовать AI и аудио можно прямо сейчас.',
    signInBtn: 'Войти',
    statsTotal: 'Всего',
    statsMastered: 'Выучено',
    statsLearning: 'В процессе',
    statsDecks: 'Наборы',
    tabPractice: 'Практика',
    tabDeck: 'Мои карточки',
    tabLessons: 'Из уроков',
    newCardBtn: 'Новая карточка',
    editCardTitle: 'Редактировать карточку',
    createCardTitle: 'Добавить новое слово',
    wordLabel: 'Английское слово или фраза',
    wordPlaceholder: 'напр., resilient',
    translationLabel: 'Перевод',
    translationPlaceholder: 'напр., устойчивый, стойкий',
    levelLabel: 'Уровень',
    deckLabel: 'Набор (Deck)',
    deckPlaceholder: 'General / Travel / Work',
    phoneticLabel: 'Произношение (IPA)',
    partOfSpeechLabel: 'Часть речи',
    exampleLabel: 'Пример предложения (EN)',
    exampleTransLabel: 'Перевод примера',
    tipLabel: 'Совет для запоминания',
    aiGenerateBtn: 'AI-пример',
    aiGenerating: 'AI пишет...',
    aiHint: 'Введите слово и нажмите AI — подберутся транскрипция, перевод, живой пример и совет.',
    saveCardBtn: 'Сохранить',
    cancelBtn: 'Отмена',
    listenNormal: 'Слушать',
    listenSlow: 'Медленно',
    accentToggle: 'Акцент',
    flipHint: 'Нажмите, чтобы перевернуть (Space)',
    frontLabel: 'СЛОВО',
    backLabel: 'ЗНАЧЕНИЕ И ПРИМЕР',
    stillLearningBtn: 'Повторить ещё',
    masteredBtn: 'Выучено',
    newAiExampleBtn: 'Новый AI-пример',
    shuffleBtn: 'Перемешать',
    allDecks: 'Все наборы',
    allLevels: 'Все',
    allStatus: 'Все',
    statusNew: 'Новое',
    statusLearning: 'Учу',
    statusMastered: 'Выучено',
    searchPlaceholder: 'Поиск слова или перевода...',
    emptyPractice: 'По этому фильтру карточек нет. Добавьте новое слово или выберите из уроков.',
    emptyDeck: 'Ваш словарь пока пуст. Нажмите «Новая карточка» или добавьте слова из уроков.',
    addedFromLesson: 'Добавлено',
    addFromLesson: 'В карточки',
    savedToast: 'Карточка сохранена!',
    deletedToast: 'Карточка удалена.',
    aiReadyToast: 'AI-пример готов!',
    needWordFirst: 'Сначала введите английское слово.',
    shortcuts: 'Клавиши: Space — перевернуть · ←/→ — навигация · A — озвучить',
    lessonsSubtitle: 'Добавляйте слова из уроков A1–C1 в свой набор карточек одним кликом.',
    noSpeech: 'Этот браузер не поддерживает озвучивание текста.',
    confirmDelete: 'Удалить',
    cardCountSuffix: 'сл.',
  },
  en: {
    eyebrow: 'Vocabulary Trainer',
    title: 'Interactive Flashcard Builder',
    subtitle:
      'Build custom word decks, generate AI example sentences and IPA pronunciation, and practice with instant audio playback.',
    guestNote: 'Sign in to save your personal deck across sessions. You can still test audio and AI examples right away.',
    signInBtn: 'Log In',
    statsTotal: 'Total Cards',
    statsMastered: 'Mastered',
    statsLearning: 'Learning',
    statsDecks: 'Decks',
    tabPractice: 'Practice',
    tabDeck: 'My Deck',
    tabLessons: 'From Lessons',
    newCardBtn: 'New Card',
    editCardTitle: 'Edit Flashcard',
    createCardTitle: 'Create Vocabulary Card',
    wordLabel: 'English word or phrase',
    wordPlaceholder: 'e.g., resilient',
    translationLabel: 'Translation / Meaning',
    translationPlaceholder: 'e.g., able to recover quickly',
    levelLabel: 'CEFR Level',
    deckLabel: 'Deck name',
    deckPlaceholder: 'General / Travel / Work',
    phoneticLabel: 'Pronunciation (IPA)',
    partOfSpeechLabel: 'Part of speech',
    exampleLabel: 'Example sentence (EN)',
    exampleTransLabel: 'Example explanation / translation',
    tipLabel: 'Memory tip',
    aiGenerateBtn: 'Generate with AI',
    aiGenerating: 'Generating...',
    aiHint: 'Enter a word and click AI to fill pronunciation, part of speech, example sentence, and a quick tip.',
    saveCardBtn: 'Save Card',
    cancelBtn: 'Cancel',
    listenNormal: 'Listen',
    listenSlow: 'Slow',
    accentToggle: 'Accent',
    flipHint: 'Click card to flip (Space)',
    frontLabel: 'WORD',
    backLabel: 'MEANING & EXAMPLE',
    stillLearningBtn: 'Still Learning',
    masteredBtn: 'Mastered',
    newAiExampleBtn: 'New AI Example',
    shuffleBtn: 'Shuffle',
    allDecks: 'All decks',
    allLevels: 'All',
    allStatus: 'All',
    statusNew: 'New',
    statusLearning: 'Learning',
    statusMastered: 'Mastered',
    searchPlaceholder: 'Search words or meanings...',
    emptyPractice: 'No flashcards match this filter. Create a new card or import words from lessons.',
    emptyDeck: 'Your deck is empty yet. Click "New Card" or add vocabulary from your lessons.',
    addedFromLesson: 'Added',
    addFromLesson: 'Add to Deck',
    savedToast: 'Flashcard saved!',
    deletedToast: 'Flashcard removed.',
    aiReadyToast: 'AI example sentence generated!',
    needWordFirst: 'Please enter an English word first.',
    shortcuts: 'Shortcuts: Space flip · ←/→ navigate · A pronounce',
    lessonsSubtitle: 'Add vocabulary directly from Easy English A1–C1 lessons into your personal deck.',
    noSpeech: 'Your browser does not support speech playback.',
    confirmDelete: 'Delete',
    cardCountSuffix: 'words',
  },
} as const;

function buildSeedCardsFromLessons(lessons: Lesson[], lang: Lang): Flashcard[] {
  const result: Flashcard[] = [];
  for (const lesson of lessons) {
    for (const item of lesson.vocabulary.slice(0, 2)) {
      if (!item.word) continue;
      result.push({
        id: `demo-${lesson.id}-${item.word.toLowerCase().replace(/\s+/g, '-')}`,
        userId: 'guest',
        word: item.word,
        translation: tLoc(item.translation, lang),
        phonetic: item.pronunciation || '',
        partOfSpeech: '',
        exampleSentence: item.example || '',
        exampleTranslation: '',
        tip: '',
        level: lesson.level,
        deckName: `${lesson.level} Essentials`,
        status: 'new',
        reviewCount: 0,
        createdAt: lesson.createdAt,
      });
      if (result.length >= 10) return result;
    }
  }
  return result;
}

export function FlashcardsPage({ lang, user, lessons, onNavigate }: FlashcardsPageProps) {
  const c = COPY[lang];
  const [tab, setTab] = useState<'practice' | 'deck' | 'lessons'>('practice');
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Audio playback settings
  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  // Filters
  const [selectedDeck, setSelectedDeck] = useState<string>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<FlashcardStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [lessonFilterLevel, setLessonFilterLevel] = useState<CefrLevel | 'ALL'>('ALL');

  // Practice deck state
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

  // Builder modal state
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [word, setWord] = useState('');
  const [translation, setTranslation] = useState('');
  const [phonetic, setPhonetic] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [tip, setTip] = useState('');
  const [level, setLevel] = useState<CefrLevel>(user?.currentLevel || 'A1');
  const [deckName, setDeckName] = useState('General');
  const [aiBusy, setAiBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  useEffect(() => {
    let active = true;
    if (!user) {
      setCards(buildSeedCardsFromLessons(lessons, lang));
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .getFlashcards()
      .then((res) => {
        if (!active) return;
        setCards(res.flashcards);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load flashcards.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, lessons, lang]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = (text: string, key: string, rate = 1.0) => {
    if (!text.trim()) return;
    if (!('speechSynthesis' in window)) {
      setError(c.noSpeech);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = accent;
    utter.rate = rate;
    utter.onstart = () => setSpeakingKey(key);
    utter.onend = () => setSpeakingKey((cur) => (cur === key ? null : cur));
    utter.onerror = () => setSpeakingKey((cur) => (cur === key ? null : cur));
    window.speechSynthesis.speak(utter);
  };

  const deckNames = useMemo(() => {
    const names = Array.from(new Set(cards.map((card) => card.deckName).filter(Boolean)));
    return names.sort();
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = cards.filter((card) => {
      if (selectedDeck !== 'ALL' && card.deckName !== selectedDeck) return false;
      if (selectedLevel !== 'ALL' && card.level !== selectedLevel) return false;
      if (selectedStatus !== 'ALL' && card.status !== selectedStatus) return false;
      if (
        q &&
        !card.word.toLowerCase().includes(q) &&
        !card.translation.toLowerCase().includes(q) &&
        !card.exampleSentence.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (!shuffledOrder) return base;
    const orderMap = new Map(shuffledOrder.map((id, i) => [id, i]));
    return [...base].sort((a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999));
  }, [cards, selectedDeck, selectedLevel, selectedStatus, searchQuery, shuffledOrder]);

  useEffect(() => {
    setPracticeIdx(0);
    setFlipped(false);
  }, [selectedDeck, selectedLevel, selectedStatus, tab]);

  const activeCard = filteredCards[practiceIdx] || null;

  // Keyboard shortcuts in Practice mode
  useEffect(() => {
    if (tab !== 'practice' || showBuilder || !activeCard) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        setFlipped(false);
        setPracticeIdx((i) => (i + 1) % filteredCards.length);
      } else if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setPracticeIdx((i) => (i - 1 + filteredCards.length) % filteredCards.length);
      } else if (e.key.toLowerCase() === 'a') {
        speak(activeCard.word, `word-${activeCard.id}`, 1.0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const stats = useMemo(() => {
    const mastered = cards.filter((x) => x.status === 'mastered').length;
    const learning = cards.filter((x) => x.status === 'learning').length;
    return { total: cards.length, mastered, learning, decks: deckNames.length };
  }, [cards, deckNames]);

  const existingWordSet = useMemo(
    () => new Set(cards.map((card) => card.word.trim().toLowerCase())),
    [cards]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setWord('');
    setTranslation('');
    setPhonetic('');
    setPartOfSpeech('');
    setExampleSentence('');
    setExampleTranslation('');
    setTip('');
    setLevel(user?.currentLevel || 'A1');
    setDeckName(selectedDeck !== 'ALL' ? selectedDeck : 'General');
    setFormError('');
    setShowBuilder(true);
  };

  const openEditModal = (card: Flashcard) => {
    setEditingId(card.id);
    setWord(card.word);
    setTranslation(card.translation);
    setPhonetic(card.phonetic);
    setPartOfSpeech(card.partOfSpeech);
    setExampleSentence(card.exampleSentence);
    setExampleTranslation(card.exampleTranslation);
    setTip(card.tip || '');
    setLevel(card.level);
    setDeckName(card.deckName);
    setFormError('');
    setShowBuilder(true);
  };

  const handleGenerateInForm = async () => {
    if (!word.trim()) {
      setFormError(c.needWordFirst);
      return;
    }
    setFormError('');
    setAiBusy(true);
    try {
      const { suggestion } = await api.generateFlashcardExample({
        word: word.trim(),
        translation: translation.trim(),
        level,
        lang,
        previousExample: exampleSentence.trim(),
      });
      setPhonetic(suggestion.phonetic || phonetic);
      setPartOfSpeech(suggestion.partOfSpeech || partOfSpeech);
      if (!translation.trim() && suggestion.suggestedTranslation) {
        setTranslation(suggestion.suggestedTranslation);
      }
      setExampleSentence(suggestion.exampleSentence || exampleSentence);
      setExampleTranslation(suggestion.exampleTranslation || exampleTranslation);
      setTip(suggestion.tip || tip);
      showToast(c.aiReadyToast);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'AI example generation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveCard = async (e: FormEvent) => {
    e.preventDefault();
    if (!word.trim()) {
      setFormError(c.needWordFirst);
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        word: word.trim(),
        translation: translation.trim(),
        phonetic: phonetic.trim(),
        partOfSpeech: partOfSpeech.trim(),
        exampleSentence: exampleSentence.trim(),
        exampleTranslation: exampleTranslation.trim(),
        tip: tip.trim(),
        level,
        deckName: deckName.trim() || 'General',
      };

      if (user) {
        if (editingId && !editingId.startsWith('demo-')) {
          const res = await api.updateFlashcard(editingId, payload);
          setCards((prev) => prev.map((x) => (x.id === editingId ? res.flashcard : x)));
        } else {
          const res = await api.createFlashcard(payload);
          setCards((prev) => [res.flashcard, ...prev]);
        }
      } else {
        if (editingId) {
          setCards((prev) =>
            prev.map((x) => (x.id === editingId ? { ...x, ...payload } : x))
          );
        } else {
          const localCard: Flashcard = {
            id: `local-${Date.now()}`,
            userId: 'guest',
            ...payload,
            status: 'new',
            reviewCount: 0,
            createdAt: new Date().toISOString(),
          };
          setCards((prev) => [localCard, ...prev]);
        }
      }
      setShowBuilder(false);
      showToast(c.savedToast);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Failed to save flashcard.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    setError('');
    try {
      if (user && !id.startsWith('demo-') && !id.startsWith('local-')) {
        await api.deleteFlashcard(id);
      }
      setCards((prev) => prev.filter((x) => x.id !== id));
      setPendingDeleteId(null);
      setPracticeIdx(0);
      setFlipped(false);
      showToast(c.deletedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete flashcard.');
    }
  };

  const handleStatusUpdate = async (card: Flashcard, nextStatus: FlashcardStatus) => {
    const nextReviewCount = card.reviewCount + 1;
    setCards((prev) =>
      prev.map((x) =>
        x.id === card.id ? { ...x, status: nextStatus, reviewCount: nextReviewCount } : x
      )
    );
    if (user && !card.id.startsWith('demo-') && !card.id.startsWith('local-')) {
      try {
        await api.updateFlashcard(card.id, { status: nextStatus, reviewCount: nextReviewCount });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to update progress.');
      }
    }
    if (tab === 'practice' && filteredCards.length > 1) {
      setFlipped(false);
      window.setTimeout(() => {
        setPracticeIdx((i) => (i + 1) % filteredCards.length);
      }, 140);
    }
  };

  const handleRegenerateCardExample = async (card: Flashcard) => {
    setError('');
    setRegeneratingId(card.id);
    try {
      const { suggestion } = await api.generateFlashcardExample({
        word: card.word,
        translation: card.translation,
        level: card.level,
        lang,
        previousExample: card.exampleSentence,
      });
      const patch = {
        phonetic: suggestion.phonetic || card.phonetic,
        partOfSpeech: suggestion.partOfSpeech || card.partOfSpeech,
        translation: card.translation || suggestion.suggestedTranslation,
        exampleSentence: suggestion.exampleSentence,
        exampleTranslation: suggestion.exampleTranslation,
        tip: suggestion.tip,
      };
      if (user && !card.id.startsWith('demo-') && !card.id.startsWith('local-')) {
        const res = await api.updateFlashcard(card.id, patch);
        setCards((prev) => prev.map((x) => (x.id === card.id ? res.flashcard : x)));
      } else {
        setCards((prev) =>
          prev.map((x) => (x.id === card.id ? { ...x, ...patch } : x))
        );
      }
      showToast(c.aiReadyToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'AI example generation failed.');
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleAddFromLesson = async (
    lesson: Lesson,
    item: Lesson['vocabulary'][number]
  ) => {
    const payload = {
      word: item.word,
      translation: tLoc(item.translation, lang),
      phonetic: item.pronunciation || '',
      partOfSpeech: '',
      exampleSentence: item.example || '',
      exampleTranslation: '',
      tip: '',
      level: lesson.level,
      deckName: `${lesson.level} Lessons`,
    };
    setError('');
    try {
      if (user) {
        const res = await api.createFlashcard(payload);
        setCards((prev) => [res.flashcard, ...prev]);
      } else {
        setCards((prev) => [
          {
            id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            userId: 'guest',
            ...payload,
            status: 'new',
            reviewCount: 0,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      showToast(c.savedToast);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add word.');
    }
  };

  const handleShuffle = () => {
    const ids = filteredCards.map((x) => x.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setPracticeIdx(0);
    setFlipped(false);
  };

  const statusMeta = (status: FlashcardStatus) => {
    if (status === 'mastered') {
      return { label: c.statusMastered, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
    if (status === 'learning') {
      return { label: c.statusLearning, cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    return { label: c.statusNew, cls: 'bg-[#EBF4F2] text-[#0F6A6E] border-teal-700/22' };
  };

  const lessonVocabList = useMemo(() => {
    const items: { lesson: Lesson; item: Lesson['vocabulary'][number] }[] = [];
    for (const lesson of lessons) {
      if (lessonFilterLevel !== 'ALL' && lesson.level !== lessonFilterLevel) continue;
      for (const item of lesson.vocabulary) {
        if (item.word) items.push({ lesson, item });
      }
    }
    return items;
  }, [lessons, lessonFilterLevel]);

  return (
    <div className="bg-aurora-hero min-h-[calc(100vh-140px)] pb-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12 space-y-6 animate-fade-up">
        {/* Header Hero Card */}
        <section className="relative overflow-hidden rounded-3xl bg-midnight-aurora text-white p-6 sm:p-8 shadow-xl shadow-teal-950/20 border border-white/10">
          <div className="aurora-orb-1 -top-24 -left-16 w-64 h-64 rounded-full bg-[#0F6A6E]/35 blur-3xl pointer-events-none" />
          <div className="aurora-orb-2 -bottom-24 -right-12 w-72 h-72 rounded-full bg-[#2A9D8F]/30 blur-3xl pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-[#64CBBF] uppercase tracking-wider mb-2">
                <Layers className="w-4 h-4" />
                {c.eyebrow}
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
                {c.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-300 mt-2 leading-relaxed">
                {c.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAccent((a) => (a === 'en-US' ? 'en-GB' : 'en-US'))}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-mono font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl cursor-pointer"
                title={c.accentToggle}
              >
                <Volume2 className="w-3.5 h-3.5 text-[#64CBBF]" />
                {accent === 'en-US' ? 'US' : 'UK'}
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {c.newCardBtn}
              </button>
            </div>
          </div>

          <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-3 mt-7 pt-6 border-t border-white/10">
            {[
              { label: c.statsTotal, value: stats.total, color: 'text-white' },
              { label: c.statsMastered, value: stats.mastered, color: 'text-emerald-300' },
              { label: c.statsLearning, value: stats.learning, color: 'text-amber-300' },
              { label: c.statsDecks, value: stats.decks, color: 'text-[#64CBBF]' },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl bg-white/8 border border-white/10 px-4 py-3 backdrop-blur-xs"
              >
                <div className={`font-mono text-2xl font-bold tabular-nums ${s.color}`}>
                  {s.value}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Guest banner */}
        {!user && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/90 border border-teal-700/22 shadow-xs">
            <span className="text-sm text-[#152428]">{c.guestNote}</span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="btn-aurora px-4 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer shrink-0"
            >
              {c.signInBtn}
            </button>
          </div>
        )}

        {/* Notifications */}
        {toast && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2 animate-scale-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {toast}
          </div>
        )}
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError('')}
              className="p-1 hover:bg-red-100 rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mode Tabs + Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5 bg-[#EBF4F2]/90 border border-teal-900/12 p-1.5 rounded-xl w-fit">
            {(
              [
                ['practice', c.tabPractice],
                ['deck', c.tabDeck],
                ['lessons', c.tabLessons],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-all btn-press whitespace-nowrap ${
                  tab === id
                    ? 'bg-white text-[#0F6A6E] shadow-xs ring-1 ring-teal-100'
                    : 'text-slate-600 hover:text-[#152428]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab !== 'lessons' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDeck}
                onChange={(e) => setSelectedDeck(e.target.value)}
                className="px-3 py-2 text-xs font-medium rounded-xl border border-teal-900/12 bg-white text-[#152428] focus:border-[#0F6A6E] focus:outline-none"
              >
                <option value="ALL">{c.allDecks}</option>
                {deckNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as CefrLevel | 'ALL')}
                className="px-3 py-2 text-xs font-medium rounded-xl border border-teal-900/12 bg-white text-[#152428] focus:border-[#0F6A6E] focus:outline-none"
              >
                <option value="ALL">{c.levelLabel}: {c.allLevels}</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as FlashcardStatus | 'ALL')}
                className="px-3 py-2 text-xs font-medium rounded-xl border border-teal-900/12 bg-white text-[#152428] focus:border-[#0F6A6E] focus:outline-none"
              >
                <option value="ALL">{c.allStatus}</option>
                <option value="new">{c.statusNew}</option>
                <option value="learning">{c.statusLearning}</option>
                <option value="mastered">{c.statusMastered}</option>
              </select>

              {tab === 'practice' && filteredCards.length > 1 && (
                <button
                  type="button"
                  onClick={handleShuffle}
                  className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F6A6E] bg-white border border-teal-900/12 hover:bg-[#EBF4F2] rounded-xl cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  {c.shuffleBtn}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Loading state */}
        {loading ? (
          <div className="bg-white/80 rounded-3xl border border-teal-900/12 p-14 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-[#0F6A6E] animate-spin" />
          </div>
        ) : null}

        {/* PRACTICE TAB (3D FLIP) */}
        {!loading && tab === 'practice' && (
          <div className="space-y-6 animate-fade-up">
            {!activeCard ? (
              <div className="bg-white/90 rounded-3xl border border-teal-900/12 p-12 text-center shadow-xs space-y-4">
                <p className="text-slate-600 text-sm">{c.emptyPractice}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {c.newCardBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('lessons')}
                    className="btn-press inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0F6A6E] bg-[#EBF4F2] rounded-xl cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    {c.tabLessons}
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-[760px] mx-auto space-y-5">
                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-600 tabular-nums">
                    <span>
                      {activeCard.deckName} · {practiceIdx + 1} / {filteredCards.length}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-md border text-[11px] font-sans font-semibold ${statusMeta(activeCard.status).cls}`}
                    >
                      {statusMeta(activeCard.status).label}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-teal-100/75 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0F6A6E] via-[#1E7580] to-[#2A9D8F] transition-all duration-300"
                      style={{
                        width: `${((practiceIdx + 1) / filteredCards.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* 3D Flip Card */}
                <div
                  className="flashcard-scene cursor-pointer select-none"
                  onClick={() => setFlipped((v) => !v)}
                  role="button"
                  tabIndex={0}
                  aria-label={c.flipHint}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setFlipped((v) => !v);
                  }}
                >
                  <div className={`flashcard-inner ${flipped ? 'flashcard-flipped' : ''}`}>
                    {/* FRONT FACE */}
                    <div className="flashcard-face bg-white rounded-3xl border border-teal-900/12 shadow-xl shadow-teal-950/10 p-7 sm:p-10 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-semibold text-[#0F6A6E] bg-[#EBF4F2] px-2.5 py-1 rounded-lg">
                          {activeCard.level}
                          {activeCard.partOfSpeech ? ` · ${activeCard.partOfSpeech}` : ''}
                        </span>
                        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                          {c.frontLabel}
                        </span>
                      </div>

                      <div className="text-center my-auto py-4 space-y-3">
                        <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#152428] tracking-tight break-words">
                          {activeCard.word}
                        </h2>
                        {activeCard.phonetic && (
                          <p className="text-base font-mono text-[#0F6A6E]">
                            {activeCard.phonetic}
                          </p>
                        )}
                        <div
                          className="flex items-center justify-center gap-2 pt-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => speak(activeCard.word, `word-${activeCard.id}`, 1.0)}
                            className={`btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                              speakingKey === `word-${activeCard.id}`
                                ? 'bg-[#0F6A6E] text-white border-[#0F6A6E]'
                                : 'bg-[#EBF4F2] text-[#0F6A6E] border-teal-700/22 hover:bg-teal-100/75'
                            }`}
                          >
                            <Volume2 className="w-4 h-4" />
                            {c.listenNormal}
                          </button>
                          <button
                            type="button"
                            onClick={() => speak(activeCard.word, `slow-${activeCard.id}`, 0.65)}
                            className={`btn-press inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                              speakingKey === `slow-${activeCard.id}`
                                ? 'bg-[#2A9D8F] text-white border-[#2A9D8F]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-teal-700/22'
                            }`}
                          >
                            {c.listenSlow} 0.65x
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                        <RotateCw className="w-3.5 h-3.5" />
                        {c.flipHint}
                      </div>
                    </div>

                    {/* BACK FACE */}
                    <div className="flashcard-face flashcard-back bg-midnight-aurora text-white rounded-3xl border border-teal-400/25 shadow-xl shadow-teal-950/25 p-7 sm:p-10 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider text-[#64CBBF]">
                          {c.backLabel}
                        </span>
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={regeneratingId === activeCard.id}
                            onClick={() => handleRegenerateCardExample(activeCard)}
                            className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-white/12 hover:bg-white/22 text-[#64CBBF] rounded-lg border border-white/15 cursor-pointer disabled:opacity-60"
                          >
                            {regeneratingId === activeCard.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Sparkles className="w-3 h-3" />
                            )}
                            {c.newAiExampleBtn}
                          </button>
                        </div>
                      </div>

                      <div className="my-auto py-3 space-y-4">
                        <div className="text-center">
                          <div className="text-xs font-mono text-slate-400 mb-1">
                            {activeCard.word}
                          </div>
                          <h3 className="font-display font-bold text-2xl sm:text-3xl text-white">
                            {activeCard.translation || '—'}
                          </h3>
                        </div>

                        {activeCard.exampleSentence && (
                          <div
                            className="rounded-2xl bg-white/10 border border-white/12 p-4 space-y-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm sm:text-base text-white font-medium leading-relaxed">
                                “{activeCard.exampleSentence}”
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  speak(activeCard.exampleSentence, `ex-${activeCard.id}`, 0.95)
                                }
                                className={`p-2 rounded-lg shrink-0 cursor-pointer transition-colors ${
                                  speakingKey === `ex-${activeCard.id}`
                                    ? 'bg-[#64CBBF] text-[#152428]'
                                    : 'bg-white/10 hover:bg-white/20 text-[#64CBBF]'
                                }`}
                                aria-label="Play example sentence"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </div>
                            {activeCard.exampleTranslation && (
                              <p className="text-xs text-slate-300 leading-relaxed">
                                {activeCard.exampleTranslation}
                              </p>
                            )}
                          </div>
                        )}

                        {activeCard.tip && (
                          <p className="text-xs text-amber-200/90 text-center">
                            💡 {activeCard.tip}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                        <RotateCw className="w-3.5 h-3.5" />
                        {c.flipHint}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Practice controls */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setPracticeIdx(
                          (i) => (i - 1 + filteredCards.length) % filteredCards.length
                        );
                      }}
                      className="btn-press p-2.5 rounded-xl bg-white border border-teal-900/12 hover:bg-[#EBF4F2] text-[#152428] cursor-pointer shadow-xs"
                      aria-label="Previous card"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipped((v) => !v)}
                      className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-white border border-teal-900/12 hover:bg-[#EBF4F2] text-[#0F6A6E] rounded-xl cursor-pointer shadow-xs"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      {c.flipHint.split('(')[0].trim()}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFlipped(false);
                        setPracticeIdx((i) => (i + 1) % filteredCards.length);
                      }}
                      className="btn-press p-2.5 rounded-xl bg-white border border-teal-900/12 hover:bg-[#EBF4F2] text-[#152428] cursor-pointer shadow-xs"
                      aria-label="Next card"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeCard, 'learning')}
                      className="btn-press px-4 py-2.5 text-xs font-semibold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                    >
                      {c.stillLearningBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeCard, 'mastered')}
                      className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-sm"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {c.masteredBtn}
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-center text-slate-400">{c.shortcuts}</p>
              </div>
            )}
          </div>
        )}

        {/* MY DECK TAB */}
        {!loading && tab === 'deck' && (
          <div className="space-y-4 animate-fade-up">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-teal-900/12 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-teal-100 focus:outline-none"
              />
            </div>

            {filteredCards.length === 0 ? (
              <div className="bg-white/90 rounded-3xl border border-teal-900/12 p-12 text-center shadow-xs">
                <p className="text-sm text-slate-600">{c.emptyDeck}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCards.map((card) => {
                  const sm = statusMeta(card.status);
                  return (
                    <div
                      key={card.id}
                      className="card-lift bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display font-bold text-lg text-[#152428]">
                                {card.word}
                              </h3>
                              <button
                                type="button"
                                onClick={() => speak(card.word, `grid-${card.id}`, 1.0)}
                                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                                  speakingKey === `grid-${card.id}`
                                    ? 'bg-[#0F6A6E] text-white'
                                    : 'text-[#0F6A6E] hover:bg-[#EBF4F2]'
                                }`}
                                aria-label={`Pronounce ${card.word}`}
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {card.phonetic && (
                              <p className="text-xs font-mono text-slate-500">{card.phonetic}</p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border shrink-0 ${sm.cls}`}
                          >
                            {sm.label}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-[#0F6A6E]">
                          {card.translation || '—'}
                        </p>

                        {card.exampleSentence && (
                          <div className="p-3 rounded-xl bg-[#F5F7F4] border border-teal-900/9 space-y-1">
                            <p className="text-xs text-[#152428] leading-relaxed italic">
                              “{card.exampleSentence}”
                            </p>
                            {card.exampleTranslation && (
                              <p className="text-[11px] text-slate-500">
                                {card.exampleTranslation}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-mono text-slate-400 truncate">
                          {card.level} · {card.deckName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={regeneratingId === card.id}
                            onClick={() => handleRegenerateCardExample(card)}
                            className="p-1.5 rounded-lg text-[#0F6A6E] hover:bg-[#EBF4F2] cursor-pointer disabled:opacity-50"
                            title={c.newAiExampleBtn}
                          >
                            {regeneratingId === card.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(card)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title={c.editCardTitle}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {pendingDeleteId === card.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteCard(card.id)}
                                className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 rounded-md cursor-pointer"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] text-slate-500 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(card.id)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                              title={c.confirmDelete}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* IMPORT FROM LESSONS TAB */}
        {!loading && tab === 'lessons' && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-600">{c.lessonsSubtitle}</p>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', ...LEVELS] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLessonFilterLevel(lvl)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
                      lessonFilterLevel === lvl
                        ? 'bg-[#0F6A6E] text-white'
                        : 'bg-white text-slate-600 border border-teal-900/12 hover:bg-[#EBF4F2]'
                    }`}
                  >
                    {lvl === 'ALL' ? c.allLevels : lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {lessonVocabList.map(({ lesson, item }, idx) => {
                const alreadyAdded = existingWordSet.has(item.word.trim().toLowerCase());
                return (
                  <div
                    key={`${lesson.id}-${item.word}-${idx}`}
                    className="bg-white rounded-2xl border border-teal-900/12 p-4 shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-base text-[#152428]">
                            {item.word}
                          </span>
                          <button
                            type="button"
                            onClick={() => speak(item.word, `ls-${lesson.id}-${idx}`, 1.0)}
                            className="p-1 text-[#0F6A6E] hover:bg-[#EBF4F2] rounded cursor-pointer"
                            aria-label={`Pronounce ${item.word}`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-[11px] font-mono text-[#0F6A6E] bg-[#EBF4F2] px-2 py-0.5 rounded">
                          {lesson.level}
                        </span>
                      </div>
                      {item.pronunciation && (
                        <p className="text-xs font-mono text-slate-400">{item.pronunciation}</p>
                      )}
                      <p className="text-sm text-[#0F6A6E] font-medium mt-1">
                        {tLoc(item.translation, lang)}
                      </p>
                      {item.example && (
                        <p className="text-xs text-slate-500 italic mt-1">{item.example}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => handleAddFromLesson(lesson, item)}
                      className={`btn-press w-full py-2 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 ${
                        alreadyAdded
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                          : 'bg-[#EBF4F2] hover:bg-[#0F6A6E] text-[#0F6A6E] hover:text-white cursor-pointer'
                      }`}
                    >
                      {alreadyAdded ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {c.addedFromLesson}
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          {c.addFromLesson}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT FLASHCARD BUILDER MODAL */}
      {showBuilder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D191C]/65 backdrop-blur-sm p-4"
          onClick={() => {
            if (!saving && !aiBusy) setShowBuilder(false);
          }}
        >
          <div
            className="w-full max-w-[580px] max-h-[92vh] overflow-y-auto bg-white rounded-3xl border border-teal-900/12 shadow-2xl shadow-teal-950/30 p-6 sm:p-7 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display font-bold text-xl text-[#152428]">
                  {editingId ? c.editCardTitle : c.createCardTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{c.aiHint}</p>
              </div>
              <button
                type="button"
                disabled={saving || aiBusy}
                onClick={() => setShowBuilder(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveCard} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.wordLabel} *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={word}
                      onChange={(e) => setWord(e.target.value)}
                      placeholder={c.wordPlaceholder}
                      className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-teal-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => speak(word, 'builder-word', 1.0)}
                      disabled={!word.trim()}
                      className="px-3 rounded-xl bg-[#EBF4F2] text-[#0F6A6E] hover:bg-teal-100/75 disabled:opacity-40 cursor-pointer"
                      aria-label="Preview pronunciation"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.levelLabel}
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as CefrLevel)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:outline-none"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                disabled={aiBusy || !word.trim()}
                onClick={handleGenerateInForm}
                className="w-full btn-press inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-[#EBF4F2] to-[#ECFEFF] hover:from-teal-100 hover:to-amber-50 text-[#0F6A6E] border border-teal-700/22 cursor-pointer disabled:opacity-50"
              >
                {aiBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#2A9D8F]" />
                )}
                {aiBusy ? c.aiGenerating : c.aiGenerateBtn}
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.translationLabel}
                  </label>
                  <input
                    type="text"
                    value={translation}
                    onChange={(e) => setTranslation(e.target.value)}
                    placeholder={c.translationPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-teal-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.deckLabel}
                  </label>
                  <input
                    type="text"
                    list="fluentup-deck-suggestions"
                    value={deckName}
                    onChange={(e) => setDeckName(e.target.value)}
                    placeholder={c.deckPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-teal-100 focus:outline-none"
                  />
                  <datalist id="fluentup-deck-suggestions">
                    <option value="General" />
                    <option value="Travel" />
                    <option value="Business" />
                    <option value="Daily Conversation" />
                    {deckNames.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.phoneticLabel}
                  </label>
                  <input
                    type="text"
                    value={phonetic}
                    onChange={(e) => setPhonetic(e.target.value)}
                    placeholder="/rɪˈzɪl.jənt/"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#152428] mb-1">
                    {c.partOfSpeechLabel}
                  </label>
                  <input
                    type="text"
                    value={partOfSpeech}
                    onChange={(e) => setPartOfSpeech(e.target.value)}
                    placeholder="adjective / noun / verb"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {c.exampleLabel}
                </label>
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={exampleSentence}
                    onChange={(e) => setExampleSentence(e.target.value)}
                    placeholder="She remained resilient despite all the challenges."
                    className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-teal-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!exampleSentence.trim()}
                    onClick={() => speak(exampleSentence, 'builder-ex', 0.95)}
                    className="px-3 rounded-xl bg-[#EBF4F2] text-[#0F6A6E] hover:bg-teal-100/75 disabled:opacity-40 cursor-pointer self-stretch"
                    aria-label="Preview example audio"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {c.exampleTransLabel}
                </label>
                <input
                  type="text"
                  value={exampleTranslation}
                  onChange={(e) => setExampleTranslation(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {c.tipLabel}
                </label>
                <input
                  type="text"
                  value={tip}
                  onChange={(e) => setTip(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowBuilder(false)}
                  className="btn-press px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  {c.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-aurora inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {c.saveCardBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
