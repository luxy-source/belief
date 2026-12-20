import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Pause, Play, Volume2 } from 'lucide-react';
import type { AmbientPresetId, SiteConfig } from '../types/site';
import { AMBIENT_PRESETS } from '../data/defaultConfig';
import { parseSpotifyUrl } from '../utils/spotify';
import { GlassSurface } from '../components/GlassSurface';
import { soundEngine } from '../audio/soundEngine';

interface MusicPageProps {
  config: SiteConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSelectAmbientPreset: (preset: AmbientPresetId) => void;
}

export function MusicPage({
  config,
  isPlaying,
  onTogglePlay,
  onSelectAmbientPreset,
}: MusicPageProps) {
  const [activeId, setActiveId] = useState<string>(() => {
    const featured = config.playlists.find((p) => p.featured);
    return featured?.id || config.playlists[0]?.id || '';
  });

  // Bug fix: resync activeId whenever playlists are updated/deleted from Admin
  useEffect(() => {
    const exists = config.playlists.some((p) => p.id === activeId);
    if (!exists) {
      const next = config.playlists.find((p) => p.featured) || config.playlists[0];
      setActiveId(next?.id || '');
    }
  }, [config.playlists, activeId]);

  const activePlaylist = useMemo(() => {
    return config.playlists.find((p) => p.id === activeId) || config.playlists[0] || null;
  }, [config.playlists, activeId]);

  const parsedSpotify = useMemo(() => {
    if (!activePlaylist) return null;
    return parseSpotifyUrl(activePlaylist.spotifyUrl);
  }, [activePlaylist]);

  const refract = config.theme.pointerRefraction;

  return (
    <div className="space-y-7 sm:space-y-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5 hero-floating-text stagger-1">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            Music · Playlist Spotify
          </p>
          <h1
            className="font-display font-medium leading-[1.08] tracking-tight text-balance"
            style={{
              fontSize: 'clamp(1.95rem, 3.2vw, 2.85rem)',
              color: 'var(--ink-primary)',
            }}
          >
            Putar playlist langsung dari beranda ini.
          </h1>
          <p
            className="text-sm sm:text-[15px] leading-relaxed"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Koleksi daftar putar Spotify pilihan yang menyatu dengan suasana alam. Tambahkan atau ganti playlist kapan saja di Admin Studio.
          </p>
        </div>

        {parsedSpotify?.valid && (
          <a
            href={parsedSpotify.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => soundEngine.play('button', 0)}
            className="btn-glass inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 self-start md:self-auto focus-ring"
          >
            Buka di Spotify
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        )}
      </section>

      {config.playlists.length === 0 ? (
        <GlassSurface refract={refract} className="rounded-[28px] p-10 text-center">
          <p className="font-display text-2xl" style={{ color: 'var(--ink-primary)' }}>
            Belum ada playlist Spotify.
          </p>
          <p className="text-sm mt-2" style={{ color: 'var(--ink-secondary)' }}>
            Masuk ke Admin Studio lalu tambahkan tautan playlist Spotify milikmu.
          </p>
        </GlassSurface>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start stagger-2">
          <GlassSurface
            strong
            refract={refract}
            className="lg:col-span-7 rounded-[28px] p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4">
              {activePlaylist && (
                <div className="px-0.5 flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2
                      className="font-display text-2xl font-medium"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {activePlaylist.title}
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                      {activePlaylist.mood} · {activePlaylist.durationNote}
                    </p>
                  </div>
                </div>
              )}

              {parsedSpotify?.valid ? (
                <div className="rounded-[18px] overflow-hidden bg-black/30 h-[352px] shrink-0">
                  <iframe
                    key={parsedSpotify.embedUrl}
                    title={`Spotify player — ${activePlaylist?.title || 'Playlist'}`}
                    src={parsedSpotify.embedUrl}
                    width="100%"
                    height="352"
                    style={{ border: 0 }}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div
                  className="rounded-[18px] h-[352px] flex items-center justify-center p-6 text-center text-sm"
                  style={{
                    background: 'var(--accent-soft)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  Tautan Spotify tidak valid. Perbarui di panel Admin.
                </div>
              )}

              {activePlaylist?.subtitle && (
                <p
                  className="text-sm leading-relaxed px-0.5"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {activePlaylist.subtitle}
                </p>
              )}
            </div>
          </GlassSurface>

          <div className="lg:col-span-5 flex flex-col gap-3.5">
            <p
              className="text-xs font-medium px-1 hero-floating-text"
              style={{ color: 'var(--ink-muted)' }}
            >
              Daftar Putar ({config.playlists.length})
            </p>
            <div className="flex flex-col gap-3">
              {config.playlists.map((pl, idx) => {
                const isSelected = activePlaylist?.id === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('card', idx);
                      setActiveId(pl.id);
                    }}
                    aria-pressed={isSelected}
                    className={`w-full text-left rounded-[22px] p-5 transition-all cursor-pointer focus-ring ${
                      isSelected ? 'liquid-glass-strong' : 'liquid-glass'
                    }`}
                    style={{
                      borderColor: isSelected ? 'var(--accent)' : 'var(--glass-border)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div
                          className="flex items-center gap-2 text-xs"
                          style={{ color: isSelected ? 'var(--accent)' : 'var(--ink-muted)' }}
                        >
                          <span className="font-mono-tabular">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{pl.mood}</span>
                        </div>
                        <h3
                          className="font-display text-xl font-medium mt-1 truncate"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          {pl.title}
                        </h3>
                        <p
                          className="text-xs leading-relaxed mt-1.5 line-clamp-2"
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {pl.subtitle}
                        </p>
                      </div>
                      <span
                        className="text-[11px] font-semibold whitespace-nowrap shrink-0 mt-1"
                        style={{ color: isSelected ? 'var(--accent)' : 'var(--ink-muted)' }}
                      >
                        {isSelected ? 'Aktif' : 'Putar'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Ambient Soundscape Switcher */}
      <section className="space-y-5 pt-2 stagger-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 hero-floating-text">
          <div>
            <h2
              className="font-display text-2xl sm:text-3xl font-medium"
              style={{ color: 'var(--ink-primary)' }}
            >
              Backsound suasana alam
            </h2>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
              Suara latar ambient lembut saat menjelajah web. Jeda jika sedang memutar Spotify agar audio tidak bertumpuk.
            </p>
          </div>
          <button
            type="button"
            onClick={onTogglePlay}
            className="btn-glass inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-ring self-start sm:self-auto"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Jeda Backsound' : 'Putar Backsound'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.keys(AMBIENT_PRESETS) as AmbientPresetId[]).map((presetId, idx) => {
            const meta = AMBIENT_PRESETS[presetId];
            const active =
              config.backsound.sourceType === 'ambient' &&
              config.backsound.ambientPreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                onClick={() => {
                  soundEngine.play('card', idx + 2);
                  onSelectAmbientPreset(presetId);
                }}
                aria-pressed={active}
                className={`text-left rounded-[22px] p-5 cursor-pointer focus-ring transition-all ${
                  active ? 'liquid-glass-strong' : 'liquid-glass'
                }`}
                style={{
                  borderColor: active ? 'var(--accent)' : 'var(--glass-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs"
                    style={{ color: active ? 'var(--accent)' : 'var(--ink-muted)' }}
                  >
                    {meta.mood}
                  </span>
                  {active && (
                    <Volume2
                      className="w-3.5 h-3.5"
                      style={{ color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3
                  className="font-display text-lg font-medium mt-1.5"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {meta.title}
                </h3>
                <p
                  className="text-xs leading-relaxed mt-1"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {meta.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
