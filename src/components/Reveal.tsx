import { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'up' | 'curtain' | 'line' | 'mask';
  delay?: number;
  style?: React.CSSProperties;
}

export function Reveal({
  children,
  className = '',
  variant = 'up',
  delay = 0,
  style,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (variant === 'mask') {
    return (
      <div
        ref={ref}
        className={`reveal-mask${visible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
        style={{
          ...style,
          ['--reveal-delay' as string]: `${delay}ms`,
        }}
      >
        <div className="reveal-mask-inner">{children}</div>
      </div>
    );
  }

  const baseClass =
    variant === 'curtain' ? 'reveal-curtain' : variant === 'line' ? 'reveal-line' : 'reveal';

  return (
    <div
      ref={ref}
      className={`${baseClass}${visible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      style={{
        ...style,
        ['--reveal-delay' as string]: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
