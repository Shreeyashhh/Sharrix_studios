import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';

declare global {
  interface Window {
    __sharrixLenis?: Lenis | null;
  }
}

export function SmoothScroll() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) {
      window.__sharrixLenis?.destroy();
      window.__sharrixLenis = null;
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.5,
    });

    window.__sharrixLenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      if (window.__sharrixLenis === lenis) {
        window.__sharrixLenis = null;
      }
    };
  }, [isAdmin]);

  // Reset scroll to top cleanly on route change
  useEffect(() => {
    if (window.__sharrixLenis) {
      window.__sharrixLenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return null;
}

export function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  if (window.__sharrixLenis) {
    window.__sharrixLenis.scrollTo(target, { offset: -20, duration: 1.15 });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
