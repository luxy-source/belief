// server.ts
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

// src/data/defaultConfig.ts
var DEFAULT_SITE_CONFIG = {
  version: 2,
  updatedAt: "2026-12-20T10:20:00.000Z",
  profile: {
    brandName: "Bilif",
    fullName: "Bilif Sumakul",
    kicker: "Ruang Pribadi \xB7 Indonesia",
    statusQuote: "\u201CSebaik-baik ruang adalah yang memberi waktu untuk bernapas.\u201D",
    headline: "Bernapas pelan di antara karya, musik, dan alam.",
    lead: "Pojok digital pribadi berisi cerita singkat, catatan harian, kurasi playlist Spotify, dan tempat untuk saling menyapa tanpa terburu-buru.",
    portraitUrl: "/src/assets/images/nature_portrait_outdoors_1797790863417.jpg",
    portraitCaption: "Pagi berkabut di antara pohon pinus, 2026.",
    location: "Indonesia",
    email: "bilifsumakulw@gmail.com",
    aboutHeading: "Mencari ketenangan dalam hal-hal yang sederhana dan nyata.",
    aboutParagraphs: [
      "Saya suka merangkai hal-hal kecil yang terasa hidup dan nyaman dinikmati\u2014mulai dari antarmuka web bernuansa kaca lembut, fotografi alam dengan cahaya pagi, hingga playlist Spotify yang menemani perjalanan atau larut malam.",
      "Website ini dirancang seperti beranda kayu menghadap lembah berkabut: jernih, sejuk, dan bebas diatur ulang dari panel admin\u2014mulai dari foto latar belakang, partikel udara, backsound, hingga daftar putar.",
      "Luangkan waktu sejenak: nyalakan backsound hujan di bilah bawah, dengarkan playlist di halaman Music, atau tinggalkan sapaan lewat media sosial."
    ],
    chapters: [
      {
        id: "ch-1",
        index: "01.",
        title: "Alam & Fotografi",
        body: "Menyukai udara pegunungan pagi, cahaya lembut menembus dedaunan, dan momen sunyi sebelum kota terbangun."
      },
      {
        id: "ch-2",
        index: "02.",
        title: "Musik & Suasana",
        body: "Hampir setiap waktu punya ritmenya sendiri: indie akustik untuk pagi, instrumental untuk berpikir, dan soul hangat untuk malam."
      },
      {
        id: "ch-3",
        index: "03.",
        title: "Desain & Kode",
        body: "Membangun ruang digital yang ringan, responsif, dan terasa dibuat oleh tangan manusia\u2014bukan template seragam."
      }
    ],
    gallery: [
      {
        id: "gal-1",
        title: "Kopi di Atas Awan",
        caption: "Secangkir kopi hangat, catatan, dan headphone di beranda pagi.",
        year: "2026",
        imageUrl: "/src/assets/images/nature_coffee_canopy_1797790862612.jpg"
      },
      {
        id: "gal-2",
        title: "Danau Sebelum Siang",
        caption: "Kabut tipis menyentuh permukaan air yang masih hening.",
        year: "2026",
        imageUrl: "/src/assets/images/nature_alpine_lake_1797790863159.jpg"
      },
      {
        id: "gal-3",
        title: "Jejak Embun",
        caption: "Daun pakis basah selepas gerimis singkat di hutan.",
        year: "2026",
        imageUrl: "/src/assets/images/nature_moss_rain_1797790863078.jpg"
      }
    ],
    notes: [
      {
        id: "note-1",
        title: "Sinar Pagi di Antara Pinus",
        content: "Kadang tidak perlu jauh-jauh mencari ide baru; cukup duduk diam lima menit mendengar angin dan musik pelan.",
        date: "20 Des 2026",
        mood: "Refleksi"
      },
      {
        id: "note-2",
        title: "Playlist Baru Malam Ini",
        content: "Menambahkan beberapa lagu indie chill dan akustik lembut untuk menemani hujan sore.",
        date: "18 Des 2026",
        mood: "Musik"
      },
      {
        id: "note-3",
        title: "Merapikan Ruang Digital",
        content: "Mendesain ulang website ini supaya terasa lebih hidup, jujur, dan mudah diganti suasananya kapan saja.",
        date: "15 Des 2026",
        mood: "Karya"
      }
    ],
    footerNote: "Dirancang dengan tenang oleh Bilif."
  },
  backdrop: {
    mode: "preset",
    imageUrl: "/src/assets/images/nature_misty_forest_1797790860214.jpg",
    blurPx: 1,
    dimOpacity: 0.36,
    kenBurns: true,
    parallax: true,
    particles: "sun-motes"
  },
  visibility: {
    showGreetingClock: true,
    showJournalNotes: true,
    showGallery: true,
    showChapters: true,
    showStatusQuote: true
  },
  backsound: {
    sourceType: "ambient",
    ambientPreset: "rain-glass",
    customUrl: "",
    uploadedFilename: "",
    trackLabel: "Hujan di Jendela",
    volume: 0.38,
    loop: true,
    autoStartOnInteract: false,
    sfxEnabled: true,
    sfxVolume: 0.45
  },
  playlists: [
    {
      id: "pl-chill",
      title: "Late Night Forest",
      subtitle: "Indie chill, ambient R&B, dan instrumen hangat untuk menemani malam.",
      mood: "Malam Tenang",
      spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6",
      durationNote: "Spotify Curated",
      featured: true
    },
    {
      id: "pl-focus",
      title: "Rainy Cabin Focus",
      subtitle: "Alunan lo-fi dan piano minimalis saat bekerja atau membaca.",
      mood: "Fokus & Kerja",
      spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn",
      durationNote: "Instrumental"
    },
    {
      id: "pl-morning",
      title: "Morning Coffee Mist",
      subtitle: "Akustik hangat dan jazz ringan untuk membuka pagi di beranda.",
      mood: "Pagi Hangat",
      spotifyUrl: "https://open.spotify.com/playlist/37i9dQZF1DX0SM0LYsmbMT",
      durationNote: "Jazz & Acoustic"
    }
  ],
  socialLinks: [
    {
      id: "soc-ig",
      platform: "instagram",
      label: "Instagram",
      handle: "@bilifsumakul",
      url: "https://instagram.com",
      description: "Potret alam, perjalanan singkat, dan sudut cahaya pagi."
    },
    {
      id: "soc-spotify",
      platform: "spotify",
      label: "Spotify",
      handle: "Bilif Playlists",
      url: "https://open.spotify.com",
      description: "Daftar putar lengkap yang selalu diperbarui tiap musim."
    },
    {
      id: "soc-tiktok",
      platform: "tiktok",
      label: "TikTok",
      handle: "@bilifsumakul",
      url: "https://tiktok.com",
      description: "Cuplikan suasana, musik pilihan, dan cerita pendek."
    },
    {
      id: "soc-youtube",
      platform: "youtube",
      label: "YouTube",
      handle: "Bilif Studio",
      url: "https://youtube.com",
      description: "Visual tenang, sesi musik, dan catatan perjalanan."
    },
    {
      id: "soc-github",
      platform: "github",
      label: "GitHub",
      handle: "@bilifsumakul",
      url: "https://github.com",
      description: "Eksperimen antarmuka web dan proyek kecil lainnya."
    },
    {
      id: "soc-email",
      platform: "email",
      label: "Email",
      handle: "bilifsumakulw@gmail.com",
      url: "mailto:bilifsumakulw@gmail.com",
      description: "Untuk kolaborasi, sapaan hangat, atau obrolan proyek."
    }
  ],
  theme: {
    atmosphere: "misty-forest",
    frost: "balanced",
    pointerRefraction: true,
    reduceMotion: false
  }
};

