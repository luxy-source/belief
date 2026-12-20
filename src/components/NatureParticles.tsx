import { useEffect, useRef } from 'react';
import type { ParticleMode } from '../types/site';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  rot: number;
  vrot: number;
}

interface NatureParticlesProps {
  mode: ParticleMode;
  reduceMotion: boolean;
}

/**
 * Lightweight, GPU-friendly atmospheric canvas particle layer
 * rendering drifting golden sun motes, fireflies, falling leaves, or gentle valley mist.
 */
export function NatureParticles({ mode, reduceMotion }: NatureParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mode === 'off' || reduceMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count =
      mode === 'mist'
        ? 9
        : mode === 'falling-leaves'
          ? 18
          : mode === 'fireflies'
            ? 24
            : 32;

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx:
        mode === 'mist'
          ? 0.22 + Math.random() * 0.28
          : mode === 'falling-leaves'
            ? 0.35 + Math.random() * 0.55
            : (Math.random() - 0.5) * 0.3,
      vy:
        mode === 'mist'
          ? (Math.random() - 0.5) * 0.06
          : mode === 'falling-leaves'
            ? 0.45 + Math.random() * 0.65
            : mode === 'fireflies'
              ? (Math.random() - 0.5) * 0.26
              : -0.18 - Math.random() * 0.24,
      size:
        mode === 'mist'
          ? 180 + Math.random() * 210
          : mode === 'falling-leaves'
            ? 4.5 + Math.random() * 5
            : mode === 'fireflies'
              ? 1.5 + Math.random() * 1.9
              : 0.9 + Math.random() * 1.4,
      alpha:
        mode === 'sun-motes'
          ? 0.14 + Math.random() * 0.34
          : 0.24 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.018,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.02,
    }));

    let tick = 0;
    const draw = () => {
      tick++;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.phase += p.speed;
        p.rot += p.vrot;

        if (mode === 'falling-leaves') {
          p.x += p.vx + Math.sin(p.phase * 1.4) * 0.45;
          p.y += p.vy;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          if (p.x > width + 20) p.x = -20;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + Math.sin(p.phase) * 0.35);
          ctx.fillStyle = `rgba(218, 198, 152, ${p.alpha * 0.6})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (mode === 'mist') {
          p.x += p.vx;
          p.y += Math.sin(p.phase * 0.6) * 0.14;
          if (p.x - p.size > width) p.x = -p.size;

          const grad = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(232, 240, 236, ${0.075 * p.alpha})`);
          grad.addColorStop(1, 'rgba(232, 240, 236, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 'fireflies') {
          p.x += p.vx + Math.sin(p.phase * 0.9) * 0.35;
          p.y += p.vy + Math.cos(p.phase * 0.7) * 0.25;
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;

          const pulse = (Math.sin(p.phase * 2.2) + 1) * 0.5;
          const a = (0.14 + pulse * 0.68) * p.alpha;
          const r = p.size * (3.2 + pulse * 1.5);
          const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r);
          grad.addColorStop(0, `rgba(252, 236, 178, ${a})`);
          grad.addColorStop(0.35, `rgba(232, 214, 146, ${a * 0.42})`);
          grad.addColorStop(1, 'rgba(232, 214, 146, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // sun-motes (soft feathered golden dust motes)
          p.x += Math.sin(p.phase * 0.8 + tick * 0.002) * 0.22;
          p.y += p.vy;
          if (p.y < -16) {
            p.y = height + 16;
            p.x = Math.random() * width;
          }
          const twinkle = (Math.sin(p.phase * 1.6) + 1) * 0.5;
          const a = (0.14 + twinkle * 0.42) * p.alpha;
          const r = p.size * 2.6;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          grad.addColorStop(0, `rgba(255, 242, 206, ${a})`);
          grad.addColorStop(0.45, `rgba(245, 224, 172, ${a * 0.35})`);
          grad.addColorStop(1, 'rgba(245, 224, 172, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [mode, reduceMotion]);

  if (mode === 'off' || reduceMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="nature-particles-canvas"
      className="fixed inset-0 z-[1] pointer-events-none"
      aria-hidden="true"
    />
  );
}
