import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConsent } from '../context/ConsentContext';
import { IconArrowUpRight, IconChevronLeft, IconChevronRight, IconClose, IconSliders } from './Icons';

const SAMPLE_EMBED_URL =
  'https://open.spotify.com/embed/track/0V38H9o9KqGkyoMI3GET9X?utm_source=generator&si=090688e3de944687';
const SAMPLE_SPOTIFY_URL =
  'https://open.spotify.com/track/0V38H9o9KqGkyoMI3GET9X?si=090688e3de944687';

export interface FanTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  tint: string;
  streamsBefore: number;
  streamsNow: number;
  spotifyUrl: string;
  embedUrl: string;
}

const SAMPLE_TRACKS: FanTrack[] = [
  {
    id: 'khatta-flow',
    title: 'Khatta Flow',
    artist: 'Seedhe Maut × KR$NA',
    album: 'Lunch Break',
    cover: '/assets/album1.png',
    tint: 'linear-gradient(155deg, rgba(217, 82, 18, 0.42), rgba(52, 42, 35, 0.65))',
    streamsBefore: 180_000,
    streamsNow: 14_200_000,
    spotifyUrl: SAMPLE_SPOTIFY_URL,
    embedUrl: SAMPLE_EMBED_URL,
  },
  {
    id: 'luka-chippi',
    title: 'Luka Chippi',
    artist: 'Seedhe Maut',
    album: 'Lunch Break',
    cover: '/assets/booth.png',
    tint: 'linear-gradient(155deg, rgba(168, 92, 42, 0.36), rgba(40, 32, 26, 0.68))',
    streamsBefore: 95_000,
    streamsNow: 8_600_000,
    spotifyUrl: SAMPLE_SPOTIFY_URL,
    embedUrl: SAMPLE_EMBED_URL,
  },
  {
    id: 'nanchaku',
    title: 'Nanchaku',
    artist: 'Seedhe Maut × MC Stan',
    album: 'Single',
    cover: '/assets/hero.png',
    tint: 'linear-gradient(155deg, rgba(226, 93, 26, 0.45), rgba(38, 28, 22, 0.66))',
    streamsBefore: 320_000,
    streamsNow: 26_400_000,
    spotifyUrl: SAMPLE_SPOTIFY_URL,
    embedUrl: SAMPLE_EMBED_URL,
  },
  {
    id: 'namastute',
    title: 'Namastute',
    artist: 'Seedhe Maut',
    album: 'Single',
    cover: '/assets/console.png',
    tint: 'linear-gradient(155deg, rgba(196, 82, 28, 0.38), rgba(44, 34, 28, 0.68))',
    streamsBefore: 210_000,
    streamsNow: 18_900_000,
    spotifyUrl: SAMPLE_SPOTIFY_URL,
    embedUrl: SAMPLE_EMBED_URL,
  },
  {
    id: '11k',
    title: '11K',
    artist: 'Seedhe Maut',
    album: 'Lunch Break',
    cover: '/assets/album1.png',
    tint: 'linear-gradient(155deg, rgba(148, 72, 28, 0.44), rgba(36, 28, 24, 0.72))',
    streamsBefore: 120_000,
    streamsNow: 11_500_000,
    spotifyUrl: SAMPLE_SPOTIFY_URL,
    embedUrl: SAMPLE_EMBED_URL,
  },
];

