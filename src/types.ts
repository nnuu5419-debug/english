export type Lang = 'kg' | 'ru' | 'en';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type UserRole = 'student' | 'teacher' | 'admin';

export interface LocalizedText {
  kg: string;
  ru: string;
  en: string;
}

export interface VocabItem {
  word: string;
  pronunciation: string;
  translation: LocalizedText;
  example: string;
}

export interface PracticeTask {
  id: string;
  prompt: LocalizedText;
  answer: string;
  hint: LocalizedText;
}

export type QuestionType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'word_order'
  | 'en_to_kg'
  | 'kg_to_en'
  | 'grammar';

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: LocalizedText;
  options?: string[];
  words?: string[];
  correctAnswer: string;
  explanation: LocalizedText;
}

export interface Lesson {
  id: string;
  courseId: string;
  level: CefrLevel;
  order: number;
  title: LocalizedText;
  summary: LocalizedText;
  explanation: LocalizedText;
  durationMinutes: number;
  videoUrl: string;
  videoDuration: string;
  thumbnailUrl?: string;
  vocabulary: VocabItem[];
  grammarTitle: LocalizedText;
  grammarRule: LocalizedText;
  examples: { en: string; translation: LocalizedText }[];
  practiceTasks: PracticeTask[];
  quiz: QuizQuestion[];
  passScore: number;
  createdAt: string;
}

export interface Course {
  id: string;
  level: CefrLevel;
  order: number;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  imageUrl: string;
  estimatedHours: number;
  skills: LocalizedText[];
}

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  currentLevel: CefrLevel;
  avatarUrl: string;
  bio: string;
  joinedAt: string;
  preferredLang: Lang;
}

export interface TestResult {
  id: string;
  userId: string;
  lessonId: string;
  level: CefrLevel;
  score: number;
  correctCount: number;
  wrongCount: number;
  totalQuestions: number;
  passed: boolean;
  details: {
    questionId: string;
    prompt: LocalizedText;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: LocalizedText;
  }[];
  completedAt: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  type: 'lesson_completed' | 'quiz_passed' | 'quiz_failed' | 'certificate_earned' | 'video_watched' | 'registered';
  message: LocalizedText;
  createdAt: string;
}

export interface Certificate {
  id: string;
  certificateNumber: string;
  userId: string;
  userFullName: string;
  level: CefrLevel;
  courseTitle: LocalizedText;
  issuedAt: string;
  averageScore: number;
}

export interface CustomDailyGoal {
  id: string;
  title: string;
  target: number;
  current: number;
  date: string;
}

export interface StudyStreakInfo {
  currentStreak: number;
  longestStreak: number;
  dailyTargetMinutes: number;
  todayMinutes: number;
  dailyTargetLessons: number;
  todayLessons: number;
  dailyTargetPronunciations: number;
  todayPronunciations: number;
  dailyChecklist: CustomDailyGoal[];
  weeklyDays: { date: string; minutes: number; active: boolean }[];
}

export interface ProgressSnapshot {
  completedLessonIds: string[];
  watchedVideoLessonIds: string[];
  testResults: TestResult[];
  certificates: Certificate[];
  activities: ActivityItem[];
  levelProgress: Record<CefrLevel, { completed: number; total: number; percent: number; avgScore: number }>;
  overallPercent: number;
  averageScore: number;
  currentLevel: CefrLevel;
  studyStreak: StudyStreakInfo;
}

export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalLessons: number;
  totalTestsTaken: number;
  averagePassRate: number;
  certificatesIssued: number;
  levelDistribution: { level: CefrLevel; students: number; lessons: number; passRate: number }[];
}

export interface SiteImages {
  heroImageUrl: string;
  aboutImageUrl: string;
  aiImageUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type FlashcardStatus = 'new' | 'learning' | 'mastered';

export interface Flashcard {
  id: string;
  userId: string;
  word: string;
  translation: string;
  phonetic: string;
  partOfSpeech: string;
  exampleSentence: string;
  exampleTranslation: string;
  tip?: string;
  level: CefrLevel;
  deckName: string;
  status: FlashcardStatus;
  reviewCount: number;
  createdAt: string;
}

export interface FlashcardAiSuggestion {
  phonetic: string;
  partOfSpeech: string;
  suggestedTranslation: string;
  exampleSentence: string;
  exampleTranslation: string;
  tip: string;
}

export interface PronunciationWordFeedback {
  word: string;
  status: 'correct' | 'minor' | 'issue';
  note: string;
}

export interface PronunciationEvaluation {
  transcript: string;
  overallScore: number;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  verdict: 'excellent' | 'good' | 'practice';
  summaryFeedback: string;
  tip: string;
  words: PronunciationWordFeedback[];
}

export type PageRoute =
  | 'home'
  | 'courses'
  | 'lesson'
  | 'flashcards'
  | 'dashboard'
  | 'profile'
  | 'certificates'
  | 'ai'
  | 'admin'
  | 'about'
  | 'contact'
  | 'login'
  | 'register';
