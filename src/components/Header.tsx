import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageRoute } from '../types/site';
import { soundEngine } from '../audio/soundEngine';

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'music', label: 'Music' },
  { id: 'social', label: 'Social' },
];

interface HeaderProps {
  brandName: string;
  activeRoute: PageRoute;
  onNavigate: (route: PageRoute, navIndex?: number) => void;
  isAdminAuthenticated: boolean;
}

/**
 * Strict 3-zone Top Bar Contract:
 * [Brand wordmark] — [4 single-line nav links with liquid droplet lens] — [Admin CTA]
 */
export function Header({
  brandName,
  activeRoute,
  onNavigate,
  isAdminAuthenticated,
}: HeaderProps) {
  const navRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [lensStyle, setLensStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const updateLens = () => {
      const container = navRef.current;
      const activeBtn = itemRefs.current[activeRoute];
      if (!container || !activeBtn) {
        setLensStyle((prev) => ({ ...prev, opacity: 0 }));
        return;
      }
      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      setLensStyle({
        left: bRect.left - cRect.left,
        width: bRect.width,
        opacity: 1,
      });
    };

    updateLens();
    window.addEventListener('resize', updateLens);
    return () => window.removeEventListener('resize', updateLens);
  }, [activeRoute]);

  const handleSelect = (route: PageRoute, idx: number) => {
    soundEngine.play(route === 'admin' ? 'admin' : 'nav', idx);
    setMobileOpen(false);
    onNavigate(route, idx);
  };

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3">
      <div className="mx-auto max-w-[1180px] liquid-glass-strong rounded-full px-5 sm:px-6 h-[58px] flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('home', 0)}
          className="font-display text-[22px] font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-ring rounded-md"
          style={{ color: 'var(--ink-primary)' }}
          aria-label={`${brandName} — kembali ke Home`}
        >
          {brandName}
        </button>

        {/* Zone 2: 4 concise single-line nav links with gliding droplet lens */}
        <nav
          ref={navRef}
          aria-label="Navigasi utama"
          className="hidden md:flex relative items-center gap-1 p-1 rounded-full"
        >
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 rounded-full pointer-events-none"
            style={{
              left: `${lensStyle.left}px`,
              width: `${lensStyle.width}px`,
              opacity: lensStyle.opacity,
              background: 'var(--pill-lens-bg)',
              boxShadow: 'var(--pill-lens-shadow)',
              transition:
                'left 420ms cubic-bezier(0.22, 1.15, 0.36, 1), width 360ms cubic-bezier(0.22, 1.15, 0.36, 1), opacity 220ms ease',
            }}
          />
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                type="button"
                onClick={() => handleSelect(item.id, idx)}
                onMouseEnter={() => soundEngine.play('hover', idx)}
                aria-current={isActive ? 'page' : undefined}
                className="relative z-10 px-4 py-1.5 text-sm font-medium rounded-full whitespace-nowrap shrink-0 cursor-pointer focus-ring transition-colors"
                style={{
                  color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('admin', 4)}
            className={`hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 cursor-pointer focus-ring ${
              activeRoute === 'admin' ? 'btn-accent' : 'btn-glass'
            }`}
          >
            {isAdminAuthenticated ? 'Admin Panel' : 'Admin'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('button', 1);
              setMobileOpen((prev) => !prev);
            }}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full btn-glass cursor-pointer focus-ring"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down glass menu */}
      {mobileOpen && (
        <div className="md:hidden mx-auto max-w-[1180px] mt-2 liquid-glass-strong rounded-2xl p-3 flex flex-col gap-1 page-optical-enter">
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id, idx)}
                aria-current={isActive ? 'page' : undefined}
                className="w-full text-left px-4 py-3 text-sm font-medium rounded-xl whitespace-nowrap cursor-pointer focus-ring transition-colors"
                style={{
                  background: isActive ? 'var(--pill-lens-bg)' : 'transparent',
                  color: isActive ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                }}
              >
                {item.label}
              </button>
            );
          })}
          <div
            className="my-1 border-t"
            style={{ borderColor: 'var(--glass-hairline)' }}
          />
          <button
            type="button"
            onClick={() => handleSelect('admin', 4)}
            className={`w-full text-center px-4 py-3 text-sm font-semibold rounded-xl cursor-pointer focus-ring ${
              activeRoute === 'admin' ? 'btn-accent' : 'btn-glass'
            }`}
          >
            {isAdminAuthenticated ? 'Admin Panel' : 'Admin'}
          </button>
        </div>
      )}
    </header>
  );
}
