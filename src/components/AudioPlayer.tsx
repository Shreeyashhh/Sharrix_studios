import { useCallback, useEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight, IconVolume, IconVolumeMute } from './Icons';

interface Track {
  id: string;
  title: string;
  artist: string;
  role: string;
  durationSec: number;
  durationStr: string;
  coverImage: string;
}

const TRACKS: Track[] = [
  {
    id: '1',
    title: 'Cyber Beats',
    artist: 'Sharrix Studios Collective',
    role: 'Production & Mastering',
    durationSec: 225,
    durationStr: '3:45',
    coverImage: '/assets/album1.png',
  },
  {
    id: '2',
    title: 'Midnight Vocal Symphony',
    artist: 'Neumann TLM 103 Session',
    role: 'Vocal Recording & Mix',
    durationSec: 252,
    durationStr: '4:12',
    coverImage: '/assets/booth.png',
  },
  {
    id: '3',
    title: 'Pimpri Nights',
    artist: 'Independent Collective',
    role: 'Full Single Production',
    durationSec: 198,
    durationStr: '3:18',
    coverImage: '/assets/console.png',
  },
];

function formatTime(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function AudioPlayer() {
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);

  const track = TRACKS[index];

  const stopAudio = useCallback(() => {
    try { oscRef.current?.stop(); } catch { /* ignore */ }
    oscRef.current = null;
    try { audioCtxRef.current?.close(); } catch { /* ignore */ }
    audioCtxRef.current = null;
  }, []);

  const startAudio = useCallback((muted: boolean) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(432, ctx.currentTime);
      gain.gain.setValueAtTime(muted ? 0 : 0.025, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audioCtxRef.current = ctx;
      oscRef.current = osc;
      gainRef.current = gain;
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => () => stopAudio(), [stopAudio]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= track.durationSec) {
          stopAudio();
          setIsPlaying(false);
          setIndex((i) => (i + 1) % TRACKS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, track.durationSec, stopAudio]);

  const togglePlay = () => {
    if (isPlaying) {
      stopAudio();
      setIsPlaying(false);
    } else {
      startAudio(isMuted);
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (gainRef.current && audioCtxRef.current) {
        gainRef.current.gain.setValueAtTime(next ? 0 : 0.025, audioCtxRef.current.currentTime);
      }
      return next;
    });
  };

  const switchTrack = (nextIndex: number) => {
    stopAudio();
    setIsPlaying(false);
    setCurrentTime(0);
    setIndex(nextIndex);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setCurrentTime(Math.floor(ratio * track.durationSec));
  };

  return (
    <div className="player-shell">
      <div className="player-art">
        <img src={track.coverImage} alt={track.title} loading="lazy" decoding="async" />
      </div>

      <div className="player-body">
        <div className="player-top">
          <div>
            <span className="card-meta">{track.role}</span>
            <h3 style={{ fontSize: 'clamp(1.45rem, 2.2vw, 2rem)', marginTop: '0.25rem' }}>
              {track.title}
            </h3>
            <p style={{ fontSize: '0.94rem', marginTop: '0.2rem' }}>{track.artist}</p>
          </div>
          <span style={{ fontFamily: 'var(--font-heading)', fontSize: '0.8rem', color: 'var(--ink-subtle)', fontVariantNumeric: 'tabular-nums' }}>
            0{index + 1} / 0{TRACKS.length}
          </span>
        </div>

        <div className="player-controls">
          <button
            type="button"
            className="play-btn"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'translateX(1px)' }}>
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            )}
          </button>

          <div className="scrubber-wrap">
            <div
              className="scrubber-track"
              onClick={handleScrub}
              role="slider"
              aria-label="Track progress"
              aria-valuenow={currentTime}
              aria-valuemin={0}
              aria-valuemax={track.durationSec}
            >
              <div
                className="scrubber-fill"
                style={{ width: `${(currentTime / track.durationSec) * 100}%` }}
              />
            </div>
            <div className="scrubber-times">
              <span>{formatTime(currentTime)}</span>
              <span>{track.durationStr}</span>
            </div>
          </div>

          <button
            type="button"
            className="social-circle-btn"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <IconVolumeMute size={16} /> : <IconVolume size={16} />}
          </button>
        </div>

        <div className="track-switcher">
          <div className="track-dots">
            {TRACKS.map((t, idx) => (
              <button
                type="button"
                key={t.id}
                className={`dot-btn${index === idx ? ' active' : ''}`}
                onClick={() => switchTrack(idx)}
                aria-label={`Select ${t.title}`}
              />
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              className="social-circle-btn"
              onClick={() => switchTrack((index - 1 + TRACKS.length) % TRACKS.length)}
              aria-label="Previous Track"
            >
              <IconChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="social-circle-btn"
              onClick={() => switchTrack((index + 1) % TRACKS.length)}
              aria-label="Next Track"
            >
              <IconChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
