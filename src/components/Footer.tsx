import { Download } from 'lucide-react';
import type { PageRoute } from '../types/site';
import { soundEngine } from '../audio/soundEngine';

interface FooterProps {
  brandName: string;
  footerNote: string;
  onNavigate: (route: PageRoute, idx?: number) => void;
}

export function Footer({ brandName, footerNote, onNavigate }: FooterProps) {
  return (
    <footer className="px-4 sm:px-6 lg:px-8 pt-10 pb-24">
      <div
        className="mx-auto max-w-[1180px] border-t pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs"
        style={{
          borderColor: 'var(--glass-hairline)',
          color: 'var(--ink-muted)',
        }}
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
            © {new Date().getFullYear()} {brandName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{footerNote}</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          {([
            { id: 'home', label: 'Home' },
            { id: 'about', label: 'About' },
            { id: 'music', label: 'Music' },
            { id: 'social', label: 'Social' },
          ] as { id: PageRoute; label: string }[]).map((route, idx) => (
            <button
              key={route.id}
              type="button"
              onClick={() => {
                soundEngine.play('nav', idx);
                onNavigate(route.id, idx);
              }}
              className="cursor-pointer hover:underline focus-ring rounded-sm whitespace-nowrap shrink-0"
              style={{ color: 'var(--ink-secondary)' }}
            >
              {route.label}
            </button>
          ))}
          <a
            href="/api/download-template-zip"
            download="bilif-personal-liquid-glass-source.zip"
            onClick={() => soundEngine.play('success')}
            className="inline-flex items-center gap-1.5 font-medium cursor-pointer hover:underline focus-ring rounded-sm whitespace-nowrap shrink-0"
            style={{ color: 'var(--accent)' }}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Unduh ZIP
          </a>
        </div>
      </div>
    </footer>
  );
}
