import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Sharrix Studios',
  '/services': 'Services',
  '/academics': 'Academics',
  '/distribution': 'Distribution',
  '/gallery': 'Gallery',
  '/about-contact': 'About & Contact',
  '/booking': 'Reservations',
};

export function PageTransition() {
  const { pathname } = useLocation();
  const isFirst = useRef(true);
  const prevPath = useRef(pathname);
  const [stage, setStage] = useState<'idle' | 'in' | 'out'>('idle');
  const [label, setLabel] = useState('Sharrix Studios');

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      prevPath.current = pathname;
      return;
    }

    if (prevPath.current === pathname) return;
    prevPath.current = pathname;

    // Skip transition for admin routes or reduced-motion preference
    if (
      pathname.startsWith('/admin') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    setLabel(ROUTE_TITLES[pathname] || 'Sharrix Studios');
    setStage('in');

    const exitTimer = window.setTimeout(() => {
      setStage('out');
    }, 340);

    const idleTimer = window.setTimeout(() => {
      setStage('idle');
    }, 860);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(idleTimer);
    };
  }, [pathname]);

  if (stage === 'idle') return null;

  return (
    <div
      className={`page-wipe${stage === 'in' ? ' is-in' : ' is-out'}`}
      aria-hidden="true"
    >
      <div className="page-wipe-inner">
        <span className="page-wipe-eyebrow">Sharrix Studios</span>
        <span className="page-wipe-title">{label}</span>
      </div>
    </div>
  );
}
