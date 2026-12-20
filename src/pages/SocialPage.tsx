import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import type { SiteConfig } from '../types/site';
import { isSafeHref } from '../utils/validators';
import { GlassSurface } from '../components/GlassSurface';
import { SocialPlatformIcon } from '../components/LiquidIcons';
import { soundEngine } from '../audio/soundEngine';

interface SocialPageProps {
  config: SiteConfig;
  onNotify: (message: string) => void;
}

export function SocialPage({ config, onNotify }: SocialPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const refract = config.theme.pointerRefraction;

  const handleCopy = async (id: string, textToCopy: string, label: string) => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(id);
      soundEngine.play('copy');
      onNotify(`${label} disalin ke papan klip.`);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      soundEngine.play('error');
      onNotify('Tidak dapat menyalin otomatis dari browser ini.');
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      <section className="space-y-3 max-w-2xl hero-floating-text stagger-1">
        <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
          Social Media · Terhubung
        </p>
        <h1
          className="font-display font-medium leading-[1.08] tracking-tight text-balance"
          style={{
            fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)',
            color: 'var(--ink-primary)',
          }}
        >
          Temukan saya di sudut ruang lain.
        </h1>
        <p
          className="text-[15px] leading-relaxed"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Tempat berbagi potret alam, daftar putar terbaru, eksperimen digital, atau sekadar ruang untuk menyapa.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-2">
        {config.socialLinks.map((social, idx) => {
          const safe = isSafeHref(social.url);
          const isMail = social.url.toLowerCase().startsWith('mailto:');
          const isCopied = copiedId === social.id;

          return (
            <GlassSurface
              key={social.id}
              refract={refract}
              rippleOnClick
              className="rounded-[24px] p-6"
            >
              <div className="flex flex-col justify-between gap-6 h-full w-full">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl inline-flex items-center justify-center shrink-0 border"
                      style={{
                        background: 'var(--accent-soft)',
                        borderColor: 'var(--glass-border)',
                        color: 'var(--accent)',
                      }}
                    >
                      <SocialPlatformIcon platform={social.platform} className="w-5 h-5" />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(social.id, social.handle || social.url, social.label)
                      }
                      aria-label={`Salin ${social.label}`}
                      className="w-9 h-9 rounded-full btn-glass inline-flex items-center justify-center cursor-pointer focus-ring"
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <div>
                    <h2
                      className="font-display text-2xl font-medium"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {social.label}
                    </h2>
                    <p
                      className="text-xs font-mono-tabular mt-0.5 truncate"
                      style={{ color: 'var(--accent)' }}
                    >
                      {social.handle}
                    </p>
                    <p
                      className="text-sm leading-relaxed mt-2.5"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {social.description}
                    </p>
                  </div>
                </div>

                {safe ? (
                  <a
                    href={social.url}
                    target={isMail ? undefined : '_blank'}
                    rel={isMail ? undefined : 'noopener noreferrer'}
                    onClick={() => soundEngine.play('card', idx)}
                    className="w-full flex items-center justify-between pt-4 border-t text-sm font-semibold focus-ring rounded-sm group"
                    style={{
                      borderColor: 'var(--glass-hairline)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <span>{isMail ? 'Kirim Email' : `Kunjungi ${social.label}`}</span>
                    <ArrowUpRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      style={{ color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <span
                    className="w-full block text-xs pt-4 border-t"
                    style={{ borderColor: 'var(--glass-hairline)', color: 'var(--ink-muted)' }}
                  >
                    Tautan belum valid
                  </span>
                )}
              </div>
            </GlassSurface>
          );
        })}
      </section>

      {config.profile.email && (
        <GlassSurface strong refract={refract} className="rounded-[26px] p-6 sm:p-8 stagger-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 w-full">
            <div>
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Kontak Langsung
              </p>
              <p
                className="font-display text-2xl sm:text-3xl font-medium mt-1 break-all"
                style={{ color: 'var(--ink-primary)' }}
              >
                {config.profile.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopy('direct-email', config.profile.email, 'Email')}
                className="btn-glass px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-2 cursor-pointer focus-ring whitespace-nowrap"
              >
                <Copy className="w-4 h-4" aria-hidden="true" />
                Salin Email
              </button>
              <a
                href={`mailto:${config.profile.email}`}
                onClick={() => soundEngine.play('button', 0)}
                className="btn-accent px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 focus-ring whitespace-nowrap"
              >
                Kirim Pesan
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </GlassSurface>
      )}
    </div>
  );
}
