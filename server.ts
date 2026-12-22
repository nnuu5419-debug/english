import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import {
  LEVEL_ORDER,
  addActivity,
  DEFAULT_SITE_IMAGES,
  computeUserProgress,
  createUserRecord,
  hashPassword,
  hydrateDbFromSupabase,
  issueCertificateIfEligible,
  loadDb,
  saveDb,
  toPublicUser,
  verifyPassword,
  type StoredUser,
} from './server/store.ts';
import { adminAuth } from './server/firebase-admin.ts';
import type { AdminStats, CefrLevel, Flashcard, Lesson, UserRole } from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Session signing key (never hardcoded; ephemeral random secret if env not provided)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface SessionPayload {
  uid: string;
  role: UserRole;
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === payload.uid);
  if (!user) {
    res.status(401).json({ error: 'Account not found' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdminOrTeacher(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    const role = req.authUser?.role;
    if (role !== 'admin' && role !== 'teacher') {
      res.status(403).json({ error: 'Administrator privileges required' });
      return;
    }
    next();
  });
}

function requireAdminOnly(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.authUser?.role !== 'admin') {
      res.status(403).json({ error: 'Super administrator access required' });
      return;
    }
    next();
  });
}

const UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const UPLOAD_MIME_TO_EXT: Record<string, { ext: string; kind: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', kind: 'image' },
  'image/jpg': { ext: '.jpg', kind: 'image' },
  'image/png': { ext: '.png', kind: 'image' },
  'image/webp': { ext: '.webp', kind: 'image' },
  'image/gif': { ext: '.gif', kind: 'image' },
  'video/mp4': { ext: '.mp4', kind: 'video' },
  'video/webm': { ext: '.webm', kind: 'video' },
  'video/ogg': { ext: '.ogg', kind: 'video' },
  'video/quicktime': { ext: '.mov', kind: 'video' },
};

const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
};

const SAFE_UPLOAD_FILE_RE = /^[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm|ogg|mov)$/i;
const SAFE_UPLOAD_URL_RE = /^\/api\/uploads\/[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm|ogg|mov)$/i;

function verifyMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === '.jpg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (ext === '.png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === '.gif') {
    const hdr = buf.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (ext === '.webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (ext === '.mp4' || ext === '.mov') {
    return buf.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  if (ext === '.webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  if (ext === '.ogg') {
    return buf.subarray(0, 4).toString('ascii') === 'OggS';
  }
  return false;
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (SAFE_UPLOAD_URL_RE.test(url)) return true;
  if (/^\/src\/assets\/[a-zA-Z0-9_./-]+$/.test(url) && !url.includes('..')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Validation schemas
const localizedSchema = z.object({
  kg: z.string().min(1).max(3000),
  ru: z.string().min(1).max(3000),
  en: z.string().min(1).max(3000),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  password: z.string().min(6).max(128),
  preferredLang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
});

const adminClaimSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional().default('Easy English Admin'),
  email: z.string().trim().email().max(180),
  password: z.string().min(8).max(128),
});

const adminPasscodeSchema = z.object({
  passcode: z.string().min(1).max(128),
  email: z.string().trim().email().max(180).optional(),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().max(600).optional(),
  preferredLang: z.enum(['kg', 'ru', 'en']).optional(),
});

const lessonInputSchema = z.object({
  courseId: z.string().min(1).max(80),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
  order: z.number().int().min(1).max(999).default(1),
  title: localizedSchema,
  summary: localizedSchema,
  explanation: localizedSchema,
  durationMinutes: z.number().int().min(1).max(240).default(15),
  videoUrl: z.string().max(600).optional().default(''),
  videoDuration: z.string().max(20).optional().default('05:00'),
  thumbnailUrl: z.string().max(600).optional().default(''),
  grammarTitle: localizedSchema,
  grammarRule: localizedSchema,
  vocabulary: z
    .array(
      z.object({
        word: z.string().min(1).max(120),
        pronunciation: z.string().max(120).optional().default(''),
        translation: localizedSchema,
        example: z.string().max(300).optional().default(''),
      })
    )
    .max(50)
    .default([]),
  examples: z
    .array(
      z.object({
        en: z.string().min(1).max(300),
        translation: localizedSchema,
      })
    )
    .max(30)
    .default([]),
  practiceTasks: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        prompt: localizedSchema,
        answer: z.string().min(1).max(200),
        hint: localizedSchema,
      })
    )
    .max(20)
    .default([]),
  quiz: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        type: z.enum(['multiple_choice', 'fill_blank', 'word_order', 'en_to_kg', 'kg_to_en', 'grammar']),
        prompt: localizedSchema,
        options: z.array(z.string().max(240)).max(8).optional(),
        words: z.array(z.string().max(80)).max(20).optional(),
        correctAnswer: z.string().min(1).max(300),
        explanation: localizedSchema,
      })
    )
    .max(40)
    .default([]),
  passScore: z.number().int().min(1).max(100).default(60),
});

const quizSubmitSchema = z.object({
  answers: z.record(z.string(), z.string().max(400)),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(5).max(2000),
});

const aiChatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  lang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional().default('A1'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(12)
    .optional()
    .default([]),
});

// Lazy Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

