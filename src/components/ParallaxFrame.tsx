import { useEffect, useRef } from 'react';

interface ParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  style?: React.CSSProperties;
}

export function ParallaxFrame({
  children,
  className = '',
  intensity = 26,
  style,
}: ParallaxFrameProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ticking = false;
    const update = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (outer && inner) {
        const rect = outer.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        if (rect.bottom > -60 && rect.top < vh + 60) {
          const progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
          const offset = Math.max(-1, Math.min(1, progress)) * intensity;
          inner.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.07)`;
        }
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [intensity]);

  return (
    <div ref={outerRef} className={`parallax-frame${className ? ` ${className}` : ''}`} style={style}>
      <div ref={innerRef} className="parallax-frame-inner">
        {children}
      </div>
    </div>
  );
}
