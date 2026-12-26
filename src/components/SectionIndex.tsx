import { useEffect, useState } from 'react';
import { scrollToSection } from './SmoothScroll';

export interface SectionItem {
  id: string;
  label: string;
  num: string;
}

interface SectionIndexProps {
  items: SectionItem[];
}

export function SectionIndex({ items }: SectionIndexProps) {
  const [activeId, setActiveId] = useState(items[0]?.id || '');

  useEffect(() => {
    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-28% 0px -42% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.id === activeId)
  );
  const current = items[activeIdx];

  return (
    <aside className="section-index" aria-label="Section navigation">
      <span className="section-index-num">{current?.num}</span>
      <div className="section-index-rail">
        <div className="section-index-dots">
          {items.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                type="button"
                key={item.id}
                className={`section-index-dot${isActive ? ' active' : ''}`}
                onClick={() => scrollToSection(item.id)}
                aria-label={`Jump to ${item.label}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="section-index-tooltip">{item.label}</span>
                <span className="section-index-pip" />
              </button>
            );
          })}
        </div>
      </div>
      <span className="section-index-total">{String(items.length).padStart(2, '0')}</span>
    </aside>
  );
}