const app = express();
app.disable('x-powered-by');
app.use('/api/ai/pronunciation-score', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// --- SECURE MEDIA UPLOADS (IMAGES & VIDEOS) ---
app.post(
  '/api/admin/upload',
  requireAdminOrTeacher,
  express.raw({
    type: ['image/*', 'video/*', 'application/octet-stream'],
    limit: '80mb',
  }),
  (req: AuthedRequest, res: Response) => {
    const body = req.body;
    if (!Buffer.isBuffer(body) || body.length === 0) {
      res.status(400).json({ error: 'No file data received.' });
      return;
    }
    const rawMime = String(req.headers['x-file-type'] || req.headers['content-type'] || '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    const spec = UPLOAD_MIME_TO_EXT[rawMime];
    if (!spec) {
      res.status(400).json({
        error: 'Unsupported file type. Upload JPG, PNG, WebP, GIF images or MP4, WebM, OGG, MOV videos.',
      });
      return;
    }
    const expectedKind = String(req.headers['x-upload-kind'] || '').toLowerCase();
    if ((expectedKind === 'image' || expectedKind === 'video') && spec.kind !== expectedKind) {
      res.status(400).json({ error: `Please upload a valid ${expectedKind} file.` });
      return;
    }
    const maxBytes = spec.kind === 'image' ? 12 * 1024 * 1024 : 80 * 1024 * 1024;
    if (body.length > maxBytes) {
      res.status(413).json({
        error:
          spec.kind === 'image'
            ? 'Image file is too large (max 12 MB).'
            : 'Video file is too large (max 80 MB).',
      });
      return;
    }
    if (!verifyMagicBytes(body, spec.ext)) {
      res.status(400).json({ error: 'File content does not match the declared media type.' });
      return;
    }

    const filename = `${crypto.randomUUID()}${spec.ext}`;
    const targetPath = path.resolve(UPLOAD_DIR, filename);
    if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(targetPath, body);
    res.status(201).json({
      url: `/api/uploads/${filename}`,
      kind: spec.kind,
      mimeType: rawMime,
      size: body.length,
    });
  }
);

app.get('/api/uploads/:filename', (req: Request, res: Response) => {
  const filename = path.basename(String(req.params.filename || ''));
  if (!SAFE_UPLOAD_FILE_RE.test(filename)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  const filePath = path.resolve(UPLOAD_DIR, filename);
  if (!filePath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }
  const ext = path.extname(filename).toLowerCase();
  res.setHeader('Content-Type', EXT_TO_CONTENT_TYPE[ext] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(filePath);
});

// --- PUBLIC HEALTH & CATALOG ---
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/courses', (_req, res) => {
  const db = loadDb();
  const courses = [...db.courses].sort((a, b) => a.order - b.order);
  const lessons = [...db.lessons]
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.order - b.order)
    .map((l) => ({
      ...l,
      // Omit quiz correct answers from public list so answers are server-graded
      quiz: l.quiz.map(({ correctAnswer: _ca, explanation: _ex, ...q }) => q),
    }));
  const siteImages = {
    heroImageUrl: db.siteImages?.heroImageUrl || DEFAULT_SITE_IMAGES.heroImageUrl,
    aboutImageUrl: db.siteImages?.aboutImageUrl || DEFAULT_SITE_IMAGES.aboutImageUrl,
    aiImageUrl: db.siteImages?.aiImageUrl || DEFAULT_SITE_IMAGES.aiImageUrl,
  };
  res.json({ courses, lessons, siteImages });
});

app.get('/api/lessons/:id', (req, res) => {
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === req.params.id);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  const safeLesson = {
    ...lesson,
    quiz: lesson.quiz.map(({ correctAnswer: _ca, explanation: _ex, ...q }) => q),
  };
  res.json({ lesson: safeLesson });
});

// --- AUTHENTICATION ---
app.get('/api/admin/status', (_req, res) => {
  const db = loadDb();
  const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const hasClaimedAdmin = Boolean(db.adminClaim.claimed || db.users.some((u) => u.role === 'admin'));
  res.json({
    envPasscodeConfigured,
    needsFirstRunClaim: !envPasscodeConfigured && !hasClaimedAdmin,
  });
});

