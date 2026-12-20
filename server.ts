import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { DEFAULT_SITE_CONFIG } from './src/data/defaultConfig';
import { createZipArchive, type ZipEntryInput } from './src/server/zipBuilder';
import { parseSpotifyUrl } from './src/utils/spotify';
import {
  clampVolume,
  getSafeExtension,
  isAllowedAudioFilename,
  isAllowedImageFilename,
  isSafeHref,
  isSafeMediaUrl,
  sanitizeSlug,
  validatePasswordStrength,
} from './src/utils/validators';
import type {
  AmbientPresetId,
  AtmosphereId,
  BacksoundSourceType,
  GlassFrost,
  ParticleMode,
  SiteConfig,
  SocialPlatform,
  UploadedAudioInfo,
} from './src/types/site';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname.endsWith('dist-server') ? path.resolve(__dirname, '..') : __dirname;

const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOAD_AUDIO_DIR = path.resolve(DATA_DIR, 'uploads', 'audio');
const UPLOAD_IMAGE_DIR = path.resolve(DATA_DIR, 'uploads', 'images');
const CONFIG_FILE = path.resolve(DATA_DIR, 'site-config.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');
const AUDIO_META_FILE = path.resolve(DATA_DIR, 'audio-library.json');

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const MAX_AUDIO_BYTES = 18 * 1024 * 1024; // 18 MB
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

const VALID_ATMOSPHERES = new Set<AtmosphereId>([
  'misty-forest',
  'alpine-lake',
  'moss-rain',
  'sunset-ridge',
]);
const VALID_PARTICLES = new Set<ParticleMode>([
  'sun-motes',
  'fireflies',
  'falling-leaves',
  'mist',
  'off',
]);
const VALID_BACKDROP_MODES = new Set(['preset', 'custom-url', 'uploaded']);
const VALID_FROSTS = new Set<GlassFrost>(['subtle', 'balanced', 'deep']);
const VALID_AMBIENT_PRESETS = new Set<AmbientPresetId>([
  'rain-glass',
  'midnight-drift',
  'coastal-tide',
  'morning-study',
]);
const VALID_SOURCE_TYPES = new Set<BacksoundSourceType>([
  'ambient',
  'custom-url',
  'uploaded',
]);
const VALID_PLATFORMS = new Set<SocialPlatform>([
  'instagram',
  'spotify',
  'tiktok',
  'youtube',
  'x',
  'github',
  'linkedin',
  'email',
  'discord',
  'website',
]);

interface AdminCredential {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface SessionRecord {
  createdAt: number;
  expiresAt: number;
}

const sessions = new Map<string, SessionRecord>();

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_AUDIO_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_IMAGE_DIR, { recursive: true });
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, filePath);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    const dummy = Buffer.alloc(bufA.length);
    crypto.timingSafeEqual(bufA, dummy);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getAdminCredential(): AdminCredential | null {
  const cred = readJsonFile<AdminCredential | null>(ADMIN_FILE, null);
  if (!cred || typeof cred.salt !== 'string' || typeof cred.hash !== 'string') {
    return null;
  }
  return cred;
}

function verifyAdminPassword(candidate: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return safeStringEqual(candidate, envPass);
  }
  const cred = getAdminCredential();
  if (!cred) return false;
  const computed = hashPassword(candidate, cred.salt);
  return safeStringEqual(computed.hash, cred.hash);
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  sessions.set(token, {
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const record = sessions.get(token);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah berakhir. Silakan masuk kembali.' });
    return;
  }
  next();
}

function loadSiteConfig(): SiteConfig {
  const stored = readJsonFile<Partial<SiteConfig> | null>(CONFIG_FILE, null);
  if (!stored) return structuredClone(DEFAULT_SITE_CONFIG);
  return sanitizeSiteConfig(stored, DEFAULT_SITE_CONFIG);
}

