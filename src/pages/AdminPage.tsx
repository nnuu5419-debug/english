import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  X,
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
import type {
  AdminStats,
  CefrLevel,
  Course,
  Lang,
  Lesson,
  PageRoute,
  PublicUser,
  SiteImages,
  UserRole,
} from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { api } from '../api';
import { AdminLessonEditor } from '../components/AdminLessonEditor';

interface AdminPageProps {
  lang: Lang;
  user: PublicUser | null;
  siteImages?: SiteImages;
  onAuthSuccess: (token: string, user: PublicUser) => void;
  onCatalogRefresh: () => void;
  onNavigate: (r: PageRoute) => void;
}

type AdminUserRow = PublicUser & {
  overallPercent: number;
  completedLessonsCount: number;
  testsTaken: number;
  averageScore: number;
  certificatesCount: number;
};

const EMPTY_LESSON_FORM = (courseId: string, level: CefrLevel): Omit<Lesson, 'id' | 'createdAt'> => ({
  courseId,
  level,
  order: 1,
  title: { kg: '', ru: '', en: '' },
  summary: { kg: '', ru: '', en: '' },
  explanation: { kg: '', ru: '', en: '' },
  durationMinutes: 15,
  videoUrl: '',
  videoDuration: '06:00',
  thumbnailUrl: '',
  grammarTitle: { kg: '', ru: '', en: '' },
  grammarRule: { kg: '', ru: '', en: '' },
  vocabulary: [
    { word: '', pronunciation: '', translation: { kg: '', ru: '', en: '' }, example: '' },
  ],
  examples: [{ en: '', translation: { kg: '', ru: '', en: '' } }],
  practiceTasks: [],
  quiz: [
    {
      id: `q-${Date.now()}`,
      type: 'multiple_choice',
      prompt: { kg: '', ru: '', en: '' },
      options: ['', '', '', ''],
      correctAnswer: '',
      explanation: { kg: '', ru: '', en: '' },
    },
  ],
  passScore: 60,
});

const EMPTY_COURSE_FORM = (): Omit<Course, 'id' | 'order'> & { id?: string } => ({
  level: 'A1',
  title: { kg: '', ru: '', en: '' },
  subtitle: { kg: '', ru: '', en: '' },
  description: { kg: '', ru: '', en: '' },
  estimatedHours: 20,
  imageUrl: '/src/assets/images/course_a1_beginner_1797841373221.jpg',
  skills: [],
});

