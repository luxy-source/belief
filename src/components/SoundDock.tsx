import { useState } from 'react';
import { Image, Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { BacksoundConfig } from '../types/site';
import { AMBIENT_PRESETS } from '../data/defaultConfig';
import { soundEngine } from '../audio/soundEngine';

interface SoundDockProps {
  config: BacksoundConfig;
  isPlaying: boolean;
  audioError: string | null;
  sfxEnabled: boolean;
  onTogglePlay: () => void;
  onToggleSfx: () => void;
  onVolumeChange: (nextVolume: number) => void;
  onCycleBackdrop?: () => void;
}

const WAVE_BARS = [
  { h: 14, dur: '1.05s', delay: '0s' },
  { h: 20, dur: '0.88s', delay: '0.16s' },
  { h: 12, dur: '1.22s', delay: '0.3s' },
  { h: 18, dur: '0.96s', delay: '0.08s' },
  { h: 13, dur: '1.14s', delay: '0.24s' },
];

/**
 * Compact floating liquid glass backsound player + click SFX toggle.
 * Keeps mobile sticky height minimal (52px) so Header + Dock stays <= 15% of 844px.
 */
export function SoundDock({
  config,
  isPlaying,
  audioError,
  sfxEnabled,
  onTogglePlay,
  onToggleSfx,
  onVolumeChange,
  onCycleBackdrop,
}: SoundDockProps) {
  const [showVolume, setShowVolume] = useState(false);

  const trackTitle =
    config.trackLabel ||
    (config.sourceType === 'ambient'
      ? AMBIENT_PRESETS[config.ambientPreset].title
      : 'Backsound');

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 px-3 w-full max-w-[460px] pointer-events-none">
      {showVolume && (
        <div className="pointer-events-auto mb-2 ml-auto w-[250px] liquid-glass-strong rounded-2xl px-4 py-3.5 flex flex-col gap-3 page-optical-enter">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--ink-secondary)' }}>Volume Backsound</span>
              <span className="font-mono-tabular font-medium" style={{ color: 'var(--ink-primary)' }}>
                {Math.round(config.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={config.volume}
              aria-label="Atur volume backsound"
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              className="glass-slider w-full"
            />
          </div>
          {onCycleBackdrop && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('card', 2);
                onCycleBackdrop();
              }}
              className="w-full btn-glass py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-2 cursor-pointer focus-ring"
            >
              <Image className="w-3.5 h-3.5" aria-hidden="true" />
              Ganti Suasana Latar
            </button>
          )}
          {audioError && (
            <p className="text-[11px] leading-snug" style={{ color: 'var(--ink-muted)' }}>
              {audioError}
            </p>
          )}
        </div>
      )}

      <div
        className="pointer-events-auto h-[50px] rounded-full px-2.5 flex items-center gap-2.5 border"
        style={{
          background: 'var(--dock-bg)',
          borderColor: 'var(--glass-border)',
          backdropFilter: 'blur(26px) saturate(165%)',
          WebkitBackdropFilter: 'blur(26px) saturate(165%)',
          boxShadow: 'var(--glass-shadow), inset 0 1px 0 var(--glass-specular)',
        }}
      >
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? `Jeda backsound ${trackTitle}` : `Putar backsound ${trackTitle}`}
          className="w-9 h-9 rounded-full btn-accent inline-flex items-center justify-center shrink-0 cursor-pointer focus-ring"
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-[1px]" />}
        </button>

        {/* Reactive acoustic ribbon */}
        <div className="flex items-center gap-[3px] h-5 shrink-0" aria-hidden="true">
          {WAVE_BARS.map((bar, idx) => (
            <span
              key={idx}
              className={`w-[2.5px] rounded-full ${isPlaying ? 'wave-bar-active' : ''}`}
              style={{
                height: `${bar.h}px`,
                background: isPlaying ? 'var(--accent)' : 'var(--ink-muted)',
                opacity: isPlaying ? 0.9 : 0.4,
                transform: isPlaying ? undefined : 'scaleY(0.28)',
                ['--wave-dur' as string]: bar.dur,
                ['--wave-delay' as string]: bar.delay,
              }}
            />
          ))}
        </div>

        <div className="min-w-0 flex-1 pr-1">
          <p
            className="text-xs font-semibold truncate leading-tight"
            style={{ color: 'var(--ink-primary)' }}
          >
            {trackTitle}
          </p>
          <p
            className="text-[11px] truncate leading-tight"
            style={{ color: 'var(--ink-muted)' }}
          >
            {isPlaying ? 'Sedang diputar' : 'Backsound siap'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.play('button', 2);
            setShowVolume((v) => !v);
          }}
          aria-expanded={showVolume}
          aria-label="Atur volume backsound"
          className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer focus-ring transition-colors"
          style={{
            color: showVolume ? 'var(--accent)' : 'var(--ink-secondary)',
            background: showVolume ? 'var(--accent-soft)' : 'transparent',
          }}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleSfx}
          aria-label={sfxEnabled ? 'Matikan efek suara klik' : 'Aktifkan efek suara klik'}
          aria-pressed={sfxEnabled}
          className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer focus-ring transition-colors"
          style={{
            color: sfxEnabled ? 'var(--accent)' : 'var(--ink-muted)',
            background: sfxEnabled ? 'var(--accent-soft)' : 'transparent',
          }}
        >
          {sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