function loadAudioLibrary(): UploadedAudioInfo[] {
  const items = readJsonFile<UploadedAudioInfo[]>(AUDIO_META_FILE, []);
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    if (!item || typeof item.filename !== 'string') return false;
    const resolved = path.resolve(UPLOAD_AUDIO_DIR, path.basename(item.filename));
    return (
      resolved.startsWith(UPLOAD_AUDIO_DIR + path.sep) &&
      fs.existsSync(resolved)
    );
  });
}

function safeText(value: unknown, fallback: string, maxLen = 400): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function sanitizeSiteConfig(input: Partial<SiteConfig>, fallback: SiteConfig): SiteConfig {
  const rawProfile = input.profile ?? fallback.profile;
  const rawBacksound = input.backsound ?? fallback.backsound;
  const rawTheme = input.theme ?? fallback.theme;
  const rawBackdrop = input.backdrop ?? fallback.backdrop;
  const rawVisibility = input.visibility ?? fallback.visibility;

  const aboutParagraphs = Array.isArray(rawProfile.aboutParagraphs)
    ? rawProfile.aboutParagraphs
        .map((p) => safeText(p, '', 1200))
        .filter((p) => p.length > 0)
        .slice(0, 10)
    : fallback.profile.aboutParagraphs;

  const chapters = Array.isArray(rawProfile.chapters)
    ? rawProfile.chapters
        .slice(0, 12)
        .map((ch, idx) => ({
          id: safeText(ch?.id, `ch-${idx + 1}`, 48),
          index: safeText(ch?.index, `0${idx + 1}.`, 12),
          title: safeText(ch?.title, 'Bab', 120),
          body: safeText(ch?.body, '', 600),
        }))
        .filter((ch) => ch.title.length > 0)
    : fallback.profile.chapters;

  const gallery = Array.isArray(rawProfile.gallery)
    ? rawProfile.gallery
        .slice(0, 16)
        .map((g, idx) => ({
          id: safeText(g?.id, `gal-${idx + 1}`, 48),
          title: safeText(g?.title, 'Dokumentasi', 120),
          caption: safeText(g?.caption, '', 320),
          year: safeText(g?.year, '2026', 16),
          imageUrl: isSafeMediaUrl(String(g?.imageUrl || ''))
            ? String(g.imageUrl).trim().slice(0, 600)
            : '',
        }))
        .filter((g) => g.title.length > 0 && g.imageUrl.length > 0)
    : fallback.profile.gallery;

  const notes = Array.isArray(rawProfile.notes)
    ? rawProfile.notes
        .slice(0, 20)
        .map((n, idx) => ({
          id: safeText(n?.id, `note-${idx + 1}`, 48),
          title: safeText(n?.title, 'Catatan', 120),
          content: safeText(n?.content, '', 600),
          date: safeText(n?.date, '2026', 40),
          mood: safeText(n?.mood, 'Catatan', 40),
        }))
        .filter((n) => n.title.length > 0)
    : fallback.profile.notes;

  const playlists = Array.isArray(input.playlists)
    ? input.playlists
        .slice(0, 20)
        .map((pl, idx) => {
          const parsed = parseSpotifyUrl(String(pl?.spotifyUrl || ''));
          if (!parsed.valid) return null;
          return {
            id: safeText(pl?.id, `pl-${idx + 1}`, 48),
            title: safeText(pl?.title, 'Playlist Spotify', 120),
            subtitle: safeText(pl?.subtitle, '', 320),
            mood: safeText(pl?.mood, 'Curated', 60),
            spotifyUrl: parsed.openUrl,
            durationNote: safeText(pl?.durationNote, 'Spotify', 60),
            featured: Boolean(pl?.featured),
          };
        })
        .filter((pl): pl is NonNullable<typeof pl> => pl !== null)
    : fallback.playlists;

  const socialLinks = Array.isArray(input.socialLinks)
    ? input.socialLinks
        .slice(0, 24)
        .map((soc, idx) => {
          const platformCandidate = String(soc?.platform || 'website').toLowerCase() as SocialPlatform;
          const platform = VALID_PLATFORMS.has(platformCandidate) ? platformCandidate : 'website';
          const urlStr = String(soc?.url || '').trim().slice(0, 500);
          if (!isSafeHref(urlStr)) return null;
          return {
            id: safeText(soc?.id, `soc-${idx + 1}`, 48),
            platform,
            label: safeText(soc?.label, platform, 60),
            handle: safeText(soc?.handle, '', 120),
            url: urlStr,
            description: safeText(soc?.description, '', 240),
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null)
    : fallback.socialLinks;

  const sourceType = VALID_SOURCE_TYPES.has(rawBacksound.sourceType)
    ? rawBacksound.sourceType
    : fallback.backsound.sourceType;
  const ambientPreset = VALID_AMBIENT_PRESETS.has(rawBacksound.ambientPreset)
    ? rawBacksound.ambientPreset
    : fallback.backsound.ambientPreset;
  const customUrlRaw = String(rawBacksound.customUrl || '').trim().slice(0, 800);
  const customUrl = customUrlRaw && isSafeMediaUrl(customUrlRaw) ? customUrlRaw : '';
  const uploadedFilename = path.basename(safeText(rawBacksound.uploadedFilename, '', 200));

  const atmosphere = VALID_ATMOSPHERES.has(rawTheme.atmosphere)
    ? rawTheme.atmosphere
    : fallback.theme.atmosphere;
  const frost = VALID_FROSTS.has(rawTheme.frost) ? rawTheme.frost : fallback.theme.frost;

  const portraitUrlRaw = String(rawProfile.portraitUrl || '').trim().slice(0, 600);
  const portraitUrl =
    portraitUrlRaw && isSafeMediaUrl(portraitUrlRaw)
      ? portraitUrlRaw
      : fallback.profile.portraitUrl;

  const backdropUrlRaw = String(rawBackdrop.imageUrl || '').trim().slice(0, 800);
  const backdropUrl =
    backdropUrlRaw && isSafeMediaUrl(backdropUrlRaw)
      ? backdropUrlRaw
      : fallback.backdrop.imageUrl;
  const backdropMode = VALID_BACKDROP_MODES.has(rawBackdrop.mode)
    ? rawBackdrop.mode
    : fallback.backdrop.mode;
  const particles = VALID_PARTICLES.has(rawBackdrop.particles)
    ? rawBackdrop.particles
    : fallback.backdrop.particles;
  const blurNum = Number(rawBackdrop.blurPx);
  const blurPx = Number.isFinite(blurNum) ? Math.max(0, Math.min(20, Math.round(blurNum))) : fallback.backdrop.blurPx;
  const dimNum = Number(rawBackdrop.dimOpacity);
  const dimOpacity = Number.isFinite(dimNum)
    ? Math.max(0.05, Math.min(0.8, Math.round(dimNum * 100) / 100))
    : fallback.backdrop.dimOpacity;

  return {
    version: Number(fallback.version || 2) + (input === fallback ? 0 : 1),
    updatedAt: new Date().toISOString(),
    profile: {
      brandName: safeText(rawProfile.brandName, fallback.profile.brandName, 40) || 'Bilif',
      fullName: safeText(rawProfile.fullName, fallback.profile.fullName, 100),
      kicker: safeText(rawProfile.kicker, fallback.profile.kicker, 100),
      statusQuote: safeText(rawProfile.statusQuote, fallback.profile.statusQuote, 220),
      headline: safeText(rawProfile.headline, fallback.profile.headline, 220),
      lead: safeText(rawProfile.lead, fallback.profile.lead, 500),
      portraitUrl,
      portraitCaption: safeText(rawProfile.portraitCaption, fallback.profile.portraitCaption, 200),
      location: safeText(rawProfile.location, fallback.profile.location, 80),
      email: safeText(rawProfile.email, fallback.profile.email, 120),
      aboutHeading: safeText(rawProfile.aboutHeading, fallback.profile.aboutHeading, 220),
      aboutParagraphs: aboutParagraphs.length > 0 ? aboutParagraphs : fallback.profile.aboutParagraphs,
      chapters,
      gallery,
      notes,
      footerNote: safeText(rawProfile.footerNote, fallback.profile.footerNote, 180),
    },
    backdrop: {
      mode: backdropMode,
      imageUrl: backdropUrl,
      blurPx,
      dimOpacity,
      kenBurns: rawBackdrop.kenBurns !== false,
      parallax: rawBackdrop.parallax !== false,
      particles,
    },
    visibility: {
      showGreetingClock: rawVisibility.showGreetingClock !== false,
      showJournalNotes: rawVisibility.showJournalNotes !== false,
      showGallery: rawVisibility.showGallery !== false,
      showChapters: rawVisibility.showChapters !== false,
      showStatusQuote: rawVisibility.showStatusQuote !== false,
    },
    backsound: {
      sourceType,
      ambientPreset,
      customUrl,
      uploadedFilename,
      trackLabel: safeText(rawBacksound.trackLabel, fallback.backsound.trackLabel, 120),
      volume: clampVolume(Number(rawBacksound.volume)),
      loop: Boolean(rawBacksound.loop),
      autoStartOnInteract: Boolean(rawBacksound.autoStartOnInteract),
      sfxEnabled: rawBacksound.sfxEnabled !== false,
      sfxVolume: clampVolume(
        rawBacksound.sfxVolume === undefined ? fallback.backsound.sfxVolume : Number(rawBacksound.sfxVolume),
      ),
    },
    playlists,
    socialLinks,
    theme: {
      atmosphere,
      frost,
      pointerRefraction: rawTheme.pointerRefraction !== false,
      reduceMotion: Boolean(rawTheme.reduceMotion),
    },
  };
}

function collectProjectFilesForZip(dir: string, baseDir: string, entries: ZipEntryInput[]): void {
  const EXCLUDED_DIRS = new Set([
    'node_modules',
    '.git',
    'dist',
    'dist-server',
    '.playwright-cli',
    '.aistudio',
  ]);
  const EXCLUDED_FILES = new Set([
    '.env',
    '.env.local',
    '.env.production',
    'admin.json',
    'personal-site-source.zip',
  ]);

  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');

    if (item.isDirectory()) {
      if (EXCLUDED_DIRS.has(item.name)) continue;
      collectProjectFilesForZip(fullPath, baseDir, entries);
    } else if (item.isFile()) {
      if (EXCLUDED_FILES.has(item.name)) continue;
      if (item.name.endsWith('.tmp') || item.name.endsWith('.zip')) continue;
      if (relPath.startsWith('.env.') && relPath !== '.env.example') continue;
      const content = fs.readFileSync(fullPath);
      entries.push({ path: relPath, content });
    }
  }
}

ensureDirectories();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '26mb' }));