function formatCompactStreams(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}K`;
  }
  return value.toLocaleString('en-IN');
}

function getWrappedOffset(index: number, activeIndex: number, length: number): number {
  let diff = index - activeIndex;
  const half = Math.floor(length / 2);
  if (diff > half) diff -= length;
  if (diff < -half) diff += length;
  return diff;
}

function IconSpotify({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.59 14.42a.62.62 0 0 1-.86.2c-2.35-1.44-5.31-1.76-8.8-.96a.62.62 0 1 1-.28-1.22c3.81-.87 7.08-.5 9.74 1.12a.62.62 0 0 1 .2.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.17a.78.78 0 1 1-.45-1.49c3.64-1.1 8.16-.57 11.24 1.33a.78.78 0 0 1 .25 1.07zm.1-2.83C14.69 8.95 9.37 8.77 6.29 9.71a.94.94 0 1 1-.55-1.79c3.54-1.07 9.41-.86 13.12 1.34a.94.94 0 0 1-.95 1.61z" />
    </svg>
  );
}

interface FanCarouselProps {
  tracks?: FanTrack[];
}

export function FanCarousel({ tracks = SAMPLE_TRACKS }: FanCarouselProps) {
  const { preferences, allowMediaEmbeds, openPreferences } = useConsent();
  const [activeIndex, setActiveIndex] = useState(2); // Center on Nanchaku
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [animatedStreams, setAnimatedStreams] = useState(tracks[2]?.streamsNow || 0);
  const [barProgress, setBarProgress] = useState(0);
  const [playingTrack, setPlayingTrack] = useState<FanTrack | null>(null);

  const pointerStartX = useRef<number | null>(null);
  const pointerDragging = useRef(false);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  const stepLeftToRight = useCallback(() => {
    // Decrementing index slides the left neighbour into the centre (smooth L -> R motion)
    setActiveIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  }, [tracks.length]);

  const stepRightToLeft = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % tracks.length);
  }, [tracks.length]);

  // Auto-advance every 4.2s, sliding left to right; disabled on hover, embed open, or reduced motion
  useEffect(() => {
    if (isPaused || reducedMotion || playingTrack) return;
    const id = window.setInterval(stepLeftToRight, 4200);
    return () => window.clearInterval(id);
  }, [isPaused, reducedMotion, playingTrack, stepLeftToRight]);

  const activeTrack = tracks[activeIndex] || tracks[0];
  const growthPct = useMemo(() => {
    if (!activeTrack || activeTrack.streamsBefore <= 0) return 0;
    return Math.round(
      ((activeTrack.streamsNow - activeTrack.streamsBefore) / activeTrack.streamsBefore) * 100
    );
  }, [activeTrack]);

  // Count "streams now" up and fill progress bar whenever active card changes
  useEffect(() => {
    if (!activeTrack) return;
    if (reducedMotion) {
      setAnimatedStreams(activeTrack.streamsNow);
      setBarProgress(100);
      return;
    }

    setAnimatedStreams(0);
    setBarProgress(0);

    const rafStart = window.requestAnimationFrame(() => {
      setBarProgress(100);
    });

    const duration = 900;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(activeTrack.streamsNow * eased);
      setAnimatedStreams(current);
      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafStart);
      window.cancelAnimationFrame(frameId);
    };
  }, [activeTrack, reducedMotion]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepLeftToRight();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepRightToLeft();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    pointerStartX.current = e.clientX;
    pointerDragging.current = true;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDragging.current || pointerStartX.current === null) return;
    const deltaX = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    pointerDragging.current = false;
    if (Math.abs(deltaX) > 45) {
      if (deltaX > 0) stepLeftToRight();
      else stepRightToLeft();
    }
  };

  const handlePointerCancel = () => {
    pointerStartX.current = null;
    pointerDragging.current = false;
  };

  return (
    <div
      ref={regionRef}
      className="fan-carousel-shell"
      role="region"
      aria-roledescription="carousel"
      aria-label="Listening room track showcase"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      <div className="fan-stage">
        {tracks.map((track, idx) => {
          const offset = getWrappedOffset(idx, activeIndex, tracks.length);
          const absOff = Math.abs(offset);
          const isActive = offset === 0;
          const isHidden = absOff > 2;

          const translateX = offset * 62;
          const translateY = absOff === 0 ? 0 : absOff === 1 ? 22 : 48;
          const rotateDeg = offset === 0 ? 0 : offset * 6.5;
          const scale = absOff === 0 ? 1 : absOff === 1 ? 0.84 : 0.69;
          const opacity = absOff === 0 ? 1 : absOff === 1 ? 0.62 : absOff === 2 ? 0.34 : 0;
          const zIndex = 10 - absOff;

          const trackGrowth =
            track.streamsBefore > 0
              ? Math.round(((track.streamsNow - track.streamsBefore) / track.streamsBefore) * 100)
              : 0;
          const displayNow = isActive ? animatedStreams : track.streamsNow;
          const fillWidth = isActive ? barProgress : 100;

          return (
            <article
              key={track.id}
              className={`fan-card${isActive ? ' active' : ''}${isHidden ? ' hidden' : ''}`}
              style={{
                transform: `translate3d(calc(-50% + ${translateX}%), ${translateY}px, 0) rotate(${rotateDeg}deg) scale(${scale})`,
                opacity,
                zIndex,
              }}
              onClick={() => {
                if (!isActive) setActiveIndex(idx);
              }}
              aria-hidden={!isActive && absOff > 1}
            >
              <div className="fan-cover-wrap">
                <img
                  src={track.cover}
                  alt={`${track.title} by ${track.artist}`}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
                <div className="fan-cover-tint" style={{ background: track.tint }} aria-hidden="true" />
                <span className="fan-album-chip">{track.album}</span>
                <span className="fan-growth-badge">
                  +{trackGrowth.toLocaleString('en-IN')}%
                </span>
              </div>

              <div className="fan-card-body">
                <div className="fan-track-head">
                  <h3 className="fan-track-title">{track.title}</h3>
                  <p className="fan-track-artist">{track.artist}</p>
                </div>

                <div className="fan-metrics-row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <div className="fan-metric">
                    <span className="fan-metric-label">Streams Now</span>
                    <strong className="fan-metric-value accent">
                      {formatCompactStreams(displayNow)}
                    </strong>
                  </div>
                </div>

                <div
                  className="fan-progress-track"
                  role="progressbar"
                  aria-valuenow={isActive ? growthPct : trackGrowth}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Streams for ${track.title}`}
                >
                  <div
                    className="fan-progress-fill"
                    style={{ width: `${fillWidth}%` }}
                  />
                </div>

                <div className="fan-card-foot">
                  <span className="fan-growth-text">
                    {formatCompactStreams(track.streamsNow)} streams
                  </span>
                  <button
                    type="button"
                    className="fan-spotify-btn"
                    tabIndex={isActive ? 0 : -1}
                    aria-label={`Play ${track.title} on Spotify`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex(idx);
                      setPlayingTrack(track);
                    }}
                  >
                    <IconSpotify size={15} />
                    <span>Spotify</span>
                    <IconArrowUpRight size={13} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Carousel Controls */}
      <div className="fan-controls">
        <button
          type="button"
          className="fan-nav-btn"
          onClick={stepLeftToRight}
          aria-label="Previous song"
        >
          <IconChevronLeft size={18} />
        </button>

        <div className="fan-dots" role="tablist" aria-label="Select track">
          {tracks.map((track, idx) => (
            <button
              type="button"
              key={track.id}
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`Show ${track.title}`}
              className={`fan-dot${idx === activeIndex ? ' active' : ''}`}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>

        <button
          type="button"
          className="fan-nav-btn"
          onClick={stepRightToLeft}
          aria-label="Next song"
        >
          <IconChevronRight size={18} />
        </button>
      </div>

      {/* Embedded Spotify Direct Player Modal */}
      {playingTrack && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Spotify player for ${playingTrack.title}`}
          onClick={() => setPlayingTrack(null)}
        >
          <div
            className="modal-card"
            style={{ maxWidth: '520px', padding: '1.5rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', margin: 0 }}>
                  {playingTrack.title}
                </h4>
                <p style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', margin: 0 }}>
                  {playingTrack.artist}
                </p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                style={{ position: 'static' }}
                onClick={() => setPlayingTrack(null)}
                aria-label="Close Spotify player"
              >
                <IconClose size={16} />
              </button>
            </div>

            {preferences.mediaEmbeds ? (
              <iframe
                data-testid="embed-iframe"
                title={`${playingTrack.title} Spotify Player`}
                style={{ borderRadius: '12px', border: 'none', display: 'block' }}
                src={playingTrack.embedUrl}
                width="100%"
                height="352"
                allowFullScreen
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
              />
            ) : (
              <div className="consent-embed-gate consent-embed-gate-modal">
                <div className="consent-embed-gate-inner">
                  <h3>Enable Spotify Player?</h3>
                  <p>
                    Spotify&apos;s embedded player loads external media and may set its own
                    cookies. Enable <strong>Interactive Media Embeds</strong> to play right here, or
                    open directly in Spotify.
                  </p>
                  <div className="consent-embed-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={allowMediaEmbeds}
                    >
                      Allow &amp; Play Here
                    </button>
                    <button
                      type="button"
                      className="consent-btn consent-btn-ghost"
                      onClick={openPreferences}
                    >
                      <IconSliders size={13} />
                      <span>Preferences</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <a
                href={playingTrack.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="fan-spotify-btn"
              >
                <IconSpotify size={15} />
                <span>Open in Spotify App</span>
                <IconArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
