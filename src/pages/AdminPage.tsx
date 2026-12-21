import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  KeyRound,
  Loader2,
  Pencil,
  Plus,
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
  UserRole,
} from '../types';
import { UI_TEXT, tLoc } from '../i18n';
import { api } from '../api';
import { AdminLessonEditor } from '../components/AdminLessonEditor';

interface AdminPageProps {
  lang: Lang;
  user: PublicUser | null;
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

export function AdminPage({ lang, user, onAuthSuccess, onCatalogRefresh, onNavigate }: AdminPageProps) {
  const t = UI_TEXT[lang];
  const cl = EXTRA_LABELS[lang];
  const [adminStatus, setAdminStatus] = useState<{
    envPasscodeConfigured: boolean;
    needsFirstRunClaim: boolean;
  } | null>(null);
  const [tab, setTab] = useState<'overview' | 'courses' | 'lessons' | 'students' | 'messages'>('overview');

  // Claim / Passcode / Admin Login state
  const [claimName, setClaimName] = useState('FLUENTUP Admin');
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

  // Add new user (Gmail + Password) & password reset state
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('admin');
  const [newUserBusy, setNewUserBusy] = useState(false);
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [pendingDeleteUserId, setPendingDeleteUserId] = useState<string | null>(null);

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

  const handleResetPassword = async (userId: string) => {
    if (resetPassword.length < 6) {
      setDataError(cl.newPasswordLabel);
      return;
    }
    setDataError('');
    setNotice('');
    try {
      await api.updateUserPassword(userId, resetPassword);
      setResetUserId(null);
      setResetPassword('');
      setNotice(cl.passwordUpdated);
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : 'Failed to update password');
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
          <div className="bg-white/90 backdrop-blur-lg rounded-3xl border border-indigo-100 shadow-xl shadow-indigo-950/10 p-6 sm:p-8 animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4338CA] to-[#06B6D4] text-white flex items-center justify-center mb-5 shadow-md shadow-indigo-600/25">
              <ShieldCheck className="w-6 h-6" />
            </div>

            {adminStatus?.needsFirstRunClaim ? (
              <>
                <h1 className="font-display font-bold text-2xl text-[#0B1224] mb-2">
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
                    <label className="block text-sm font-medium text-[#0B1224] mb-1">
                      {t.auth.fullName}
                    </label>
                    <input
                      type="text"
                      required
                      value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#0B1224] mb-1">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={claimEmail}
                      onChange={(e) => setClaimEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#0B1224] mb-1">
                      {t.auth.password} (min 8)
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={claimPassword}
                      onChange={(e) => setClaimPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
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
                <h1 className="font-display font-bold text-2xl text-[#0B1224] mb-1">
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
                    <label className="block text-sm font-medium text-[#0B1224] mb-1">
                      {t.auth.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="admin@gmail.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#0B1224] mb-1">
                      {t.auth.password}
                    </label>
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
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
                      className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="btn-press w-full py-2.5 text-sm font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl cursor-pointer"
                    >
                      {authBusy ? '...' : t.admin.passcodeBtn}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="mt-5 w-full text-xs text-slate-500 hover:text-[#0B1224] cursor-pointer"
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
      <div className="bg-aurora-hero rounded-3xl border border-indigo-100 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4 shadow-xs">
        <div>
          <p className="text-xs font-mono text-[#4338CA] font-semibold uppercase tracking-wide">
            {user.role} · {user.email}
          </p>
          <h1 className="font-display font-bold text-3xl text-[#0B1224] mt-1">{t.admin.title}</h1>
          <p className="text-sm text-slate-600 mt-1">{t.admin.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTab('courses');
              openNewCourse();
            }}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#4338CA] bg-white hover:bg-[#EEF2FF] border border-indigo-200 rounded-xl cursor-pointer shadow-xs"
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
      <div className="flex flex-wrap gap-1.5 bg-[#EEF2FF]/90 border border-indigo-100 p-1.5 rounded-xl w-fit">
        {(
          [
            ['overview', t.admin.tabs.overview],
            ['courses', cl.coursesTab],
            ['lessons', t.admin.tabs.lessons],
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
                ? 'bg-white text-[#4338CA] shadow-xs ring-1 ring-indigo-100'
                : 'text-slate-600 hover:text-[#0B1224]'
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
                className={`bg-white rounded-2xl border border-indigo-100 p-5 shadow-xs card-lift animate-fade-up stagger-${Math.min(i + 1, 5)}`}
              >
                <div className="text-xs text-slate-500 mb-1">{k.label}</div>
                <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0B1224] tabular-nums">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-xs">
            <h2 className="font-display font-bold text-lg text-[#0B1224] mb-4">
              {t.dashboard.levelChartTitle}
            </h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.levelDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E0E7FF" vertical={false} />
                  <XAxis dataKey="level" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="lessons" name={t.admin.totalLessons} fill="#4338CA" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="students" name={t.admin.totalStudents} fill="#06B6D4" radius={[6, 6, 0, 0]} />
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
              className="bg-white rounded-2xl border border-indigo-100 p-6 sm:p-8 shadow-lg shadow-indigo-950/5 space-y-5 animate-scale-in"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h2 className="font-display font-bold text-xl text-[#0B1224]">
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
                      className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl cursor-pointer shrink-0"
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
                    className="w-44 aspect-video object-cover rounded-xl border border-indigo-100 shadow-xs"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(['kg', 'ru', 'en'] as Lang[]).map((l) => (
                  <div key={l} className="space-y-3 bg-[#F8FAFF] p-4 rounded-2xl border border-indigo-100">
                    <div className="text-xs font-mono font-bold text-[#4338CA] uppercase">{l}</div>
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
                <div className="text-xs font-semibold text-[#0B1224]">{cl.skills}</div>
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
                  className="btn-press inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#4338CA] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl cursor-pointer"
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

          <div className="bg-white rounded-2xl border border-indigo-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F7FF] text-xs text-slate-500 border-b border-indigo-100">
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
                      <tr key={c.id} className="hover:bg-[#F5F7FF]/60 transition-colors">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#4338CA]">
                          {c.level}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-[#0B1224]">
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
                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4338CA] hover:bg-[#EEF2FF] rounded-lg cursor-pointer mr-1"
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

          <div className="bg-white rounded-2xl border border-indigo-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F7FF] text-xs text-slate-500 border-b border-indigo-100">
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
                    <tr key={l.id} className="hover:bg-[#F5F7FF]/60 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#4338CA]">
                        {l.level} #{l.order}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#0B1224]">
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
                          className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4338CA] hover:bg-[#EEF2FF] rounded-lg cursor-pointer mr-1"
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
              className="bg-white rounded-2xl border border-indigo-200 p-6 shadow-md space-y-4 animate-scale-in"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-[#0B1224]">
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
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="example@gmail.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder={cl.newPasswordLabel}
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#4338CA] focus:ring-2 focus:ring-[#E0E7FF] focus:outline-none"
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

          <div className="bg-white rounded-2xl border border-indigo-100 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F5F7FF] text-xs text-slate-500 border-b border-indigo-100">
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
                    <tr key={u.id} className="hover:bg-[#F5F7FF]/60 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-[#0B1224]">{u.fullName}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{u.email}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#4338CA]">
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
                          {resetUserId === u.id ? (
                            <span className="inline-flex items-center gap-1.5">
                              <input
                                type="password"
                                placeholder="min 6"
                                value={resetPassword}
                                onChange={(e) => setResetPassword(e.target.value)}
                                className="w-28 px-2.5 py-1 text-xs rounded-lg border border-slate-300"
                              />
                              <button
                                type="button"
                                onClick={() => handleResetPassword(u.id)}
                                className="px-2.5 py-1 text-xs font-semibold text-white bg-[#4338CA] rounded-lg cursor-pointer"
                              >
                                {cl.saveBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setResetUserId(null);
                                  setResetPassword('');
                                }}
                                className="px-2 py-1 text-xs text-slate-500 cursor-pointer"
                              >
                                {t.admin.cancel}
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setResetUserId(u.id);
                                setResetPassword('');
                              }}
                              className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#4338CA] hover:bg-[#EEF2FF] rounded-lg cursor-pointer mr-1"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              {cl.resetPasswordBtn}
                            </button>
                          )}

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

      {/* MESSAGES TAB */}
      {tab === 'messages' && (
        <div key="messages" className="bg-white rounded-2xl border border-indigo-100 divide-y divide-slate-100 shadow-xs animate-fade-up">
          {messages.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t.admin.noMessages}</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="p-6 hover:bg-[#F5F7FF]/50 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[#0B1224]">{m.subject}</span>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {new Date(m.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#4338CA] mb-2">
                  {m.name} · {m.email}
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