app.post('/api/admin/claim', (req, res) => {
  const parsed = adminClaimSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid admin setup input' });
    return;
  }
  const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const db = loadDb();
  if (envPasscodeConfigured) {
    res.status(403).json({ error: 'Admin passcode is managed via environment configuration.' });
    return;
  }
  if (db.adminClaim.claimed || db.users.some((u) => u.role === 'admin')) {
    res.status(409).json({ error: 'Administrator account has already been initialized.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const existingUser = db.users.find((u) => u.email === email);
  const { salt, hash } = hashPassword(parsed.data.password);

  let adminUser: StoredUser;
  if (existingUser) {
    existingUser.role = 'admin';
    existingUser.passwordSalt = salt;
    existingUser.passwordHash = hash;
    existingUser.fullName = parsed.data.fullName || existingUser.fullName;
    adminUser = existingUser;
  } else {
    adminUser = {
      id: `usr-${crypto.randomUUID()}`,
      fullName: parsed.data.fullName,
      email,
      role: 'admin',
      currentLevel: 'C1',
      avatarUrl: '',
      bio: 'Easy English Platform Administrator',
      joinedAt: new Date().toISOString(),
      preferredLang: 'kg',
      passwordSalt: salt,
      passwordHash: hash,
    };
    db.users.push(adminUser);
  }

  db.adminClaim = {
    claimed: true,
    email,
    passwordSalt: salt,
    passwordHash: hash,
    claimedAt: new Date().toISOString(),
  };
  saveDb(db);

  const token = signToken({ uid: adminUser.id, role: adminUser.role, exp: Date.now() + SESSION_TTL_MS });
  res.status(201).json({ token, user: toPublicUser(adminUser) });
});

app.post('/api/admin/passcode-login', (req, res) => {
  const parsed = adminPasscodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Passcode is required' });
    return;
  }
  const configuredPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (!configuredPasscode) {
    res.status(400).json({ error: 'Environment admin passcode is not configured.' });
    return;
  }
  const incomingBuf = Buffer.from(parsed.data.passcode);
  const configuredBuf = Buffer.from(configuredPasscode);
  if (incomingBuf.length !== configuredBuf.length || !crypto.timingSafeEqual(incomingBuf, configuredBuf)) {
    res.status(401).json({ error: 'Invalid administrator passcode' });
    return;
  }

  const db = loadDb();
  const targetEmail = (parsed.data.email || 'admin@fluentup.local').toLowerCase();
  let adminUser = db.users.find((u) => u.role === 'admin' && u.email === targetEmail) || db.users.find((u) => u.role === 'admin');
  if (!adminUser) {
    const { salt, hash } = hashPassword(crypto.randomBytes(24).toString('hex'));
    adminUser = {
      id: `usr-${crypto.randomUUID()}`,
      fullName: 'Easy English Admin',
      email: targetEmail,
      role: 'admin',
      currentLevel: 'C1',
      avatarUrl: '',
      bio: 'Easy English Platform Administrator',
      joinedAt: new Date().toISOString(),
      preferredLang: 'kg',
      passwordSalt: salt,
      passwordHash: hash,
    };
    db.users.push(adminUser);
    saveDb(db);
  }
  const token = signToken({ uid: adminUser.id, role: adminUser.role, exp: Date.now() + SESSION_TTL_MS });
  res.json({ token, user: toPublicUser(adminUser) });
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please fill all fields validly (password min 6 characters).' });
    return;
  }
  const db = loadDb();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const user = createUserRecord({
    fullName: parsed.data.fullName,
    email: normalizedEmail,
    password: parsed.data.password,
    role: 'student', // Always default new registrations to student starting at A1
    preferredLang: parsed.data.preferredLang,
  });
  db.users.push(user);
  addActivity(db, user.id, 'registered', {
    kg: 'Easy English платформасына катталдыңыз (A1 деңгээли)',
    ru: 'Вы зарегистрировались на Easy English (уровень A1)',
    en: 'Joined Easy English at level A1',
  });
  saveDb(db);

  const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS });
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }
  const db = loadDb();
  const normalizedEmail = parsed.data.email.toLowerCase();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS });
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/google', async (req, res) => {
  const schema = z.object({
    idToken: z.string().min(20).max(5000),
    preferredLang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid Google sign-in token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(parsed.data.idToken);
    if (!decoded.email || decoded.email_verified === false) {
      res.status(401).json({ error: 'Google account email must be verified.' });
      return;
    }

    const db = loadDb();
    const normalizedEmail = decoded.email.toLowerCase();
    let user = db.users.find((u) => u.email === normalizedEmail);

    if (!user) {
      user = createUserRecord({
        fullName: decoded.name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password: crypto.randomBytes(24).toString('hex'),
        role: 'student',
        preferredLang: parsed.data.preferredLang,
      });
      if (decoded.picture && isSafeUrl(decoded.picture)) {
        user.avatarUrl = decoded.picture;
      }
      db.users.push(user);
      addActivity(db, user.id, 'registered', {
        kg: 'Google аркылуу Easy English платформасына катталдыңыз (A1 деңгээли)',
        ru: 'Вы вошли через Google на Easy English (уровень A1)',
        en: 'Signed up with Google on Easy English at level A1',
      });
      saveDb(db);
    } else if (!user.avatarUrl && decoded.picture && isSafeUrl(decoded.picture)) {
      user.avatarUrl = decoded.picture;
      saveDb(db);
    }

    const token = signToken({ uid: user.id, role: user.role, exp: Date.now() + SESSION_TTL_MS });
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    console.error('Google ID token verification failed:', err);
    res.status(401).json({ error: 'Google sign-in could not be verified. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const progress = computeUserProgress(db, req.authUser!.id);
  res.json({ user: toPublicUser(req.authUser!), progress });
});

app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile fields.' });
    return;
  }
  if (parsed.data.avatarUrl && !isSafeUrl(parsed.data.avatarUrl)) {
    res.status(400).json({ error: 'Avatar URL must use http or https.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.authUser!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (parsed.data.fullName !== undefined) user.fullName = parsed.data.fullName;
  if (parsed.data.bio !== undefined) user.bio = parsed.data.bio;
  if (parsed.data.avatarUrl !== undefined) user.avatarUrl = parsed.data.avatarUrl;
  if (parsed.data.preferredLang !== undefined) user.preferredLang = parsed.data.preferredLang;
  saveDb(db);
  res.json({ user: toPublicUser(user) });
});

// --- STUDENT PROGRESS, VIDEO & QUIZ GRADING ---
app.get('/api/progress', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  res.json({ progress: computeUserProgress(db, req.authUser!.id) });
});

app.post('/api/lessons/:id/video-watched', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === req.params.id);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  const uid = req.authUser!.id;
  if (!db.watchedVideos[uid]) db.watchedVideos[uid] = [];
  if (!db.watchedVideos[uid].includes(lesson.id)) {
    db.watchedVideos[uid].push(lesson.id);
    addActivity(db, uid, 'video_watched', {
      kg: `Видео сабакты көрдүңүз: ${lesson.title.kg}`,
      ru: `Просмотрен видеоурок: ${lesson.title.ru}`,
      en: `Watched video lesson: ${lesson.title.en}`,
    });
    saveDb(db);
  }
  res.json({ progress: computeUserProgress(db, uid) });
});

app.post('/api/lessons/:id/quiz', requireAuth, (req: AuthedRequest, res) => {
  const parsed = quizSubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz submission' });
    return;
  }
  const db = loadDb();
  const lesson = db.lessons.find((l) => l.id === req.params.id);
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  if (lesson.quiz.length === 0) {
    res.status(400).json({ error: 'This lesson has no quiz questions yet.' });
    return;
  }

  const uid = req.authUser!.id;
  let correctCount = 0;
  const details = lesson.quiz.map((q) => {
    const rawUser = (parsed.data.answers[q.id] || '').trim();
    const normalize = (s: string) => s.toLowerCase().replace(/[.!?,]/g, '').replace(/\s+/g, ' ').trim();
    const isCorrect = normalize(rawUser) === normalize(q.correctAnswer);
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      prompt: q.prompt,
      userAnswer: rawUser,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const totalQuestions = lesson.quiz.length;
  const wrongCount = totalQuestions - correctCount;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const passed = score >= lesson.passScore;

  const result = {
    id: `res-${crypto.randomUUID()}`,
    userId: uid,
    lessonId: lesson.id,
    level: lesson.level,
    score,
    correctCount,
    wrongCount,
    totalQuestions,
    passed,
    details,
    completedAt: new Date().toISOString(),
  };

  db.testResults.push(result);

  let issuedCertificate = null;
  if (passed) {
    if (!db.completedLessons[uid]) db.completedLessons[uid] = [];
    if (!db.completedLessons[uid].includes(lesson.id)) {
      db.completedLessons[uid].push(lesson.id);
      addActivity(db, uid, 'lesson_completed', {
        kg: `Сабак аяктады: ${lesson.title.kg} (${score}%)`,
        ru: `Урок завершён: ${lesson.title.ru} (${score}%)`,
        en: `Completed lesson: ${lesson.title.en} (${score}%)`,
      });
    } else {
      addActivity(db, uid, 'quiz_passed', {
        kg: `Тесттен өттүңүз: ${lesson.title.kg} — ${score}%`,
        ru: `Тест пройден: ${lesson.title.ru} — ${score}%`,
        en: `Passed quiz: ${lesson.title.en} — ${score}%`,
      });
    }
    issuedCertificate = issueCertificateIfEligible(db, uid, lesson.level);
  } else {
    addActivity(db, uid, 'quiz_failed', {
      kg: `Тест аракети: ${lesson.title.kg} — ${score}%`,
      ru: `Попытка теста: ${lesson.title.ru} — ${score}%`,
      en: `Quiz attempt: ${lesson.title.en} — ${score}%`,
    });
  }

  saveDb(db);
  res.json({ result, issuedCertificate, progress: computeUserProgress(db, uid) });
});

app.get('/api/certificates', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const certs = db.certificates.filter((c) => c.userId === req.authUser!.id);
  res.json({ certificates: certs });
});

