import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import type { PageRoute, SiteConfig } from '../types/site';
import { AMBIENT_PRESETS, ATMOSPHERE_META } from '../data/defaultConfig';
import { GlassSurface } from '../components/GlassSurface';
import { ResilientImage } from '../components/ResilientImage';
import { soundEngine } from '../audio/soundEngine';

interface HomePageProps {
  config: SiteConfig;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNavigate: (route: PageRoute, navIndex?: number) => void;
}

function getGreeting(): { text: string; time: string } {
  const now = new Date();
  const h = now.getHours();
  const text =
    h < 11
      ? 'Selamat pagi'
      : h < 15
        ? 'Selamat siang'
        : h < 18
          ? 'Selamat sore'
          : 'Selamat malam';
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return { text, time: `${hh}:${mm}` };
}

export function HomePage({
  config,
  isPlaying,
  onTogglePlay,
  onNavigate,
}: HomePageProps) {
  const [greeting, setGreeting] = useState(getGreeting);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    const id = window.setInterval(() => setGreeting(getGreeting()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const featuredPlaylist =
    config.playlists.find((p) => p.featured) || config.playlists[0];
  const atmosphere = ATMOSPHERE_META[config.theme.atmosphere];
  const backsoundTitle =
    config.backsound.trackLabel ||
    AMBIENT_PRESETS[config.backsound.ambientPreset].title;
  const refract = config.theme.pointerRefraction;

  const handlePortraitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!refract || config.theme.reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Open, airy editorial Hero letting the lush nature backdrop breathe right behind the type */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2 lg:pt-6">
        <div className="lg:col-span-7 space-y-6 hero-floating-text stagger-1">
          <div
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide"
            style={{ color: 'var(--accent)' }}
          >
            <span>{config.profile.kicker}</span>
            {config.visibility.showGreetingClock && (
              <>
                <span aria-hidden="true" className="opacity-60">·</span>
                <span style={{ color: 'var(--ink-secondary)' }}>
                  {greeting.text}
                </span>
                <span
                  className="font-mono-tabular"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {greeting.time}
                </span>
              </>
            )}
          </div>

          <h1
            className="font-display font-medium leading-[1.06] tracking-tight text-balance max-w-[16ch]"
            style={{
              fontSize: 'clamp(2.45rem, 4.9vw, 4.35rem)',
              color: 'var(--ink-primary)',
            }}
          >
            {config.profile.headline}
          </h1>

          <p
            className="text-[15px] sm:text-[17px] leading-[1.72] max-w-[52ch]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {config.profile.lead}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 sm:gap-5">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('nav', 2);
                onNavigate('music', 2);
              }}
              className="btn-accent inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-ring"
            >
              Putar Playlist
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('nav', 1);
                onNavigate('about', 1);
              }}
              className="btn-glass inline-flex items-center gap-2 px-5 py-3.5 rounded-full text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer focus-ring"
            >
              Kenali lebih dekat
            </button>
          </div>

          {config.visibility.showStatusQuote && config.profile.statusQuote && (
            <p
              className="font-display italic text-sm sm:text-[15px] pt-3 max-w-[46ch]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {config.profile.statusQuote}
            </p>
          )}
        </div>

        {/* Floating Nature Glass Portrait with gentle 3D tilt */}
        <div
          className="lg:col-span-5 flex justify-center lg:justify-end stagger-2"
          style={{ perspective: '900px' }}
          onPointerMove={handlePortraitMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        >
          <div
            className={`w-full max-w-[390px] ${config.theme.reduceMotion ? '' : 'portrait-float'}`}
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 280ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <GlassSurface strong refract={refract} className="rounded-[28px] p-2.5">
              <div className="relative aspect-[4/4.6] rounded-[20px] overflow-hidden">
                <ResilientImage
                  src={config.profile.portraitUrl}
                  alt={`Potret ${config.profile.fullName}`}
                  fallbackTitle={config.profile.fullName}
                  className="w-full h-full object-cover object-top"
                />
                <div
                  className="absolute inset-x-0 bottom-0 pt-20 pb-4 px-5"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(8, 14, 11, 0.78) 0%, rgba(8, 14, 11, 0.28) 58%, transparent 100%)',
                  }}
                >
                  <p className="font-display text-lg font-medium text-white leading-tight">
                    {config.profile.fullName}
                  </p>
                  <p className="text-xs text-white/80 mt-0.5">
                    {config.profile.portraitCaption}
                  </p>
                </div>
              </div>
            </GlassSurface>
          </div>
        </div>
      </section>

      {/* Sleek smoked-glass live strip: clear spacing above the bottom SoundDock */}
      <section className="stagger-3">
        <GlassSurface refract={refract} className="rounded-[26px] px-6 sm:px-8 py-5 sm:py-6">
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x"
            style={{ borderColor: 'var(--glass-hairline)' }}
          >
            <div className="md:pr-7 flex flex-col gap-1">
              <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Playlist Utama
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('nav', 2);
                  onNavigate('music', 2);
                }}
                className="flex items-center justify-between gap-3 text-left cursor-pointer group focus-ring rounded-sm"
              >
                <span
                  className="font-display text-xl font-medium group-hover:underline truncate"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {featuredPlaylist ? featuredPlaylist.title : 'Belum ada playlist'}
                </span>
                <ArrowUpRight
                  className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
              </button>
              <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {featuredPlaylist ? featuredPlaylist.mood : 'Tambahkan lewat Admin'}
              </span>
            </div>

            <div className="md:px-7 flex flex-col gap-1" style={{ borderColor: 'var(--glass-hairline)' }}>
              <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Atmosfer Alam
              </span>
              <p className="font-display text-xl font-medium" style={{ color: 'var(--ink-primary)' }}>
                {atmosphere.name}
              </p>
              <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                {atmosphere.subtitle}
              </span>
            </div>

            <div
              className="md:pl-7 flex items-center justify-between gap-4"
              style={{ borderColor: 'var(--glass-hairline)' }}
            >
              <div className="min-w-0">
                <span className="text-xs block" style={{ color: 'var(--ink-muted)' }}>
                  Backsound Web
                </span>
                <p
                  className="font-display text-xl font-medium truncate"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {backsoundTitle}
                </p>
                <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                  {isPlaying ? 'Mengalir lembut sekarang' : 'Tekan putar untuk suara alam'}
                </span>
              </div>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Jeda backsound' : 'Putar backsound'}
                className="w-11 h-11 rounded-full btn-accent inline-flex items-center justify-center shrink-0 cursor-pointer focus-ring"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 translate-x-[1px]" />
                )}
              </button>
            </div>
          </div>
        </GlassSurface>
      </section>

      {/* Editorial previews: Music & Social */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        <GlassSurface
          refract={refract}
          rippleOnClick
          soundKind="card"
          soundIndex={1}
          className="md:col-span-7 rounded-[26px] p-5 sm:p-7"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 h-full">
            <div className="w-full sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden shrink-0">
              <ResilientImage
                src="/src/assets/images/nature_coffee_canopy_1797790862612.jpg"
                alt="Kopi pagi dan headphone di balkon hutan"
                fallbackTitle="Kurasi Musik"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between gap-4 min-w-0">
              <div>
                <p className="text-xs" style={{ color: 'var(--accent)' }}>
                  Music · {config.playlists.length} Playlist Spotify
                </p>
                <h2
                  className="font-display text-2xl font-medium mt-1"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  Dengarkan langsung di sini.
                </h2>
                <p
                  className="text-sm leading-relaxed mt-2"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Playlist Spotify pilihan yang menyatu dengan suasana pagi berkabut, kerja tenang, atau malam hujan.
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.play('nav', 2);
                  onNavigate('music', 2);
                }}
                className="self-start text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:underline focus-ring rounded-sm"
                style={{ color: 'var(--accent)' }}
              >
                Buka halaman Music
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </GlassSurface>

        <GlassSurface
          refract={refract}
          rippleOnClick
          soundKind="card"
          soundIndex={2}
          className="md:col-span-5 rounded-[26px] p-5 sm:p-7"
        >
          <div className="flex flex-col justify-between gap-5 h-full">
            <div>
              <p className="text-xs" style={{ color: 'var(--accent)' }}>
                Social Media · {config.socialLinks.length} Kanal
              </p>
              <h2
                className="font-display text-2xl font-medium mt-1"
                style={{ color: 'var(--ink-primary)' }}
              >
                Sapa di ruang lain.
              </h2>
              <p
                className="text-sm leading-relaxed mt-2"
                style={{ color: 'var(--ink-secondary)' }}
              >
                Instagram, Spotify, GitHub, dan email langsung untuk berbagi cerita atau kolaborasi santai.
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.play('nav', 3);
                onNavigate('social', 3);
              }}
              className="self-start text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:underline focus-ring rounded-sm"
              style={{ color: 'var(--accent)' }}
            >
              Lihat semua kanal
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </GlassSurface>
      </section>

      {/* Optional Journal Notes section managed from Admin */}
      {config.visibility.showJournalNotes && config.profile.notes.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4 hero-floating-text">
            <h2
              className="font-display text-2xl sm:text-3xl font-medium"
              style={{ color: 'var(--ink-primary)' }}
            >
              Catatan singkat
            </h2>
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              {config.profile.notes.length} tulisan
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {config.profile.notes.slice(0, 6).map((note, idx) => (
              <GlassSurface
                key={note.id}
                refract={refract}
                rippleOnClick
                soundKind="card"
                soundIndex={idx + 1}
                className="rounded-[24px] p-6"
              >
                <div className="flex flex-col justify-between gap-4 h-full">
                  <div>
                    <div
                      className="flex items-center gap-2 text-xs"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <span style={{ color: 'var(--accent)' }}>{note.mood}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{note.date}</span>
                    </div>
                    <h3
                      className="font-display text-xl font-medium mt-2"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {note.title}
                    </h3>
                    <p
                      className="text-sm leading-relaxed mt-2"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {note.content}
                    </p>
                  </div>
                </div>
              </GlassSurface>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