// src/server/zipBuilder.ts
import zlib from "node:zlib";
var CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();
function crc32(buffer) {
  let crc = 4294967295;
  for (let i = 0; i < buffer.length; i++) {
    crc = CRC32_TABLE[(crc ^ buffer[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
}
function normalizeZipPath(rawPath) {
  const slashPath = rawPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!slashPath || slashPath.includes("\0")) return null;
  const parts = slashPath.split("/").filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.some((p) => p === ".." || p === ".")) return null;
  return parts.join("/");
}
function createZipArchive(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;
  let validCount = 0;
  for (const entry of entries) {
    const safePath = normalizeZipPath(entry.path);
    if (!safePath) continue;
    const nameBuffer = Buffer.from(safePath, "utf8");
    const uncompressed = entry.content;
    const compressed = zlib.deflateRawSync(uncompressed, { level: 6 });
    const checksum = crc32(uncompressed);
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(67324752, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(2048, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(23940, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(uncompressed.length, 22);
    localHeader.writeUInt16LE(nameBuffer.length, 26);
    localHeader.writeUInt16LE(0, 28);
    localChunks.push(localHeader, nameBuffer, compressed);
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(33639248, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(2048, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(23940, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(uncompressed.length, 24);
    centralHeader.writeUInt16LE(nameBuffer.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    centralChunks.push(centralHeader, nameBuffer);
    offset += localHeader.length + nameBuffer.length + compressed.length;
    validCount++;
  }
  const centralDirBuffer = Buffer.concat(centralChunks);
  const endOfCentralDir = Buffer.alloc(22);
  endOfCentralDir.writeUInt32LE(101010256, 0);
  endOfCentralDir.writeUInt16LE(0, 4);
  endOfCentralDir.writeUInt16LE(0, 6);
  endOfCentralDir.writeUInt16LE(validCount, 8);
  endOfCentralDir.writeUInt16LE(validCount, 10);
  endOfCentralDir.writeUInt32LE(centralDirBuffer.length, 12);
  endOfCentralDir.writeUInt32LE(offset, 16);
  endOfCentralDir.writeUInt16LE(0, 20);
  return Buffer.concat([...localChunks, centralDirBuffer, endOfCentralDir]);
}

// src/utils/spotify.ts
var VALID_TYPES = /* @__PURE__ */ new Set([
  "playlist",
  "album",
  "track",
  "artist",
  "show",
  "episode"
]);
var SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{15,32}$/;
function parseSpotifyUrl(rawInput, fallbackType = "playlist") {
  const input = (rawInput || "").trim();
  if (!input) {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Masukkan tautan playlist Spotify atau ID yang valid."
    };
  }
  if (SPOTIFY_ID_REGEX.test(input)) {
    return {
      valid: true,
      type: fallbackType,
      id: input,
      embedUrl: `https://open.spotify.com/embed/${fallbackType}/${input}?utm_source=generator&theme=0`,
      openUrl: `https://open.spotify.com/${fallbackType}/${input}`
    };
  }
  if (input.toLowerCase().startsWith("spotify:")) {
    const parts = input.split(":").filter(Boolean);
    if (parts.length >= 3) {
      const candidateType2 = parts[1].toLowerCase();
      const candidateId2 = parts[2];
      if (VALID_TYPES.has(candidateType2) && SPOTIFY_ID_REGEX.test(candidateId2)) {
        return {
          valid: true,
          type: candidateType2,
          id: candidateId2,
          embedUrl: `https://open.spotify.com/embed/${candidateType2}/${candidateId2}?utm_source=generator&theme=0`,
          openUrl: `https://open.spotify.com/${candidateType2}/${candidateId2}`
        };
      }
    }
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Format Spotify URI tidak dikenali."
    };
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(input);
  } catch {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Format URL tidak valid. Gunakan tautan https://open.spotify.com/playlist/..."
    };
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Hanya protokol HTTPS dari Spotify yang diizinkan."
    };
  }
  const hostname = parsedUrl.hostname.toLowerCase();
  if (hostname !== "open.spotify.com" && hostname !== "play.spotify.com") {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Domain harus berasal dari open.spotify.com."
    };
  }
  const segments = parsedUrl.pathname.split("/").map((s) => s.trim()).filter(Boolean).filter((s) => s !== "embed" && !/^intl-[a-z]{2}(-[a-z]{2})?$/i.test(s));
  if (segments.length < 2) {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "Tautan Spotify harus mencakup jenis (playlist/album/track) dan ID."
    };
  }
  const candidateType = segments[0].toLowerCase();
  const candidateId = segments[1];
  if (!VALID_TYPES.has(candidateType) || !SPOTIFY_ID_REGEX.test(candidateId)) {
    return {
      valid: false,
      type: fallbackType,
      id: "",
      embedUrl: "",
      openUrl: "",
      error: "ID atau jenis konten Spotify tidak valid."
    };
  }
  return {
    valid: true,
    type: candidateType,
    id: candidateId,
    embedUrl: `https://open.spotify.com/embed/${candidateType}/${candidateId}?utm_source=generator&theme=0`,
    openUrl: `https://open.spotify.com/${candidateType}/${candidateId}`
  };
}

// src/utils/validators.ts
var ALLOWED_AUDIO_EXTS = /* @__PURE__ */ new Set([".mp3", ".wav", ".ogg", ".m4a", ".webm"]);
var ALLOWED_IMAGE_EXTS = /* @__PURE__ */ new Set([".jpg", ".jpeg", ".png", ".webp"]);
function isSafeHref(rawUrl) {
  const value = (rawUrl || "").trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("#")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}
function isSafeMediaUrl(rawUrl) {
  const value = (rawUrl || "").trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
function getSafeExtension(filename) {
  const clean = (filename || "").trim().toLowerCase();
  const lastDot = clean.lastIndexOf(".");
  if (lastDot < 0) return "";
  return clean.slice(lastDot);
}
function isAllowedAudioFilename(filename) {
  return ALLOWED_AUDIO_EXTS.has(getSafeExtension(filename));
}
function isAllowedImageFilename(filename) {
  return ALLOWED_IMAGE_EXTS.has(getSafeExtension(filename));
}
function sanitizeSlug(input, fallback = "item") {
  const slug = (input || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  return slug || fallback;
}
function clampVolume(value) {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}
function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Kata sandi minimal harus 8 karakter.";
  }
  if (password.length > 128) {
    return "Kata sandi maksimal 128 karakter.";
  }
  return null;
}

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var ROOT_DIR = __dirname.endsWith("dist-server") ? path.resolve(__dirname, "..") : __dirname;
var DATA_DIR = path.resolve(ROOT_DIR, "data");
var UPLOAD_AUDIO_DIR = path.resolve(DATA_DIR, "uploads", "audio");
var UPLOAD_IMAGE_DIR = path.resolve(DATA_DIR, "uploads", "images");
var CONFIG_FILE = path.resolve(DATA_DIR, "site-config.json");
var ADMIN_FILE = path.resolve(DATA_DIR, "admin.json");
var AUDIO_META_FILE = path.resolve(DATA_DIR, "audio-library.json");
var SESSION_TTL_MS = 1e3 * 60 * 60 * 12;
var MAX_AUDIO_BYTES = 18 * 1024 * 1024;
var MAX_IMAGE_BYTES = 8 * 1024 * 1024;
var VALID_ATMOSPHERES = /* @__PURE__ */ new Set([
  "misty-forest",
  "alpine-lake",
  "moss-rain",
  "sunset-ridge"
]);
var VALID_PARTICLES = /* @__PURE__ */ new Set([
  "sun-motes",
  "fireflies",
  "falling-leaves",
  "mist",
  "off"
]);
var VALID_BACKDROP_MODES = /* @__PURE__ */ new Set(["preset", "custom-url", "uploaded"]);
var VALID_FROSTS = /* @__PURE__ */ new Set(["subtle", "balanced", "deep"]);
var VALID_AMBIENT_PRESETS = /* @__PURE__ */ new Set([
  "rain-glass",
  "midnight-drift",
  "coastal-tide",
  "morning-study"
]);
var VALID_SOURCE_TYPES = /* @__PURE__ */ new Set([
  "ambient",
  "custom-url",
  "uploaded"
]);
var VALID_PLATFORMS = /* @__PURE__ */ new Set([
  "instagram",
  "spotify",
  "tiktok",
  "youtube",
  "x",
  "github",
  "linkedin",
  "email",
  "discord",
  "website"
]);
var sessions = /* @__PURE__ */ new Map();
function ensureDirectories() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_AUDIO_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_IMAGE_DIR, { recursive: true });
}
function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function writeJsonAtomic(filePath, data) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, filePath);
}
function hashPassword(password, salt) {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { salt: actualSalt, hash: derived };
}
function safeStringEqual(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    const dummy = Buffer.alloc(bufA.length);
    crypto.timingSafeEqual(bufA, dummy);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
function getEnvPasscode() {
  return (process.env.ADMIN_PASSCODE || "").trim();
}
function getAdminCredential() {
  const cred = readJsonFile(ADMIN_FILE, null);
  if (!cred || typeof cred.salt !== "string" || typeof cred.hash !== "string") {
    return null;
  }
  return cred;
}
function verifyAdminPassword(candidate) {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    return safeStringEqual(candidate, envPass);
  }
  const cred = getAdminCredential();
  if (!cred) return false;
  const computed = hashPassword(candidate, cred.salt);
  return safeStringEqual(computed.hash, cred.hash);
}
function createSessionToken() {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = Date.now();
  sessions.set(token, {
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS
  });
  return token;
}
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}
function isTokenValid(token) {
  if (!token) return false;
  const record = sessions.get(token);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}
