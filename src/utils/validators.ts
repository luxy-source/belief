const ALLOWED_AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.webm']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

/**
 * Validates that a link URL uses a safe scheme (https:, http:, mailto:, or relative / path).
 * Blocks javascript:, data:, vbscript:, and protocol-relative // bypasses.
 */
export function isSafeHref(rawUrl: string): boolean {
  const value = (rawUrl || '').trim();
  if (!value) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  if (value.startsWith('#')) return true;

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

/**
 * Validates media src URLs (images/audio) allowing safe https/http or local root-relative paths.
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  const value = (rawUrl || '').trim();
  if (!value) return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeExtension(filename: string): string {
  const clean = (filename || '').trim().toLowerCase();
  const lastDot = clean.lastIndexOf('.');
  if (lastDot < 0) return '';
  return clean.slice(lastDot);
}

export function isAllowedAudioFilename(filename: string): boolean {
  return ALLOWED_AUDIO_EXTS.has(getSafeExtension(filename));
}

export function isAllowedImageFilename(filename: string): boolean {
  return ALLOWED_IMAGE_EXTS.has(getSafeExtension(filename));
}

export function sanitizeSlug(input: string, fallback = 'item'): string {
  const slug = (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || fallback;
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, Math.round(value * 100) / 100));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Kata sandi minimal harus 8 karakter.';
  }
  if (password.length > 128) {
    return 'Kata sandi maksimal 128 karakter.';
  }
  return null;
}