// Security headers suitable for iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Public site config
app.get('/api/config', (_req, res) => {
  const config = loadSiteConfig();
  res.json(config);
});

// Auth status
app.get('/api/auth/status', (req, res) => {
  const hasEnvPasscode = getEnvPasscode().length > 0;
  const hasSavedCred = getAdminCredential() !== null;
  const token = extractBearerToken(req);
  res.json({
    hasEnvPasscode,
    needsSetup: !hasEnvPasscode && !hasSavedCred,
    authenticated: isTokenValid(token),
  });
});

// First-run admin password setup (locked permanently once claimed or when ADMIN_PASSCODE is set)
app.post('/api/auth/setup', (req, res) => {
  if (getEnvPasscode().length > 0 || getAdminCredential() !== null) {
    res.status(409).json({
      error: 'Kata sandi admin sudah dikonfigurasi. Silakan gunakan halaman masuk.',
    });
    return;
  }

  const password = String(req.body?.password || '');
  const confirmPassword = String(req.body?.confirmPassword || '');
  const strengthErr = validatePasswordStrength(password);
  if (strengthErr) {
    res.status(400).json({ error: strengthErr });
    return;
  }
  if (confirmPassword && password !== confirmPassword) {
    res.status(400).json({ error: 'Konfirmasi kata sandi tidak cocok.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  writeJsonAtomic(ADMIN_FILE, {
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  } satisfies AdminCredential);

  const token = createSessionToken();
  res.status(201).json({
    token,
    message: 'Kata sandi admin berhasil dibuat.',
  });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const password = String(req.body?.password || '');
  if (!password) {
    res.status(400).json({ error: 'Masukkan kata sandi admin.' });
    return;
  }
  const hasEnv = getEnvPasscode().length > 0;
  const hasCred = getAdminCredential() !== null;
  if (!hasEnv && !hasCred) {
    res.status(409).json({
      error: 'Admin belum diinisialisasi. Buat kata sandi admin terlebih dahulu.',
    });
    return;
  }

  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: 'Kata sandi admin tidak sesuai.' });
    return;
  }

  const token = createSessionToken();
  res.json({ token });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  const token = extractBearerToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