function requireAdmin(req, res, next) {
  const token = extractBearerToken(req);
  if (!isTokenValid(token)) {
    res.status(401).json({ error: "Sesi admin tidak valid atau sudah berakhir. Silakan masuk kembali." });
    return;
  }
  next();
}
function loadSiteConfig() {
  const stored = readJsonFile(CONFIG_FILE, null);
  if (!stored) return structuredClone(DEFAULT_SITE_CONFIG);
  return sanitizeSiteConfig(stored, DEFAULT_SITE_CONFIG);
}
function loadAudioLibrary() {
  const items = readJsonFile(AUDIO_META_FILE, []);
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    if (!item || typeof item.filename !== "string") return false;
    const resolved = path.resolve(UPLOAD_AUDIO_DIR, path.basename(item.filename));
    return resolved.startsWith(UPLOAD_AUDIO_DIR + path.sep) && fs.existsSync(resolved);
  });
}
function safeText(value, fallback, maxLen = 400) {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}
function sanitizeSiteConfig(input, fallback) {
  const rawProfile = input.profile ?? fallback.profile;
  const rawBacksound = input.backsound ?? fallback.backsound;
  const rawTheme = input.theme ?? fallback.theme;
  const rawBackdrop = input.backdrop ?? fallback.backdrop;
  const rawVisibility = input.visibility ?? fallback.visibility;
  const aboutParagraphs = Array.isArray(rawProfile.aboutParagraphs) ? rawProfile.aboutParagraphs.map((p) => safeText(p, "", 1200)).filter((p) => p.length > 0).slice(0, 10) : fallback.profile.aboutParagraphs;
  const chapters = Array.isArray(rawProfile.chapters) ? rawProfile.chapters.slice(0, 12).map((ch, idx) => ({
    id: safeText(ch?.id, `ch-${idx + 1}`, 48),
    index: safeText(ch?.index, `0${idx + 1}.`, 12),
    title: safeText(ch?.title, "Bab", 120),
    body: safeText(ch?.body, "", 600)
  })).filter((ch) => ch.title.length > 0) : fallback.profile.chapters;
  const gallery = Array.isArray(rawProfile.gallery) ? rawProfile.gallery.slice(0, 16).map((g, idx) => ({
    id: safeText(g?.id, `gal-${idx + 1}`, 48),
    title: safeText(g?.title, "Dokumentasi", 120),
    caption: safeText(g?.caption, "", 320),
    year: safeText(g?.year, "2026", 16),
    imageUrl: isSafeMediaUrl(String(g?.imageUrl || "")) ? String(g.imageUrl).trim().slice(0, 600) : ""
  })).filter((g) => g.title.length > 0 && g.imageUrl.length > 0) : fallback.profile.gallery;
  const notes = Array.isArray(rawProfile.notes) ? rawProfile.notes.slice(0, 20).map((n, idx) => ({
    id: safeText(n?.id, `note-${idx + 1}`, 48),
    title: safeText(n?.title, "Catatan", 120),
    content: safeText(n?.content, "", 600),
    date: safeText(n?.date, "2026", 40),
    mood: safeText(n?.mood, "Catatan", 40)
  })).filter((n) => n.title.length > 0) : fallback.profile.notes;
  const playlists = Array.isArray(input.playlists) ? input.playlists.slice(0, 20).map((pl, idx) => {
    const parsed = parseSpotifyUrl(String(pl?.spotifyUrl || ""));
    if (!parsed.valid) return null;
    return {
      id: safeText(pl?.id, `pl-${idx + 1}`, 48),
      title: safeText(pl?.title, "Playlist Spotify", 120),
      subtitle: safeText(pl?.subtitle, "", 320),
      mood: safeText(pl?.mood, "Curated", 60),
      spotifyUrl: parsed.openUrl,
      durationNote: safeText(pl?.durationNote, "Spotify", 60),
      featured: Boolean(pl?.featured)
    };
  }).filter((pl) => pl !== null) : fallback.playlists;
  const socialLinks = Array.isArray(input.socialLinks) ? input.socialLinks.slice(0, 24).map((soc, idx) => {
    const platformCandidate = String(soc?.platform || "website").toLowerCase();
    const platform = VALID_PLATFORMS.has(platformCandidate) ? platformCandidate : "website";
    const urlStr = String(soc?.url || "").trim().slice(0, 500);
    if (!isSafeHref(urlStr)) return null;
    return {
      id: safeText(soc?.id, `soc-${idx + 1}`, 48),
      platform,
      label: safeText(soc?.label, platform, 60),
      handle: safeText(soc?.handle, "", 120),
      url: urlStr,
      description: safeText(soc?.description, "", 240)
    };
  }).filter((s) => s !== null) : fallback.socialLinks;
  const sourceType = VALID_SOURCE_TYPES.has(rawBacksound.sourceType) ? rawBacksound.sourceType : fallback.backsound.sourceType;
  const ambientPreset = VALID_AMBIENT_PRESETS.has(rawBacksound.ambientPreset) ? rawBacksound.ambientPreset : fallback.backsound.ambientPreset;
  const customUrlRaw = String(rawBacksound.customUrl || "").trim().slice(0, 800);
  const customUrl = customUrlRaw && isSafeMediaUrl(customUrlRaw) ? customUrlRaw : "";
  const uploadedFilename = path.basename(safeText(rawBacksound.uploadedFilename, "", 200));
  const atmosphere = VALID_ATMOSPHERES.has(rawTheme.atmosphere) ? rawTheme.atmosphere : fallback.theme.atmosphere;
  const frost = VALID_FROSTS.has(rawTheme.frost) ? rawTheme.frost : fallback.theme.frost;
  const portraitUrlRaw = String(rawProfile.portraitUrl || "").trim().slice(0, 600);
  const portraitUrl = portraitUrlRaw && isSafeMediaUrl(portraitUrlRaw) ? portraitUrlRaw : fallback.profile.portraitUrl;
  const backdropUrlRaw = String(rawBackdrop.imageUrl || "").trim().slice(0, 800);
  const backdropUrl = backdropUrlRaw && isSafeMediaUrl(backdropUrlRaw) ? backdropUrlRaw : fallback.backdrop.imageUrl;
  const backdropMode = VALID_BACKDROP_MODES.has(rawBackdrop.mode) ? rawBackdrop.mode : fallback.backdrop.mode;
  const particles = VALID_PARTICLES.has(rawBackdrop.particles) ? rawBackdrop.particles : fallback.backdrop.particles;
  const blurNum = Number(rawBackdrop.blurPx);
  const blurPx = Number.isFinite(blurNum) ? Math.max(0, Math.min(20, Math.round(blurNum))) : fallback.backdrop.blurPx;
  const dimNum = Number(rawBackdrop.dimOpacity);
  const dimOpacity = Number.isFinite(dimNum) ? Math.max(0.05, Math.min(0.8, Math.round(dimNum * 100) / 100)) : fallback.backdrop.dimOpacity;
  return {
    version: Number(fallback.version || 2) + (input === fallback ? 0 : 1),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
    profile: {
      brandName: safeText(rawProfile.brandName, fallback.profile.brandName, 40) || "Bilif",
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
      footerNote: safeText(rawProfile.footerNote, fallback.profile.footerNote, 180)
    },
    backdrop: {
      mode: backdropMode,
      imageUrl: backdropUrl,
      blurPx,
      dimOpacity,
      kenBurns: rawBackdrop.kenBurns !== false,
      parallax: rawBackdrop.parallax !== false,
      particles
    },
    visibility: {
      showGreetingClock: rawVisibility.showGreetingClock !== false,
      showJournalNotes: rawVisibility.showJournalNotes !== false,
      showGallery: rawVisibility.showGallery !== false,
      showChapters: rawVisibility.showChapters !== false,
      showStatusQuote: rawVisibility.showStatusQuote !== false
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
        rawBacksound.sfxVolume === void 0 ? fallback.backsound.sfxVolume : Number(rawBacksound.sfxVolume)
      )
    },
    playlists,
    socialLinks,
    theme: {
      atmosphere,
      frost,
      pointerRefraction: rawTheme.pointerRefraction !== false,
      reduceMotion: Boolean(rawTheme.reduceMotion)
    }
  };
}
function collectProjectFilesForZip(dir, baseDir, entries) {
  const EXCLUDED_DIRS = /* @__PURE__ */ new Set([
    "node_modules",
    ".git",
    "dist",
    "dist-server",
    ".playwright-cli",
    ".aistudio"
  ]);
  const EXCLUDED_FILES = /* @__PURE__ */ new Set([
    ".env",
    ".env.local",
    ".env.production",
    "admin.json",
    "personal-site-source.zip"
  ]);
  const items = fs.readdirSync(dir, { withFileTypes: true });
  for (const item of items) {
    const fullPath = path.join(dir, item.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, "/");
    if (item.isDirectory()) {
      if (EXCLUDED_DIRS.has(item.name)) continue;
      collectProjectFilesForZip(fullPath, baseDir, entries);
    } else if (item.isFile()) {
      if (EXCLUDED_FILES.has(item.name)) continue;
      if (item.name.endsWith(".tmp") || item.name.endsWith(".zip")) continue;
      if (relPath.startsWith(".env.") && relPath !== ".env.example") continue;
      const content = fs.readFileSync(fullPath);
      entries.push({ path: relPath, content });
    }
  }
}
ensureDirectories();
var app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "26mb" }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.get("/api/config", (_req, res) => {
  const config = loadSiteConfig();
  res.json(config);
});
app.get("/api/auth/status", (req, res) => {
  const hasEnvPasscode = getEnvPasscode().length > 0;
  const hasSavedCred = getAdminCredential() !== null;
  const token = extractBearerToken(req);
  res.json({
    hasEnvPasscode,
    needsSetup: !hasEnvPasscode && !hasSavedCred,
    authenticated: isTokenValid(token)
  });
});
app.post("/api/auth/setup", (req, res) => {
  if (getEnvPasscode().length > 0 || getAdminCredential() !== null) {
    res.status(409).json({
      error: "Kata sandi admin sudah dikonfigurasi. Silakan gunakan halaman masuk."
    });
    return;
  }
  const password = String(req.body?.password || "");
  const confirmPassword = String(req.body?.confirmPassword || "");
  const strengthErr = validatePasswordStrength(password);
  if (strengthErr) {
    res.status(400).json({ error: strengthErr });
    return;
  }
  if (confirmPassword && password !== confirmPassword) {
    res.status(400).json({ error: "Konfirmasi kata sandi tidak cocok." });
    return;
  }
  const { salt, hash } = hashPassword(password);
  writeJsonAtomic(ADMIN_FILE, {
    salt,
    hash,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  const token = createSessionToken();
  res.status(201).json({
    token,
    message: "Kata sandi admin berhasil dibuat."
  });
});
app.post("/api/auth/login", (req, res) => {
  const password = String(req.body?.password || "");
  if (!password) {
    res.status(400).json({ error: "Masukkan kata sandi admin." });
    return;
  }
  const hasEnv = getEnvPasscode().length > 0;
  const hasCred = getAdminCredential() !== null;
  if (!hasEnv && !hasCred) {
    res.status(409).json({
      error: "Admin belum diinisialisasi. Buat kata sandi admin terlebih dahulu."
    });
    return;
  }
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: "Kata sandi admin tidak sesuai." });
    return;
  }
  const token = createSessionToken();
  res.json({ token });
});
app.post("/api/auth/logout", (req, res) => {
  const token = extractBearerToken(req);
  if (token) sessions.delete(token);
  res.json({ ok: true });
});
app.post("/api/auth/change-password", requireAdmin, (req, res) => {
  if (getEnvPasscode().length > 0) {
    res.status(400).json({
      error: "Kata sandi sedang dikunci melalui variabel lingkungan ADMIN_PASSCODE di server."
    });
    return;
  }
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  if (!verifyAdminPassword(currentPassword)) {
    res.status(401).json({ error: "Kata sandi saat ini tidak sesuai." });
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
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  sessions.clear();
  const nextToken = createSessionToken();
  res.json({
    token: nextToken,
    message: "Kata sandi admin berhasil diperbarui."
  });
});
app.put("/api/config", requireAdmin, (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object") {
    res.status(400).json({ error: "Data konfigurasi tidak valid." });
    return;
  }
  const current = loadSiteConfig();
  const updated = sanitizeSiteConfig(body, current);
  writeJsonAtomic(CONFIG_FILE, updated);
  res.json(updated);
});
app.post("/api/config/reset", requireAdmin, (_req, res) => {
  const resetConfig = {
    ...structuredClone(DEFAULT_SITE_CONFIG),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  writeJsonAtomic(CONFIG_FILE, resetConfig);
  res.json(resetConfig);
});
app.get("/api/audio-library", requireAdmin, (_req, res) => {
  res.json({ items: loadAudioLibrary() });
});
app.post("/api/upload-audio", requireAdmin, (req, res) => {
  const originalName = safeText(req.body?.filename, "backsound.mp3", 120);
  const dataUrl = String(req.body?.dataBase64 || "");
  if (!isAllowedAudioFilename(originalName)) {
    res.status(400).json({
      error: "Format audio tidak didukung. Gunakan MP3, WAV, OGG, M4A, atau WebM."
    });
    return;
  }
  if (!dataUrl) {
    res.status(400).json({ error: "File audio kosong." });
    return;
  }
  const base64Body = dataUrl.includes(",") ? dataUrl.split(",").slice(1).join(",") : dataUrl;
  let buffer;
  try {
    buffer = Buffer.from(base64Body, "base64");
  } catch {
    res.status(400).json({ error: "Gagal membaca data audio." });
    return;
  }
  if (buffer.length === 0 || buffer.length > MAX_AUDIO_BYTES) {
    res.status(400).json({
      error: `Ukuran file audio harus di bawah ${Math.round(MAX_AUDIO_BYTES / (1024 * 1024))} MB.`
    });
    return;
  }
  const ext = getSafeExtension(originalName);
  const baseSlug = sanitizeSlug(path.basename(originalName, ext), "audio");
  const storedFilename = `${baseSlug}-${Date.now()}${ext}`;
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, storedFilename);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep)) {
    res.status(400).json({ error: "Nama file tidak aman." });
    return;
  }
  fs.writeFileSync(targetPath, buffer);
  const mimeMap = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
    ".webm": "audio/webm"
  };
  const entry = {
    filename: storedFilename,
    originalName,
    sizeBytes: buffer.length,
    mimeType: mimeMap[ext] || "audio/mpeg",
    url: `/api/media/audio/${storedFilename}`,
    uploadedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  const library = [entry, ...loadAudioLibrary()].slice(0, 20);
  writeJsonAtomic(AUDIO_META_FILE, library);
  res.status(201).json(entry);
});
app.delete("/api/audio-library/:filename", requireAdmin, (req, res) => {
  const safeName = path.basename(String(req.params.filename || ""));
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep)) {
    res.status(400).json({ error: "Nama file tidak valid." });
    return;
  }
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const updated = loadAudioLibrary().filter((item) => item.filename !== safeName);
  writeJsonAtomic(AUDIO_META_FILE, updated);
  res.json({ ok: true, items: updated });
});
app.post("/api/upload-image", requireAdmin, (req, res) => {
  const originalName = safeText(req.body?.filename, "photo.jpg", 120);
  const dataUrl = String(req.body?.dataBase64 || "");
  if (!isAllowedImageFilename(originalName)) {
    res.status(400).json({
      error: "Format gambar harus JPG, JPEG, PNG, atau WebP."
    });
    return;
  }
  const base64Body = dataUrl.includes(",") ? dataUrl.split(",").slice(1).join(",") : dataUrl;
  let buffer;
  try {
    buffer = Buffer.from(base64Body, "base64");
  } catch {
    res.status(400).json({ error: "Gagal membaca data gambar." });
    return;
  }
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    res.status(400).json({
      error: `Ukuran gambar harus di bawah ${Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB.`
    });
    return;
  }
  const ext = getSafeExtension(originalName);
  const baseSlug = sanitizeSlug(path.basename(originalName, ext), "photo");
  const storedFilename = `${baseSlug}-${Date.now()}${ext}`;
  const targetPath = path.resolve(UPLOAD_IMAGE_DIR, storedFilename);
  if (!targetPath.startsWith(UPLOAD_IMAGE_DIR + path.sep)) {
    res.status(400).json({ error: "Nama file tidak aman." });
    return;
  }
  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({
    filename: storedFilename,
    url: `/api/media/image/${storedFilename}`
  });
});
app.get("/api/media/audio/:filename", (req, res) => {
  const safeName = path.basename(String(req.params.filename || ""));
  const targetPath = path.resolve(UPLOAD_AUDIO_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_AUDIO_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: "Audio tidak ditemukan." });
    return;
  }
  res.sendFile(targetPath);
});
app.get("/api/media/image/:filename", (req, res) => {
  const safeName = path.basename(String(req.params.filename || ""));
  const targetPath = path.resolve(UPLOAD_IMAGE_DIR, safeName);
  if (!targetPath.startsWith(UPLOAD_IMAGE_DIR + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: "Gambar tidak ditemukan." });
    return;
  }
  res.sendFile(targetPath);
});
app.get("/api/export-zip", requireAdmin, (_req, res) => {
  const entries = [];
  collectProjectFilesForZip(ROOT_DIR, ROOT_DIR, entries);
  const zipBuffer = createZipArchive(entries);
  const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const filename = `personal-liquid-glass-web-${stamp}.zip`;
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", String(zipBuffer.length));
  res.send(zipBuffer);
});
app.get("/api/download-template-zip", (_req, res) => {
  const entries = [];
  const tempEntries = [];
  collectProjectFilesForZip(ROOT_DIR, ROOT_DIR, tempEntries);
  for (const item of tempEntries) {
    if (item.path.startsWith("data/")) continue;
    entries.push(item);
  }
  const zipBuffer = createZipArchive(entries);
  const filename = "bilif-personal-liquid-glass-source.zip";
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", String(zipBuffer.length));
  res.send(zipBuffer);
});
async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }
  const port = Number(process.env.PORT || 3e3);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
