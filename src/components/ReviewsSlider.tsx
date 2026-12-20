import { useEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconStar } from './Icons';

interface Review {
  id: string;
  name: string;
  initials: string;
  timeAgo: string;
  rating: number;
  text: string;
}

const REVIEWS: Review[] = [
  {
    id: '1',
    name: 'Aditya Deshmukh',
    initials: 'AD',
    timeAgo: '2 weeks ago',
    rating: 5,
    text: 'Recorded my acoustic single using the Neumann TLM 103. The vocal clarity and calm studio direction made every take effortless.',
  },
  {
    id: '2',
    name: 'Sneha Patil',
    initials: 'SP',
    timeAgo: '1 month ago',
    rating: 5,
    text: 'Sharrix turned a rough voice memo into a finished commercial release. Thoughtful arrangement, clean mix, and dependable timelines.',
  },
  {
    id: '3',
    name: 'Vikram Kulkarni',
    initials: 'VK',
    timeAgo: '3 weeks ago',
    rating: 5,
    text: 'Easily the cleanest mixing and mastering in Pimpri-Chinchwad. Translates cleanly on studio monitors, car audio, and earbuds.',
  },
  {
    id: '4',
    name: 'Rohan Mehta',
    initials: 'RM',
    timeAgo: '2 months ago',
    rating: 5,
    text: 'Composed, focused atmosphere and genuinely patient engineering. The vocal tone and depth came out better than I pictured.',
  },
  {
    id: '5',
    name: 'Pooja Sharma',
    initials: 'PS',
    timeAgo: '1 week ago',
    rating: 5,
    text: 'Siddhant pays real attention to detail. Natural vocal tuning and balanced loudness without over-compressing the emotion.',
  },
];

export function ReviewsSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % REVIEWS.length), 5000);
    return () => window.clearInterval(id);
  }, [paused]);

  const review = REVIEWS[index];

  return (
    <div
      className="review-editorial"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        const diff = e.changedTouches[0].clientX - touchStartX.current;
        if (diff > 45) setIndex((i) => (i - 1 + REVIEWS.length) % REVIEWS.length);
        else if (diff < -45) setIndex((i) => (i + 1) % REVIEWS.length);
      }}
    >
      <div className="star-row" aria-label={`${review.rating} out of 5 stars`}>
        {Array.from({ length: review.rating }).map((_, i) => (
          <IconStar key={i} size={16} />
        ))}
      </div>

      <p className="review-quote">&ldquo;{review.text}&rdquo;</p>

      <div className="review-footer">
        <div className="review-person">
          <div className="review-initials">{review.initials}</div>
          <div>
            <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{review.name}</h4>
            <span style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)' }}>{review.timeAgo}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="track-dots">
            {REVIEWS.map((r, idx) => (
              <button
                type="button"
                key={r.id}
                className={`dot-btn${index === idx ? ' active' : ''}`}
                onClick={() => setIndex(idx)}
                aria-label={`Read review by ${r.name}`}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <button
              type="button"
              className="social-circle-btn"
              onClick={() => setIndex((i) => (i - 1 + REVIEWS.length) % REVIEWS.length)}
              aria-label="Previous Review"
            >
              <IconChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="social-circle-btn"
              onClick={() => setIndex((i) => (i + 1) % REVIEWS.length)}
              aria-label="Next Review"
            >
              <IconChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
