import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { GalleryItem } from '../types/site';
import { soundEngine } from '../audio/soundEngine';

interface LightboxModalProps {
  item: GalleryItem | null;
  onClose: () => void;
}

export function LightboxModal({ item, onClose }: LightboxModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.play('toggleOff');
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      style={{
        background: 'rgba(10, 14, 20, 0.72)',
        backdropFilter: 'blur(14px)',
      }}
      onClick={() => {
        soundEngine.play('toggleOff');
        onClose();
      }}
    >
      <div
        className="relative w-full max-w-[860px] liquid-glass-strong rounded-3xl p-4 sm:p-5 page-optical-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-3 px-1">
          <div>
            <h3
              className="font-display text-xl sm:text-2xl font-medium"
              style={{ color: 'var(--ink-primary)' }}
            >
              {item.title}
            </h3>
            <p className="text-sm mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
              {item.caption} · {item.year}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('toggleOff');
              onClose();
            }}
            aria-label="Tutup tampilan foto"
            className="w-10 h-10 rounded-full btn-glass inline-flex items-center justify-center shrink-0 cursor-pointer focus-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl aspect-[4/3] bg-black/10">
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