// --- CONTACT FORM ---
app.post('/api/contact', (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete all contact fields validly.' });
    return;
  }
  const db = loadDb();
  db.contactMessages.push({
    id: `msg-${crypto.randomUUID()}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  });
  saveDb(db);
  res.status(201).json({ ok: true });
});

// --- AI ENGLISH ASSISTANT (SERVER-SIDE GEMINI INTERACTIONS API) ---
app.post('/api/ai/chat', async (req, res) => {
  const parsed = aiChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI service key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const langLabel =
    parsed.data.lang === 'kg'
      ? 'Kyrgyz (Кыргызча)'
      : parsed.data.lang === 'ru'
      ? 'Russian (Русский)'
      : 'English';

  const systemInstruction = `You are Easy English AI Tutor, a friendly, clear, and expert English language teacher.
Primary response language requested by the learner: ${langLabel} (if the learner writes in another language among Kyrgyz, Russian, or English, reply clearly in their language while providing English examples).
Learner CEFR level: ${parsed.data.level}.
Your tasks:
1. Answer English learning questions clearly and concisely.
2. Explain grammar rules step by step with simple comparisons and 2-3 real example sentences.
3. Translate words/phrases accurately between Kyrgyz, Russian, and English.
4. Correct mistakes gently: show the original sentence, the corrected sentence, and a brief explanation of why.
5. Keep formatting clean and readable without heavy markdown clutter.`;

  try {
    const historyBlocks = parsed.data.history.map((h) => ({
      type: h.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: h.content }],
    }));

    const input =
      historyBlocks.length > 0
        ? [
            ...historyBlocks,
            { type: 'user_input' as const, content: [{ type: 'text' as const, text: parsed.data.message }] },
          ]
        : parsed.data.message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The AI tutor returned an empty response. Please try again.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('Gemini AI tutor error:', err);
    const message = err instanceof Error ? err.message : 'AI service error';
    res.status(500).json({ error: `AI request failed: ${message}` });
  }
});

// --- VOCABULARY FLASHCARDS (PER-USER PERSISTENCE) ---
const flashcardCreateSchema = z.object({
  word: z.string().trim().min(1).max(120),
  translation: z.string().trim().max(240).optional().default(''),
  phonetic: z.string().trim().max(120).optional().default(''),
  partOfSpeech: z.string().trim().max(60).optional().default(''),
  exampleSentence: z.string().trim().max(500).optional().default(''),
  exampleTranslation: z.string().trim().max(500).optional().default(''),
  tip: z.string().trim().max(400).optional().default(''),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional().default('A1'),
  deckName: z.string().trim().min(1).max(80).optional().default('General'),
  status: z.enum(['new', 'learning', 'mastered']).optional().default('new'),
});

const flashcardUpdateSchema = z.object({
  word: z.string().trim().min(1).max(120).optional(),
  translation: z.string().trim().max(240).optional(),
  phonetic: z.string().trim().max(120).optional(),
  partOfSpeech: z.string().trim().max(60).optional(),
  exampleSentence: z.string().trim().max(500).optional(),
  exampleTranslation: z.string().trim().max(500).optional(),
  tip: z.string().trim().max(400).optional(),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional(),
  deckName: z.string().trim().min(1).max(80).optional(),
  status: z.enum(['new', 'learning', 'mastered']).optional(),
  reviewCount: z.number().int().min(0).max(100000).optional(),
});

app.get('/api/flashcards', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const userId = req.authUser!.id;
  const flashcards = db.flashcards
    .filter((f) => f.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ flashcards });
});

app.post('/api/flashcards', requireAuth, (req: AuthedRequest, res) => {
  const parsed = flashcardCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid vocabulary word.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  const card: Flashcard = {
    id: `fc-${crypto.randomUUID()}`,
    userId,
    word: parsed.data.word,
    translation: parsed.data.translation,
    phonetic: parsed.data.phonetic,
    partOfSpeech: parsed.data.partOfSpeech,
    exampleSentence: parsed.data.exampleSentence,
    exampleTranslation: parsed.data.exampleTranslation,
    tip: parsed.data.tip,
    level: parsed.data.level,
    deckName: parsed.data.deckName,
    status: parsed.data.status,
    reviewCount: 0,
    createdAt: new Date().toISOString(),
  };
  db.flashcards.push(card);
  saveDb(db);
  res.status(201).json({ flashcard: card });
});

app.patch('/api/flashcards/:id', requireAuth, (req: AuthedRequest, res) => {
  const parsed = flashcardUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid flashcard update.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  const target = db.flashcards.find((f) => f.id === req.params.id && f.userId === userId);
  if (!target) {
    res.status(404).json({ error: 'Flashcard not found' });
    return;
  }
  if (parsed.data.word !== undefined) target.word = parsed.data.word;
  if (parsed.data.translation !== undefined) target.translation = parsed.data.translation;
  if (parsed.data.phonetic !== undefined) target.phonetic = parsed.data.phonetic;
  if (parsed.data.partOfSpeech !== undefined) target.partOfSpeech = parsed.data.partOfSpeech;
  if (parsed.data.exampleSentence !== undefined) target.exampleSentence = parsed.data.exampleSentence;
  if (parsed.data.exampleTranslation !== undefined) target.exampleTranslation = parsed.data.exampleTranslation;
  if (parsed.data.tip !== undefined) target.tip = parsed.data.tip;
  if (parsed.data.level !== undefined) target.level = parsed.data.level;
  if (parsed.data.deckName !== undefined) target.deckName = parsed.data.deckName;
  if (parsed.data.status !== undefined) target.status = parsed.data.status;
  if (parsed.data.reviewCount !== undefined) target.reviewCount = parsed.data.reviewCount;
  saveDb(db);
  res.json({ flashcard: target });
});

app.delete('/api/flashcards/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const userId = req.authUser!.id;
  const before = db.flashcards.length;
  db.flashcards = db.flashcards.filter((f) => !(f.id === req.params.id && f.userId === userId));
  if (db.flashcards.length === before) {
    res.status(404).json({ error: 'Flashcard not found' });
    return;
  }
  saveDb(db);
  res.json({ ok: true });
});

// --- AI FLASHCARD EXAMPLE GENERATOR (SERVER-SIDE GEMINI INTERACTIONS API) ---
const flashcardAiSchema = z.object({
  word: z.string().trim().min(1).max(120),
  translation: z.string().trim().max(240).optional().default(''),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional().default('A1'),
  lang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
  previousExample: z.string().trim().max(500).optional().default(''),
});

app.post('/api/ai/flashcard-example', async (req, res) => {
  const parsed = flashcardAiSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a word first.' });
    return;
  }
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI service key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const langLabel =
    parsed.data.lang === 'kg'
      ? 'Kyrgyz (Кыргызча)'
      : parsed.data.lang === 'ru'
      ? 'Russian (Русский)'
      : 'English';

  const avoidNote = parsed.data.previousExample
    ? `Make sure the new example sentence is completely different from: "${parsed.data.previousExample}".`
    : '';

  const prompt = `Create a vocabulary flashcard entry for the English word or phrase: "${parsed.data.word}".
Target CEFR level: ${parsed.data.level}.
Learner's UI language: ${langLabel}.
${parsed.data.translation ? `Learner's known meaning hint: "${parsed.data.translation}".` : ''}
${avoidNote}
Return accurate IPA pronunciation, part of speech, natural translation in ${langLabel} (or concise English definition if ${langLabel} is English), one vivid everyday English example sentence tailored to level ${parsed.data.level} that naturally uses "${parsed.data.word}", its translation into ${langLabel}, and a short one-sentence memory tip in ${langLabel}.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'You are Easy English Vocabulary Coach. Output concise, accurate, learner-friendly JSON matching the requested schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            phonetic: { type: 'string', description: 'IPA pronunciation wrapped in slashes, e.g. /rɪˈzɪl.jənt/' },
            partOfSpeech: { type: 'string', description: 'noun, verb, adjective, adverb, phrase, etc.' },
            suggestedTranslation: { type: 'string', description: 'Concise meaning in the requested learner language' },
            exampleSentence: { type: 'string', description: 'Natural English example sentence using the word' },
            exampleTranslation: { type: 'string', description: 'Translation of the example sentence in the requested learner language' },
            tip: { type: 'string', description: 'Short one-sentence usage or memory tip in the requested learner language' },
          },
          required: ['phonetic', 'partOfSpeech', 'suggestedTranslation', 'exampleSentence', 'exampleTranslation', 'tip'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
      return;
    }
    const suggestion = JSON.parse(raw);
    res.json({ suggestion });
  } catch (err: unknown) {
    console.error('Gemini flashcard AI error:', err);
    const message = err instanceof Error ? err.message : 'AI service error';
    res.status(500).json({ error: `AI request failed: ${message}` });
  }
});