const EXTRA_LABELS = {
  kg: {
    coursesTab: 'Курстар',
    addCourse: 'Курс кошуу / өзгөртүү',
    editCourse: 'Курсту өзгөртүү',
    saveCourse: 'Курсту сактоо',
    imageUrl: 'Мукаба сүрөтү (жүктөңүз же шилтеме)',
    uploadImage: 'Сүрөт жүктөө',
    uploading: 'Жүктөлүүдө...',
    hours: 'Болжолдуу саат',
    skills: 'Негизги көндүмдөр',
    addSkill: 'Көндүм кошуу',
    courseSaved: 'Курс ийгиликтүү сакталды.',
    courseDeleted: 'Курс өчүрүлдү.',
    addAccountBtn: 'Жаңы Gmail / аккаунт кошуу',
    addAccountTitle: 'Жаңы администратор же колдонуучу кошуу',
    accountAdded: 'Жаңы аккаунт ийгиликтүү кошулду!',
    newPasswordLabel: 'Жаңы сырсөз (кеминде 6 белги)',
    resetPasswordBtn: 'Сырсөз',
    editCredsBtn: 'Логин / Сырсөз',
    editCredsTitle: 'Логинди (Gmail) жана сырсөздү өзгөртүү',
    editCredsSubtitle: 'Каалаган убакта жаңы Gmail/логин же жаңы сырсөз коё аласыз. Сырсөздү өзгөрткүңүз келбесе бош калтырыңыз.',
    loginEmailLabel: 'Логин (Gmail / Email)',
    optionalPasswordHint: 'Жаңы сырсөз (бош калтырсаңыз мурункусу калат)',
    credsUpdated: 'Логин жана сырсөз ийгиликтүү жаңыртылды!',
    credsErrorMinPass: 'Сырсөз кеминде 6 белгиден турушу керек.',
    passwordUpdated: 'Сырсөз жаңыртылды!',
    userDeleted: 'Колдонуучу өчүрүлдү.',
    adminLoginSubtitle: 'Жашыруун админ панелге Gmail/Email жана сырсөз менен кириңиз.',
    passcodeAlt: 'Же ADMIN_PASSCODE менен кирүү',
    roleLabel: 'Роль',
    saveBtn: 'Сактоо',
    createAccountBtn: 'Аккаунт кошуу',
    uploadedTag: 'Файл',
    urlTag: 'Шилтеме',
    slidesTag: 'Слайд',
  },
  ru: {
    coursesTab: 'Курсы',
    addCourse: 'Добавить / изменить курс',
    editCourse: 'Редактировать курс',
    saveCourse: 'Сохранить курс',
    imageUrl: 'Обложка (загрузите или вставьте ссылку)',
    uploadImage: 'Загрузить фото',
    uploading: 'Загрузка...',
    hours: 'Примерно часов',
    skills: 'Ключевые навыки',
    addSkill: 'Добавить навык',
    courseSaved: 'Курс сохранён.',
    courseDeleted: 'Курс удалён.',
    addAccountBtn: 'Добавить Gmail / аккаунт',
    addAccountTitle: 'Добавить нового администратора или пользователя',
    accountAdded: 'Новый аккаунт успешно добавлен!',
    newPasswordLabel: 'Новый пароль (мин. 6 символов)',
    resetPasswordBtn: 'Пароль',
    editCredsBtn: 'Логин / Пароль',
    editCredsTitle: 'Изменить логин (Gmail) и пароль',
    editCredsSubtitle: 'Вы можете менять Gmail/логин и пароль в любой момент. Оставьте пароль пустым, чтобы не менять его.',
    loginEmailLabel: 'Логин (Gmail / Email)',
    optionalPasswordHint: 'Новый пароль (оставьте пустым, чтобы сохранить текущий)',
    credsUpdated: 'Логин и пароль успешно обновлены!',
    credsErrorMinPass: 'Пароль должен содержать не менее 6 символов.',
    passwordUpdated: 'Пароль обновлён!',
    userDeleted: 'Пользователь удалён.',
    adminLoginSubtitle: 'Войдите в скрытую админ-панель по Gmail/Email и паролю.',
    passcodeAlt: 'Или войти по ADMIN_PASSCODE',
    roleLabel: 'Роль',
    saveBtn: 'Сохранить',
    createAccountBtn: 'Создать аккаунт',
    uploadedTag: 'Файл',
    urlTag: 'Ссылка',
    slidesTag: 'Слайды',
  },
  en: {
    coursesTab: 'Courses',
    addCourse: 'Add / Edit Course',
    editCourse: 'Edit Course',
    saveCourse: 'Save Course',
    imageUrl: 'Cover Image (upload or URL)',
    uploadImage: 'Upload Image',
    uploading: 'Uploading...',
    hours: 'Estimated hours',
    skills: 'Key skills',
    addSkill: 'Add skill',
    courseSaved: 'Course saved successfully.',
    courseDeleted: 'Course deleted.',
    addAccountBtn: 'Add Gmail / Account',
    addAccountTitle: 'Add New Admin or User Account',
    accountAdded: 'New account created successfully!',
    newPasswordLabel: 'New password (min 6 chars)',
    resetPasswordBtn: 'Password',
    editCredsBtn: 'Login / Password',
    editCredsTitle: 'Change Login (Gmail) & Password',
    editCredsSubtitle: 'Update the Gmail/login or password at any time. Leave the password field blank to keep the current password.',
    loginEmailLabel: 'Login (Gmail / Email)',
    optionalPasswordHint: 'New password (leave blank to keep current)',
    credsUpdated: 'Login and password updated successfully!',
    credsErrorMinPass: 'Password must be at least 6 characters.',
    passwordUpdated: 'Password updated!',
    userDeleted: 'Account removed.',
    adminLoginSubtitle: 'Sign in to the hidden admin panel with your Gmail/Email and password.',
    passcodeAlt: 'Or unlock with ADMIN_PASSCODE',
    roleLabel: 'Role',
    saveBtn: 'Save',
    createAccountBtn: 'Create Account',
    uploadedTag: 'Uploaded',
    urlTag: 'URL',
    slidesTag: 'Slides',
  },
} as const;

const DEFAULT_IMG_FALLBACKS: SiteImages = {
  heroImageUrl: '/src/assets/images/hero_fluentup_students_1797841373765.jpg',
  aboutImageUrl: '/src/assets/images/about_campus_study_1797841374281.jpg',
  aiImageUrl: '/src/assets/images/course_b1_intermediate_1797841373198.jpg',
};

const SITE_IMG_COPY = {
  kg: {
    tabLabel: 'Сайт сүрөттөрү',
    title: 'Сайттын негизги сүрөттөрүн алмаштыруу',
    subtitle: 'Башкы беттеги, «ИИ жардамчы» бөлүмүндөгү жана «Биз жөнүндө» бетиндеги сүрөттөрдү өзгөртүңүз. Өзгөртүүлөр дароо сайтка чыгат.',
    heroLabel: 'Башкы беттин сүрөтү (Hero)',
    heroDesc: 'Сайтты ачканда эң жогоруда көрүнгөн чоң сүрөт.',
    aiLabel: 'ИИ жардамчы бөлүмүнүн сүрөтү',
    aiDesc: 'Башкы беттеги ИИ жардамчы блогунун сүрөтү.',
    aboutLabel: '«Биз жөнүндө» сүрөтү',
    aboutDesc: 'Башкы беттеги жана «Биз жөнүндө» бетиндеги сүрөт.',
    saveAll: 'Сүрөттөрдү сактоо',
    saving: 'Сакталууда...',
    savedMsg: 'Сайттын сүрөттөрү ийгиликтүү жаңыртылды!',
    resetDefault: 'Баштапкы',
    courseCoversTitle: 'Курс даражаларынын (A1–C1) сүрөттөрү',
    editInCourses: '«Курстар» бөлүмүндө өзгөртүү',
  },
  ru: {
    tabLabel: 'Фото сайта',
    title: 'Управление изображениями сайта',
    subtitle: 'Меняйте фото на главной странице, в блоке «AI-репетитор» и на странице «О нас». Изменения применяются сразу.',
    heroLabel: 'Главное фото (Hero)',
    heroDesc: 'Большое изображение в верхней части главной страницы.',
    aiLabel: 'Фото блока AI-помощника',
    aiDesc: 'Изображение рядом с превью AI-репетитора на главной.',
    aboutLabel: 'Фото раздела «О нас»',
    aboutDesc: 'Показывается на главной и на странице «О нас».',
    saveAll: 'Сохранить фото',
    saving: 'Сохранение...',
    savedMsg: 'Изображения сайта успешно обновлены!',
    resetDefault: 'По умолчанию',
    courseCoversTitle: 'Обложки уровней (A1–C1)',
    editInCourses: 'Изменить во вкладке «Курсы»',
  },
  en: {
    tabLabel: 'Site Images',
    title: 'Manage Website Photos',
    subtitle: 'Upload or paste URLs for the Hero banner, AI Assistant showcase, and About page photos. Changes go live immediately.',
    heroLabel: 'Hero Banner Photo',
    heroDesc: 'Large featured image at the top of the home page.',
    aiLabel: 'AI Assistant Showcase Photo',
    aiDesc: 'Visual displayed inside the AI Tutor section on the home page.',
    aboutLabel: 'About / Study Space Photo',
    aboutDesc: 'Shown on the home page highlight and the About page.',
    saveAll: 'Save Images',
    saving: 'Saving...',
    savedMsg: 'Website images updated successfully!',
    resetDefault: 'Reset',
    courseCoversTitle: 'Course Level Covers (A1–C1)',
    editInCourses: 'Edit in Courses tab',
  },
} as const;

