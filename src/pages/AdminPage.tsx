import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  Image as ImageIcon,
  LogOut,
  Music2,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
  Volume2,
} from 'lucide-react';
import type {
  AmbientPresetId,
  AtmosphereId,
  AuthStatusResponse,
  BacksoundSourceType,
  GlassFrost,
  ParticleMode,
  SiteConfig,
  SocialPlatform,
  UploadedAudioInfo,
} from '../types/site';
import {
  AMBIENT_PRESETS,
  ATMOSPHERE_META,
  NATURE_BACKDROPS,
  PARTICLE_OPTIONS,
} from '../data/defaultConfig';
import { parseSpotifyUrl } from '../utils/spotify';
import { formatBytes, isSafeHref, validatePasswordStrength } from '../utils/validators';
import { GlassSurface } from '../components/GlassSurface';
import { ResilientImage } from '../components/ResilientImage';
import { SOCIAL_PLATFORM_OPTIONS } from '../components/LiquidIcons';
import { AdminAuthCard } from './admin/AdminAuthCard';
import { soundEngine } from '../audio/soundEngine';

type AdminTab =
  | 'backdrop'
  | 'backsound'
  | 'music'
  | 'profile'
  | 'notes'
  | 'social'
  | 'theme'
  | 'export';

interface AdminPageProps {
  config: SiteConfig;
  token: string | null;
  authStatus: AuthStatusResponse;
  isPlaying: boolean;
  onTokenChange: (token: string | null) => void;
  onAuthStatusRefresh: () => Promise<void>;
  onConfigSaved: (next: SiteConfig) => void;
  onLivePreview: (next: SiteConfig) => void;
  onPreviewBacksound: () => void;
  onNotify: (message: string, tone?: 'info' | 'error') => void;
}

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof Volume2 }[] = [
  { id: 'backdrop', label: 'Latar Alam', icon: ImageIcon },
  { id: 'backsound', label: 'Backsound', icon: Volume2 },
  { id: 'music', label: 'Spotify', icon: Music2 },
  { id: 'profile', label: 'Profil & Galeri', icon: User },
  { id: 'notes', label: 'Catatan', icon: BookOpen },
  { id: 'social', label: 'Sosial Media', icon: Share2 },
  { id: 'theme', label: 'Tema & Fitur', icon: Palette },
  { id: 'export', label: 'ZIP & Akun', icon: Download },
];