// --- AI VOICE PRONUNCIATION SCORING (SERVER-SIDE GEMINI MULTIMODAL AUDIO) ---
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/mpeg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/flac',
]);

const pronunciationScoreSchema = z.object({
  audioBase64: z.string().trim().min(100).max(7_000_000),
  mimeType: z.string().trim().min(5).max(80),
  targetText: z.string().trim().min(1).max(320),
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']).optional().default('A1'),
  lang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
});

app.post('/api/ai/pronunciation-score', async (req, res) => {
  const parsed = pronunciationScoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please record a short audio clip and provide a valid target phrase.' });
    return;
  }

  const normalizedMime = parsed.data.mimeType.split(';')[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIMES.has(normalizedMime)) {
    res.status(400).json({ error: 'Unsupported audio format. Please record using WebM, MP4, OGG, WAV, or MP3.' });
    return;
  }

  const cleanedBase64 = parsed.data.audioBase64.replace(/^data:audio\/[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
    res.status(400).json({ error: 'Invalid audio encoding.' });
    return;
  }
  const approxBytes = Math.floor((cleanedBase64.length * 3) / 4);
  if (approxBytes > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Audio recording is too large. Please keep recordings under 20 seconds.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI service key is not configured on the server yet. Please set GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const langLabel =
    parsed.data.lang === 'kg'
      ? 'Kyrgyz (Кыргызча)'
      : parsed.data.lang === 'ru'
      ? 'Russian (Русский)'
      : 'English';

  const prompt = `Listen carefully to the learner's English audio recording.
Target phrase the learner intended to say: "${parsed.data.targetText}"
Learner CEFR level: ${parsed.data.level}
Feedback language: ${langLabel}

Evaluate their pronunciation strictly based on the audio:
1. Transcribe exactly what you heard in "transcript" (leave empty if only silence/noise).
2. Score "overallScore", "accuracyScore", "fluencyScore", and "completenessScore" from 0 to 100 honestly (if audio is silent, unintelligible, or completely unrelated, score low accordingly).
3. Set "verdict": "excellent" (>= 85), "good" (65-84), or "practice" (< 65).
4. Write "summaryFeedback" (1-2 encouraging, honest sentences) and "tip" (1 specific, practical pronunciation tip about sounds, stress, linking, or intonation) in ${langLabel}.
5. In "words", evaluate EVERY word from the target phrase in exact order with status "correct", "minor", or "issue", and a short "note" in ${langLabel} (keep notes brief for correct words like "Так" / "Чётко" / "Clear", or specific advice if mispronounced/skipped).`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        {
          type: 'audio',
          mime_type: normalizedMime,
          data: cleanedBase64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      system_instruction:
        'You are Easy English Pronunciation Coach, a warm, precise speech and phonetics teacher. Always return accurate, honest JSON matching the requested schema.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            transcript: { type: 'string', description: 'Exact transcript of what was spoken' },
            overallScore: { type: 'integer', description: '0-100 overall pronunciation score' },
            accuracyScore: { type: 'integer', description: '0-100 sound and word accuracy' },
            fluencyScore: { type: 'integer', description: '0-100 rhythm, pacing, and smoothness' },
            completenessScore: { type: 'integer', description: '0-100 coverage of the target phrase' },
            verdict: { type: 'string', enum: ['excellent', 'good', 'practice'] },
            summaryFeedback: { type: 'string', description: 'Encouraging 1-2 sentence summary in feedback language' },
            tip: { type: 'string', description: 'Actionable pronunciation coaching tip in feedback language' },
            words: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  status: { type: 'string', enum: ['correct', 'minor', 'issue'] },
                  note: { type: 'string' },
                },
                required: ['word', 'status', 'note'],
              },
            },
          },
          required: [
            'transcript',
            'overallScore',
            'accuracyScore',
            'fluencyScore',
            'completenessScore',
            'verdict',
            'summaryFeedback',
            'tip',
            'words',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The AI returned an empty evaluation. Please try recording again.' });
      return;
    }

    const parsedJson = JSON.parse(raw);
    const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
    const overallScore = clamp(parsedJson.overallScore);
    const evaluation = {
      transcript: String(parsedJson.transcript || ''),
      overallScore,
      accuracyScore: clamp(parsedJson.accuracyScore),
      fluencyScore: clamp(parsedJson.fluencyScore),
      completenessScore: clamp(parsedJson.completenessScore),
      verdict:
        overallScore >= 85 ? 'excellent' : overallScore >= 65 ? 'good' : 'practice',
      summaryFeedback: String(parsedJson.summaryFeedback || ''),
      tip: String(parsedJson.tip || ''),
      words: Array.isArray(parsedJson.words)
        ? parsedJson.words.slice(0, 40).map((w: { word?: unknown; status?: unknown; note?: unknown }) => ({
            word: String(w.word || ''),
            status:
              w.status === 'correct' || w.status === 'minor' || w.status === 'issue'
                ? w.status
                : 'minor',
            note: String(w.note || ''),
          }))
        : [],
    };

    // If user is authenticated, auto-log +1 pronunciation check & +2 practice minutes toward daily goals
    let progressSnapshot: ReturnType<typeof computeUserProgress> | undefined;
    const token = extractBearer(req);
    const payload = token ? verifyToken(token) : null;
    if (payload) {
      const db = loadDb();
      const user = db.users.find((u) => u.id === payload.uid);
      if (user) {
        if (!db.studyGoals) db.studyGoals = {};
        const existing = db.studyGoals[user.id] || {
          dailyTargetMinutes: 20,
          dailyTargetLessons: 1,
          dailyTargetPronunciations: 3,
          dailyLog: {},
          pronunciationLog: {},
          customGoals: [],
        };
        const todayKey = new Date().toISOString().slice(0, 10);
        if (!existing.pronunciationLog) existing.pronunciationLog = {};
        existing.pronunciationLog[todayKey] = (existing.pronunciationLog[todayKey] || 0) + 1;
        existing.dailyLog[todayKey] = Math.min(600, (existing.dailyLog[todayKey] || 0) + 2);
        db.studyGoals[user.id] = existing;
        saveDb(db);
        progressSnapshot = computeUserProgress(db, user.id);
      }
    }

    res.json({ evaluation, ...(progressSnapshot ? { progress: progressSnapshot } : {}) });
  } catch (err: unknown) {
    console.error('Gemini pronunciation scoring error:', err);
    const message = err instanceof Error ? err.message : 'AI service error';
    res.status(500).json({ error: `Pronunciation check failed: ${message}` });
  }
});