// Change admin password
app.post('/api/auth/change-password', requireAdmin, (req, res) => {
  if (getEnvPasscode().length > 0) {
    res.status(400).json({
      error: 'Kata sandi sedang dikunci melalui variabel lingkungan ADMIN_PASSCODE di server.',
    });
    return;
  }
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!verifyAdminPassword(currentPassword)) {
    res.status(401).json({ error: 'Kata sandi saat ini tidak sesuai.' });
    return;
  }
  const strengthErr = validatePasswordStrength(newPassword);
  if (strengthErr) {
    res.status(400).json({ error: strengthErr });
    return;
  }
  const { salt, hash } = hashPassword(newPassword);
  writeJsonAtomic(ADMIN_FILE, {
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  } satisfies AdminCredential);

  // Rotate sessions cleanly
  sessions.clear();
  const nextToken = createSessionToken();
  res.json({
    token: nextToken,
    message: 'Kata sandi admin berhasil diperbarui.',
  });
});

// Save full site config
app.put('/api/config', requireAdmin, (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Data konfigurasi tidak valid.' });
    return;
  }
  const current = loadSiteConfig();
  const updated = sanitizeSiteConfig(body as Partial<SiteConfig>, current);
  writeJsonAtomic(CONFIG_FILE, updated);
  res.json(updated);
});

