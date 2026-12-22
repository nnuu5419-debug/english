import { useCallback, useEffect, useState } from 'react';
import type { CefrLevel, Course, Lang, Lesson, PageRoute, ProgressSnapshot, PublicUser, SiteImages } from './types';
import { api, setAuthToken } from './api';
import { firebaseSignOut } from './lib/firebase';
import { AppFooter, AppHeader } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { CoursesPage } from './pages/CoursesPage';
import { LessonPage } from './pages/LessonPage';
import { DashboardPage } from './pages/DashboardPage';
import { CertificatesPage } from './pages/CertificatesPage';
import { ProfilePage } from './pages/ProfilePage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { AdminPage } from './pages/AdminPage';
import { AboutPage, ContactPage } from './pages/InfoPages';

const LANG_KEY = 'fluentup_lang';
const THEME_KEY = 'fluentup_theme';

function readInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'kg' || saved === 'ru' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'kg';
}

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(readInitialLang);
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [route, setRoute] = useState<PageRoute>('home');
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [siteImages, setSiteImages] = useState<SiteImages | undefined>(undefined);
  const [pendingAiPrompt, setPendingAiPrompt] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | 'ALL'>('ALL');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [progress, setProgress] = useState<ProgressSnapshot | null>(null);
  const [catalogError, setCatalogError] = useState('');

  const handleLangChange = (next: Lang) => {
    setLang(next);
    document.documentElement.lang = next === 'kg' ? 'ky' : next;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'kg' ? 'ky' : lang;
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const loadCatalog = useCallback(async () => {
    try {
      const res = await api.getCatalog();
      setCourses(res.courses);
      setLessons(res.lessons);
      if (res.siteImages) setSiteImages(res.siteImages);
      setCatalogError('');
    } catch (err: unknown) {
      setCatalogError(err instanceof Error ? err.message : 'Unable to load courses.');
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleAuthSuccess = async (token: string, nextUser: PublicUser) => {
    setAuthToken(token);
    setUser(nextUser);
    try {
      const me = await api.me();
      setUser(me.user);
      setProgress(me.progress);
    } catch {
      // ignore transient
    }
    if (nextUser.role === 'admin' || nextUser.role === 'teacher') {
      setRoute('admin');
    } else {
      setRoute('dashboard');
    }
  };

  const handleLogout = () => {
    void firebaseSignOut();
    setAuthToken(null);
    setUser(null);
    setProgress(null);
    setRoute('home');
  };

  const navigate = (next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLevel = (level: CefrLevel) => {
    setSelectedLevel(level);
    navigate('courses');
  };

  const openLesson = (lesson: Lesson) => {
    setActiveLesson(lesson);
    navigate('lesson');
  };

  const getNextLesson = (current: Lesson | null): Lesson | null => {
    if (!current) return null;
    const order = ['A1', 'A2', 'B1', 'B2', 'C1'];
    const sorted = [...lessons].sort(
      (a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.order - b.order
    );
    const idx = sorted.findIndex((l) => l.id === current.id);
    if (idx === -1 || idx + 1 >= sorted.length) return null;
    return sorted[idx + 1];
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F4] text-[#152428]">
      <AppHeader
        route={route}
        lang={lang}
        theme={theme}
        user={user}
        onNavigate={navigate}
        onLangChange={handleLangChange}
        onToggleTheme={handleToggleTheme}
        onLogout={handleLogout}
      />

      {catalogError && (
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {catalogError}
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <LandingPage
            lang={lang}
            courses={courses}
            lessons={lessons}
            siteImages={siteImages}
            isAuthenticated={Boolean(user)}
            onNavigate={navigate}
            onOpenLevel={openLevel}
            onOpenAiPrompt={(prompt) => {
              setPendingAiPrompt(prompt);
              navigate('ai');
            }}
          />
        )}

        {(route === 'login' || route === 'register') && (
          <AuthPage
            mode={route}
            lang={lang}
            onSuccess={handleAuthSuccess}
            onNavigate={navigate}
          />
        )}

        {route === 'courses' && (
          <CoursesPage
            lang={lang}
            courses={courses}
            lessons={lessons}
            selectedLevel={selectedLevel}
            onSelectLevel={setSelectedLevel}
            onOpenLesson={openLesson}
            user={user}
            progress={progress}
            onBack={() => navigate('home')}
          />
        )}

        {route === 'lesson' && activeLesson && (
          <LessonPage
            lesson={activeLesson}
            nextLesson={getNextLesson(activeLesson)}
            lang={lang}
            user={user}
            progress={progress}
            onBack={() => {
              setSelectedLevel(activeLesson.level);
              navigate('courses');
            }}
            onOpenLesson={openLesson}
            onProgressUpdate={(p) => setProgress(p)}
            onRequireLogin={() => navigate('login')}
          />
        )}

        {route === 'dashboard' &&
          (user && progress ? (
            <DashboardPage
              lang={lang}
              user={user}
              progress={progress}
              lessons={lessons}
              onNavigate={navigate}
              onOpenLesson={openLesson}
              onProgressUpdate={(p) => setProgress(p)}
            />
          ) : (
            <AuthPage
              mode="login"
              lang={lang}
              onSuccess={handleAuthSuccess}
              onNavigate={navigate}
            />
          ))}

        {route === 'certificates' && (
          <CertificatesPage
            lang={lang}
            user={user}
            certificates={progress?.certificates || []}
            onNavigate={navigate}
          />
        )}

        {route === 'profile' &&
          (user ? (
            <ProfilePage
              lang={lang}
              user={user}
              onUpdateUser={(u) => setUser(u)}
              onLangChange={handleLangChange}
              onLogout={handleLogout}
            />
          ) : (
            <AuthPage
              mode="login"
              lang={lang}
              onSuccess={handleAuthSuccess}
              onNavigate={navigate}
            />
          ))}

        {route === 'flashcards' && (
          <FlashcardsPage
            lang={lang}
            user={user}
            lessons={lessons}
            onNavigate={navigate}
          />
        )}

        {route === 'ai' && (
          <AiAssistantPage
            lang={lang}
            defaultLevel={user?.currentLevel || 'A1'}
            initialPrompt={pendingAiPrompt}
            onInitialPromptConsumed={() => setPendingAiPrompt('')}
          />
        )}

        {route === 'admin' && (
          <AdminPage
            lang={lang}
            user={user}
            siteImages={siteImages}
            onAuthSuccess={handleAuthSuccess}
            onCatalogRefresh={loadCatalog}
            onNavigate={navigate}
          />
        )}

        {route === 'about' && <AboutPage lang={lang} aboutImageUrl={siteImages?.aboutImageUrl} />}
        {route === 'contact' && <ContactPage lang={lang} />}
      </main>

      <AppFooter lang={lang} onNavigate={navigate} />
    </div>
  );
}
