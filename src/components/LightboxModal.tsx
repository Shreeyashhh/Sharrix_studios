import { useEffect } from 'react';
import { IconChevronLeft, IconChevronRight, IconClose } from './Icons';

interface LightboxItem {
  src: string;
  caption: string;
}

interface LightboxModalProps {
  items: LightboxItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function LightboxModal({ items, activeIndex, onClose, onNavigate }: LightboxModalProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % items.length);
      else if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + items.length) % items.length);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const active = items[activeIndex];

  return (
    <div
      className="lightbox-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Image Preview"
      onClick={onClose}
    >
      <button
        type="button"
        className="lightbox-close-btn"
        onClick={onClose}
        aria-label="Close Preview"
      >
        <IconClose size={20} />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            className="lightbox-nav-btn prev"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex - 1 + items.length) % items.length);
            }}
            aria-label="Previous Image"
          >
            <IconChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="lightbox-nav-btn next"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex + 1) % items.length);
            }}
            aria-label="Next Image"
          >
            <IconChevronRight size={20} />
          </button>
        </>
      )}

      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <img src={active.src} alt={active.caption} />
        <p className="lightbox-caption">{active.caption}</p>
      </div>
    </div>
  );
}