export function AdminPage({
  config,
  token,
  authStatus,
  isPlaying,
  onTokenChange,
  onAuthStatusRefresh,
  onConfigSaved,
  onLivePreview,
  onPreviewBacksound,
  onNotify,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('backdrop');
  const [draft, setDraft] = useState<SiteConfig>(() => structuredClone(config));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [audioLibrary, setAudioLibrary] = useState<UploadedAudioInfo[]>([]);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Add playlist fields
  const [newPlTitle, setNewPlTitle] = useState('');
  const [newPlMood, setNewPlMood] = useState('');
  const [newPlSubtitle, setNewPlSubtitle] = useState('');
  const [newPlUrl, setNewPlUrl] = useState('');

  // Add note fields
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteMood, setNewNoteMood] = useState('Refleksi');
  const [newNoteDate, setNewNoteDate] = useState(() =>
    new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  );
  const [newNoteContent, setNewNoteContent] = useState('');

  // Add gallery fields
  const [newGalTitle, setNewGalTitle] = useState('');
  const [newGalCaption, setNewGalCaption] = useState('');
  const [newGalUrl, setNewGalUrl] = useState('');

  // Add social fields
  const [newSocPlatform, setNewSocPlatform] = useState<SocialPlatform>('instagram');
  const [newSocLabel, setNewSocLabel] = useState('');
  const [newSocHandle, setNewSocHandle] = useState('');
  const [newSocUrl, setNewSocUrl] = useState('');
  const [newSocDesc, setNewSocDesc] = useState('');

  // Password change fields
  const [currentPwd, setCurrentPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft(structuredClone(config));
    setDirty(false);
  }, [config]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void fetch('/api/audio-library', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { items?: UploadedAudioInfo[] } | null) => {
        if (!cancelled && data?.items) {
          setAudioLibrary(data.items);
        }
      })
      .catch(() => {
        // silent fail
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const updateDraft = (mutator: (prev: SiteConfig) => SiteConfig, live = true) => {
    setDraft((prev) => {
      const next = mutator(prev);
      if (live) onLivePreview(next);
      return next;
    });
    setDirty(true);
  };

  const uploadImageFile = async (
    file: File,
    slotKey: string,
    onSuccess: (url: string) => void,
  ) => {
    if (!token) return;
    if (file.size > 8 * 1024 * 1024) {
      soundEngine.play('error');
      onNotify('Ukuran gambar maksimal 8 MB.', 'error');
      return;
    }
    setUploadingImage(slotKey);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ filename: file.name, dataBase64 }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        soundEngine.play('error');
        onNotify(data.error || 'Gagal mengunggah gambar.', 'error');
        return;
      }
      onSuccess(data.url);
      soundEngine.play('success');
      onNotify('Foto berhasil diunggah. Tekan Simpan Perubahan.');
    } catch {
      soundEngine.play('error');
      onNotify('Gagal membaca file gambar.', 'error');
    } finally {
      setUploadingImage(null);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          onTokenChange(null);
          await onAuthStatusRefresh();
        }
        soundEngine.play('error');
        onNotify(data?.error || 'Gagal menyimpan perubahan.', 'error');
        return;
      }
      onConfigSaved(data as SiteConfig);
      setDirty(false);
      soundEngine.play('success');
      onNotify('Semua perubahan berhasil disimpan permanen.');
    } catch {
      soundEngine.play('error');
      onNotify('Gagal terhubung ke server saat menyimpan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadAudio = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    if (file.size > 18 * 1024 * 1024) {
      soundEngine.play('error');
      onNotify('Ukuran file audio maksimal 18 MB.', 'error');
      return;
    }

    setUploadingAudio(true);
    try {
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ filename: file.name, dataBase64 }),
      });
      const data = await res.json();
      if (!res.ok) {
        soundEngine.play('error');
        onNotify(data?.error || 'Gagal mengunggah file audio.', 'error');
        return;
      }
      const uploaded = data as UploadedAudioInfo;
      setAudioLibrary((prev) => [uploaded, ...prev]);
      updateDraft((prev) => ({
        ...prev,
        backsound: {
          ...prev.backsound,
          sourceType: 'uploaded',
          uploadedFilename: uploaded.filename,
          trackLabel: uploaded.originalName.replace(/\.[^.]+$/, ''),
        },
      }));
      soundEngine.play('success');
      onNotify('File backsound berhasil diunggah.');
    } catch {
      soundEngine.play('error');
      onNotify('Terjadi kesalahan saat membaca file audio.', 'error');
    } finally {
      setUploadingAudio(false);
    }
  };

  const handleDeleteAudio = async (filename: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/audio-library/${encodeURIComponent(filename)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as { items?: UploadedAudioInfo[] };
      if (!res.ok) {
        soundEngine.play('error');
        onNotify('Gagal menghapus file audio.', 'error');
        return;
      }
      setAudioLibrary(data.items || []);
      if (draft.backsound.uploadedFilename === filename) {
        updateDraft((prev) => ({
          ...prev,
          backsound: {
            ...prev.backsound,
            sourceType: 'ambient',
            uploadedFilename: '',
            trackLabel: AMBIENT_PRESETS[prev.backsound.ambientPreset].title,
          },
        }));
      }
      soundEngine.play('toggleOff');
      onNotify('File audio dihapus.');
    } catch {
      soundEngine.play('error');
      onNotify('Gagal menghapus file audio.', 'error');
    }
  };

  const handleAddPlaylist = () => {
    const parsed = parseSpotifyUrl(newPlUrl);
    if (!parsed.valid) {
      soundEngine.play('error');
      onNotify(parsed.error || 'Tautan Spotify tidak valid.', 'error');
      return;
    }
    const title = newPlTitle.trim() || 'Playlist Baru';
    updateDraft((prev) => ({
      ...prev,
      playlists: [
        ...prev.playlists,
        {
          id: `pl-${Date.now()}`,
          title,
          subtitle: newPlSubtitle.trim() || 'Playlist pilihan Spotify.',
          mood: newPlMood.trim() || 'Curated',
          spotifyUrl: parsed.openUrl,
          durationNote: parsed.type === 'playlist' ? 'Spotify Playlist' : `Spotify ${parsed.type}`,
          featured: prev.playlists.length === 0,
        },
      ],
    }));
    setNewPlTitle('');
    setNewPlMood('');
    setNewPlSubtitle('');
    setNewPlUrl('');
    soundEngine.play('card', 3);
    onNotify(`Playlist "${title}" ditambahkan.`);
  };

  const handleAddNote = () => {
    if (!newNoteTitle.trim() || !newNoteContent.trim()) {
      soundEngine.play('error');
      onNotify('Isi judul dan konten catatan terlebih dahulu.', 'error');
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        notes: [
          {
            id: `note-${Date.now()}`,
            title: newNoteTitle.trim(),
            content: newNoteContent.trim(),
            date: newNoteDate.trim() || '2026',
            mood: newNoteMood.trim() || 'Catatan',
          },
          ...prev.profile.notes,
        ],
      },
    }));
    setNewNoteTitle('');
    setNewNoteContent('');
    soundEngine.play('card', 2);
    onNotify('Catatan baru ditambahkan.');
  };

  const handleAddGalleryItem = () => {
    if (!newGalTitle.trim() || !newGalUrl.trim()) {
      soundEngine.play('error');
      onNotify('Masukkan judul dan URL atau unggah foto galeri.', 'error');
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        gallery: [
          ...prev.profile.gallery,
          {
            id: `gal-${Date.now()}`,
            title: newGalTitle.trim(),
            caption: newGalCaption.trim() || 'Momen pilihan.',
            year: String(new Date().getFullYear()),
            imageUrl: newGalUrl.trim(),
          },
        ],
      },
    }));
    setNewGalTitle('');
    setNewGalCaption('');
    setNewGalUrl('');
    soundEngine.play('card', 1);
    onNotify('Foto ditambahkan ke galeri.');
  };

  const handleAddSocial = () => {
    if (!newSocUrl.trim() || !isSafeHref(newSocUrl)) {
      soundEngine.play('error');
      onNotify('Gunakan tautan https:// atau mailto: yang valid.', 'error');
      return;
    }
    const label =
      newSocLabel.trim() ||
      SOCIAL_PLATFORM_OPTIONS.find((p) => p.value === newSocPlatform)?.label ||
      'Social';
    updateDraft((prev) => ({
      ...prev,
      socialLinks: [
        ...prev.socialLinks,
        {
          id: `soc-${Date.now()}`,
          platform: newSocPlatform,
          label,
          handle: newSocHandle.trim() || label,
          url: newSocUrl.trim(),
          description: newSocDesc.trim() || 'Terhubung melalui tautan ini.',
        },
      ],
    }));
    setNewSocLabel('');
    setNewSocHandle('');
    setNewSocUrl('');
    setNewSocDesc('');
    soundEngine.play('card', 2);
    onNotify(`${label} ditambahkan.`);
  };

  const handleExportZip = async () => {
    if (!token) return;
    setDownloadingZip(true);
    try {
      const res = await fetch('/api/export-zip', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        soundEngine.play('error');
        onNotify('Gagal membuat arsip ZIP.', 'error');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `personal-nature-glass-web-${new Date().toISOString().slice(0, 10)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      soundEngine.play('success');
      onNotify('File ZIP lengkap sedang diunduh.');
    } catch {
      soundEngine.play('error');
      onNotify('Gagal mengunduh arsip ZIP.', 'error');
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleResetConfig = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/config/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        soundEngine.play('error');
        onNotify('Gagal mereset konfigurasi.', 'error');
        return;
      }
      const data = (await res.json()) as SiteConfig;
      onConfigSaved(data);
      setConfirmReset(false);
      soundEngine.play('success');
      onNotify('Website dikembalikan ke pengaturan awal.');
    } catch {
      soundEngine.play('error');
      onNotify('Gagal terhubung ke server.', 'error');
    }
  };

  const handleChangePassword = async () => {
    if (!token) return;
    setPwdMessage(null);
    const err = validatePasswordStrength(nextPwd);
    if (err) {
      soundEngine.play('error');
      setPwdMessage(err);
      return;
    }
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: nextPwd }),
      });
      const data = (await res.json()) as { token?: string; error?: string; message?: string };
      if (!res.ok || !data.token) {
        soundEngine.play('error');
        setPwdMessage(data.error || 'Gagal mengganti kata sandi.');
        return;
      }
      onTokenChange(data.token);
      setCurrentPwd('');
      setNextPwd('');
      soundEngine.play('success');
      setPwdMessage(data.message || 'Kata sandi diperbarui.');
    } catch {
      soundEngine.play('error');
      setPwdMessage('Gagal terhubung ke server.');
    }
  };

  const handleLogout = async () => {
    soundEngine.play('toggleOff');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network error
      }
    }
    onTokenChange(null);
    await onAuthStatusRefresh();
    onNotify('Kamu telah keluar dari Admin Studio.');
  };

  if (!token) {
    return (
      <AdminAuthCard
        needsSetup={authStatus.needsSetup}
        hasEnvPasscode={authStatus.hasEnvPasscode}
        onAuthenticated={(newToken, msg) => {
          onTokenChange(newToken);
          void onAuthStatusRefresh();
          onNotify(msg);
        }}
      />
    );
  }

  const parsedNewPl = newPlUrl.trim() ? parseSpotifyUrl(newPlUrl) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 hero-floating-text">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            Admin Studio · Live Preview Aktif
          </p>
          <h1
            className="font-display text-3xl sm:text-4xl font-medium tracking-tight mt-1"
            style={{ color: 'var(--ink-primary)' }}
          >
            Kendalikan suasana, foto & konten.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !dirty}
            className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer focus-ring disabled:opacity-50"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Menyimpan...' : dirty ? 'Simpan Perubahan' : 'Tersimpan'}
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="btn-glass inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium cursor-pointer focus-ring"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </div>

      {/* Scrollable clean tab strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {ADMIN_TABS.map((tab, idx) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.play('admin', idx);
                setActiveTab(tab.id);
              }}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer focus-ring transition-all ${
                active ? 'btn-accent' : 'btn-glass'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <GlassSurface strong className="rounded-[28px] p-6 sm:p-8">
        {activeTab === 'backdrop' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Foto Latar Belakang & Atmosfer Hidup
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Pilih koleksi foto alam, unggah fotomu sendiri, atau tempel tautan foto HTTPS. Perubahan langsung terlihat di layar secara real-time.
              </p>
            </div>

            {/* Preset nature photography gallery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {NATURE_BACKDROPS.map((preset, idx) => {
                const selected = draft.backdrop.imageUrl === preset.imageUrl;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('card', idx);
                      updateDraft((prev) => ({
                        ...prev,
                        backdrop: {
                          ...prev.backdrop,
                          mode: 'preset',
                          imageUrl: preset.imageUrl,
                          particles: preset.suggestedParticles,
                        },
                        theme: {
                          ...prev.theme,
                          atmosphere: preset.suggestedAtmosphere,
                        },
                      }));
                    }}
                    className="group text-left rounded-2xl overflow-hidden border transition-all cursor-pointer focus-ring"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--glass-hairline)',
                      boxShadow: selected ? '0 0 0 2px var(--accent-soft)' : undefined,
                    }}
                  >
                    <div className="relative aspect-[16/9] overflow-hidden">
                      <ResilientImage
                        src={preset.imageUrl}
                        alt={preset.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 px-3.5 py-2.5"
                        style={{
                          background: 'linear-gradient(to top, rgba(8,14,11,0.82), transparent)',
                        }}
                      >
                        <p className="text-xs font-semibold text-white">
                          {preset.name} {selected ? '· Aktif' : ''}
                        </p>
                        <p className="text-[11px] text-white/75 truncate">{preset.subtitle}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Upload or paste custom background photo */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-4 border-t" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div className="md:col-span-8 space-y-1.5">
                <label htmlFor="bg-custom-url" className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  URL Foto Latar Kustom (HTTPS atau unggah foto di samping)
                </label>
                <input
                  id="bg-custom-url"
                  type="text"
                  value={draft.backdrop.imageUrl}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      backdrop: {
                        ...prev.backdrop,
                        mode: 'custom-url',
                        imageUrl: e.target.value,
                      },
                    }))
                  }
                  placeholder="https://example.com/pemandangan-alam.jpg"
                  className="glass-input"
                />
              </div>
              <div className="md:col-span-4">
                <label className="w-full btn-accent inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {uploadingImage === 'backdrop' ? 'Mengunggah...' : 'Unggah Foto Latar'}
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        void uploadImageFile(file, 'backdrop', (url) => {
                          updateDraft((prev) => ({
                            ...prev,
                            backdrop: { ...prev.backdrop, mode: 'uploaded', imageUrl: url },
                          }));
                        });
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Fine-tuning blur, dim, motion */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--ink-secondary)' }}>Blur Foto Latar</span>
                    <span className="font-mono-tabular font-semibold">{draft.backdrop.blurPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={draft.backdrop.blurPx}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backdrop: { ...prev.backdrop, blurPx: Number(e.target.value) },
                      }))
                    }
                    className="glass-slider w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--ink-secondary)' }}>Kegelapan Lapisan Kontras</span>
                    <span className="font-mono-tabular font-semibold">
                      {Math.round(draft.backdrop.dimOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.75}
                    step={0.02}
                    value={draft.backdrop.dimOpacity}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backdrop: { ...prev.backdrop, dimOpacity: Number(e.target.value) },
                      }))
                    }
                    className="glass-slider w-full"
                  />
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.backdrop.kenBurns}
                    onChange={(e) => {
                      soundEngine.play(e.target.checked ? 'toggleOn' : 'toggleOff');
                      updateDraft((prev) => ({
                        ...prev,
                        backdrop: { ...prev.backdrop, kenBurns: e.target.checked },
                      }));
                    }}
                  />
                  <span>Animasi foto bernapas pelan (Ken Burns)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.backdrop.parallax}
                    onChange={(e) => {
                      soundEngine.play(e.target.checked ? 'toggleOn' : 'toggleOff');
                      updateDraft((prev) => ({
                        ...prev,
                        backdrop: { ...prev.backdrop, parallax: e.target.checked },
                      }));
                    }}
                  />
                  <span>Parallax latar mengikuti gerak kursor</span>
                </label>
              </div>
            </div>

            {/* Ambient Particle Effects */}
            <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <p className="text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  Efek Partikel Atmosfer Alam
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {PARTICLE_OPTIONS.map((opt) => {
                  const selected = draft.backdrop.particles === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.play('button', 1);
                        updateDraft((prev) => ({
                          ...prev,
                          backdrop: { ...prev.backdrop, particles: opt.id as ParticleMode },
                        }));
                      }}
                      className="text-left p-3 rounded-2xl border cursor-pointer focus-ring transition-all"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--glass-hairline)',
                        background: selected ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <p className="text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {opt.label}
                      </p>
                      <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--ink-muted)' }}>
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'backsound' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div>
                <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                  Backsound Web & Efek Suara Klik
                </h2>
                <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                  Pilih atmosfer ambient bawaan, tempel URL file audio langsung (MP3/WAV/OGG), atau unggah file audio dari komputermu.
                </p>
              </div>
              <button
                type="button"
                onClick={onPreviewBacksound}
                className="btn-glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 focus-ring"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                {isPlaying ? 'Jeda Preview' : 'Uji Putar'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'ambient', title: 'Ambient Bawaan', desc: '4 suara alam sintesis lembut' },
                  { id: 'custom-url', title: 'URL Audio Eksternal', desc: 'Tautan langsung MP3 / WAV / OGG' },
                  { id: 'uploaded', title: 'Unggah File Audio', desc: 'Simpan audio langsung di server' },
                ] as { id: BacksoundSourceType; title: string; desc: string }[]
              ).map((opt) => {
                const selected = draft.backsound.sourceType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('button', 1);
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: {
                          ...prev.backsound,
                          sourceType: opt.id,
                          trackLabel:
                            opt.id === 'ambient'
                              ? AMBIENT_PRESETS[prev.backsound.ambientPreset].title
                              : prev.backsound.trackLabel,
                        },
                      }));
                    }}
                    className="text-left p-4 rounded-2xl border cursor-pointer focus-ring transition-all"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--glass-hairline)',
                      background: selected ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <p className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      {opt.title}
                    </p>
                    <p className="text-xs mt-1" style={{ color: 'var(--ink-secondary)' }}>
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {draft.backsound.sourceType === 'ambient' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(AMBIENT_PRESETS) as AmbientPresetId[]).map((presetId, idx) => {
                  const meta = AMBIENT_PRESETS[presetId];
                  const selected = draft.backsound.ambientPreset === presetId;
                  return (
                    <button
                      key={presetId}
                      type="button"
                      onClick={() => {
                        soundEngine.play('card', idx);
                        updateDraft((prev) => ({
                          ...prev,
                          backsound: {
                            ...prev.backsound,
                            ambientPreset: presetId,
                            trackLabel: meta.title,
                          },
                        }));
                      }}
                      className="text-left p-4 rounded-2xl border cursor-pointer focus-ring transition-all"
                      style={{
                        borderColor: selected ? 'var(--accent)' : 'var(--glass-hairline)',
                        background: selected ? 'var(--accent-soft)' : 'transparent',
                      }}
                    >
                      <p className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {meta.title}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                        {meta.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {draft.backsound.sourceType === 'custom-url' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="bs-custom-url" className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                    URL File Audio (HTTPS)
                  </label>
                  <input
                    id="bs-custom-url"
                    type="url"
                    value={draft.backsound.customUrl}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: { ...prev.backsound, customUrl: e.target.value },
                      }))
                    }
                    placeholder="https://example.com/ambient-track.mp3"
                    className="glass-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="bs-label-url" className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                    Nama Tampilan Backsound
                  </label>
                  <input
                    id="bs-label-url"
                    type="text"
                    value={draft.backsound.trackLabel}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: { ...prev.backsound, trackLabel: e.target.value },
                      }))
                    }
                    className="glass-input"
                  />
                </div>
              </div>
            )}

            {draft.backsound.sourceType === 'uploaded' && (
              <div className="space-y-4">
                <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-accent text-sm font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  {uploadingAudio ? 'Mengunggah...' : 'Pilih File Audio (MP3/WAV/OGG)'}
                  <input
                    type="file"
                    accept=".mp3,.wav,.ogg,.m4a,.webm,audio/*"
                    onChange={(e) => void handleUploadAudio(e)}
                    className="sr-only"
                  />
                </label>

                {audioLibrary.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Belum ada file audio yang diunggah.
                  </p>
                ) : (
                  <div className="divide-y border-t border-b" style={{ borderColor: 'var(--glass-hairline)' }}>
                    {audioLibrary.map((file) => {
                      const active = draft.backsound.uploadedFilename === file.filename;
                      return (
                        <div key={file.filename} className="py-3 flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate" style={{ color: 'var(--ink-primary)' }}>
                              {file.originalName}
                            </p>
                            <p className="text-xs font-mono-tabular" style={{ color: 'var(--ink-muted)' }}>
                              {formatBytes(file.sizeBytes)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.play('button', 0);
                                updateDraft((prev) => ({
                                  ...prev,
                                  backsound: {
                                    ...prev.backsound,
                                    sourceType: 'uploaded',
                                    uploadedFilename: file.filename,
                                    trackLabel: file.originalName.replace(/\.[^.]+$/, ''),
                                  },
                                }));
                              }}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                                active ? 'btn-accent' : 'btn-glass'
                              }`}
                            >
                              {active ? 'Dipilih' : 'Gunakan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAudio(file.filename)}
                              aria-label={`Hapus ${file.originalName}`}
                              className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="bs-track-label" className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                    Label Judul di Bilah Suara
                  </label>
                  <input
                    id="bs-track-label"
                    type="text"
                    value={draft.backsound.trackLabel}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: { ...prev.backsound, trackLabel: e.target.value },
                      }))
                    }
                    className="glass-input"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--ink-secondary)' }}>Volume Backsound</span>
                    <span className="font-mono-tabular font-semibold">{Math.round(draft.backsound.volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={draft.backsound.volume}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: { ...prev.backsound, volume: Number(e.target.value) },
                      }))
                    }
                    className="glass-slider w-full"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--ink-secondary)' }}>Volume Efek Suara Klik</span>
                    <span className="font-mono-tabular font-semibold">{Math.round(draft.backsound.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={draft.backsound.sfxVolume}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        backsound: { ...prev.backsound, sfxVolume: Number(e.target.value) },
                      }))
                    }
                    className="glass-slider w-full"
                  />
                </div>
                <div className="flex flex-col gap-2.5 text-sm">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.backsound.sfxEnabled}
                      onChange={(e) => {
                        soundEngine.play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        updateDraft((prev) => ({
                          ...prev,
                          backsound: { ...prev.backsound, sfxEnabled: e.target.checked },
                        }));
                      }}
                    />
                    <span>Aktifkan efek suara klik variatif</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.backsound.loop}
                      onChange={(e) => {
                        soundEngine.play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        updateDraft((prev) => ({
                          ...prev,
                          backsound: { ...prev.backsound, loop: e.target.checked },
                        }));
                      }}
                    />
                    <span>Ulangi backsound otomatis (loop)</span>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.backsound.autoStartOnInteract}
                      onChange={(e) => {
                        soundEngine.play(e.target.checked ? 'toggleOn' : 'toggleOff');
                        updateDraft((prev) => ({
                          ...prev,
                          backsound: {
                            ...prev.backsound,
                            autoStartOnInteract: e.target.checked,
                          },
                        }));
                      }}
                    />
                    <span>Putar otomatis saat interaksi pertama pengunjung</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'music' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Kelola Playlist Spotify
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Tambah playlist baru atau sunting langsung judul, suasana, dan tautan playlist yang sudah ada.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b" style={{ borderColor: 'var(--glass-hairline)' }}>
              <input
                type="text"
                value={newPlTitle}
                onChange={(e) => setNewPlTitle(e.target.value)}
                placeholder="Judul playlist baru (mis. Hujan di Puncak)"
                className="glass-input"
              />
              <input
                type="text"
                value={newPlMood}
                onChange={(e) => setNewPlMood(e.target.value)}
                placeholder="Suasana / Mood (mis. Santai & Hangat)"
                className="glass-input"
              />
              <div className="md:col-span-2 space-y-1">
                <input
                  type="text"
                  value={newPlUrl}
                  onChange={(e) => setNewPlUrl(e.target.value)}
                  placeholder="https://open.spotify.com/playlist/..."
                  className="glass-input"
                />
                {parsedNewPl && (
                  <p className="text-xs" style={{ color: parsedNewPl.valid ? 'var(--accent)' : '#fca5a5' }}>
                    {parsedNewPl.valid
                      ? `Terdeteksi: ${parsedNewPl.type} (${parsedNewPl.id})`
                      : parsedNewPl.error}
                  </p>
                )}
              </div>
              <input
                type="text"
                value={newPlSubtitle}
                onChange={(e) => setNewPlSubtitle(e.target.value)}
                placeholder="Catatan singkat tentang playlist ini"
                className="glass-input md:col-span-2"
              />
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={handleAddPlaylist}
                  className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Tambah Playlist
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {draft.playlists.map((pl) => (
                <div
                  key={pl.id}
                  className="p-4 rounded-2xl border space-y-3"
                  style={{ borderColor: 'var(--glass-hairline)' }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={pl.title}
                      aria-label={`Judul playlist ${pl.title}`}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          playlists: prev.playlists.map((item) =>
                            item.id === pl.id ? { ...item, title: e.target.value } : item,
                          ),
                        }))
                      }
                      className="glass-input"
                    />
                    <input
                      type="text"
                      value={pl.mood}
                      aria-label={`Mood playlist ${pl.title}`}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          playlists: prev.playlists.map((item) =>
                            item.id === pl.id ? { ...item, mood: e.target.value } : item,
                          ),
                        }))
                      }
                      className="glass-input"
                    />
                    <input
                      type="text"
                      value={pl.spotifyUrl}
                      aria-label={`URL Spotify ${pl.title}`}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          playlists: prev.playlists.map((item) =>
                            item.id === pl.id ? { ...item, spotifyUrl: e.target.value } : item,
                          ),
                        }))
                      }
                      className="glass-input md:col-span-2"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.play('button', 1);
                        updateDraft((prev) => ({
                          ...prev,
                          playlists: prev.playlists.map((item) => ({
                            ...item,
                            featured: item.id === pl.id,
                          })),
                        }));
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                        pl.featured ? 'btn-accent' : 'btn-glass'
                      }`}
                    >
                      {pl.featured ? 'Playlist Utama' : 'Jadikan Utama'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.play('toggleOff');
                        updateDraft((prev) => ({
                          ...prev,
                          playlists: prev.playlists.filter((item) => item.id !== pl.id),
                        }));
                      }}
                      aria-label={`Hapus playlist ${pl.title}`}
                      className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Profil, Kutipan & Galeri Foto
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Ubah identitas di halaman Home, cerita About, hingga tambah atau hapus foto galeri.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Nama Brand (Header)
                </label>
                <input
                  className="glass-input"
                  value={draft.profile.brandName}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, brandName: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Nama Lengkap
                </label>
                <input
                  className="glass-input"
                  value={draft.profile.fullName}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, fullName: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Label Atas Hero
                </label>
                <input
                  className="glass-input"
                  value={draft.profile.kicker}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, kicker: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Email Kontak
                </label>
                <input
                  type="email"
                  className="glass-input"
                  value={draft.profile.email}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, email: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Headline Utama Home
                </label>
                <input
                  className="glass-input"
                  value={draft.profile.headline}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, headline: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Kutipan Singkat (Quote di bawah tombol)
                </label>
                <input
                  className="glass-input"
                  value={draft.profile.statusQuote}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, statusQuote: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Deskripsi Singkat Home
                </label>
                <textarea
                  rows={2}
                  className="glass-input"
                  value={draft.profile.lead}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, lead: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Foto Potret Utama (URL atau unggah)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    className="glass-input flex-1"
                    value={draft.profile.portraitUrl}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, portraitUrl: e.target.value },
                      }))
                    }
                  />
                  <label className="btn-glass inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    {uploadingImage === 'portrait' ? 'Mengunggah...' : 'Unggah Potret'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          void uploadImageFile(file, 'portrait', (url) => {
                            updateDraft((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, portraitUrl: url },
                            }));
                          });
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium block" style={{ color: 'var(--ink-secondary)' }}>
                  Paragraf About (pisahkan dengan baris kosong)
                </label>
                <textarea
                  rows={5}
                  className="glass-input"
                  value={draft.profile.aboutParagraphs.join('\n\n')}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        aboutParagraphs: e.target.value
                          .split(/\n{2,}/)
                          .map((p) => p.trim())
                          .filter(Boolean),
                      },
                    }))
                  }
                />
              </div>
            </div>

            {/* Gallery Management */}
            <div className="pt-6 border-t space-y-4" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h3 className="font-display text-xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Kelola Galeri Foto
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  className="glass-input"
                  value={newGalTitle}
                  onChange={(e) => setNewGalTitle(e.target.value)}
                  placeholder="Judul foto"
                />
                <input
                  className="glass-input"
                  value={newGalCaption}
                  onChange={(e) => setNewGalCaption(e.target.value)}
                  placeholder="Keterangan singkat"
                />
                <div className="md:col-span-2 flex flex-col sm:flex-row gap-2.5">
                  <input
                    className="glass-input flex-1"
                    value={newGalUrl}
                    onChange={(e) => setNewGalUrl(e.target.value)}
                    placeholder="URL foto HTTPS atau klik Unggah"
                  />
                  <label className="btn-glass inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    {uploadingImage === 'gallery' ? 'Mengunggah...' : 'Unggah'}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) {
                          void uploadImageFile(file, 'gallery', (url) => setNewGalUrl(url));
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAddGalleryItem}
                    className="btn-accent px-5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    + Tambah Foto
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {draft.profile.gallery.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-2xl overflow-hidden border"
                    style={{ borderColor: 'var(--glass-hairline)' }}
                  >
                    <div className="aspect-[4/3] relative">
                      <ResilientImage src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.play('toggleOff');
                          updateDraft((prev) => ({
                            ...prev,
                            profile: {
                              ...prev.profile,
                              gallery: prev.profile.gallery.filter((item) => item.id !== g.id),
                            },
                          }));
                        }}
                        aria-label={`Hapus foto ${g.title}`}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer"
                        style={{ background: 'rgba(10,16,13,0.7)', color: '#fff' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs font-medium px-3 py-2 truncate" style={{ color: 'var(--ink-primary)' }}>
                      {g.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Catatan & Jurnal Singkat
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Tulis pemikiran, update playlist, atau cerita hari ini yang tampil di halaman Home.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pb-6 border-b" style={{ borderColor: 'var(--glass-hairline)' }}>
              <input
                className="glass-input"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Judul catatan"
              />
              <input
                className="glass-input"
                value={newNoteMood}
                onChange={(e) => setNewNoteMood(e.target.value)}
                placeholder="Kategori (Refleksi / Musik / Karya)"
              />
              <input
                className="glass-input"
                value={newNoteDate}
                onChange={(e) => setNewNoteDate(e.target.value)}
                placeholder="Tanggal"
              />
              <textarea
                rows={3}
                className="glass-input md:col-span-3"
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
                placeholder="Isi catatan singkat..."
              />
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Terbitkan Catatan
                </button>
              </div>
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--glass-hairline)' }}>
              {draft.profile.notes.map((n) => (
                <div key={n.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs" style={{ color: 'var(--accent)' }}>
                      {n.mood} · {n.date}
                    </p>
                    <p className="font-display text-lg font-medium" style={{ color: 'var(--ink-primary)' }}>
                      {n.title}
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {n.content}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('toggleOff');
                      updateDraft((prev) => ({
                        ...prev,
                        profile: {
                          ...prev.profile,
                          notes: prev.profile.notes.filter((item) => item.id !== n.id),
                        },
                      }));
                    }}
                    aria-label={`Hapus catatan ${n.title}`}
                    className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'social' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Kanal Social Media
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Tambah, urutkan, atau hapus tautan media sosial yang tampil di halaman Social.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-6 border-b" style={{ borderColor: 'var(--glass-hairline)' }}>
              <select
                className="glass-input"
                value={newSocPlatform}
                onChange={(e) => setNewSocPlatform(e.target.value as SocialPlatform)}
              >
                {SOCIAL_PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                className="glass-input"
                value={newSocLabel}
                onChange={(e) => setNewSocLabel(e.target.value)}
                placeholder="Label Kartu"
              />
              <input
                className="glass-input"
                value={newSocHandle}
                onChange={(e) => setNewSocHandle(e.target.value)}
                placeholder="@username"
              />
              <input
                className="glass-input"
                value={newSocUrl}
                onChange={(e) => setNewSocUrl(e.target.value)}
                placeholder="https://instagram.com/..."
              />
              <input
                className="glass-input md:col-span-2"
                value={newSocDesc}
                onChange={(e) => setNewSocDesc(e.target.value)}
                placeholder="Deskripsi singkat kanal"
              />
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={handleAddSocial}
                  className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Tambah Kanal
                </button>
              </div>
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--glass-hairline)' }}>
              {draft.socialLinks.map((soc, idx) => (
                <div key={soc.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                      {soc.label}{' '}
                      <span className="font-mono-tabular font-normal text-xs" style={{ color: 'var(--accent)' }}>
                        {soc.handle}
                      </span>
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                      {soc.url}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Naikkan urutan ${soc.label}`}
                      onClick={() => {
                        soundEngine.play('button', 0);
                        updateDraft((prev) => {
                          const list = [...prev.socialLinks];
                          if (idx > 0) [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                          return { ...prev, socialLinks: list };
                        });
                      }}
                      className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.socialLinks.length - 1}
                      aria-label={`Turunkan urutan ${soc.label}`}
                      onClick={() => {
                        soundEngine.play('button', 1);
                        updateDraft((prev) => {
                          const list = [...prev.socialLinks];
                          if (idx < list.length - 1) [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                          return { ...prev, socialLinks: list };
                        });
                      }}
                      className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus ${soc.label}`}
                      onClick={() => {
                        soundEngine.play('toggleOff');
                        updateDraft((prev) => ({
                          ...prev,
                          socialLinks: prev.socialLinks.filter((item) => item.id !== soc.id),
                        }));
                      }}
                      className="w-8 h-8 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'theme' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Palet Kaca & Tampilan Bagian
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Pilih karakter warna kaca alam, tingkat keburaman frost, serta tampil/sembunyikan bagian opsional.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(Object.keys(ATMOSPHERE_META) as AtmosphereId[]).map((atmId, idx) => {
                const meta = ATMOSPHERE_META[atmId];
                const selected = draft.theme.atmosphere === atmId;
                return (
                  <button
                    key={atmId}
                    type="button"
                    onClick={() => {
                      soundEngine.play('card', idx);
                      updateDraft((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, atmosphere: atmId },
                      }));
                    }}
                    className="text-left p-4 rounded-2xl border flex items-center gap-4 cursor-pointer focus-ring transition-all"
                    style={{
                      borderColor: selected ? 'var(--accent)' : 'var(--glass-hairline)',
                      background: selected ? 'var(--accent-soft)' : 'transparent',
                    }}
                  >
                    <span
                      className="w-12 h-12 rounded-xl shrink-0 border"
                      style={{ background: meta.swatch, borderColor: 'var(--glass-border)' }}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {meta.name}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                        {meta.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--glass-hairline)' }}>
              <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Tingkat Keburaman Kaca (Frost)
              </p>
              <div className="flex flex-wrap gap-2">
                {(['subtle', 'balanced', 'deep'] as GlassFrost[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      soundEngine.play('button', 1);
                      updateDraft((prev) => ({ ...prev, theme: { ...prev.theme, frost: lvl } }));
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                      draft.theme.frost === lvl ? 'btn-accent' : 'btn-glass'
                    }`}
                  >
                    {lvl === 'subtle' ? 'Halus' : lvl === 'balanced' ? 'Seimbang' : 'Dalam'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t text-sm" style={{ borderColor: 'var(--glass-hairline)' }}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.theme.pointerRefraction}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, pointerRefraction: e.target.checked },
                    }))
                  }
                />
                <span>Refraksi cahaya mengikuti gerak kursor</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.theme.reduceMotion}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, reduceMotion: e.target.checked },
                    }))
                  }
                />
                <span>Mode tenang (kurangi animasi)</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visibility.showGreetingClock}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      visibility: { ...prev.visibility, showGreetingClock: e.target.checked },
                    }))
                  }
                />
                <span>Tampilkan sapaan & jam lokal di Home</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visibility.showStatusQuote}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      visibility: { ...prev.visibility, showStatusQuote: e.target.checked },
                    }))
                  }
                />
                <span>Tampilkan kutipan singkat di Hero</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visibility.showJournalNotes}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      visibility: { ...prev.visibility, showJournalNotes: e.target.checked },
                    }))
                  }
                />
                <span>Tampilkan bagian Catatan di Home</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visibility.showGallery}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      visibility: { ...prev.visibility, showGallery: e.target.checked },
                    }))
                  }
                />
                <span>Tampilkan galeri foto di About</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.visibility.showChapters}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      visibility: { ...prev.visibility, showChapters: e.target.checked },
                    }))
                  }
                />
                <span>Tampilkan bagian cerita di About</span>
              </label>
            </div>
          </div>
        )}

        {activeTab === 'export' && (
          <div className="space-y-8">
            <div className="border-b pb-5" style={{ borderColor: 'var(--glass-hairline)' }}>
              <h2 className="font-display text-2xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                Ekspor File ZIP & Keamanan Admin
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
                Unduh seluruh kode sumber website beserta foto latar unggahan dan konfigurasi dalam satu arsip ZIP siap jalan (tanpa menyertakan data kata sandi admin).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => void handleExportZip()}
                disabled={downloadingZip}
                className="btn-accent inline-flex items-center gap-2.5 px-6 py-3 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {downloadingZip ? 'Menyiapkan ZIP...' : 'Unduh Semua Kode (.ZIP)'}
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('button', 2);
                    setConfirmReset(true);
                  }}
                  className="btn-glass inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-medium cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Reset ke Bawaan
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleResetConfig()}
                    className="px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                    style={{ background: '#b91c1c', color: '#fff' }}
                  >
                    Ya, Reset Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="btn-glass px-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>

            <div className="pt-6 border-t space-y-4 max-w-md" style={{ borderColor: 'var(--glass-hairline)' }}>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h3 className="font-display text-xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                  Ganti Kata Sandi Admin
                </h3>
              </div>

              {authStatus.hasEnvPasscode ? (
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Kata sandi dikelola melalui variabel lingkungan server ADMIN_PASSCODE.
                </p>
              ) : (
                <div className="space-y-3">
                  <input
                    type="password"
                    value={currentPwd}
                    onChange={(e) => setCurrentPwd(e.target.value)}
                    placeholder="Kata sandi saat ini"
                    className="glass-input"
                  />
                  <input
                    type="password"
                    value={nextPwd}
                    onChange={(e) => setNextPwd(e.target.value)}
                    placeholder="Kata sandi baru (minimal 8 karakter)"
                    className="glass-input"
                  />
                  {pwdMessage && (
                    <p className="text-xs" style={{ color: 'var(--accent)' }}>
                      {pwdMessage}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleChangePassword()}
                    className="btn-glass px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    Perbarui Kata Sandi
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </GlassSurface>
    </div>
  );
}
