import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AmbientPresetId,
  AuthStatusResponse,
  PageRoute,
  SiteConfig,
} from './types/site';
import {
  AMBIENT_PRESETS,
  ATMOSPHERE_META,
  DEFAULT_SITE_CONFIG,
  NATURE_BACKDROPS,
} from './data/defaultConfig';
import { soundEngine } from './audio/soundEngine';
import { backsoundEngine } from './audio/backsoundEngine';
import { Header } from './components/Header';
import { SoundDock } from './components/SoundDock';
import { Footer } from './components/Footer';
import { NatureParticles } from './components/NatureParticles';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { MusicPage } from './pages/MusicPage';
import { SocialPage } from './pages/SocialPage';
import { AdminPage } from './pages/AdminPage';

interface ToastState {
  message: string;
  tone: 'info' | 'error';
}

const VALID_ROUTES = new Set<PageRoute>(['home', 'about', 'music', 'social', 'admin']);

function getInitialRoute(): PageRoute {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase() as PageRoute;
  return VALID_ROUTES.has(hash) ? hash : 'home';
}

export default function App() {
  const [savedConfig, setSavedConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [activeRoute, setActiveRoute] = useState<PageRoute>(getInitialRoute);
  const [transitionKey, setTransitionKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [localSfxEnabled, setLocalSfxEnabled] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    hasEnvPasscode: false,
    needsSetup: true,
    authenticated: false,
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const autoStartTriggered = useRef(false);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((message: string, tone: 'info' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const refreshAuthStatus = useCallback(
    async (overrideToken?: string | null) => {
      const activeToken = overrideToken === undefined ? adminToken : overrideToken;
      try {
        const res = await fetch('/api/auth/status', {
          headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
        });
        if (!res.ok) return;
        const data = (await res.json()) as AuthStatusResponse;
        setAuthStatus(data);
      } catch {
        // ignore transient network failure
      }
    },
    [adminToken],
  );

  // Initial load from backend
  useEffect(() => {
    let active = true;
    void fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SiteConfig | null) => {
        if (!active || !data) return;
        setSavedConfig(data);
        setConfig(data);
        setLocalSfxEnabled(data.backsound.sfxEnabled);
      })
      .catch(() => {
        // gracefully keep default config
      });
    void refreshAuthStatus(null);
    return () => {
      active = false;
    };
  }, [refreshAuthStatus]);

  // Reset backdrop image failure state whenever URL changes
  useEffect(() => {
    setBackdropFailed(false);
  }, [config.backdrop.imageUrl]);

  // Sync atmosphere, frost, reduced motion onto <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-atmosphere', config.theme.atmosphere);
    root.setAttribute('data-frost', config.theme.frost);
    root.setAttribute('data-reduce-motion', String(config.theme.reduceMotion));
    root.classList.add('dark');
  }, [config.theme]);

  // Subtle pointer parallax on the nature background photo
  useEffect(() => {
    if (!config.backdrop.parallax || config.theme.reduceMotion) {
      backdropRef.current?.style.setProperty('--px', '0px');
      backdropRef.current?.style.setProperty('--py', '0px');
      return;
    }
    const handleMove = (e: PointerEvent) => {
      if (!backdropRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * -18;
      const ny = (e.clientY / window.innerHeight - 0.5) * -14;
      backdropRef.current.style.setProperty('--px', `${nx.toFixed(1)}px`);
      backdropRef.current.style.setProperty('--py', `${ny.toFixed(1)}px`);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [config.backdrop.parallax, config.theme.reduceMotion]);

  useEffect(() => {
    document.title = `${config.profile.brandName} — Personal Space`;
  }, [config.profile.brandName]);

  useEffect(() => {
    soundEngine.configure(localSfxEnabled, config.backsound.sfxVolume);
  }, [localSfxEnabled, config.backsound.sfxVolume]);

  useEffect(() => {
    backsoundEngine.setErrorListener((msg) => setAudioError(msg));
    backsoundEngine.syncConfig(config.backsound);
  }, [config.backsound]);

  useEffect(() => {
    if (!config.backsound.autoStartOnInteract || autoStartTriggered.current) return;
    const handleFirstGesture = () => {
      if (autoStartTriggered.current) return;
      autoStartTriggered.current = true;
      void backsoundEngine.start(config.backsound).then((started) => {
        if (started) setIsPlaying(true);
      });
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    return () => window.removeEventListener('pointerdown', handleFirstGesture);
  }, [config.backsound]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveRoute(getInitialRoute());
      setTransitionKey((k) => k + 1);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((route: PageRoute) => {
    setActiveRoute((prev) => {
      if (prev === route) return prev;
      setTransitionKey((k) => k + 1);
      if (window.location.hash !== `#/${route}`) {
        window.history.pushState(null, '', `#/${route}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return route;
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      soundEngine.play('pause');
      backsoundEngine.stop();
      setIsPlaying(false);
    } else {
      soundEngine.play('play');
      void backsoundEngine.start(config.backsound).then((ok) => {
        setIsPlaying(ok);
      });
    }
  }, [isPlaying, config.backsound]);

  const handleToggleSfx = useCallback(() => {
    setLocalSfxEnabled((prev) => {
      const next = !prev;
      soundEngine.configure(next, config.backsound.sfxVolume);
      if (next) soundEngine.play('toggleOn');
      return next;
    });
  }, [config.backsound.sfxVolume]);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    setConfig((prev) => ({
      ...prev,
      backsound: { ...prev.backsound, volume: nextVolume },
    }));
  }, []);

  const handleSelectAmbientPreset = useCallback(
    (preset: AmbientPresetId) => {
      const nextBacksound = {
        ...config.backsound,
        sourceType: 'ambient' as const,
        ambientPreset: preset,
        trackLabel: AMBIENT_PRESETS[preset].title,
      };
      setConfig((prev) => ({ ...prev, backsound: nextBacksound }));
      void backsoundEngine.start(nextBacksound).then((ok) => {
        setIsPlaying(ok);
      });
      notify(`Backsound: ${AMBIENT_PRESETS[preset].title}`);
    },
    [config.backsound, notify],
  );

  // Instant visitor-side atmosphere/backdrop cycling right from the SoundDock popover
  const handleCycleBackdrop = useCallback(() => {
    const idx = NATURE_BACKDROPS.findIndex((b) => b.imageUrl === config.backdrop.imageUrl);
    const next = NATURE_BACKDROPS[(idx + 1) % NATURE_BACKDROPS.length];
    setConfig((prev) => ({
      ...prev,
      backdrop: {
        ...prev.backdrop,
        mode: 'preset',
        imageUrl: next.imageUrl,
        particles: next.suggestedParticles,
      },
      theme: {
        ...prev.theme,
        atmosphere: next.suggestedAtmosphere,
      },
    }));
    notify(`Latar: ${next.name}`);
  }, [config.backdrop.imageUrl, notify]);

  const fallbackBackdrop = ATMOSPHERE_META[config.theme.atmosphere].defaultBackdrop;
  const activeBackdropUrl = backdropFailed ? fallbackBackdrop : config.backdrop.imageUrl || fallbackBackdrop;

  return (
    <div
      className="min-h-screen relative flex flex-col"
      style={{ backgroundColor: 'var(--canvas-bg)', color: 'var(--ink-primary)' }}
    >
      {/* Full-bleed living Nature Photography Backdrop */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          ref={backdropRef}
          className={`absolute inset-[-24px] transition-opacity duration-700 ${
            config.backdrop.kenBurns && !config.theme.reduceMotion
              ? 'nature-backdrop-animated'
              : 'nature-backdrop-static'
          }`}
        >
          <img
            key={activeBackdropUrl}
            src={activeBackdropUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover"
            style={{
              filter:
                config.backdrop.blurPx > 0 ? `blur(${config.backdrop.blurPx}px)` : undefined,
            }}
          />
        </div>

        {/* Tunable atmospheric contrast dim + directional hero readability scrim */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `rgba(8, 14, 11, ${config.backdrop.dimOpacity})`,
          }}
        />
        <div className="absolute inset-0" style={{ background: 'var(--hero-scrim)' }} />
      </div>

      {/* Live Ambient Nature Particle Canvas */}
      <NatureParticles
        mode={config.backdrop.particles}
        reduceMotion={config.theme.reduceMotion}
      />

      {/* Foreground Shell */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Header
          brandName={config.profile.brandName}
          activeRoute={activeRoute}
          onNavigate={handleNavigate}
          isAdminAuthenticated={Boolean(adminToken)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10">
          <div
            key={`${activeRoute}-${transitionKey}`}
            className="mx-auto max-w-[1180px] relative page-optical-enter"
          >
            <span className="prism-sheen" aria-hidden="true" />
            {activeRoute === 'home' && (
              <HomePage
                config={config}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onNavigate={handleNavigate}
              />
            )}
            {activeRoute === 'about' && <AboutPage config={config} />}
            {activeRoute === 'music' && (
              <MusicPage
                config={config}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                onSelectAmbientPreset={handleSelectAmbientPreset}
              />
            )}
            {activeRoute === 'social' && (
              <SocialPage config={config} onNotify={(msg) => notify(msg)} />
            )}
            {activeRoute === 'admin' && (
              <AdminPage
                config={savedConfig}
                token={adminToken}
                authStatus={authStatus}
                isPlaying={isPlaying}
                onTokenChange={(nextToken) => setAdminToken(nextToken)}
                onAuthStatusRefresh={() => refreshAuthStatus()}
                onConfigSaved={(next) => {
                  setSavedConfig(next);
                  setConfig(next);
                  setLocalSfxEnabled(next.backsound.sfxEnabled);
                }}
                onLivePreview={(preview) => {
                  setConfig(preview);
                  setLocalSfxEnabled(preview.backsound.sfxEnabled);
                }}
                onPreviewBacksound={handleTogglePlay}
                onNotify={notify}
              />
            )}
          </div>
        </main>

        <Footer
          brandName={config.profile.brandName}
          footerNote={config.profile.footerNote}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Floating Compact Nature Glass Sound Dock */}
      <SoundDock
        config={config.backsound}
        isPlaying={isPlaying}
        audioError={audioError}
        sfxEnabled={localSfxEnabled}
        onTogglePlay={handleTogglePlay}
        onToggleSfx={handleToggleSfx}
        onVolumeChange={handleVolumeChange}
        onCycleBackdrop={handleCycleBackdrop}
      />

      {/* Ephemeral Glass Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[76px] right-4 sm:right-8 z-50 max-w-[340px] liquid-glass-strong rounded-2xl px-4 py-3 text-xs font-medium page-optical-enter"
          style={{
            color: toast.tone === 'error' ? '#fecaca' : 'var(--ink-primary)',
            borderColor:
              toast.tone === 'error' ? 'rgba(252, 165, 165, 0.35)' : 'var(--glass-border)',
          }}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
