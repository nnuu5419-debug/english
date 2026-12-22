import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityItem,
  CefrLevel,
  Certificate,
  Course,
  Flashcard,
  Lang,
  Lesson,
  PublicUser,
  TestResult,
  UserRole,
} from '../src/types.ts';
import { fetchStateFromSupabase, isSupabaseReachable, pushStateToSupabase } from './supabase.ts';

export interface StoredUser extends PublicUser {
  passwordSalt: string;
  passwordHash: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminClaimState {
  claimed: boolean;
  email?: string;
  passwordSalt?: string;
  passwordHash?: string;
  claimedAt?: string;
}

export interface CustomGoalItem {
  id: string;
  title: string;
  target: number;
  current: number;
  date: string;
}

export interface StudyGoalRecord {
  dailyTargetMinutes: number;
  dailyTargetLessons?: number;
  dailyTargetPronunciations?: number;
  dailyLog: Record<string, number>;
  pronunciationLog?: Record<string, number>;
  customGoals?: CustomGoalItem[];
}

export interface SiteImages {
  heroImageUrl: string;
  aboutImageUrl: string;
  aiImageUrl: string;
}

export const DEFAULT_SITE_IMAGES: SiteImages = {
  heroImageUrl: '/src/assets/images/hero_fluentup_students_1797841373765.jpg',
  aboutImageUrl: '/src/assets/images/about_campus_study_1797841374281.jpg',
  aiImageUrl: '/src/assets/images/course_b1_intermediate_1797841373198.jpg',
};

export interface FluentUpDatabase {
  version: number;
  adminClaim: AdminClaimState;
  users: StoredUser[];
  courses: Course[];
  lessons: Lesson[];
  completedLessons: Record<string, string[]>;
  watchedVideos: Record<string, string[]>;
  testResults: TestResult[];
  certificates: Certificate[];
  activities: ActivityItem[];
  contactMessages: ContactMessage[];
  flashcards: Flashcard[];
  studyGoals: Record<string, StudyGoalRecord>;
  siteImages?: SiteImages;
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const SEED_DB_FILE = path.resolve(process.cwd(), 'data', 'fluentup.json');
const DATA_DIR = IS_VERCEL ? '/tmp/easy-english-data' : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'fluentup.json');

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function toPublicUser(user: StoredUser): PublicUser {
  const { passwordHash: _ph, passwordSalt: _ps, ...pub } = user;
  return pub;
}

export const LEVEL_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

function createInitialCourses(): Course[] {
  return [
    {
      id: 'course-a1',
      level: 'A1',
      order: 1,
      title: {
        kg: 'A1 — Баштапкы деңгээл (Beginner)',
        ru: 'A1 — Начальный уровень (Beginner)',
        en: 'A1 — Beginner Foundation',
      },
      subtitle: {
        kg: 'Нөлдөн баштап эркин таанышуу жана күнүмдүк сүйлөшүү',
        ru: 'С нуля до уверенного знакомства и базового общения',
        en: 'Start from zero with confident greetings and daily phrases',
      },
      description: {
        kg: 'Англис тилинин негизги сөздөрү, туура айтылышы, To Be этиши жана күнүмдүк турмушта керек болгон жөнөкөй сүйлөмдөрдү түзүү.',
        ru: 'Базовая лексика, правильное произношение, глагол To Be и построение простых предложений для повседневной жизни.',
        en: 'Master essential vocabulary, pronunciation, the verb To Be, and simple sentence structures for everyday conversations.',
      },
      imageUrl: '/src/assets/images/course_a1_beginner_1797841373221.jpg',
      estimatedHours: 18,
      skills: [
        { kg: 'Таанышуу жана саламдашуу', ru: 'Знакомство и приветствия', en: 'Greetings & introductions' },
        { kg: 'Жөнөкөй грамматика (To Be)', ru: 'Простая грамматика (To Be)', en: 'Core grammar (To Be)' },
        { kg: '200+ негизги сөздөр', ru: '200+ базовых слов', en: '200+ core words' },
      ],
    },
    {
      id: 'course-a2',
      level: 'A2',
      order: 2,
      title: {
        kg: 'A2 — Элементардык деңгээл (Elementary)',
        ru: 'A2 — Элементарный уровень (Elementary)',
        en: 'A2 — Elementary Fluency',
      },
      subtitle: {
        kg: 'Өткөн жана келер чак, саякат жана дүкөндө сүйлөшүү',
        ru: 'Прошедшее и будущее время, путешествия и покупки',
        en: 'Past & future tenses, travel conversations, and shopping',
      },
      description: {
        kg: 'Күнүмдүк иш-аракеттерди сүрөттөө, өткөн окуялар жөнүндө айтып берүү жана келечек пландарды англисче түшүндүрүү.',
        ru: 'Описание ежедневных дел, рассказ о прошлых событиях и объяснение планов на будущее на английском языке.',
        en: 'Describe daily routines, talk about past experiences, and share your plans for the future clearly.',
      },
      imageUrl: '/src/assets/images/hero_fluentup_students_1797841373765.jpg',
      estimatedHours: 24,
      skills: [
        { kg: 'Past Simple & Future', ru: 'Past Simple и Future', en: 'Past Simple & Future' },
        { kg: 'Саякат жана багыт суроо', ru: 'Путешествия и навигация', en: 'Travel & directions' },
        { kg: 'Кыска диалогдор', ru: 'Короткие диалоги', en: 'Everyday dialogues' },
      ],
    },
    {
      id: 'course-b1',
      level: 'B1',
      order: 3,
      title: {
        kg: 'B1 — Орто деңгээл (Intermediate)',
        ru: 'B1 — Средний уровень (Intermediate)',
        en: 'B1 — Intermediate Confidence',
      },
      subtitle: {
        kg: 'Ой-пикир билдирүү, жумуш интервьюсу жана татаал чактар',
        ru: 'Выражение мнения, собеседования и сложные времена',
        en: 'Express opinions, ace job interviews, and use complex tenses',
      },
      description: {
        kg: 'Present Perfect, шарттуу сүйлөмдөр (Conditionals) жана талкууларга ишенимдүү катышуу үчүн практикалык сабактар.',
        ru: 'Present Perfect, условные предложения (Conditionals) и практика уверенного участия в обсуждениях.',
        en: 'Build natural fluency with Present Perfect, conditionals, and real-world workplace communication.',
      },
      imageUrl: '/src/assets/images/course_b1_intermediate_1797841373198.jpg',
      estimatedHours: 32,
      skills: [
        { kg: 'Present Perfect чак', ru: 'Время Present Perfect', en: 'Present Perfect tense' },
        { kg: 'Жумуш жана билим', ru: 'Работа и учёба', en: 'Work & study English' },
        { kg: 'Пикир алмашуу', ru: 'Аргументация мнения', en: 'Opinion & debate' },
      ],
    },
    {
      id: 'course-b2',
      level: 'B2',
      order: 4,
      title: {
        kg: 'B2 — Жогорку орто (Upper-Intermediate)',
        ru: 'B2 — Выше среднего (Upper-Intermediate)',
        en: 'B2 — Upper-Intermediate Mastery',
      },
      subtitle: {
        kg: 'Эл аралык экзамендерге, презентацияларга жана академиялык жазууга даярдык',
        ru: 'Подготовка к международным экзаменам, презентациям и письму',
        en: 'Prepare for global exams, presentations, and academic writing',
      },
      description: {
        kg: 'Passive Voice, Reported Speech, фразалык этиштер жана татаал макалаларды эркин түшүнүү.',
        ru: 'Passive Voice, Reported Speech, фразовые глаголы и свободное понимание сложных статей.',
        en: 'Master passive structures, reported speech, phrasal verbs, and analytical reading strategies.',
      },
      imageUrl: '/src/assets/images/about_campus_study_1797841374281.jpg',
      estimatedHours: 38,
      skills: [
        { kg: 'Passive & Reported Speech', ru: 'Passive и Reported Speech', en: 'Passive & Reported Speech' },
        { kg: 'Бизнес презентация', ru: 'Бизнес-презентации', en: 'Business presentations' },
        { kg: 'Эссе жана аргумент', ru: 'Эссе и аргументация', en: 'Structured essays' },
      ],
    },
    {
      id: 'course-c1',
      level: 'C1',
      order: 5,
      title: {
        kg: 'C1 — Жогорку деңгээл (Advanced)',
        ru: 'C1 — Продвинутый уровень (Advanced)',
        en: 'C1 — Advanced Proficiency',
      },
      subtitle: {
        kg: 'Эркин кесиптик англис тили, идиомалар жана терең стилистика',
        ru: 'Свободный профессиональный английский, идиомы и стилистика',
        en: 'Near-native precision, idioms, negotiation, and nuanced style',
      },
      description: {
        kg: 'Эл аралык сүйлөшүүлөр, инверсия, татаал идиомалар жана так академиялык же жетекчилик стили.',
        ru: 'Международные переговоры, инверсия, сложные идиомы и точный академический и деловой стиль.',
        en: 'Refine rhetorical nuance, inversion structures, diplomatic framing, and executive communication.',
      },
      imageUrl: '/src/assets/images/course_c1_advanced_1797841374000.jpg',
      estimatedHours: 42,
      skills: [
        { kg: 'Сүйлөшүүлөр жана лидерлик', ru: 'Переговоры и лидерство', en: 'Negotiation & leadership' },
        { kg: 'Инверсия жана акцент', ru: 'Инверсия и эмфаза', en: 'Inversion & emphasis' },
        { kg: 'Идиомалар жана тон', ru: 'Идиомы и регистры речи', en: 'Idioms & register' },
      ],
    },
  ];
}

function createInitialLessons(): Omit<Lesson, 'quiz'>[] {
  const now = new Date().toISOString();
  return [
    // A1 Lessons (3 rich lessons)
    {
      id: 'lesson-a1-1',
      courseId: 'course-a1',
      level: 'A1',
      order: 1,
      title: {
        kg: 'Саламдашуу жана өзүңдү тааныштыруу',
        ru: 'Приветствие и знакомство',
        en: 'Greetings & Introducing Yourself',
      },
      summary: {
        kg: 'Англисче саламдашуунун негизги формалары жана «To Be» этишинин колдонулушу.',
        ru: 'Основные формы приветствия на английском и использование глагола «To Be».',
        en: 'Essential English greetings and how to use the verb “To Be” naturally.',
      },
      explanation: {
        kg: 'Англис тилинде өзүңдү тааныштыруу үчүн «My name is...» же «I am...» конструкцияларын колдонобуз. Күн ичиндеги убакытка жараша Good morning (эртең менен), Good afternoon (күндүз) жана Good evening (кечинде) деп саламдашат.',
        ru: 'Чтобы представиться на английском, используют фразы «My name is...» или «I am...». В зависимости от времени суток говорят Good morning (утром), Good afternoon (днём) и Good evening (вечером).',
        en: 'To introduce yourself in English, use “My name is...” or “I am...”. Choose greetings by time of day: Good morning, Good afternoon, and Good evening.',
      },
      durationMinutes: 15,
      videoUrl: '',
      videoDuration: '06:20',
      vocabulary: [
        {
          word: 'Hello / Hi',
          pronunciation: '/həˈloʊ/',
          translation: { kg: 'Салам', ru: 'Привет / Здравствуйте', en: 'A friendly greeting' },
          example: 'Hello! Nice to meet you.',
        },
        {
          word: 'Name',
          pronunciation: '/neɪm/',
          translation: { kg: 'Ат / ысым', ru: 'Имя', en: 'What someone is called' },
          example: 'My name is Aibek.',
        },
        {
          word: 'Student',
          pronunciation: '/ˈstuːdənt/',
          translation: { kg: 'Окуучу / студент', ru: 'Студент / ученик', en: 'A person who studies' },
          example: 'I am a student from Bishkek.',
        },
        {
          word: 'Morning',
          pronunciation: '/ˈmɔːrnɪŋ/',
          translation: { kg: 'Эртең менен', ru: 'Утро', en: 'Early part of the day' },
          example: 'Good morning, teacher!',
        },
        {
          word: 'Friend',
          pronunciation: '/frend/',
          translation: { kg: 'Дос', ru: 'Друг', en: 'Someone you like and trust' },
          example: 'She is my best friend.',
        },
      ],
      grammarTitle: {
        kg: 'To Be этиши (am / is / are)',
        ru: 'Глагол To Be (am / is / are)',
        en: 'The Verb “To Be” (am / is / are)',
      },
      grammarRule: {
        kg: 'I + am (Мен) · He / She / It + is (Ал) · You / We / They + are (Сиз / Биз / Алар). Терс сүйлөмдө «not» кошулат: I am not, She is not (isn’t).',
        ru: 'I + am (Я) · He / She / It + is (Он / Она / Оно) · You / We / They + are (Ты/Вы / Мы / Они). В отрицании добавляется «not».',
        en: 'Use “am” with I, “is” with he/she/it, and “are” with you/we/they. Add “not” to form negatives.',
      },
      examples: [
        {
          en: 'I am happy to learn English.',
          translation: {
            kg: 'Мен англис тилин үйрөнүп жатканыма кубанычтамын.',
            ru: 'Я рад изучать английский язык.',
            en: 'I am glad to be learning English.',
          },
        },
        {
          en: 'They are from Kyrgyzstan.',
          translation: {
            kg: 'Алар Кыргызстандан.',
            ru: 'Они из Кыргызстана.',
            en: 'They come from Kyrgyzstan.',
          },
        },
        {
          en: 'Where are you from?',
          translation: {
            kg: 'Сиз кайдан болосуз?',
            ru: 'Откуда вы?',
            en: 'Asking someone’s hometown or country.',
          },
        },
      ],
      practiceTasks: [
        {
          id: 'p-a1-1-1',
          prompt: {
            kg: 'Бош орунду толтуруңуз: "She ___ a doctor."',
            ru: 'Заполните пропуск: "She ___ a doctor."',
            en: 'Fill in the blank: "She ___ a doctor."',
          },
          answer: 'is',
          hint: {
            kg: 'He / She / It менен «is» колдонулат.',
            ru: 'С He / She / It используется «is».',
            en: 'Use “is” with third-person singular.',
          },
        },
        {
          id: 'p-a1-1-2',
          prompt: {
            kg: 'Англисче которуңуз: "Менин атым Алия."',
            ru: 'Переведите на английский: "Меня зовут Алия."',
            en: 'Translate to English: "My name is Aliya."',
          },
          answer: 'My name is Aliya',
          hint: {
            kg: '«My name is ...» формасын колдонуңуз.',
            ru: 'Используйте формулу «My name is ...».',
            en: 'Start with “My name is”.',
          },
        },
      ],
      passScore: 60,
      createdAt: now,
    },
    {
      id: 'lesson-a1-2',
      courseId: 'course-a1',
      level: 'A1',
      order: 2,
      title: {
        kg: 'Күнүмдүк иштер — Present Simple',
        ru: 'Повседневные дела — Present Simple',
        en: 'Daily Routines — Present Simple',
      },
      summary: {
        kg: 'Күн сайын кайталануучу иштер жөнүндө айтуу жана «-s» мүчөсүн туура кошуу.',
        ru: 'Рассказ о ежедневных действиях и правило добавления окончания «-s».',
        en: 'Talk about habits and daily schedules using Present Simple accurately.',
      },
      explanation: {
        kg: 'Present Simple дайыма болуп туруучу адаттарды, чындыктарды жана күнүмдүк режимди билдирет. I/You/We/They менен этиш өзгөрбөйт, ал эми He/She/It менен этишке «-s» же «-es» уланат.',
        ru: 'Present Simple описывает привычки, факты и распорядок дня. С I/You/We/They глагол не меняется, а с He/She/It добавляется «-s» или «-es».',
        en: 'Present Simple expresses routines, habits, and general truths. Add “-s” or “-es” for he/she/it.',
      },
      durationMinutes: 18,
      videoUrl: '',
      videoDuration: '07:45',
      vocabulary: [
        { word: 'Wake up', pronunciation: '/weɪk ʌp/', translation: { kg: 'Ойгонуу', ru: 'Просыпаться', en: 'Stop sleeping' }, example: 'I wake up at 7 AM.' },
        { word: 'Study', pronunciation: '/ˈstʌdi/', translation: { kg: 'Окуу / үйрөнүү', ru: 'Учиться', en: 'Learn a subject' }, example: 'We study English every day.' },
        { word: 'Work', pronunciation: '/wɜːrk/', translation: { kg: 'Иштөө', ru: 'Работать', en: 'Do a job' }, example: 'He works in an office.' },
        { word: 'Breakfast', pronunciation: '/ˈbrekfəst/', translation: { kg: 'Эртең мененки тамак', ru: 'Завтрак', en: 'Morning meal' }, example: 'She eats breakfast at eight.' },
      ],
      grammarTitle: {
        kg: 'Present Simple эрежеси (Do / Does)',
        ru: 'Правило Present Simple (Do / Does)',
        en: 'Present Simple with Do / Does',
      },
      grammarRule: {
        kg: 'Суроо берүү үчүн I/You/We/They -> Do, He/She/It -> Does колдонулат. Мисалы: Do you live here? Does he like tea?',
        ru: 'Для вопросов с I/You/We/They используется Do, а с He/She/It — Does.',
        en: 'Use “do” or “does” at the beginning of yes/no questions in the present simple.',
      },
      examples: [
        { en: 'I drink green tea every morning.', translation: { kg: 'Мен күн сайын эртең менен көк чай ичем.', ru: 'Я пью зелёный чай каждое утро.', en: 'Daily morning habit.' } },
        { en: 'Does she read books?', translation: { kg: 'Ал китеп окуйбу?', ru: 'Она читает книги?', en: 'Question about a third-person habit.' } },
      ],
      practiceTasks: [
        {
          id: 'p-a1-2-1',
          prompt: {
            kg: 'Туура формасын жазыңыз: "He ___ (work) in IT."',
            ru: 'Напишите правильную форму: "He ___ (work) in IT."',
            en: 'Write the right verb form: "He ___ (work) in IT."',
          },
          answer: 'works',
          hint: { kg: 'He менен этишке -s кошулат.', ru: 'С He к глаголу добавляется -s.', en: 'Third-person singular takes -s.' },
        },
      ],
      passScore: 60,
      createdAt: now,
    },
    {
      id: 'lesson-a1-3',
      courseId: 'course-a1',
      level: 'A1',
      order: 3,
      title: {
        kg: 'Үй-бүлө, сандар жана сатып алуу',
        ru: 'Семья, числа и покупки',
        en: 'Family, Numbers & Shopping',
      },
      summary: {
        kg: 'Үй-бүлө мүчөлөрү, бааны суроо жана There is / There are түзүлүшү.',
        ru: 'Члены семьи, вопросы о цене и конструкция There is / There are.',
        en: 'Talk about family, ask prices, and use “There is / There are”.',
      },
      explanation: {
        kg: 'Бир нерсенин бар экенин айтуу үчүн жекеликте «There is», көптүктө «There are» колдонобуз. Дүкөндө бааны суроо үчүн «How much is this?» деп айтылат.',
        ru: 'Чтобы сказать, что что-то где-то есть, используют «There is» (ед. ч.) и «There are» (мн. ч.). Чтобы узнать цену: «How much is this?».',
        en: 'Use “There is” for singular items and “There are” for plural items. Ask “How much is this?” when shopping.',
      },
      durationMinutes: 16,
      videoUrl: '',
      videoDuration: '05:50',
      vocabulary: [
        { word: 'Family', pronunciation: '/ˈfæməli/', translation: { kg: 'Үй-бүлө', ru: 'Семья', en: 'Parents and children' }, example: 'I have a big family.' },
        { word: 'Brother', pronunciation: '/ˈbrʌðər/', translation: { kg: 'Ага / ини', ru: 'Брат', en: 'Male sibling' }, example: 'My brother is twenty.' },
        { word: 'Price', pronunciation: '/praɪs/', translation: { kg: 'Баасы', ru: 'Цена', en: 'Cost of an item' }, example: 'The price is very good.' },
        { word: 'Bookshop', pronunciation: '/ˈbʊkʃɒp/', translation: { kg: 'Китеп дүкөнү', ru: 'Книжный магазин', en: 'Store selling books' }, example: 'There is a bookshop nearby.' },
      ],
      grammarTitle: {
        kg: 'There is / There are',
        ru: 'Конструкция There is / There are',
        en: 'There is vs. There are',
      },
      grammarRule: {
        kg: 'Бир буюм: There is a book. Көп буюм: There are two books.',
        ru: 'Один предмет: There is a book. Несколько предметов: There are two books.',
        en: 'Singular noun -> There is. Plural noun -> There are.',
      },
      examples: [
        { en: 'How much is this blue jacket?', translation: { kg: 'Бул көк куртка канча турат?', ru: 'Сколько стоит эта синяя куртка?', en: 'Asking the price of one item.' } },
        { en: 'There are five people in my family.', translation: { kg: 'Менин үй-бүлөмдө беш адам бар.', ru: 'В моей семье пять человек.', en: 'Describing family size.' } },
      ],
      practiceTasks: [
        {
          id: 'p-a1-3-1',
          prompt: {
            kg: 'Толтуруңуз: "There ___ three apples on the table."',
            ru: 'Заполните: "There ___ three apples on the table."',
            en: 'Complete: "There ___ three apples on the table."',
          },
          answer: 'are',
          hint: { kg: 'Three apples — көптүк түр.', ru: 'Three apples — множественное число.', en: 'Plural subject requires “are”.' },
        },
      ],
      passScore: 60,
      createdAt: now,
    },
    // A2 Lesson
    {
      id: 'lesson-a2-1',
      courseId: 'course-a2',
      level: 'A2',
      order: 1,
      title: {
        kg: 'Өткөн окуялар — Past Simple',
        ru: 'Прошлые события — Past Simple',
        en: 'Talking About the Past — Past Simple',
      },
      summary: {
        kg: 'Туруктуу (-ed) жана туура эмес этиштерди өткөн чакта колдонуу.',
        ru: 'Правильные (-ed) и неправильные глаголы в прошедшем времени.',
        en: 'Master regular (-ed) and irregular verbs to tell past stories.',
      },
      explanation: {
        kg: 'Past Simple өтүп кеткен жана бүткөн иш-аракеттерди (yesterday, last week, in 2024) сүрөттөйт. Туруктуу этиштерге «-ed» кошулат (visited, played), ал эми туура эмес этиштер өзгөрөт (go -> went, see -> saw).',
        ru: 'Past Simple описывает завершённые действия в прошлом. К правильным глаголам добавляется «-ed», а неправильные нужно запоминать (go -> went, see -> saw).',
        en: 'Use Past Simple for finished actions at a specific time in the past. Regular verbs take “-ed”, while irregular verbs change form.',
      },
      durationMinutes: 20,
      videoUrl: '',
      videoDuration: '08:15',
      vocabulary: [
        { word: 'Yesterday', pronunciation: '/ˈjestərdeɪ/', translation: { kg: 'Кечээ', ru: 'Вчера', en: 'The day before today' }, example: 'We met yesterday.' },
        { word: 'Trip', pronunciation: '/trɪp/', translation: { kg: 'Саякат', ru: 'Поездка', en: 'A short journey' }, example: 'The trip to Issyk-Kul was great.' },
        { word: 'Visit', pronunciation: '/ˈvɪzɪt/', translation: { kg: 'Баруу / зыярат кылуу', ru: 'Посетить', en: 'Go to see a place or person' }, example: 'I visited my grandparents.' },
      ],
      grammarTitle: {
        kg: 'Past Simple жана Did жардамчы этиши',
        ru: 'Past Simple и вспомогательный глагол Did',
        en: 'Past Simple Questions with “Did”',
      },
      grammarRule: {
        kg: 'Суроо жана терс сүйлөмдө «did / didn’t» колдонулуп, негизги этиш баштапкы формасына кайтат: Did you go? I didn’t see.',
        ru: 'В вопросах и отрицаниях используется did / didn’t, а основной глагол возвращается в первую форму.',
        en: 'In negatives and questions, use “did / didn’t” + base verb.',
      },
      examples: [
        { en: 'We went to Osh last summer.', translation: { kg: 'Биз өткөн жайда Ошко бардык.', ru: 'Прошлым летом мы ездили в Ош.', en: 'Irregular verb “go” becomes “went”.' } },
        { en: 'Did you finish the lesson?', translation: { kg: 'Сабакты бүтүрдүңүзбү?', ru: 'Вы закончили урок?', en: 'Past Simple yes/no question.' } },
      ],
      practiceTasks: [
        {
          id: 'p-a2-1-1',
          prompt: {
            kg: 'Өткөн чак формасын жазыңыз: "go" -> ___',
            ru: 'Напишите форму прошедшего времени: "go" -> ___',
            en: 'Write the past tense of “go”: ___',
          },
          answer: 'went',
          hint: { kg: 'Туура эмес этиш (irregular verb).', ru: 'Неправильный глагол.', en: 'It is an irregular verb.' },
        },
      ],
      passScore: 60,
      createdAt: now,
    },
    {
      id: 'lesson-a2-2',
      courseId: 'course-a2',
      level: 'A2',
      order: 2,
      title: {
        kg: 'Келечек пландар — Going to & Will',
        ru: 'Планы на будущее — Going to и Will',
        en: 'Future Plans — Going to & Will',
      },
      summary: {
        kg: 'Алдын ала пландалган иштер менен тез чечимдердин айырмасы.',
        ru: 'Разница между запланированными действиями и спонтанными решениями.',
        en: 'Distinguish planned intentions from spontaneous decisions.',
      },
      explanation: {
        kg: 'Алдын ала чечилген пландар үчүн «be going to» колдонулат (I am going to study abroad). Сүйлөө учурундагы тез чечим же убада үчүн «will» колдонулат (I will help you!).',
        ru: 'Для заранее продуманных планов используется «be going to», а для спонтанных решений и обещаний — «will».',
        en: 'Use “be going to” for prior plans and “will” for instant decisions, offers, or promises.',
      },
      durationMinutes: 19,
      videoUrl: '',
      videoDuration: '07:10',
      vocabulary: [
        { word: 'Tomorrow', pronunciation: '/təˈmɔːroʊ/', translation: { kg: 'Эртең', ru: 'Завтра', en: 'The day after today' }, example: 'Tomorrow will be sunny.' },
        { word: 'Plan', pronunciation: '/plæn/', translation: { kg: 'План / ниет', ru: 'План', en: 'Decided arrangement' }, example: 'What is your weekend plan?' },
        { word: 'Promise', pronunciation: '/ˈprɒmɪs/', translation: { kg: 'Убада', ru: 'Обещание', en: 'Commitment to do something' }, example: 'I promise I will call you.' },
      ],
      grammarTitle: {
        kg: 'be going to vs. will',
        ru: 'Сравнение be going to и will',
        en: 'Comparing “be going to” & “will”',
      },
      grammarRule: {
        kg: 'План: I am going to learn B1. Убада / тез чечим: I will send you the file now.',
        ru: 'План: I am going to... Спонтанное решение: I will...',
        en: 'Plan -> be going to. Instant offer/promise -> will.',
      },
      examples: [
        { en: 'She is going to travel to London.', translation: { kg: 'Ал Лондонго саякаттаганы жатат.', ru: 'Она собирается поехать в Лондон.', en: 'Pre-decided travel plan.' } },
        { en: 'Don’t worry, I will help you.', translation: { kg: 'Кабатыр болбоңуз, мен жардам берем.', ru: 'Не волнуйтесь, я помогу вам.', en: 'Instant offer of help.' } },
      ],
      practiceTasks: [
        {
          id: 'p-a2-2-1',
          prompt: {
            kg: 'Тез чечим: "It is cold. I ___ close the window."',
            ru: 'Спонтанное решение: "It is cold. I ___ close the window."',
            en: 'Instant decision: "It is cold. I ___ close the window."',
          },
          answer: 'will',
          hint: { kg: 'Сүйлөө учурундагы чечим.', ru: 'Решение принято прямо сейчас.', en: 'Decided at the moment of speaking.' },
        },
      ],
      passScore: 60,
      createdAt: now,
    },
    // B1 Lesson
    {
      id: 'lesson-b1-1',
      courseId: 'course-b1',
      level: 'B1',
      order: 1,
      title: {
        kg: 'Тажрыйба жана натыйжа — Present Perfect',
        ru: 'Опыт и результат — Present Perfect',
        en: 'Experience & Results — Present Perfect',
      },
      summary: {
        kg: 'Have/Has + V3 түзүлүшүн өткөн чактан айырмалап туура колдонуу.',
        ru: 'Как отличать Have/Has + V3 от Past Simple в реальной речи.',
        en: 'Connect past experiences to the present with Have/Has + V3.',
      },
      explanation: {
        kg: 'Present Perfect так убактысы маанилүү эмес болгон тажрыйбаны же азыркыга таасир эткен натыйжаны билдирет: I have finished my project! Жыш колдонулган сөздөр: already, yet, ever, never, since, for.',
        ru: 'Present Perfect показывает опыт без точного времени или результат, важный сейчас. Маркеры: already, yet, ever, never, since, for.',
        en: 'Use Present Perfect for life experiences and actions with present relevance. Signal words include already, yet, ever, never, since, and for.',
      },
      durationMinutes: 22,
      videoUrl: '',
      videoDuration: '09:30',
      vocabulary: [
        { word: 'Experience', pronunciation: '/ɪkˈspɪəriəns/', translation: { kg: 'Тажрыйба', ru: 'Опыт', en: 'Knowledge gained from doing' }, example: 'She has five years of experience.' },
        { word: 'Already', pronunciation: '/ɔːlˈredi/', translation: { kg: 'Эбак / буга чейин эле', ru: 'Уже', en: 'Before now' }, example: 'I have already passed the test.' },
        { word: 'Improve', pronunciation: '/ɪmˈpruːv/', translation: { kg: 'Жакшыртуу', ru: 'Улучшать', en: 'Make better' }, example: 'My speaking has improved a lot.' },
      ],
      grammarTitle: {
        kg: 'Have / Has + Past Participle (V3)',
        ru: 'Have / Has + третья форма глагола (V3)',
        en: 'Structure: Have / Has + V3',
      },
      grammarRule: {
        kg: 'I/You/We/They + have + V3 · He/She/It + has + V3. Мисалы: He has completed three courses.',
        ru: 'I/You/We/They + have + V3 · He/She/It + has + V3.',
        en: 'Pair “have/has” with the past participle to form Present Perfect.',
      },
      examples: [
        { en: 'Have you ever visited Almaty?', translation: { kg: 'Сиз качандыр бир кезде Алматыга бардыңыз беле?', ru: 'Вы когда-нибудь бывали в Алматы?', en: 'Asking about life experience.' } },
        { en: 'I have studied English since 2024.', translation: { kg: 'Мен 2024-жылдан бери англис тилин окуп жатам.', ru: 'Я изучаю английский с 2024 года.', en: 'Action starting in the past and continuing now.' } },
      ],
      practiceTasks: [
        {
          id: 'p-b1-1-1',
          prompt: {
            kg: 'Толтуруңуз: "She ___ finished her homework." (have/has)',
            ru: 'Заполните: "She ___ finished her homework." (have/has)',
            en: 'Complete: "She ___ finished her homework." (have/has)',
          },
          answer: 'has',
          hint: { kg: 'She менен «has» колдонулат.', ru: 'С She используется «has».', en: 'Third-person singular takes “has”.' },
        },
      ],
      passScore: 70,
      createdAt: now,
    },
    // B2 Lesson
    {
      id: 'lesson-b2-1',
      courseId: 'course-b2',
      level: 'B2',
      order: 1,
      title: {
        kg: 'Жумуш жана академиялык стиль — Passive Voice',
        ru: 'Деловой и академический стиль — Passive Voice',
        en: 'Formal Writing — Passive Voice',
      },
      summary: {
        kg: 'Иш-аракеттин аткаруучусунан да натыйжасы маанилүү болгон учурлар.',
        ru: 'Когда результат действия важнее его исполнителя.',
        en: 'Shift focus to the result and process using passive structures.',
      },
      explanation: {
        kg: 'Passive Voice (туюк мамиле) «be + V3» формуласы менен түзүлөт. Ал расмий каттарда, жаңылыктарда жана презентацияларда кеңири колдонулат.',
        ru: 'Страдательный залог образуется по формуле «be + V3» и часто встречается в деловой переписке, новостях и отчётах.',
        en: 'Form the passive with “be + past participle (V3)” to emphasize actions, outcomes, and objective reporting.',
      },
      durationMinutes: 25,
      videoUrl: '',
      videoDuration: '10:40',
      vocabulary: [
        { word: 'Implement', pronunciation: '/ˈɪmplɪment/', translation: { kg: 'Ишке ашыруу', ru: 'Внедрять', en: 'Put a plan into effect' }, example: 'The new policy was implemented.' },
        { word: 'Achieve', pronunciation: '/əˈtʃiːv/', translation: { kg: 'Жетишүү', ru: 'Достигать', en: 'Successfully reach a goal' }, example: 'Great results can be achieved.' },
        { word: 'Schedule', pronunciation: '/ˈʃedjuːl/', translation: { kg: 'Жадыбал / пландаштыруу', ru: 'График / назначать', en: 'Arrange a time' }, example: 'The meeting is scheduled for Friday.' },
      ],
      grammarTitle: {
        kg: 'Passive Voice: be + V3',
        ru: 'Passive Voice: be + V3',
        en: 'Passive Formula: be + V3',
      },
      grammarRule: {
        kg: 'Present: is/are + V3 · Past: was/were + V3 · Modal: will/can be + V3.',
        ru: 'Present: is/are + V3 · Past: was/were + V3 · Modal: will/can be + V3.',
        en: 'Conjugate “be” to the required tense and keep the main verb in V3.',
      },
      examples: [
        { en: 'The report was written by our team.', translation: { kg: 'Отчёт биздин команда тарабынан жазылган.', ru: 'Отчёт был написан нашей командой.', en: 'Past passive with agent “by”.' } },
        { en: 'English is spoken worldwide.', translation: { kg: 'Англис тилинде дүйнө жүзү боюнча сүйлөшөт.', ru: 'На английском говорят во всём мире.', en: 'Present passive expressing a global fact.' } },
      ],
      practiceTasks: [
        {
          id: 'p-b2-1-1',
          prompt: {
            kg: 'Passive формасына өткөрүңүз: "The bridge ___ built in 2020."',
            ru: 'Заполните Passive: "The bridge ___ built in 2020."',
            en: 'Complete the passive sentence: "The bridge ___ built in 2020."',
          },
          answer: 'was',
          hint: { kg: '2020 — өткөн чак, жекелик.', ru: '2020 — прошедшее время, ед. число.', en: 'Past simple singular passive.' },
        },
      ],
      passScore: 70,
      createdAt: now,
    },
    // C1 Lesson
    {
      id: 'lesson-c1-1',
      courseId: 'course-c1',
      level: 'C1',
      order: 1,
      title: {
        kg: 'Дипломатиялык сүйлөшүүлөр жана Инверсия',
        ru: 'Дипломатические переговоры и Инверсия',
        en: 'Diplomatic Nuance & Inversion',
      },
      summary: {
        kg: 'Жогорку деңгээлдеги басым жасоочу сүйлөмдөр жана кесиптик идиомалар.',
        ru: 'Продвинутая инверсия для акцента и деловые идиомы уровня C1.',
        en: 'Elevate clarity and persuasion with C1 inversion and idioms.',
      },
      explanation: {
        kg: 'Расмий же академиялык речьте «Never», «Seldom», «Not only» сүйлөмдүн башына чыкканда, ээ менен баяндооч орун алмашат (инверсия): «Not only did she lead the project, but she also doubled revenue.»',
        ru: 'Когда отрицательные наречия (Never, Seldom, Not only) выносятся в начало, используется инверсия как в вопросе.',
        en: 'Fronting negative adverbials (Never, Seldom, Not only) triggers auxiliary-subject inversion for rhetorical emphasis.',
      },
      durationMinutes: 28,
      videoUrl: '',
      videoDuration: '12:05',
      vocabulary: [
        { word: 'Negotiate', pronunciation: '/nɪˈɡoʊʃieɪt/', translation: { kg: 'Сүйлөшүү жүргүзүү', ru: 'Вести переговоры', en: 'Discuss to reach agreement' }, example: 'We negotiated a balanced contract.' },
        { word: 'Breakthrough', pronunciation: '/ˈbreɪkθruː/', translation: { kg: 'Чоң ачылыш / жетишкендик', ru: 'Прорыв', en: 'Important sudden progress' }, example: 'That research was a major breakthrough.' },
        { word: 'Nuance', pronunciation: '/ˈnjuːɑːns/', translation: { kg: 'Ичке маани / өңүт', ru: 'Нюанс', en: 'Subtle difference in meaning' }, example: 'Fluency requires grasping nuance.' },
      ],
      grammarTitle: {
        kg: 'Negative Inversion: Not only... but also...',
        ru: 'Инверсия: Not only... but also...',
        en: 'Inversion with “Not only” & “Never”',
      },
      grammarRule: {
        kg: 'Not only + жардамчы этиш + ээ + негизги этиш. Мисалы: Never have I seen such clarity.',
        ru: 'Not only + вспомогательный глагол + подлежащее + глагол.',
        en: 'Adverbial + auxiliary + subject + main verb.',
      },
      examples: [
        { en: 'Never have I experienced such supportive teamwork.', translation: { kg: 'Мен мындай колдоочу команданы эч качан көргөн эмесмин.', ru: 'Никогда прежде я не видел такой поддержки в команде.', en: 'Emphatic inversion with Never.' } },
        { en: 'Not only does English open doors, it builds confidence.', translation: { kg: 'Англис тили жаңы мүмкүнчүлүктөрдү ачып гана тим болбостон, ишенимди да бекемдейт.', ru: 'Английский не только открывает двери, но и укрепляет уверенность.', en: 'Emphatic inversion with Not only.' } },
      ],
      practiceTasks: [
        {
          id: 'p-c1-1-1',
          prompt: {
            kg: 'Инверсияны толуктаңыз: "Never ___ I seen such dedication." (have/had)',
            ru: 'Заполните инверсию: "Never ___ I seen such dedication." (have/had)',
            en: 'Complete the inversion: "Never ___ I seen such dedication." (have/had)',
          },
          answer: 'have',
          hint: { kg: 'Учурдагы тажрыйба — Present Perfect.', ru: 'Текущий жизненный опыт — Present Perfect.', en: 'Use Present Perfect auxiliary.' },
        },
      ],
      passScore: 75,
      createdAt: now,
    },
  ];
}

// Attach comprehensive 6-type quizzes to every seeded lesson
function attachDefaultQuizzes(lessons: Omit<Lesson, 'quiz'>[]): Lesson[] {
  const quizzes: Record<string, Lesson['quiz']> = {
    'lesson-a1-1': [
      {
        id: 'q-a1-1-1',
        type: 'multiple_choice',
        prompt: {
          kg: 'Туура жоопту тандаңыз: "Hello! ___ name is Nurlan."',
          ru: 'Выберите правильный ответ: "Hello! ___ name is Nurlan."',
          en: 'Choose the correct option: "Hello! ___ name is Nurlan."',
        },
        options: ['My', 'Me', 'I', 'Mine'],
        correctAnswer: 'My',
        explanation: {
          kg: 'Зат атоочтун алдында ээлик ат атооч «My» колдонулат.',
          ru: 'Перед существительным используется притяжательное местоимение «My».',
          en: '“My” is the possessive adjective used before nouns.',
        },
      },
      {
        id: 'q-a1-1-2',
        type: 'fill_blank',
        prompt: {
          kg: 'Бош орунду толтуруңуз: "They ___ from Osh." (am / is / are)',
          ru: 'Заполните пропуск: "They ___ from Osh." (am / is / are)',
          en: 'Fill in the blank: "They ___ from Osh." (am / is / are)',
        },
        correctAnswer: 'are',
        explanation: {
          kg: 'You / We / They менен «are» колдонулат.',
          ru: 'С местоимениями You / We / They используется «are».',
          en: 'Plural subject “They” pairs with “are”.',
        },
      },
      {
        id: 'q-a1-1-3',
        type: 'word_order',
        prompt: {
          kg: 'Сөздөрдү туура жайгаштырыңыз:',
          ru: 'Расставьте слова в правильном порядке:',
          en: 'Arrange the words in the correct order:',
        },
        words: ['student', 'am', 'a', 'I'],
        correctAnswer: 'I am a student',
        explanation: {
          kg: 'Англисче сүйлөмдө тартип: Ээ (I) + Этиш (am) + Толуктооч (a student).',
          ru: 'Порядок слов в английском: Подлежащее (I) + Глагол (am) + Дополнение (a student).',
          en: 'Standard English word order: Subject + Verb + Complement.',
        },
      },
      {
        id: 'q-a1-1-4',
        type: 'en_to_kg',
        prompt: {
          kg: 'Кыргызча котормосун тандаңыз: "Good morning"',
          ru: 'Выберите перевод на кыргызский: "Good morning"',
          en: 'Select the Kyrgyz translation of “Good morning”:',
        },
        options: ['Кутмандуу таң', 'Кутмандуу кеч', 'Жакшы калыңыз', 'Чоң рахмат'],
        correctAnswer: 'Кутмандуу таң',
        explanation: {
          kg: '“Good morning” — эртең менен айтылуучу саламдашуу (Кутмандуу таң).',
          ru: '“Good morning” переводится как «Доброе утро / Кутмандуу таң».',
          en: '“Good morning” is used before noon to greet someone.',
        },
      },
      {
        id: 'q-a1-1-5',
        type: 'kg_to_en',
        prompt: {
          kg: 'Англисче котормосун тандаңыз: "Дос"',
          ru: 'Выберите английский перевод слова «Дос» (Друг):',
          en: 'Choose the English translation for “Дос” (Friend):',
        },
        options: ['Friend', 'Family', 'Teacher', 'House'],
        correctAnswer: 'Friend',
        explanation: {
          kg: '«Дос» англисче «Friend» болот.',
          ru: 'Слово «Дос» (друг) переводится как «Friend».',
          en: '“Friend” means a trusted companion.',
        },
      },
      {
        id: 'q-a1-1-6',
        type: 'grammar',
        prompt: {
          kg: 'Грамматика: кайсы сүйлөм туура жазылган?',
          ru: 'Грамматика: какое предложение написано правильно?',
          en: 'Grammar: which sentence is grammatically correct?',
        },
        options: [
          'She is happy today.',
          'She are happy today.',
          'She am happy today.',
          'She be happy today.',
        ],
        correctAnswer: 'She is happy today.',
        explanation: {
          kg: '3-жактын жекелигинде (She) «is» колдонулат.',
          ru: 'В 3-м лице единственного числа (She) используется форма «is».',
          en: '“She” takes the singular verb “is”.',
        },
      },
    ],
    'lesson-a1-2': [
      {
        id: 'q-a1-2-1',
        type: 'multiple_choice',
        prompt: {
          kg: 'Туура вариантты тандаңыз: "He ___ tea every morning."',
          ru: 'Выберите правильный вариант: "He ___ tea every morning."',
          en: 'Choose the right verb: "He ___ tea every morning."',
        },
        options: ['drinks', 'drink', 'drinking', 'to drink'],
        correctAnswer: 'drinks',
        explanation: {
          kg: 'He / She / It менен Present Simple этишине «-s» уланат.',
          ru: 'В Present Simple с He / She / It к глаголу добавляется «-s».',
          en: 'Add “-s” to regular verbs with he/she/it.',
        },
      },
      {
        id: 'q-a1-2-2',
        type: 'fill_blank',
        prompt: {
          kg: 'Суроо сүйлөм: "___ you study English?" (Do / Does)',
          ru: 'Вопрос: "___ you study English?" (Do / Does)',
          en: 'Complete the question: "___ you study English?" (Do / Does)',
        },
        correctAnswer: 'Do',
        explanation: {
          kg: 'I / You / We / They менен «Do» колдонулат.',
          ru: 'С местоимением You используется вспомогательный глагол «Do».',
          en: 'Use “Do” with you/we/they/I.',
        },
      },
      {
        id: 'q-a1-2-3',
        type: 'word_order',
        prompt: {
          kg: 'Сөздөрдү туура жайгаштырыңыз:',
          ru: 'Соберите предложение:',
          en: 'Put the words in order:',
        },
        words: ['every', 'English', 'day', 'We', 'study'],
        correctAnswer: 'We study English every day',
        explanation: {
          kg: 'Ээ (We) + Этиш (study) + Толуктооч (English) + Мезгил (every day).',
          ru: 'Подлежащее + глагол + дополнение + обстоятельство времени.',
          en: 'Time expressions like “every day” usually go at the end.',
        },
      },
      {
        id: 'q-a1-2-4',
        type: 'en_to_kg',
        prompt: {
          kg: '«Wake up» деген сөз эмнени билдирет?',
          ru: 'Что означает «Wake up» (кыргызча)?',
          en: 'What is the Kyrgyz meaning of “Wake up”?',
        },
        options: ['Ойгонуу', 'Уктоо', 'Отуруу', 'Чуркоо'],
        correctAnswer: 'Ойгонуу',
        explanation: {
          kg: '«Wake up» — уйкудан ойгонуу.',
          ru: '«Wake up» — просыпаться.',
          en: '“Wake up” means to stop sleeping.',
        },
      },
    ],
    'lesson-a1-3': [
      {
        id: 'q-a1-3-1',
        type: 'multiple_choice',
        prompt: {
          kg: 'Туура жоопту тандаңыз: "There ___ a book on the desk."',
          ru: 'Выберите ответ: "There ___ a book on the desk."',
          en: 'Pick the right word: "There ___ a book on the desk."',
        },
        options: ['is', 'are', 'am', 'be'],
        correctAnswer: 'is',
        explanation: {
          kg: 'Жекелик сандагы «a book» үчүн «is» керек.',
          ru: 'Для единственного числа «a book» используется «is».',
          en: 'Singular noun requires “is”.',
        },
      },
      {
        id: 'q-a1-3-2',
        type: 'kg_to_en',
        prompt: {
          kg: '«Үй-бүлө» англисче кандай?',
          ru: 'Как будет «Үй-бүлө» (Семья) по-английски?',
          en: 'English translation of “Үй-бүлө” (Family):',
        },
        options: ['Family', 'Street', 'School', 'City'],
        correctAnswer: 'Family',
        explanation: {
          kg: '«Үй-бүлө» — Family.',
          ru: '«Семья» — Family.',
          en: '“Family” refers to parents, siblings, and relatives.',
        },
      },
      {
        id: 'q-a1-3-3',
        type: 'grammar',
        prompt: {
          kg: 'Бааны сураган туура сүйлөм кайсы?',
          ru: 'Как правильно спросить цену?',
          en: 'Which sentence asks for the price correctly?',
        },
        options: ['How much is this?', 'How many is this?', 'What much this?', 'Where price this?'],
        correctAnswer: 'How much is this?',
        explanation: {
          kg: 'Баасын билүү үчүн «How much is this?» колдонулат.',
          ru: 'Для уточнения цены используют «How much is this?».',
          en: 'Use “How much” for uncountable quantities and prices.',
        },
      },
    ],
    'lesson-a2-1': [
      {
        id: 'q-a2-1-1',
        type: 'multiple_choice',
        prompt: {
          kg: '«go» этишинин өткөн чагы (Past Simple):',
          ru: 'Прошедшая форма глагола «go»:',
          en: 'Past Simple form of “go”:',
        },
        options: ['went', 'goed', 'gone', 'going'],
        correctAnswer: 'went',
        explanation: {
          kg: '«go» — туура эмес этиш, өткөн чагы «went».',
          ru: '«go» — неправильный глагол, вторая форма «went».',
          en: '“Go” is irregular: go / went / gone.',
        },
      },
      {
        id: 'q-a2-1-2',
        type: 'fill_blank',
        prompt: {
          kg: 'Суроону толуктаңыз: "___ you visit Bishkek last year?"',
          ru: 'Заполните вопрос: "___ you visit Bishkek last year?"',
          en: 'Complete: "___ you visit Bishkek last year?"',
        },
        correctAnswer: 'Did',
        explanation: {
          kg: 'Past Simple суроо сүйлөмдөрү «Did» менен башталат.',
          ru: 'Вопросы в Past Simple начинаются со слова «Did».',
          en: 'Start Past Simple yes/no questions with “Did”.',
        },
      },
      {
        id: 'q-a2-1-3',
        type: 'word_order',
        prompt: {
          kg: 'Сөздөрдү туура жайгаштырыңыз:',
          ru: 'Поставьте слова в правильном порядке:',
          en: 'Order the words:',
        },
        words: ['yesterday', 'met', 'We', 'him'],
        correctAnswer: 'We met him yesterday',
        explanation: {
          kg: 'Ээ (We) + Этиш (met) + Толуктооч (him) + Убакыт (yesterday).',
          ru: 'Стандартный порядок слов с временем в конце.',
          en: 'Subject + Verb + Object + Time adverb.',
        },
      },
    ],
    'lesson-a2-2': [
      {
        id: 'q-a2-2-1',
        type: 'grammar',
        prompt: {
          kg: 'Тез чечим/убада үчүн кайсы сөз туура? "I ___ call you later."',
          ru: 'Для обещания выберите форму: "I ___ call you later."',
          en: 'Choose the form for a promise: "I ___ call you later."',
        },
        options: ['will', 'am going', 'did', 'was'],
        correctAnswer: 'will',
        explanation: {
          kg: 'Убада жана тез чечимдерде «will» колдонулат.',
          ru: 'Для обещаний и спонтанных решений используется «will».',
          en: 'Promises use “will + base verb”.',
        },
      },
      {
        id: 'q-a2-2-2',
        type: 'en_to_kg',
        prompt: {
          kg: '«Tomorrow» кыргызча эмне болот?',
          ru: 'Перевод слова «Tomorrow» на кыргызский:',
          en: 'Kyrgyz meaning of “Tomorrow”:',
        },
        options: ['Эртең', 'Кечээ', 'Бүгүн', 'Бүрсүгүнү'],
        correctAnswer: 'Эртең',
        explanation: {
          kg: '«Tomorrow» — эртең.',
          ru: '«Tomorrow» — завтра (Эртең).',
          en: '“Tomorrow” is the day after today.',
        },
      },
    ],
    'lesson-b1-1': [
      {
        id: 'q-b1-1-1',
        type: 'multiple_choice',
        prompt: {
          kg: 'Туура вариант: "She has ___ three lessons today."',
          ru: 'Выберите правильную форму: "She has ___ three lessons today."',
          en: 'Pick the correct participle: "She has ___ three lessons today."',
        },
        options: ['completed', 'complete', 'completing', 'completes'],
        correctAnswer: 'completed',
        explanation: {
          kg: 'Present Perfect түзүлүшү: has + V3 (completed).',
          ru: 'Формула Present Perfect: has + третья форма глагола.',
          en: 'Present Perfect uses the past participle form.',
        },
      },
      {
        id: 'q-b1-1-2',
        type: 'grammar',
        prompt: {
          kg: '«2024-жылдан бери» дегенде кайсы предлог туура?',
          ru: 'Какой предлог нужен с «2024 года»?',
          en: 'Which preposition goes with “2024” in Present Perfect?',
        },
        options: ['since', 'for', 'at', 'to'],
        correctAnswer: 'since',
        explanation: {
          kg: 'Башталыш чекити (2024, Monday) менен «since», мөөнөт (2 years) менен «for» колдонулат.',
          ru: 'С точкой отсчёта (2024) используется «since», а с длительностью — «for».',
          en: 'Use “since” for a starting point and “for” for a duration.',
        },
      },
      {
        id: 'q-b1-1-3',
        type: 'fill_blank',
        prompt: {
          kg: 'Толтуруңуз: "Have you ___ been to London?" (ever / ago)',
          ru: 'Заполните: "Have you ___ been to London?" (ever / ago)',
          en: 'Fill in: "Have you ___ been to London?" (ever / ago)',
        },
        correctAnswer: 'ever',
        explanation: {
          kg: 'Тажрыйба сураганда Present Perfect ичинде «ever» колдонулат.',
          ru: 'В вопросах об опыте используют «ever».',
          en: '“Ever” means “at any time in your life”.',
        },
      },
    ],
    'lesson-b2-1': [
      {
        id: 'q-b2-1-1',
        type: 'grammar',
        prompt: {
          kg: 'Passive Voice: "This app ___ used by thousands of learners."',
          ru: 'Passive Voice: "This app ___ used by thousands of learners."',
          en: 'Complete the passive voice: "This app ___ used by thousands of learners."',
        },
        options: ['is', 'has', 'was do', 'did'],
        correctAnswer: 'is',
        explanation: {
          kg: 'Учур чактагы туюк мамиле: is/are + V3.',
          ru: 'Настоящее время пассивного залога: is/are + V3.',
          en: 'Singular present passive uses “is + V3”.',
        },
      },
      {
        id: 'q-b2-1-2',
        type: 'en_to_kg',
        prompt: {
          kg: '«Implement» этишинин мааниси:',
          ru: 'Значение глагола «Implement»:',
          en: 'Kyrgyz translation of “Implement”:',
        },
        options: ['Ишке ашыруу', 'Жокко чыгаруу', 'Унутуп калуу', 'Көчүрүү'],
        correctAnswer: 'Ишке ашыруу',
        explanation: {
          kg: '«Implement» — планды же чечимди ишке ашыруу.',
          ru: '«Implement» — внедрять, реализовывать.',
          en: 'To implement means to put into active effect.',
        },
      },
    ],
    'lesson-c1-1': [
      {
        id: 'q-c1-1-1',
        type: 'grammar',
        prompt: {
          kg: 'Инверсия: "Not only ___ he pass the exam, he also topped the class."',
          ru: 'Инверсия: "Not only ___ he pass the exam, he also topped the class."',
          en: 'Select the inverted auxiliary: "Not only ___ he pass the exam, he also topped the class."',
        },
        options: ['did', 'do', 'does', 'was'],
        correctAnswer: 'did',
        explanation: {
          kg: 'Өткөн чактагы «Not only» инверсиясында «did + subject + base verb» колдонулат.',
          ru: 'Инверсия с «Not only» в прошедшем времени требует «did».',
          en: 'Past inversion fronts “did” before the subject.',
        },
      },
      {
        id: 'q-c1-1-2',
        type: 'kg_to_en',
        prompt: {
          kg: '«Чоң ачылыш / жетишкендик» сөзүнүн англисчеси:',
          ru: 'Английский эквивалент слова «Прорыв»:',
          en: 'English word for a major sudden advancement:',
        },
        options: ['Breakthrough', 'Setback', 'Delay', 'Outline'],
        correctAnswer: 'Breakthrough',
        explanation: {
          kg: '«Breakthrough» — маанилүү жетишкендик же ачылыш.',
          ru: '«Breakthrough» — значительный прорыв.',
          en: 'A breakthrough represents major progress.',
        },
      },
    ],
  };

  return lessons.map((l) => ({
    ...l,
    quiz: quizzes[l.id] || [],
  }));
}

function createInitialDb(): FluentUpDatabase {
  const courses = createInitialCourses();
  const lessons = attachDefaultQuizzes(createInitialLessons());
  return {
    version: 1,
    adminClaim: { claimed: false },
    users: [],
    courses,
    lessons,
    completedLessons: {},
    watchedVideos: {},
    testResults: [],
    certificates: [],
    activities: [],
    contactMessages: [],
    flashcards: [],
    studyGoals: {},
    siteImages: { ...DEFAULT_SITE_IMAGES },
  };
}

let cachedDb: FluentUpDatabase | null = null;

export function loadDb(): FluentUpDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const candidateFile = fs.existsSync(DB_FILE)
      ? DB_FILE
      : fs.existsSync(SEED_DB_FILE)
      ? SEED_DB_FILE
      : null;
    if (candidateFile) {
      const raw = fs.readFileSync(candidateFile, 'utf-8');
      const parsed = JSON.parse(raw) as FluentUpDatabase;
      if (parsed && Array.isArray(parsed.courses) && Array.isArray(parsed.lessons)) {
        if (!Array.isArray(parsed.flashcards)) {
          parsed.flashcards = [];
        }
        if (!parsed.studyGoals || typeof parsed.studyGoals !== 'object') {
          parsed.studyGoals = {};
        }
        parsed.siteImages = {
          heroImageUrl: parsed.siteImages?.heroImageUrl || DEFAULT_SITE_IMAGES.heroImageUrl,
          aboutImageUrl: parsed.siteImages?.aboutImageUrl || DEFAULT_SITE_IMAGES.aboutImageUrl,
          aiImageUrl: parsed.siteImages?.aiImageUrl || DEFAULT_SITE_IMAGES.aiImageUrl,
        };
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch (err) {
    console.error('Failed to read database file, initializing fresh store:', err);
  }
  cachedDb = createInitialDb();
  saveDb(cachedDb);
  return cachedDb;
}

export async function hydrateDbFromSupabase(): Promise<void> {
  const remote = await fetchStateFromSupabase();
  if (remote) {
    if (!Array.isArray(remote.flashcards)) {
      remote.flashcards = [];
    }
    if (!remote.studyGoals || typeof remote.studyGoals !== 'object') {
      remote.studyGoals = {};
    }
    remote.siteImages = {
      heroImageUrl: remote.siteImages?.heroImageUrl || DEFAULT_SITE_IMAGES.heroImageUrl,
      aboutImageUrl: remote.siteImages?.aboutImageUrl || DEFAULT_SITE_IMAGES.aboutImageUrl,
      aiImageUrl: remote.siteImages?.aiImageUrl || DEFAULT_SITE_IMAGES.aiImageUrl,
    };
    cachedDb = remote;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(remote, null, 2), 'utf-8');
    } catch {
      // ignore local cache write errors
    }
    return;
  }
  const current = loadDb();
  if (isSupabaseReachable()) {
    await pushStateToSupabase(current);
  }
}

