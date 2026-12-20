import type { SpotifyItemType } from '../types/site';

export interface ParsedSpotify {
  valid: boolean;
  type: SpotifyItemType;
  id: string;
  embedUrl: string;
  openUrl: string;
  error?: string;
}

const VALID_TYPES = new Set<SpotifyItemType>([
  'playlist',
  'album',
  'track',
  'artist',
  'show',
  'episode',
]);

const SPOTIFY_ID_REGEX = /^[A-Za-z0-9]{15,32}$/;

/**
 * Safely parses a Spotify URL, embed URL, spotify: URI, or raw playlist ID
 * into a verified https://open.spotify.com/embed/... URL.
 */
export function parseSpotifyUrl(
  rawInput: string,
  fallbackType: SpotifyItemType = 'playlist',
): ParsedSpotify {
  const input = (rawInput || '').trim();
  if (!input) {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Masukkan tautan playlist Spotify atau ID yang valid.',
    };
  }

  // Raw alphanumeric Spotify ID (e.g. 37i9dQZF1DX4WYpdgoIcn6)
  if (SPOTIFY_ID_REGEX.test(input)) {
    return {
      valid: true,
      type: fallbackType,
      id: input,
      embedUrl: `https://open.spotify.com/embed/${fallbackType}/${input}?utm_source=generator&theme=0`,
      openUrl: `https://open.spotify.com/${fallbackType}/${input}`,
    };
  }

  // spotify:playlist:<id> URI format
  if (input.toLowerCase().startsWith('spotify:')) {
    const parts = input.split(':').filter(Boolean);
    if (parts.length >= 3) {
      const candidateType = parts[1].toLowerCase() as SpotifyItemType;
      const candidateId = parts[2];
      if (VALID_TYPES.has(candidateType) && SPOTIFY_ID_REGEX.test(candidateId)) {
        return {
          valid: true,
          type: candidateType,
          id: candidateId,
          embedUrl: `https://open.spotify.com/embed/${candidateType}/${candidateId}?utm_source=generator&theme=0`,
          openUrl: `https://open.spotify.com/${candidateType}/${candidateId}`,
        };
      }
    }
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Format Spotify URI tidak dikenali.',
    };
  }

  // Full HTTPS / HTTP Spotify URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input);
  } catch {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Format URL tidak valid. Gunakan tautan https://open.spotify.com/playlist/...',
    };
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Hanya protokol HTTPS dari Spotify yang diizinkan.',
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase();
  if (hostname !== 'open.spotify.com' && hostname !== 'play.spotify.com') {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Domain harus berasal dari open.spotify.com.',
    };
  }

  // Strip optional /intl-xx/ or /embed/ prefixes
  const segments = parsedUrl.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => s !== 'embed' && !/^intl-[a-z]{2}(-[a-z]{2})?$/i.test(s));

  if (segments.length < 2) {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'Tautan Spotify harus mencakup jenis (playlist/album/track) dan ID.',
    };
  }

  const candidateType = segments[0].toLowerCase() as SpotifyItemType;
  const candidateId = segments[1];

  if (!VALID_TYPES.has(candidateType) || !SPOTIFY_ID_REGEX.test(candidateId)) {
    return {
      valid: false,
      type: fallbackType,
      id: '',
      embedUrl: '',
      openUrl: '',
      error: 'ID atau jenis konten Spotify tidak valid.',
    };
  }

  return {
    valid: true,
    type: candidateType,
    id: candidateId,
    embedUrl: `https://open.spotify.com/embed/${candidateType}/${candidateId}?utm_source=generator&theme=0`,
    openUrl: `https://open.spotify.com/${candidateType}/${candidateId}`,
  };
}