// --- DAILY STUDY GOALS & PRACTICE LOGGING (PER-USER) ---
app.put('/api/study-goal', requireAuth, (req: AuthedRequest, res) => {
  const schema = z
    .object({
      dailyTargetMinutes: z.number().int().min(5).max(180).optional(),
      dailyTargetLessons: z.number().int().min(1).max(10).optional(),
      dailyTargetPronunciations: z.number().int().min(1).max(30).optional(),
    })
    .refine(
      (d) =>
        d.dailyTargetMinutes !== undefined ||
        d.dailyTargetLessons !== undefined ||
        d.dailyTargetPronunciations !== undefined,
      { message: 'Provide at least one daily target to update.' }
    );
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid daily goal values.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  if (!db.studyGoals) db.studyGoals = {};
  const existing = db.studyGoals[userId] || {
    dailyTargetMinutes: 20,
    dailyTargetLessons: 1,
    dailyTargetPronunciations: 3,
    dailyLog: {},
    pronunciationLog: {},
    customGoals: [],
  };
  if (parsed.data.dailyTargetMinutes !== undefined) {
    existing.dailyTargetMinutes = parsed.data.dailyTargetMinutes;
  }
  if (parsed.data.dailyTargetLessons !== undefined) {
    existing.dailyTargetLessons = parsed.data.dailyTargetLessons;
  }
  if (parsed.data.dailyTargetPronunciations !== undefined) {
    existing.dailyTargetPronunciations = parsed.data.dailyTargetPronunciations;
  }
  db.studyGoals[userId] = existing;
  saveDb(db);
  res.json({ progress: computeUserProgress(db, userId) });
});

app.post('/api/study-goal/log', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    minutes: z.number().int().min(1).max(180),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please log between 1 and 180 minutes.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  if (!db.studyGoals) db.studyGoals = {};
  const existing = db.studyGoals[userId] || {
    dailyTargetMinutes: 20,
    dailyTargetLessons: 1,
    dailyTargetPronunciations: 3,
    dailyLog: {},
    pronunciationLog: {},
    customGoals: [],
  };
  const todayKey = new Date().toISOString().slice(0, 10);
  existing.dailyLog[todayKey] = Math.min(600, (existing.dailyLog[todayKey] || 0) + parsed.data.minutes);
  db.studyGoals[userId] = existing;
  saveDb(db);
  res.json({ progress: computeUserProgress(db, userId) });
});

app.post('/api/study-goal/custom', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(2).max(100),
    target: z.number().int().min(1).max(50).optional().default(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a short daily goal title.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  if (!db.studyGoals) db.studyGoals = {};
  const existing = db.studyGoals[userId] || {
    dailyTargetMinutes: 20,
    dailyTargetLessons: 1,
    dailyTargetPronunciations: 3,
    dailyLog: {},
    pronunciationLog: {},
    customGoals: [],
  };
  const todayKey = new Date().toISOString().slice(0, 10);
  if (!Array.isArray(existing.customGoals)) existing.customGoals = [];
  // Keep at most 15 goals for today to keep the checklist tidy
  const todayGoals = existing.customGoals.filter((g) => g.date === todayKey);
  if (todayGoals.length >= 15) {
    res.status(400).json({ error: 'Maximum of 15 custom goals per day reached.' });
    return;
  }
  existing.customGoals.push({
    id: `dg-${crypto.randomUUID()}`,
    title: parsed.data.title,
    target: parsed.data.target,
    current: 0,
    date: todayKey,
  });
  // Prune goals older than 14 days
  const cutoff = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
  existing.customGoals = existing.customGoals.filter((g) => g.date >= cutoff);
  db.studyGoals[userId] = existing;
  saveDb(db);
  res.status(201).json({ progress: computeUserProgress(db, userId) });
});

