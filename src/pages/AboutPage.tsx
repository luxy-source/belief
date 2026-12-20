import { useState } from 'react';
import { Expand } from 'lucide-react';
import type { GalleryItem, SiteConfig } from '../types/site';
import { GlassSurface } from '../components/GlassSurface';
import { ResilientImage } from '../components/ResilientImage';
import { LightboxModal } from '../components/LightboxModal';
import { soundEngine } from '../audio/soundEngine';

interface AboutPageProps {
  config: SiteConfig;
}

export function AboutPage({ config }: AboutPageProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem | null>(null);
  const refract = config.theme.pointerRefraction;

  return (
    <div className="space-y-12 sm:space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        <GlassSurface
          refract={refract}
          className="lg:col-span-7 rounded-[28px] p-7 sm:p-10 stagger-1"
        >
          <div className="space-y-5 h-full flex flex-col justify-center">
            <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
              About · {config.profile.fullName} · {config.profile.location}
            </p>
            <h1
              className="font-display font-medium leading-[1.1] tracking-tight text-balance"
              style={{
                fontSize: 'clamp(1.95rem, 3.4vw, 2.9rem)',
                color: 'var(--ink-primary)',
              }}
            >
              {config.profile.aboutHeading}
            </h1>
            <div className="space-y-4 pt-1">
              {config.profile.aboutParagraphs.map((paragraph, i) => (
                <p
                  key={i}
                  className="text-[15px] leading-[1.78] max-w-[62ch]"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </GlassSurface>

        <GlassSurface
          strong
          refract={refract}
          className="lg:col-span-5 rounded-[28px] p-3 stagger-2"
        >
          <div className="flex flex-col h-full">
            <div className="relative flex-1 min-h-[300px] rounded-[20px] overflow-hidden">
              <ResilientImage
                src={config.profile.gallery[0]?.imageUrl || config.profile.portraitUrl}
                alt="Suasana pagi di beranda alam"
                fallbackTitle={config.profile.fullName}
                className="w-full h-full object-cover"
              />
            </div>
            <p
              className="text-xs px-3 pt-3 pb-1.5 shrink-0"
              style={{ color: 'var(--ink-muted)' }}
            >
              {config.profile.gallery[0]?.caption || config.profile.portraitCaption}
            </p>
          </div>
        </GlassSurface>
      </section>

      {config.visibility.showChapters && config.profile.chapters.length > 0 && (
        <GlassSurface refract={refract} className="rounded-[28px] p-7 sm:p-10 stagger-3">
          <div className="space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2
                className="font-display text-2xl sm:text-3xl font-medium"
                style={{ color: 'var(--ink-primary)' }}
              >
                Hal yang sedang dinikmati
              </h2>
              <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                {config.profile.chapters.length} bagian
              </span>
            </div>

            <div className="border-t divide-y" style={{ borderColor: 'var(--glass-hairline)' }}>
              {config.profile.chapters.map((chapter, idx) => (
                <article
                  key={chapter.id}
                  onClick={() => soundEngine.play('card', idx)}
                  className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline cursor-default"
                  style={{ borderColor: 'var(--glass-hairline)' }}
                >
                  <span
                    className="font-mono-tabular text-sm md:col-span-1"
                    style={{ color: 'var(--accent)' }}
                  >
                    {chapter.index}
                  </span>
                  <h3
                    className="font-display text-xl sm:text-2xl font-medium md:col-span-4"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {chapter.title}
                  </h3>
                  <p
                    className="text-sm sm:text-[15px] leading-relaxed md:col-span-7 max-w-[60ch]"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {chapter.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </GlassSurface>
      )}

      {config.visibility.showGallery && config.profile.gallery.length > 0 && (
        <section className="space-y-6">
          <div className="flex items-baseline justify-between gap-4 hero-floating-text">
            <h2
              className="font-display text-2xl sm:text-3xl font-medium"
              style={{ color: 'var(--ink-primary)' }}
            >
              Galeri alam & momen
            </h2>
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              Klik foto untuk memperbesar
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {config.profile.gallery.map((photo, idx) => (
              <GlassSurface
                key={photo.id}
                refract={refract}
                rippleOnClick
                className="rounded-[24px] p-3 group"
              >
                <div className="flex flex-col h-full">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.play('card', idx + 1);
                      setSelectedPhoto(photo);
                    }}
                    aria-label={`Perbesar foto ${photo.title}`}
                    className="relative w-full aspect-[4/3] rounded-[16px] overflow-hidden cursor-pointer focus-ring"
                  >
                    <ResilientImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      fallbackTitle={photo.title}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <span
                      className="absolute top-3 right-3 w-8 h-8 rounded-full inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{
                        background: 'rgba(12, 18, 16, 0.65)',
                        color: '#fff',
                        backdropFilter: 'blur(8px)',
                      }}
                      aria-hidden="true"
                    >
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <div className="px-2 pt-3 pb-1 flex flex-col gap-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        className="text-sm font-semibold truncate"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {photo.title}
                      </h3>
                      <span
                        className="text-xs font-mono-tabular shrink-0"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {photo.year}
                      </span>
                    </div>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {photo.caption}
                    </p>
                  </div>
                </div>
              </GlassSurface>
            ))}
          </div>
        </section>
      )}

      <LightboxModal item={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
    </div>
  );
}