// Reset site config to defaults
app.post('/api/config/reset', requireAdmin, (_req, res) => {
  const resetConfig: SiteConfig = {
    ...structuredClone(DEFAULT_SITE_CONFIG),
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(CONFIG_FILE, resetConfig);
  res.json(resetConfig);
});

// List uploaded audio files (admin)
app.get('/api/audio-library', requireAdmin, (_req, res) => {
  res.json({ items: loadAudioLibrary() });
});

// Upload audio file via base64 JSON payload (zero extra parser dependencies)
app.post('/api/upload-audio', requireAdmin, (req, res) => {
  const originalName = safeText(req.body?.filename, 'backsound.mp3', 120);
  const dataUrl = String(req.body?.dataBase64 || '');
  if (!isAllowedAudioFilename(originalName)) {
    res.status(400).json({
      error: 'Format audio tidak didukung. Gunakan MP3, WAV, OGG, M4A, atau WebM.',
    });
    return;
  }
  if (!dataUrl) {
    res.status(400).json({ error: 'File audio kosong.' });
    return;
  }

  const base64Body = dataUrl.includes(',') ? dataUrl.split(',').slice(1).join(',') : dataUrl;
  let buffer: Buffer;
  try {
    buffer = Buffer.from(base64Body, 'base64');
  } catch {
    res.status(400).json({ error: 'Gagal membaca data audio.' });
    return;
  }

  if (buffer.length === 0 || buffer.length > MAX_AUDIO_BYTES) {
    res.status(400).json({
      error: `Ukuran file audio harus di bawah ${Math.round(MAX_AUDIO_BYTES / (1024 * 1024))} MB.`,
    });
    return;
  }

  const ext = getSafeExtension(originalName);
  const baseSlug = sanitizeSlug(path.basename(originalName, ext), 'audio');
  const storedFilename = `${baseSlug}-${Date.now()}${ext}`;
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, storedFilename);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep)) {
    res.status(400).json({ error: 'Nama file tidak aman.' });
    return;
  }

  fs.writeFileSync(targetPath, buffer);

  const mimeMap: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.webm': 'audio/webm',
  };

  const entry: UploadedAudioInfo = {
    filename: storedFilename,
    originalName,
    sizeBytes: buffer.length,
    mimeType: mimeMap[ext] || 'audio/mpeg',
    url: `/api/media/audio/${storedFilename}`,
    uploadedAt: new Date().toISOString(),
  };

  const library = [entry, ...loadAudioLibrary()].slice(0, 20);
  writeJsonAtomic(AUDIO_META_FILE, library);

  res.status(201).json(entry);
});