app.patch('/api/study-goal/custom/:id', requireAuth, (req: AuthedRequest, res) => {
  const schema = z.object({
    current: z.number().int().min(0).max(50),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid goal progress value.' });
    return;
  }
  const db = loadDb();
  const userId = req.authUser!.id;
  const existing = db.studyGoals?.[userId];
  const goal = existing?.customGoals?.find((g) => g.id === req.params.id);
  if (!goal) {
    res.status(404).json({ error: 'Daily goal not found.' });
    return;
  }
  goal.current = Math.min(goal.target, parsed.data.current);
  saveDb(db);
  res.json({ progress: computeUserProgress(db, userId) });
});

app.delete('/api/study-goal/custom/:id', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const userId = req.authUser!.id;
  const existing = db.studyGoals?.[userId];
  if (!existing?.customGoals) {
    res.status(404).json({ error: 'Daily goal not found.' });
    return;
  }
  const before = existing.customGoals.length;
  existing.customGoals = existing.customGoals.filter((g) => g.id !== req.params.id);
  if (existing.customGoals.length === before) {
    res.status(404).json({ error: 'Daily goal not found.' });
    return;
  }
  saveDb(db);
  res.json({ progress: computeUserProgress(db, userId) });
});

// --- ADMIN PANEL ROUTES (SERVER-SIDE RBAC) ---
app.get('/api/admin/overview', requireAdminOrTeacher, (_req: AuthedRequest, res) => {
  const db = loadDb();
  const students = db.users.filter((u) => u.role === 'student');
  const teachers = db.users.filter((u) => u.role === 'teacher' || u.role === 'admin');
  const passedTests = db.testResults.filter((r) => r.passed).length;
  const averagePassRate = db.testResults.length ? Math.round((passedTests / db.testResults.length) * 100) : 0;

  const levelDistribution = LEVEL_ORDER.map((level) => {
    const lvlResults = db.testResults.filter((r) => r.level === level);
    const lvlPass = lvlResults.filter((r) => r.passed).length;
    return {
      level,
      students: students.filter((s) => s.currentLevel === level).length,
      lessons: db.lessons.filter((l) => l.level === level).length,
      passRate: lvlResults.length ? Math.round((lvlPass / lvlResults.length) * 100) : 0,
    };
  });

  const stats: AdminStats = {
    totalStudents: students.length,
    totalTeachers: teachers.length,
    totalLessons: db.lessons.length,
    totalTestsTaken: db.testResults.length,
    averagePassRate,
    certificatesIssued: db.certificates.length,
    levelDistribution,
  };

  const users = db.users.map((u) => {
    const prog = computeUserProgress(db, u.id);
    return {
      ...toPublicUser(u),
      overallPercent: prog.overallPercent,
      completedLessonsCount: prog.completedLessonIds.length,
      testsTaken: prog.testResults.length,
      averageScore: prog.averageScore,
      certificatesCount: prog.certificates.length,
    };
  });

  res.json({
    stats,
    users,
    courses: db.courses,
    lessons: db.lessons,
    messages: db.contactMessages.slice(-20).reverse(),
  });
});