export function saveDb(db: FluentUpDatabase): void {
  cachedDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist database:', err);
  }
  void pushStateToSupabase(db);
}

export function computeUserProgress(db: FluentUpDatabase, userId: string) {
  const user = db.users.find((u) => u.id === userId);
  const completedLessonIds = db.completedLessons[userId] || [];
  const watchedVideoLessonIds = db.watchedVideos[userId] || [];
  const userResults = db.testResults
    .filter((r) => r.userId === userId)
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  const userCerts = db.certificates
    .filter((c) => c.userId === userId)
    .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime());
  const userActivities = db.activities
    .filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20);

  const levelProgress = {} as Record<
    CefrLevel,
    { completed: number; total: number; percent: number; avgScore: number }
  >;

  let totalLessons = 0;
  let totalCompleted = 0;

  for (const level of LEVEL_ORDER) {
    const levelLessons = db.lessons.filter((l) => l.level === level);
    const completedInLevel = levelLessons.filter((l) => completedLessonIds.includes(l.id));
    const levelResults = userResults.filter((r) => r.level === level);
    const avgScore = levelResults.length
      ? Math.round(levelResults.reduce((sum, r) => sum + r.score, 0) / levelResults.length)
      : 0;
    const total = levelLessons.length;
    const completed = completedInLevel.length;
    totalLessons += total;
    totalCompleted += completed;
    levelProgress[level] = {
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      avgScore,
    };
  }

  // Auto-determine highest unlocked level
  let derivedLevel: CefrLevel = 'A1';
  for (let i = 0; i < LEVEL_ORDER.length - 1; i++) {
    const lvl = LEVEL_ORDER[i];
    if (levelProgress[lvl].total > 0 && levelProgress[lvl].percent === 100) {
      derivedLevel = LEVEL_ORDER[i + 1];
    } else {
      break;
    }
  }

  if (user && user.currentLevel !== derivedLevel && user.role === 'student') {
    user.currentLevel = derivedLevel;
    saveDb(db);
  }

  const averageScore = userResults.length
    ? Math.round(userResults.reduce((sum, r) => sum + r.score, 0) / userResults.length)
    : 0;

  // Compute Daily Study Streak & Daily Goals
  const goalRecord: StudyGoalRecord = db.studyGoals?.[userId] || {
    dailyTargetMinutes: 20,
    dailyTargetLessons: 1,
    dailyTargetPronunciations: 3,
    dailyLog: {},
    pronunciationLog: {},
    customGoals: [],
  };
  const dailyTargetMinutes = goalRecord.dailyTargetMinutes || 20;
  const dailyTargetLessons = goalRecord.dailyTargetLessons || 1;
  const dailyTargetPronunciations = goalRecord.dailyTargetPronunciations || 3;
  const minutesByDate: Record<string, number> = { ...(goalRecord.dailyLog || {}) };

  const toDateKey = (iso: string) => iso.slice(0, 10);
  const bumpDate = (iso: string, mins: number) => {
    const key = toDateKey(iso);
    minutesByDate[key] = (minutesByDate[key] || 0) + mins;
  };

  for (const r of userResults) {
    bumpDate(r.completedAt, 6);
  }
  for (const act of userActivities) {
    if (act.type === 'video_watched') bumpDate(act.createdAt, 5);
    else if (act.type === 'lesson_completed') bumpDate(act.createdAt, 4);
  }
  for (const fc of db.flashcards || []) {
    if (fc.userId === userId) {
      bumpDate(fc.createdAt, 1);
    }
  }

  const today = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const todayKey = fmt(today);
  const todayMinutes = Math.min(999, minutesByDate[todayKey] || 0);
  const todayPronunciations = Math.min(999, goalRecord.pronunciationLog?.[todayKey] || 0);
  const todayLessons = userActivities.filter(
    (a) => a.type === 'lesson_completed' && toDateKey(a.createdAt) === todayKey
  ).length;
  const dailyChecklist = (goalRecord.customGoals || []).filter((g) => g.date === todayKey);

  const weeklyDays: { date: string; minutes: number; active: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = fmt(d);
    const mins = Math.min(999, minutesByDate[key] || 0);
    weeklyDays.push({ date: key, minutes: mins, active: mins > 0 });
  }

  // Current consecutive streak (if today has no activity yet, allow streak starting yesterday)
  let currentStreak = 0;
  const startOffset = (minutesByDate[todayKey] || 0) > 0 ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    if ((minutesByDate[fmt(d)] || 0) > 0) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  // Longest historical streak
  const activeDates = Object.keys(minutesByDate)
    .filter((k) => (minutesByDate[k] || 0) > 0)
    .sort();
  let longestStreak = currentStreak;
  let running = 0;
  let prevTime: number | null = null;
  for (const k of activeDates) {
    const t = Date.parse(`${k}T00:00:00Z`);
    if (Number.isNaN(t)) continue;
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevTime = t;
  }

  return {
    completedLessonIds,
    watchedVideoLessonIds,
    testResults: userResults,
    certificates: userCerts,
    activities: userActivities,
    levelProgress,
    overallPercent: totalLessons > 0 ? Math.round((totalCompleted / totalLessons) * 100) : 0,
    averageScore,
    currentLevel: user?.currentLevel || derivedLevel,
    studyStreak: {
      currentStreak,
      longestStreak,
      dailyTargetMinutes,
      todayMinutes,
      dailyTargetLessons,
      todayLessons,
      dailyTargetPronunciations,
      todayPronunciations,
      dailyChecklist,
      weeklyDays,
    },
  };
}

