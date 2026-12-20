import { useCallback, useRef, useState, type ReactNode } from 'react';
import { soundEngine, type SoundKind } from '../audio/soundEngine';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

interface GlassSurfaceProps {
  children: ReactNode;
  className?: string;
  strong?: boolean;
  refract?: boolean;
  rippleOnClick?: boolean;
  soundKind?: SoundKind;
  soundIndex?: number;
  testId?: string;
}

/**
 * Tactile liquid glass container supporting GPU-composited pointer light refraction
 * and optional water-ring click ripple paired with Web Audio SFX.
 */
export function GlassSurface({
  children,
  className = '',
  strong = false,
  refract = true,
  rippleOnClick = false,
  soundKind,
  soundIndex = 0,
  testId,
}: GlassSurfaceProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const nextId = useRef(1);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!refract || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      ref.current.style.setProperty('--mx', `${x.toFixed(1)}%`);
      ref.current.style.setProperty('--my', `${y.toFixed(1)}%`);
    },
    [refract],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (soundKind) {
        soundEngine.play(soundKind, soundIndex);
      }
      if (!rippleOnClick || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = nextId.current++;
      setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 650);
    },
    [rippleOnClick, soundKind, soundIndex],
  );

  return (
    <div
      ref={ref}
      data-testid={testId}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      className={`${strong ? 'liquid-glass-strong' : 'liquid-glass'} ${
        refract ? 'liquid-glass-refract' : ''
      } flex flex-col ${className}`}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          className="ripple-ring"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
          aria-hidden="true"
        />
      ))}
      <div className="relative z-10 flex flex-col flex-1 h-full w-full min-h-0">
        {children}
      </div>
    </div>
  );
}
