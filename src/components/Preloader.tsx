import { useEffect, useState } from 'react';

export function Preloader() {
  const [phase, setPhase] = useState<'loading' | 'exit' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
    return 'loading';
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (phase === 'done') {
      document.body.classList.remove('preloader-active');
      return;
    }

    document.body.classList.add('preloader-active');
    document.body.style.overflow = 'hidden';

    const duration = 1250;
    const start = performance.now();
    let rafId = 0;
    let exitTimer = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth cubic ease-out curve for authentic editorial pacing
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        exitTimer = window.setTimeout(() => {
          document.body.classList.remove('preloader-active');
          setPhase('exit');
          doneTimer = window.setTimeout(() => {
            document.body.style.overflow = '';
            setPhase('done');
          }, 850);
        }, 160);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = '';
      document.body.classList.remove('preloader-active');
    };
    // Run only once on initial app mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;

  const formattedCount = String(progress).padStart(2, '0');

  return (
    <div
      className={`preloader${phase === 'exit' ? ' is-exiting' : ''}`}
      role="status"
      aria-label="Loading Sharrix Studios"
      aria-live="polite"
    >
      <div className="preloader-top">
        <span className="preloader-label">Same Game, Different Level</span>
        <span className="preloader-counter">{formattedCount}</span>
      </div>

      <div className="preloader-center">
        <div className="preloader-logo-stage">
          {/* Subtle architectural frame lines */}
          <span className="preloader-tick tl" aria-hidden="true" />
          <span className="preloader-tick tr" aria-hidden="true" />
          <span className="preloader-tick bl" aria-hidden="true" />
          <span className="preloader-tick br" aria-hidden="true" />

          {/* Ghost base + progressive clip-path reveal of logo1.png */}
          <img
            src="/logo1.png"
            alt=""
            aria-hidden="true"
            className="preloader-logo-base"
            decoding="async"
          />
          <img
            src="/logo1.png"
            alt="Sharrix Studios"
            className="preloader-logo-fill"
            style={{ clipPath: `inset(${100 - progress}% 0 0 0)` }}
            decoding="async"
          />
        </div>

        <div className="preloader-bar-track" aria-hidden="true">
          <div
            className="preloader-bar-fill"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>

      <div className="preloader-bottom">
        <span>Sharrix Studios</span>
        <span>Pimpri-Chinchwad &bull; Pune</span>
      </div>
    </div>
  );
}