app.post('/api/admin/lessons', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const parsed = lessonInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lesson payload', details: parsed.error.flatten() });
    return;
  }
  if (parsed.data.videoUrl && !isSafeUrl(parsed.data.videoUrl)) {
    res.status(400).json({ error: 'Video URL must use http://, https://, or an uploaded video file.' });
    return;
  }
  if (parsed.data.thumbnailUrl && !isSafeUrl(parsed.data.thumbnailUrl)) {
    res.status(400).json({ error: 'Thumbnail URL must use http://, https://, or an uploaded image.' });
    return;
  }
  const db = loadDb();
  const lesson: Lesson = {
    id: `lesson-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    videoUrl: parsed.data.videoUrl || '',
    thumbnailUrl: parsed.data.thumbnailUrl || '',
    createdAt: new Date().toISOString(),
  };
  db.lessons.push(lesson);
  saveDb(db);
  res.status(201).json({ lesson });
});

app.put('/api/admin/lessons/:id', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const parsed = lessonInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lesson payload', details: parsed.error.flatten() });
    return;
  }
  if (parsed.data.videoUrl && !isSafeUrl(parsed.data.videoUrl)) {
    res.status(400).json({ error: 'Video URL must use http://, https://, or an uploaded video file.' });
    return;
  }
  if (parsed.data.thumbnailUrl && !isSafeUrl(parsed.data.thumbnailUrl)) {
    res.status(400).json({ error: 'Thumbnail URL must use http://, https://, or an uploaded image.' });
    return;
  }
  const db = loadDb();
  const idx = db.lessons.findIndex((l) => l.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  db.lessons[idx] = {
    ...db.lessons[idx],
    ...parsed.data,
    videoUrl: parsed.data.videoUrl || '',
    thumbnailUrl: parsed.data.thumbnailUrl || '',
  };
  saveDb(db);
  res.json({ lesson: db.lessons[idx] });
});

app.delete('/api/admin/lessons/:id', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const db = loadDb();
  const before = db.lessons.length;
  db.lessons = db.lessons.filter((l) => l.id !== req.params.id);
  if (db.lessons.length === before) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/courses', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().max(80).optional(),
    level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
    title: localizedSchema,
    subtitle: localizedSchema,
    description: localizedSchema,
    estimatedHours: z.number().int().min(1).max(300).default(20),
    imageUrl: z.string().max(500).optional().default('/src/assets/images/course_a1_beginner_1797841373221.jpg'),
    skills: z.array(localizedSchema).max(12).optional().default([]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid course details' });
    return;
  }
  const db = loadDb();
  const safeImg =
    parsed.data.imageUrl && (parsed.data.imageUrl.startsWith('/') || isSafeUrl(parsed.data.imageUrl))
      ? parsed.data.imageUrl
      : '/src/assets/images/course_a1_beginner_1797841373221.jpg';

  const existing = parsed.data.id
    ? db.courses.find((c) => c.id === parsed.data.id)
    : db.courses.find((c) => c.level === parsed.data.level);

  if (existing) {
    existing.level = parsed.data.level as CefrLevel;
    existing.order = LEVEL_ORDER.indexOf(parsed.data.level) + 1;
    existing.title = parsed.data.title;
    existing.subtitle = parsed.data.subtitle;
    existing.description = parsed.data.description;
    existing.estimatedHours = parsed.data.estimatedHours;
    existing.imageUrl = safeImg;
    existing.skills = parsed.data.skills;
    saveDb(db);
    res.json({ course: existing });
    return;
  }
  const course = {
    id: `course-${parsed.data.level.toLowerCase()}-${crypto.randomUUID().slice(0, 6)}`,
    level: parsed.data.level as CefrLevel,
    order: LEVEL_ORDER.indexOf(parsed.data.level) + 1,
    title: parsed.data.title,
    subtitle: parsed.data.subtitle,
    description: parsed.data.description,
    estimatedHours: parsed.data.estimatedHours,
    imageUrl: safeImg,
    skills: parsed.data.skills,
  };
  db.courses.push(course);
  saveDb(db);
  res.status(201).json({ course });
});

app.put('/api/admin/site-images', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const schema = z.object({
    heroImageUrl: z.string().trim().max(500).optional(),
    aboutImageUrl: z.string().trim().max(500).optional(),
    aiImageUrl: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid image URLs.' });
    return;
  }
  const sanitizeImg = (val: string | undefined, fallback: string): string => {
    if (!val || !val.trim()) return fallback;
    const trimmed = val.trim();
    if (trimmed.startsWith('/') || isSafeUrl(trimmed)) return trimmed;
    return fallback;
  };
  const db = loadDb();
  const current = db.siteImages || { ...DEFAULT_SITE_IMAGES };
  db.siteImages = {
    heroImageUrl:
      parsed.data.heroImageUrl !== undefined
        ? sanitizeImg(parsed.data.heroImageUrl, DEFAULT_SITE_IMAGES.heroImageUrl)
        : current.heroImageUrl,
    aboutImageUrl:
      parsed.data.aboutImageUrl !== undefined
        ? sanitizeImg(parsed.data.aboutImageUrl, DEFAULT_SITE_IMAGES.aboutImageUrl)
        : current.aboutImageUrl,
    aiImageUrl:
      parsed.data.aiImageUrl !== undefined
        ? sanitizeImg(parsed.data.aiImageUrl, DEFAULT_SITE_IMAGES.aiImageUrl)
        : current.aiImageUrl,
  };
  saveDb(db);
  res.json({ siteImages: db.siteImages });
});

app.delete('/api/admin/courses/:id', requireAdminOrTeacher, (req: AuthedRequest, res) => {
  const db = loadDb();
  const target = db.courses.find((c) => c.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  const hasLessons = db.lessons.some((l) => l.courseId === target.id);
  if (hasLessons) {
    res.status(409).json({ error: 'Cannot delete a course that still contains lessons. Delete or move its lessons first.' });
    return;
  }
  db.courses = db.courses.filter((c) => c.id !== target.id);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/users', requireAdminOnly, (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(180),
    password: z.string().min(6).max(128),
    role: z.enum(['student', 'teacher', 'admin']).default('admin'),
    preferredLang: z.enum(['kg', 'ru', 'en']).optional().default('kg'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid name, email/Gmail, and password (min 6 characters).' });
    return;
  }
  const db = loadDb();
  const normalizedEmail = parsed.data.email.toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const newUser = createUserRecord({
    fullName: parsed.data.fullName,
    email: normalizedEmail,
    password: parsed.data.password,
    role: parsed.data.role,
    preferredLang: parsed.data.preferredLang,
  });
  if (parsed.data.role === 'admin' || parsed.data.role === 'teacher') {
    newUser.currentLevel = 'C1';
  }
  db.users.push(newUser);
  saveDb(db);
  res.status(201).json({ user: toPublicUser(newUser) });
});

app.patch('/api/admin/users/:id/password', requireAdminOnly, (req: AuthedRequest, res) => {
  const schema = z.object({ password: z.string().min(6).max(128) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const { salt, hash } = hashPassword(parsed.data.password);
  target.passwordSalt = salt;
  target.passwordHash = hash;
  if (db.adminClaim.claimed && db.adminClaim.email === target.email) {
    db.adminClaim.passwordSalt = salt;
    db.adminClaim.passwordHash = hash;
  }
  saveDb(db);
  res.json({ ok: true, user: toPublicUser(target) });
});

app.patch('/api/admin/users/:id/credentials', requireAdminOnly, (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(180).optional(),
    password: z.string().max(128).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email/Gmail and name.' });
    return;
  }
  const { fullName, email, password } = parsed.data;
  const trimmedPassword = typeof password === 'string' && password.length > 0 ? password : undefined;
  if (trimmedPassword !== undefined && trimmedPassword.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }
  if (!fullName && !email && !trimmedPassword) {
    res.status(400).json({ error: 'No changes provided.' });
    return;
  }

  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const previousEmail = target.email;
  if (email) {
    const normalizedEmail = email.toLowerCase();
    if (db.users.some((u) => u.id !== target.id && u.email === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    target.email = normalizedEmail;
  }
  if (fullName) {
    target.fullName = fullName;
  }
  if (trimmedPassword) {
    const { salt, hash } = hashPassword(trimmedPassword);
    target.passwordSalt = salt;
    target.passwordHash = hash;
    if (db.adminClaim.claimed && db.adminClaim.email === previousEmail) {
      db.adminClaim.passwordSalt = salt;
      db.adminClaim.passwordHash = hash;
    }
  }
  if (db.adminClaim.claimed && db.adminClaim.email === previousEmail) {
    db.adminClaim.email = target.email;
  }

  saveDb(db);

  const isSelf = target.id === req.authUser?.id;
  const token = isSelf
    ? signToken({ uid: target.id, role: target.role, exp: Date.now() + SESSION_TTL_MS })
    : undefined;
  res.json({
    ok: true,
    user: toPublicUser(target),
    ...(token ? { token } : {}),
  });
});

app.delete('/api/admin/users/:id', requireAdminOnly, (req: AuthedRequest, res) => {
  if (req.params.id === req.authUser?.id) {
    res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    return;
  }
  const db = loadDb();
  const before = db.users.length;
  db.users = db.users.filter((u) => u.id !== req.params.id);
  if (db.users.length === before) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  saveDb(db);
  res.json({ ok: true });
});

app.patch('/api/admin/users/:id/role', requireAdminOnly, (req: AuthedRequest, res) => {
  const schema = z.object({ role: z.enum(['student', 'teacher', 'admin']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role' });
    return;
  }
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  target.role = parsed.data.role;
  saveDb(db);
  res.json({ user: toPublicUser(target) });
});

// --- VITE DEV MIDDLEWARE / STATIC PROD ---
async function startServer() {
  await hydrateDbFromSupabase();
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Easy English server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