export function AdminPage({ lang, user, siteImages, onAuthSuccess, onCatalogRefresh, onNavigate }: AdminPageProps) {
  const t = UI_TEXT[lang];
  const cl = EXTRA_LABELS[lang];
  const sic = SITE_IMG_COPY[lang];
  const [adminStatus, setAdminStatus] = useState<{
    envPasscodeConfigured: boolean;
    needsFirstRunClaim: boolean;
  } | null>(null);
  const [tab, setTab] = useState<'overview' | 'courses' | 'lessons' | 'siteImages' | 'students' | 'messages'>('overview');
  const [imgDraft, setImgDraft] = useState<SiteImages>(siteImages || DEFAULT_IMG_FALLBACKS);
  const [uploadingSlot, setUploadingSlot] = useState<keyof SiteImages | null>(null);
  const [savingSiteImgs, setSavingSiteImgs] = useState(false);

  useEffect(() => {
    if (siteImages) {
      setImgDraft(siteImages);
    }
  }, [siteImages]);

  // Claim / Passcode / Admin Login state
  const [claimName, setClaimName] = useState('Easy English Admin');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Admin data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [messages, setMessages] = useState<
    { id: string; name: string; email: string; subject: string; message: string; createdAt: string }[]
  >([]);
  const [dataError, setDataError] = useState('');
  const [notice, setNotice] = useState('');

  // Lesson editor state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [lessonForm, setLessonForm] = useState<Omit<Lesson, 'id' | 'createdAt'>>(
    EMPTY_LESSON_FORM('course-a1', 'A1')
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  // Course editor state
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseForm, setCourseForm] = useState<Omit<Course, 'id' | 'order'> & { id?: string }>(
    EMPTY_COURSE_FORM()
  );
  const [uploadingCourseImg, setUploadingCourseImg] = useState(false);
  const [pendingCourseDeleteId, setPendingCourseDeleteId] = useState<string | null>(null);
  const courseImgInputRef = useRef<HTMLInputElement | null>(null);

  // Add new user (Gmail + Password) & edit login/password modal state
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('admin');
  const [newUserBusy, setNewUserBusy] = useState(false);
  const [pendingDeleteUserId, setPendingDeleteUserId] = useState<string | null>(null);

  const [credTarget, setCredTarget] = useState<{ id: string; fullName: string; email: string } | null>(null);
  const [credName, setCredName] = useState('');
  const [credEmail, setCredEmail] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [showCredPassword, setShowCredPassword] = useState(false);
  const [credBusy, setCredBusy] = useState(false);
  const [credError, setCredError] = useState('');

  const isPrivileged = user?.role === 'admin' || user?.role === 'teacher';

  useEffect(() => {
    api
      .getAdminStatus()
      .then(setAdminStatus)
      .catch(() => setAdminStatus({ envPasscodeConfigured: false, needsFirstRunClaim: false }));
  }, [user?.id]);

  const loadOverview = async () => {
    setDataError('');
    try {
      const res = await api.getAdminOverview();
      setStats(res.stats);
      setUsers(res.users);
      setCourses(res.courses);
      setLessons(res.lessons);
      setMessages(res.messages);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to load admin overview');
    }
  };

  useEffect(() => {
    if (isPrivileged) {
      loadOverview();
    }
  }, [isPrivileged, user?.id]);

  const handleClaim = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.claimAdmin({
        fullName: claimName,
        email: claimEmail,
        password: claimPassword,
      });
      onAuthSuccess(res.token, res.user);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.login({ email: loginEmail, password: loginPassword });
      if (res.user.role !== 'admin' && res.user.role !== 'teacher') {
        setAuthError(t.admin.accessDenied);
        return;
      }
      onAuthSuccess(res.token, res.user);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasscodeLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await api.adminPasscodeLogin({ passcode });
      onAuthSuccess(res.token, res.user);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Invalid passcode');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCourseImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setDataError('');
    setUploadingCourseImg(true);
    try {
      const res = await api.uploadMedia(file, 'image');
      setCourseForm((prev) => ({ ...prev, imageUrl: res.url }));
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploadingCourseImg(false);
    }
  };

  const openNewLesson = () => {
    const firstCourse = courses[0] || { id: 'course-a1', level: 'A1' as CefrLevel };
    setEditingLessonId(null);
    setLessonForm(EMPTY_LESSON_FORM(firstCourse.id, firstCourse.level));
    setShowLessonForm(true);
  };

  const openEditLesson = (l: Lesson) => {
    setEditingLessonId(l.id);
    setLessonForm({
      courseId: l.courseId,
      level: l.level,
      order: l.order,
      title: { ...l.title },
      summary: { ...l.summary },
      explanation: { ...l.explanation },
      durationMinutes: l.durationMinutes,
      videoUrl: l.videoUrl,
      videoDuration: l.videoDuration,
      thumbnailUrl: l.thumbnailUrl || '',
      grammarTitle: { ...l.grammarTitle },
      grammarRule: { ...l.grammarRule },
      vocabulary: l.vocabulary.map((v) => ({ ...v, translation: { ...v.translation } })),
      examples: l.examples.map((ex) => ({ ...ex, translation: { ...ex.translation } })),
      practiceTasks: l.practiceTasks.map((pt) => ({
        ...pt,
        prompt: { ...pt.prompt },
        hint: { ...pt.hint },
      })),
      quiz: l.quiz.map((q) => ({
        ...q,
        prompt: { ...q.prompt },
        explanation: { ...q.explanation },
        options: q.options ? [...q.options] : undefined,
        words: q.words ? [...q.words] : undefined,
      })),
      passScore: l.passScore,
    });
    setShowLessonForm(true);
  };

  const handleSaveLesson = async (cleaned: Omit<Lesson, 'id' | 'createdAt'>) => {
    setDataError('');
    setNotice('');
    if (editingLessonId) {
      await api.updateLesson(editingLessonId, cleaned);
    } else {
      await api.createLesson(cleaned);
    }
    setShowLessonForm(false);
    setNotice(t.admin.lessonSaved);
    await loadOverview();
    onCatalogRefresh();
  };

  const handleDeleteLesson = async (id: string) => {
    setDataError('');
    try {
      await api.deleteLesson(id);
      setPendingDeleteId(null);
      setNotice(t.admin.lessonDeleted);
      await loadOverview();
      onCatalogRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete lesson');
    }
  };

  const openNewCourse = () => {
    setCourseForm(EMPTY_COURSE_FORM());
    setShowCourseForm(true);
  };

  const openEditCourse = (c: Course) => {
    setCourseForm({
      id: c.id,
      level: c.level,
      title: { ...c.title },
      subtitle: { ...c.subtitle },
      description: { ...c.description },
      estimatedHours: c.estimatedHours,
      imageUrl: c.imageUrl,
      skills: (c.skills || []).map((s) => ({ ...s })),
    });
    setShowCourseForm(true);
  };

  const handleSaveCourse = async (e: FormEvent) => {
    e.preventDefault();
    setDataError('');
    setNotice('');
    try {
      const fill = (obj: { kg: string; ru: string; en: string }) => {
        const b = obj.kg.trim() || obj.ru.trim() || obj.en.trim() || '—';
        return { kg: obj.kg.trim() || b, ru: obj.ru.trim() || b, en: obj.en.trim() || b };
      };
      await api.saveCourse({
        ...courseForm,
        title: fill(courseForm.title),
        subtitle: fill(courseForm.subtitle),
        description: fill(courseForm.description),
        skills: courseForm.skills
          .filter((s) => s.kg.trim() || s.ru.trim() || s.en.trim())
          .map(fill),
      });
      setShowCourseForm(false);
      setNotice(cl.courseSaved);
      await loadOverview();
      onCatalogRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to save course');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setDataError('');
    setNotice('');
    try {
      await api.deleteCourse(id);
      setPendingCourseDeleteId(null);
      setNotice(cl.courseDeleted);
      await loadOverview();
      onCatalogRefresh();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete course');
      setPendingCourseDeleteId(null);
    }
  };

  const handleRoleChange = async (userId: string, role: UserRole) => {
    setDataError('');
    try {
      await api.updateUserRole(userId, role);
      setNotice(t.admin.roleChangeSuccess);
      await loadOverview();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to update role');
    }
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setDataError('');
    setNotice('');
    setNewUserBusy(true);
    try {
      await api.createAdminUser({
        fullName: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        preferredLang: lang,
      });
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserRole('admin');
      setShowNewUserForm(false);
      setNotice(cl.accountAdded);
      await loadOverview();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setNewUserBusy(false);
    }
  };

  const openCredEditor = (target: { id: string; fullName: string; email: string }) => {
    setCredTarget(target);
    setCredName(target.fullName);
    setCredEmail(target.email);
    setCredPassword('');
    setShowCredPassword(false);
    setCredError('');
  };

  const handleSaveCredentials = async (e: FormEvent) => {
    e.preventDefault();
    if (!credTarget) return;
    setCredError('');
    if (credPassword.length > 0 && credPassword.length < 6) {
      setCredError(cl.credsErrorMinPass);
      return;
    }
    setCredBusy(true);
    setDataError('');
    setNotice('');
    try {
      const payload: { fullName?: string; email?: string; password?: string } = {
        fullName: credName.trim(),
        email: credEmail.trim(),
      };
      if (credPassword.length > 0) {
        payload.password = credPassword;
      }
      const res = await api.updateUserCredentials(credTarget.id, payload);
      if (res.token && user && res.user.id === user.id) {
        onAuthSuccess(res.token, res.user);
      }
      setCredTarget(null);
      setCredPassword('');
      setNotice(cl.credsUpdated);
      await loadOverview();
    } catch (err: unknown) {
      setCredError(err instanceof Error ? err.message : 'Failed to update login/password');
    } finally {
      setCredBusy(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    setDataError('');
    setNotice('');
    try {
      await api.deleteUser(userId);
      setPendingDeleteUserId(null);
      setNotice(cl.userDeleted);
      await loadOverview();
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete user');
      setPendingDeleteUserId(null);
    }
  };

  // Hidden Admin Gate (First-Run Claim / Admin Gmail+Password Login / Optional Passcode)
  if (!isPrivileged) {
    return (
      <div className="bg-aurora-hero bg-edu-grid min-h-[calc(100vh-140px)] flex items-center py-12 px-4">
        <div className="max-w-[480px] w-full mx-auto">
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl border border-teal-900/12 shadow-xl shadow-teal-950/10 p-6 sm:p-8 animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#0F6A6E] to-[#2A9D8F] text-white flex items-center justify-center mb-5 shadow-md shadow-teal-800/25">
              <ShieldCheck className="w-6 h-6" />
            </div>

            {adminStatus?.needsFirstRunClaim ? (
              <>
                <h1 className="font-display font-bold text-2xl text-[#152428] mb-2">
                  {t.admin.claimTitle}
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">{t.admin.claimBody}</p>
                {authError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {authError}
                  </div>
                )}
                <form onSubmit={handleClaim} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#152428] mb-1">
                      {t.auth.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#152428] mb-1">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={claimEmail}
                      onChange={(e) => setClaimEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#152428] mb-1">
                      {t.auth.password} (min 8)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={claimPassword}
                      onChange={(e) => setClaimPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-aurora w-full py-3 text-sm font-semibold text-white rounded-xl cursor-pointer"
                  >
                    {authBusy ? '...' : t.admin.claimBtn}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h1 className="font-display font-bold text-2xl text-[#152428] mb-1">
                  {t.admin.title}
                </h1>
                <p className="text-sm text-slate-600 mb-6">{cl.adminLoginSubtitle}</p>
                {authError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {authError}
                  </div>
                )}

                <form onSubmit={handleAdminEmailLogin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-[#152428] mb-1">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#152428] mb-1">
                      {t.auth.password}
                    </label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="btn-aurora w-full py-3 text-sm font-semibold text-white rounded-xl cursor-pointer"
                  >
                    {authBusy ? '...' : t.nav.login}
                  </button>
                </form>

                {adminStatus?.envPasscodeConfigured && (
                  <form
                    onSubmit={handlePasscodeLogin}
                    className="space-y-3 mt-6 pt-5 border-t border-slate-200"
                  >
                    <p className="text-xs font-medium text-slate-500">{cl.passcodeAlt}</p>
                    <input
                      type="password"
                      required
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder={t.admin.passcodePlaceholder}
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="btn-press w-full py-2.5 text-sm font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
                    >
                      {authBusy ? '...' : t.admin.passcodeBtn}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="mt-5 w-full text-xs text-slate-500 hover:text-[#152428] cursor-pointer"
                >
                  {t.nav.home}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up space-y-6">
      <div className="bg-aurora-hero rounded-3xl border border-teal-900/12 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-mono text-[#0F6A6E] font-semibold uppercase tracking-wide">
            {user.role} · {user.email}
          </p>
          <h1 className="font-display font-bold text-3xl text-[#152428] mt-1">{t.admin.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.admin.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() =>
                openCredEditor({ id: user.id, fullName: user.fullName, email: user.email })
              }
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#152428] bg-white hover:bg-[#EBF4F2] border border-slate-200 hover:border-teal-700/22 rounded-xl cursor-pointer shadow-xs"
            >
              <KeyRound className="w-4 h-4 text-[#0F6A6E]" />
              {cl.editCredsBtn}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTab('courses');
              openNewCourse();
            }}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/22 rounded-xl cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            {cl.addCourse}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('lessons');
              openNewLesson();
            }}
            className="btn-aurora inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t.admin.addLesson}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#EBF4F2]/90 border border-teal-900/12 p-1.5 rounded-xl w-fit">
        {(
          [
            ['overview', t.admin.tabs.overview],
            ['courses', cl.coursesTab],
            ['lessons', t.admin.tabs.lessons],
            ['siteImages', sic.tabLabel],
            ['students', t.admin.tabs.students],
            ['messages', t.admin.tabs.messages],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer transition-all btn-press ${
              tab === id
                ? 'bg-white text-[#0F6A6E] shadow-xs ring-1 ring-teal-100'
                : 'text-slate-600 hover:text-[#152428]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm animate-pop-in">
          {notice}
        </div>
      )}
      {dataError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm animate-pop-in">
          {dataError}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {tab === 'overview' && stats && (
        <div key="overview" className="space-y-6 animate-fade-up">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: t.admin.totalStudents, value: stats.totalStudents },
              { label: t.admin.totalLessons, value: stats.totalLessons },
              { label: t.admin.totalTests, value: stats.totalTestsTaken },
              { label: t.admin.passRate, value: `${stats.averagePassRate}%` },
              { label: t.admin.certsIssued, value: stats.certificatesIssued },
            ].map((k, i) => (
              <div
                key={i}
                className={`bg-white rounded-2xl border border-teal-900/12 p-5 shadow-xs card-lift animate-fade-up stagger-${Math.min(i + 1, 5)}`}
              >
                <div className="text-xs text-slate-500 mb-1">{k.label}</div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#152428] tabular-nums">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-teal-900/12 p-6 shadow-xs">
            <h2 className="font-display font-bold text-lg text-[#152428] mb-4">
              {t.dashboard.levelChartTitle}
            </h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.levelDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D5E6E3" vertical={false} />
                  <XAxis dataKey="level" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="lessons" name={t.admin.totalLessons} fill="#0F6A6E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="students" name={t.admin.totalStudents} fill="#2A9D8F" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* COURSES TAB */}
      {tab === 'courses' && (
        <div key="courses" className="space-y-6 animate-fade-up">
          {showCourseForm && (
            <form
              onSubmit={handleSaveCourse}
              className="bg-white rounded-2xl border border-teal-900/12 p-6 sm:p-8 shadow-lg shadow-teal-950/5 space-y-5 animate-scale-in"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h2 className="font-display font-bold text-xl text-[#152428]">
                  {courseForm.id ? cl.editCourse : cl.addCourse}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCourseForm(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">CEFR Level</label>
                  <select
                    value={courseForm.level}
                    onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value as CefrLevel })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                  >
                    {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{cl.hours}</label>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={courseForm.estimatedHours}
                    onChange={(e) =>
                      setCourseForm({ ...courseForm, estimatedHours: Number(e.target.value) || 20 })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">{cl.imageUrl}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={courseForm.imageUrl}
                      onChange={(e) => setCourseForm({ ...courseForm, imageUrl: e.target.value })}
                      className="flex-1 min-w-0 px-3 py-2 text-sm rounded-xl border border-slate-300"
                    />
                    <input
                      ref={courseImgInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleCourseImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingCourseImg}
                      onClick={() => courseImgInputRef.current?.click()}
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer shrink-0"
                    >
                      {uploadingCourseImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {uploadingCourseImg ? cl.uploading : cl.uploadImage}
                    </button>
                  </div>
                </div>
              </div>

              {courseForm.imageUrl && (
                <div>
                  <img
                    src={courseForm.imageUrl}
                    alt="Course preview"
                    className="w-44 aspect-video object-cover rounded-xl border border-teal-900/12 shadow-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                  <div key={l} className="space-y-3 bg-[#FAFAF7] p-4 rounded-2xl border border-teal-900/12">
                    <div className="text-xs font-mono font-bold text-[#0F6A6E] uppercase">{l}</div>
                    <input
                      type="text"
                      placeholder={`Title (${l.toUpperCase()})`}
                      value={courseForm.title[l]}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, title: { ...courseForm.title, [l]: e.target.value } })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                    <input
                      type="text"
                      placeholder={`Subtitle (${l.toUpperCase()})`}
                      value={courseForm.subtitle[l]}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          subtitle: { ...courseForm.subtitle, [l]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                    <textarea
                      rows={3}
                      placeholder={`Description (${l.toUpperCase()})`}
                      value={courseForm.description[l]}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          description: { ...courseForm.description, [l]: e.target.value },
                        })
                      }
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#152428]">{cl.skills}</div>
                {courseForm.skills.map((skill, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                    {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                      <input
                        key={l}
                        type="text"
                        placeholder={`Skill (${l.toUpperCase()})`}
                        value={skill[l]}
                        onChange={(e) => {
                          const next = [...courseForm.skills];
                          next[idx] = { ...skill, [l]: e.target.value };
                          setCourseForm({ ...courseForm, skills: next });
                        }}
                        className="px-3 py-1.5 text-sm rounded-xl border border-slate-300 bg-white"
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setCourseForm({
                          ...courseForm,
                          skills: courseForm.skills.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-xs text-red-700 hover:underline justify-self-start cursor-pointer"
                    >
                      {t.admin.deleteLesson}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setCourseForm({
                      ...courseForm,
                      skills: [...courseForm.skills, { kg: '', ru: '', en: '' }],
                    })
                  }
                  className="btn-press inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F6A6E] bg-[#EBF4F2] hover:bg-[#D5E6E3] rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {cl.addSkill}
                </button>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCourseForm(false)}
                  className="btn-press px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={uploadingCourseImg}
                  className="btn-aurora px-5 py-2 text-sm font-semibold text-white rounded-xl cursor-pointer"
                >
                  {cl.saveCourse}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-teal-900/12 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3F6F4] text-xs text-slate-500 border-b border-teal-900/12">
                  <tr>
                    <th className="px-5 py-3 font-medium">Level</th>
                    <th className="px-5 py-3 font-medium">Title</th>
                    <th className="px-5 py-3 font-medium">Lessons</th>
                    <th className="px-5 py-3 font-medium">Hours</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((c) => {
                    const count = lessons.filter((l) => l.courseId === c.id).length;
                    return (
                      <tr key={c.id} className="hover:bg-[#F3F6F4]/60 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0F6A6E]">
                          {c.level}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#152428]">
                          {tLoc(c.title, lang)}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs tabular-nums">{count}</td>
                        <td className="px-5 py-3.5 font-mono text-xs tabular-nums">
                          {c.estimatedHours} h
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditCourse(c)}
                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F6A6E] hover:bg-[#EBF4F2] rounded-lg cursor-pointer mr-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            {t.admin.editLesson}
                          </button>
                          {pendingCourseDeleteId === c.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteCourse(c.id)}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg cursor-pointer"
                              >
                                OK
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingCourseDeleteId(null)}
                                className="px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                              >
                                {t.admin.cancel}
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingCourseDeleteId(c.id)}
                              className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {t.admin.deleteLesson}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* LESSONS TAB */}
      {tab === 'lessons' && (
        <div key="lessons" className="space-y-6 animate-fade-up">
          {showLessonForm && (
            <AdminLessonEditor
              key={editingLessonId || 'new-lesson'}
              lang={lang}
              courses={courses}
              editingLessonId={editingLessonId}
              initialForm={lessonForm}
              onCancel={() => setShowLessonForm(false)}
              onSave={handleSaveLesson}
            />
          )}

          <div className="bg-white rounded-2xl border border-teal-900/12 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3F6F4] text-xs text-slate-500 border-b border-teal-900/12">
                  <tr>
                    <th className="px-5 py-3 font-medium">Level</th>
                    <th className="px-5 py-3 font-medium">Title</th>
                    <th className="px-5 py-3 font-medium">Media</th>
                    <th className="px-5 py-3 font-medium">Vocab / Practice / Quiz</th>
                    <th className="px-5 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lessons.map((l) => (
                    <tr key={l.id} className="hover:bg-[#F3F6F4]/60 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#0F6A6E]">
                        {l.level} #{l.order}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#152428]">
                        {tLoc(l.title, lang)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {l.videoUrl.startsWith('/api/uploads/')
                          ? cl.uploadedTag
                          : l.videoUrl
                          ? cl.urlTag
                          : cl.slidesTag}
                        {l.thumbnailUrl ? ' · IMG' : ''}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-slate-600 tabular-nums">
                        {l.vocabulary.length} · {l.practiceTasks.length} · {l.quiz.length} Q
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditLesson(l)}
                          className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F6A6E] hover:bg-[#EBF4F2] rounded-lg cursor-pointer mr-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {t.admin.editLesson}
                        </button>
                        {pendingDeleteId === l.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(l.id)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg cursor-pointer"
                            >
                              OK
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(null)}
                              className="px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                            >
                              {t.admin.cancel}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(l.id)}
                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {t.admin.deleteLesson}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STUDENTS / ADMIN ACCOUNTS TAB */}
      {tab === 'students' && (
        <div key="students" className="space-y-6 animate-fade-up">
          {user.role === 'admin' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowNewUserForm((v) => !v)}
                className="btn-aurora inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white rounded-xl cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                {cl.addAccountBtn}
              </button>
            </div>
          )}

          {showNewUserForm && user.role === 'admin' && (
            <form
              onSubmit={handleCreateUser}
              className="bg-white rounded-2xl border border-teal-700/22 p-6 shadow-md space-y-4 animate-scale-in"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-[#152428]">
                  {cl.addAccountTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewUserForm(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  placeholder={t.auth.fullName}
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="example@gmail.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder={cl.newPasswordLabel}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                >
                  <option value="admin">admin</option>
                  <option value="teacher">teacher</option>
                  <option value="student">student</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewUserForm(false)}
                  className="btn-press px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-xl cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={newUserBusy}
                  className="btn-aurora px-5 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {newUserBusy ? '...' : cl.createAccountBtn}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white rounded-2xl border border-teal-900/12 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F3F6F4] text-xs text-slate-500 border-b border-teal-900/12">
                  <tr>
                    <th className="px-5 py-3 font-medium">{t.auth.fullName}</th>
                    <th className="px-5 py-3 font-medium">{t.auth.email}</th>
                    <th className="px-5 py-3 font-medium">Level</th>
                    <th className="px-5 py-3 font-medium">Progress</th>
                    <th className="px-5 py-3 font-medium">Role</th>
                    {user.role === 'admin' && (
                      <th className="px-5 py-3 font-medium text-right">Actions</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F3F6F4]/60 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-[#152428]">{u.fullName}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{u.email}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#0F6A6E]">
                        {u.currentLevel}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums">
                        {u.overallPercent}% ({u.completedLessonsCount})
                      </td>
                      <td className="px-5 py-3.5">
                        {user.role === 'admin' ? (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="student">student</option>
                            <option value="teacher">teacher</option>
                            <option value="admin">admin</option>
                          </select>
                        ) : (
                          <span className="text-xs font-mono uppercase text-slate-600">{u.role}</span>
                        )}
                      </td>
                      {user.role === 'admin' && (
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              openCredEditor({ id: u.id, fullName: u.fullName, email: u.email })
                            }
                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F6A6E] hover:bg-[#EBF4F2] rounded-lg cursor-pointer mr-1"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            {cl.editCredsBtn}
                          </button>

                          {u.id !== user.id &&
                            (pendingDeleteUserId === u.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg cursor-pointer"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteUserId(null)}
                                  className="px-2 py-1.5 text-xs text-slate-600 cursor-pointer"
                                >
                                  {t.admin.cancel}
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingDeleteUserId(u.id)}
                                className="btn-press inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                                aria-label={t.admin.deleteLesson}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SITE IMAGES TAB */}
      {tab === 'siteImages' && (
        <div key="siteImages" className="space-y-6 animate-fade-up">
          <div className="bg-white rounded-3xl border border-teal-900/12 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-xl text-[#152428] flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-[#0F6A6E]" />
                  {sic.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">{sic.subtitle}</p>
              </div>
              <button
                type="button"
                disabled={savingSiteImgs || uploadingSlot !== null}
                onClick={async () => {
                  setSavingSiteImgs(true);
                  setDataError('');
                  try {
                    const res = await api.updateSiteImages(imgDraft);
                    setImgDraft(res.siteImages);
                    setNotice(sic.savedMsg);
                    onCatalogRefresh();
                  } catch (err: unknown) {
                    setDataError(err instanceof Error ? err.message : 'Failed to save images');
                  } finally {
                    setSavingSiteImgs(false);
                  }
                }}
                className="btn-aurora inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {savingSiteImgs ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {savingSiteImgs ? sic.saving : sic.saveAll}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {(
                [
                  { key: 'heroImageUrl', label: sic.heroLabel, desc: sic.heroDesc },
                  { key: 'aiImageUrl', label: sic.aiLabel, desc: sic.aiDesc },
                  { key: 'aboutImageUrl', label: sic.aboutLabel, desc: sic.aboutDesc },
                ] as { key: keyof SiteImages; label: string; desc: string }[]
              ).map((slot) => (
                <div
                  key={slot.key}
                  className="rounded-2xl bg-[#F5F7F4] border border-teal-900/12 p-4 flex flex-col gap-3"
                >
                  <div className="aspect-video rounded-xl overflow-hidden bg-[#EBF4F2] border border-teal-900/10">
                    <img
                      src={imgDraft[slot.key] || DEFAULT_IMG_FALLBACKS[slot.key]}
                      alt={slot.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-sm text-[#152428]">{slot.label}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{slot.desc}</p>
                  </div>
                  <input
                    type="text"
                    value={imgDraft[slot.key]}
                    onChange={(e) => setImgDraft((prev) => ({ ...prev, [slot.key]: e.target.value }))}
                    placeholder="https://... or /api/uploads/..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 mt-auto">
                    <label className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F6A6E] bg-white hover:bg-[#EBF4F2] border border-teal-700/20 rounded-xl cursor-pointer">
                      {uploadingSlot === slot.key ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{uploadingSlot === slot.key ? cl.uploading : cl.uploadImage}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        disabled={uploadingSlot !== null}
                        onChange={async (e: ChangeEvent<HTMLInputElement>) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          setUploadingSlot(slot.key);
                          setDataError('');
                          try {
                            const uploaded = await api.uploadMedia(file, 'image');
                            setImgDraft((prev) => ({ ...prev, [slot.key]: uploaded.url }));
                          } catch (err: unknown) {
                            setDataError(err instanceof Error ? err.message : 'Image upload failed');
                          } finally {
                            setUploadingSlot(null);
                          }
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setImgDraft((prev) => ({ ...prev, [slot.key]: DEFAULT_IMG_FALLBACKS[slot.key] }))
                      }
                      title={sic.resetDefault}
                      className="btn-press p-2 rounded-xl text-slate-600 bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick overview of course level covers */}
            <div className="pt-5 border-t border-teal-900/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#152428]">{sic.courseCoversTitle}</h3>
                <button
                  type="button"
                  onClick={() => setTab('courses')}
                  className="btn-press text-xs font-semibold text-[#0F6A6E] hover:underline cursor-pointer"
                >
                  {sic.editInCourses}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {courses.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTab('courses')}
                    className="group text-left rounded-xl overflow-hidden border border-teal-900/10 bg-[#F5F7F4] hover:border-[#0F6A6E] transition-colors cursor-pointer"
                  >
                    <div className="aspect-video bg-[#EBF4F2] overflow-hidden">
                      <img
                        src={c.imageUrl}
                        alt={tLoc(c.title, lang)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="px-2.5 py-1.5 text-[11px] font-mono font-bold text-[#0F6A6E]">
                      {c.level}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MESSAGES TAB */}
      {tab === 'messages' && (
        <div key="messages" className="bg-white rounded-2xl border border-teal-900/12 divide-y divide-slate-100 shadow-xs animate-fade-up">
          {messages.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t.admin.noMessages}</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-6 hover:bg-[#F3F6F4]/50 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[#152428]">{m.subject}</span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {new Date(m.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#0F6A6E] mb-2">
                  {m.name} · {m.email}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* EDIT LOGIN (GMAIL) & PASSWORD MODAL */}
      {credTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D191C]/60 backdrop-blur-sm p-4"
          onClick={() => {
            if (!credBusy) setCredTarget(null);
          }}
        >
          <div
            className="w-full max-w-[460px] bg-white rounded-3xl border border-teal-900/12 shadow-2xl shadow-teal-950/25 p-6 sm:p-7 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0F6A6E] to-[#2A9D8F] text-white flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-lg text-[#152428]">
                    {cl.editCredsTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{credTarget.email}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={credBusy}
                onClick={() => setCredTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-5">{cl.editCredsSubtitle}</p>

            {credError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {credError}
              </div>
            )}

            <form onSubmit={handleSaveCredentials} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {t.auth.fullName}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={credName}
                  onChange={(e) => setCredName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {cl.loginEmailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={credEmail}
                  onChange={(e) => setCredEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#152428] mb-1">
                  {cl.optionalPasswordHint}
                </label>
                <div className="relative">
                  <input
                    type={showCredPassword ? 'text' : 'password'}
                    value={credPassword}
                    onChange={(e) => setCredPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm rounded-xl border border-slate-300 focus:border-[#0F6A6E] focus:ring-2 focus:ring-[#D5E6E3] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCredPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F6A6E] cursor-pointer"
                    aria-label={showCredPassword ? 'Hide password' : 'Show password'}
                  >
                    {showCredPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={credBusy}
                  onClick={() => setCredTarget(null)}
                  className="btn-press px-4 py-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  {t.admin.cancel}
                </button>
                <button
                  type="submit"
                  disabled={credBusy}
                  className="btn-aurora inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {credBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {cl.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