// Delete uploaded audio file
app.delete('/api/audio-library/:filename', requireAdmin, (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep)) {
    res.status(400).json({ error: 'Nama file tidak valid.' });
    return;
  }
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const updated = loadAudioLibrary().filter((item) => item.filename !== safeName);
  writeJsonAtomic(AUDIO_META_FILE, updated);
  res.json({ ok: true, items: updated });
});

// Upload image asset (portrait / gallery)
app.post('/api/upload-image', requireAdmin, (req, res) => {
  const originalName = safeText(req.body?.filename, 'photo.jpg', 120);
  const dataUrl = String(req.body?.dataBase64 || '');
  if (!isAllowedImageFilename(originalName)) {
    res.status(400).json({
      error: 'Format gambar harus JPG, JPEG, PNG, atau WebP.',
    });
    return;
  }
  const base64Body = dataUrl.includes(',') ? dataUrl.split(',').slice(1).join(',') : dataUrl;
  let buffer: Buffer;
  try {
    buffer = Buffer.from(base64Body, 'base64');
  } catch {
    res.status(400).json({ error: 'Gagal membaca data gambar.' });
    return;
  }
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    res.status(400).json({
      error: `Ukuran gambar harus di bawah ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB.`,
    });
    return;
  }
  const ext = getSafeExtension(originalName);
  const baseSlug = sanitizeSlug(path.basename(originalName, ext), 'photo');
  const storedFilename = `${baseSlug}-${Date.now()}${ext}`;
  const targetPath = path.resolve(UPLOAD_IMAGE_DIR, storedFilename);
  if (!targetPath.startsWith(UPLOAD_IMAGE_DIR + path.sep)) {
    res.status(400).json({ error: 'Nama file tidak aman.' });
    return;
  }
  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({
    filename: storedFilename,
    url: `/api/media/image/${storedFilename}`,
  });
});

// Serve uploaded audio safely with path confinement
app.get('/api/media/audio/:filename', (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Audio tidak ditemukan.' });
    return;
  }
  res.sendFile(targetPath);
});

// Serve uploaded images safely with path confinement
app.get('/api/media/image/:filename', (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  const targetPath = path.resolve(UPLOAD_IMAGE_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_IMAGE_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Gambar tidak ditemukan.' });
    return;
  }
  res.sendFile(targetPath);
});

// Export full clean source code as a ready-to-run ZIP (protected by admin auth)
app.get('/api/export-zip', requireAdmin, (_req, res) => {
  const entries: ZipEntryInput[] = [];
  collectProjectFilesForZip(ROOT_DIR, ROOT_DIR, entries);
  const zipBuffer = createZipArchive(entries);
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `personal-liquid-glass-web-${stamp}.zip`;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(zipBuffer.length));
  res.send(zipBuffer);
});

// Public clean template ZIP download (strictly source files, excludes data/ and secrets)
app.get('/api/download-template-zip', (_req, res) => {
  const entries: ZipEntryInput[] = [];
  const tempEntries: ZipEntryInput[] = [];
  collectProjectFilesForZip(ROOT_DIR, ROOT_DIR, tempEntries);
  for (const item of tempEntries) {
    if (item.path.startsWith('data/')) continue;
    entries.push(item);
  }
  const zipBuffer = createZipArchive(entries);
  const filename = 'bilif-personal-liquid-glass-source.zip';
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(zipBuffer.length));
  res.send(zipBuffer);
});

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