export function issueCertificateIfEligible(db: FluentUpDatabase, userId: string, level: CefrLevel): Certificate | null {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const existing = db.certificates.find((c) => c.userId === userId && c.level === level);
  if (existing) return existing;

  const levelLessons = db.lessons.filter((l) => l.level === level);
  if (levelLessons.length === 0) return null;
  const completed = db.completedLessons[userId] || [];
  const allCompleted = levelLessons.every((l) => completed.includes(l.id));
  if (!allCompleted) return null;

  const course = db.courses.find((c) => c.level === level);
  const levelResults = db.testResults.filter((r) => r.userId === userId && r.level === level && r.passed);
  const avgScore = levelResults.length
    ? Math.round(levelResults.reduce((s, r) => s + r.score, 0) / levelResults.length)
    : 100;

  const cert: Certificate = {
    id: `cert-${crypto.randomUUID()}`,
    certificateNumber: `FLU-${level}-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    userId,
    userFullName: user.fullName,
    level,
    courseTitle: course
      ? course.title
      : { kg: `${level} курсу`, ru: `Курс ${level}`, en: `${level} Course` },
    issuedAt: new Date().toISOString(),
    averageScore: avgScore,
  };

  db.certificates.push(cert);
  db.activities.push({
    id: `act-${crypto.randomUUID()}`,
    userId,
    type: 'certificate_earned',
    message: {
      kg: `${level} деңгээлинин сертификатын алдыңыз (${cert.certificateNumber})`,
      ru: `Получен сертификат уровня ${level} (${cert.certificateNumber})`,
      en: `Earned ${level} certificate (${cert.certificateNumber})`,
    },
    createdAt: new Date().toISOString(),
  });
  return cert;
}

export function addActivity(
  db: FluentUpDatabase,
  userId: string,
  type: ActivityItem['type'],
  message: { kg: string; ru: string; en: string }
) {
  db.activities.push({
    id: `act-${crypto.randomUUID()}`,
    userId,
    type,
    message,
    createdAt: new Date().toISOString(),
  });
}

export function createUserRecord(params: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  preferredLang: Lang;
}): StoredUser {
  const { salt, hash } = hashPassword(params.password);
  return {
    id: `usr-${crypto.randomUUID()}`,
    fullName: params.fullName.trim(),
    email: params.email.trim().toLowerCase(),
    role: params.role,
    currentLevel: 'A1',
    avatarUrl: '',
    bio: '',
    joinedAt: new Date().toISOString(),
    preferredLang: params.preferredLang,
    passwordSalt: salt,
    passwordHash: hash,
  };
}
