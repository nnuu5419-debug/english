import type {
  AdminStats,
  CefrLevel,
  Certificate,
  Course,
  Lang,
  Lesson,
  ProgressSnapshot,
  PublicUser,
  TestResult,
  UserRole,
} from './types';

let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getCatalog: () => request<{ courses: Course[]; lessons: Lesson[] }>('/api/courses'),
  getLesson: (id: string) => request<{ lesson: Lesson }>(`/api/lessons/${encodeURIComponent(id)}`),

  register: (payload: { fullName: string; email: string; password: string; preferredLang: Lang }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginWithGoogle: (payload: { idToken: string; preferredLang: Lang }) =>
    request<{ token: string; user: PublicUser }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: PublicUser; progress: ProgressSnapshot }>('/api/auth/me'),

  updateProfile: (payload: { fullName?: string; bio?: string; avatarUrl?: string; preferredLang?: Lang }) =>
    request<{ user: PublicUser }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getProgress: () => request<{ progress: ProgressSnapshot }>('/api/progress'),

  markVideoWatched: (lessonId: string) =>
    request<{ progress: ProgressSnapshot }>(`/api/lessons/${encodeURIComponent(lessonId)}/video-watched`, {
      method: 'POST',
    }),

  submitQuiz: (lessonId: string, answers: Record<string, string>) =>
    request<{ result: TestResult; issuedCertificate: Certificate | null; progress: ProgressSnapshot }>(
      `/api/lessons/${encodeURIComponent(lessonId)}/quiz`,
      {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }
    ),

  sendContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    request<{ ok: boolean }>('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  askAi: (payload: {
    message: string;
    lang: Lang;
    level: CefrLevel;
    history: { role: 'user' | 'assistant'; content: string }[];
  }) =>
    request<{ reply: string }>('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminStatus: () =>
    request<{ envPasscodeConfigured: boolean; needsFirstRunClaim: boolean }>('/api/admin/status'),

  claimAdmin: (payload: { fullName: string; email: string; password: string }) =>
    request<{ token: string; user: PublicUser }>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  adminPasscodeLogin: (payload: { passcode: string; email?: string }) =>
    request<{ token: string; user: PublicUser }>('/api/admin/passcode-login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminOverview: () =>
    request<{
      stats: AdminStats;
      users: (PublicUser & {
        overallPercent: number;
        completedLessonsCount: number;
        testsTaken: number;
        averageScore: number;
        certificatesCount: number;
      })[];
      courses: Course[];
      lessons: Lesson[];
      messages: { id: string; name: string; email: string; subject: string; message: string; createdAt: string }[];
    }>('/api/admin/overview'),

  createLesson: (payload: Omit<Lesson, 'id' | 'createdAt'>) =>
    request<{ lesson: Lesson }>('/api/admin/lessons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLesson: (id: string, payload: Omit<Lesson, 'id' | 'createdAt'>) =>
    request<{ lesson: Lesson }>(`/api/admin/lessons/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteLesson: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/lessons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  saveCourse: (payload: Omit<Course, 'id' | 'order'> & { id?: string }) =>
    request<{ course: Course }>('/api/admin/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCourse: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/courses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateUserRole: (id: string, role: UserRole) =>
    request<{ user: PublicUser }>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  createAdminUser: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    preferredLang?: Lang;
  }) =>
    request<{ user: PublicUser }>('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUserPassword: (id: string, password: string) =>
    request<{ ok: boolean; user: PublicUser }>(`/api/admin/users/${encodeURIComponent(id)}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    }),

  deleteUser: (id: string) =>
    request<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  uploadMedia: async (file: File, kind: 'image' | 'video'): Promise<{ url: string; kind: 'image' | 'video'; size: number }> => {
    const headers = new Headers();
    if (memoryToken) {
      headers.set('Authorization', `Bearer ${memoryToken}`);
    }
    headers.set('Content-Type', file.type || (kind === 'image' ? 'image/jpeg' : 'video/mp4'));
    headers.set('X-File-Type', file.type || '');
    headers.set('X-Upload-Kind', kind);

    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers,
      body: file,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }
    return data as { url: string; kind: 'image' | 'video'; size: number };
  },
};
