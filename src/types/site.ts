export type PageRoute = 'home' | 'about' | 'music' | 'social' | 'admin';

export type AtmosphereId =
  | 'misty-forest'
  | 'alpine-lake'
  | 'moss-rain'
  | 'sunset-ridge';

export type GlassFrost = 'subtle' | 'balanced' | 'deep';

export type ParticleMode =
  | 'sun-motes'
  | 'fireflies'
  | 'falling-leaves'
  | 'mist'
  | 'off';

export type AmbientPresetId =
  | 'rain-glass'
  | 'midnight-drift'
  | 'coastal-tide'
  | 'morning-study';

export type BacksoundSourceType = 'ambient' | 'custom-url' | 'uploaded';

export type SpotifyItemType = 'playlist' | 'album' | 'track' | 'artist' | 'show' | 'episode';

export type SocialPlatform =
  | 'instagram'
  | 'spotify'
  | 'tiktok'
  | 'youtube'
  | 'x'
  | 'github'
  | 'linkedin'
  | 'email'
  | 'discord'
  | 'website';

export interface SpotifyPlaylistItem {
  id: string;
  title: string;
  subtitle: string;
  mood: string;
  spotifyUrl: string;
  durationNote: string;
  featured?: boolean;
}

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  url: string;
  description: string;
}

export interface AboutChapter {
  id: string;
  index: string;
  title: string;
  body: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  year: string;
  imageUrl: string;
}

export interface JournalNote {
  id: string;
  title: string;
  content: string;
  date: string;
  mood: string;
}

export interface BackdropConfig {
  mode: 'preset' | 'custom-url' | 'uploaded';
  imageUrl: string;
  blurPx: number;
  dimOpacity: number;
  kenBurns: boolean;
  parallax: boolean;
  particles: ParticleMode;
}

export interface VisibilityConfig {
  showGreetingClock: boolean;
  showJournalNotes: boolean;
  showGallery: boolean;
  showChapters: boolean;
  showStatusQuote: boolean;
}

export interface ProfileConfig {
  brandName: string;
  fullName: string;
  kicker: string;
  statusQuote: string;
  headline: string;
  lead: string;
  portraitUrl: string;
  portraitCaption: string;
  location: string;
  email: string;
  aboutHeading: string;
  aboutParagraphs: string[];
  chapters: AboutChapter[];
  gallery: GalleryItem[];
  notes: JournalNote[];
  footerNote: string;
}

export interface BacksoundConfig {
  sourceType: BacksoundSourceType;
  ambientPreset: AmbientPresetId;
  customUrl: string;
  uploadedFilename: string;
  trackLabel: string;
  volume: number;
  loop: boolean;
  autoStartOnInteract: boolean;
  sfxEnabled: boolean;
  sfxVolume: number;
}

export interface ThemeConfig {
  atmosphere: AtmosphereId;
  frost: GlassFrost;
  pointerRefraction: boolean;
  reduceMotion: boolean;
}

export interface SiteConfig {
  version: number;
  updatedAt: string;
  profile: ProfileConfig;
  backdrop: BackdropConfig;
  visibility: VisibilityConfig;
  backsound: BacksoundConfig;
  playlists: SpotifyPlaylistItem[];
  socialLinks: SocialLinkItem[];
  theme: ThemeConfig;
}

export interface UploadedAudioInfo {
  filename: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  url: string;
  uploadedAt: string;
}

export interface AuthStatusResponse {
  hasEnvPasscode: boolean;
  needsSetup: boolean;
  authenticated: boolean;
}
