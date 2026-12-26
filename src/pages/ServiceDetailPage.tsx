import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { LightboxModal } from '../components/LightboxModal';
import { useBookingModal } from '../context/BookingModalContext';
import { IconArrowLeft, IconCheck } from '../components/Icons';
import type { GalleryItemRecord } from '../lib/supabase';

interface RawTrack {
  id: string;
  title: string;
  tag: string;
  bpm: string;
  durationSec: number;
  durationLabel: string;
  notes: string;
  /** Optional real audio file in /public/audio/... — falls back to live studio preview synth */
  audioUrl?: string;
  chordHz: number[];
}

interface ServiceDetailConfig {
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  rateBadge: string;
  bookingMode: 'Recording Sessions' | 'Enquiry';
  ctaLabel: string;
  highlights: string[];
  images: GalleryItemRecord[];
  tracks: RawTrack[];
}

const SERVICE_DETAILS: Record<string, ServiceDetailConfig> = {
  'music-production': {
    slug: 'music-production',
    eyebrow: 'Service 01',
    title: 'Music Production',
    subtitle:
      'Original arrangements, modern synthesis, drum programming, and full multi-track stems built from your voice notes or lyrics.',
    rateBadge: 'Custom Project Scope',
    bookingMode: 'Enquiry',
    ctaLabel: 'Enquire for Production',
    highlights: [
      'Full song arrangement tailored to your vocal range',
      'Custom drums, basslines, pads, and ear-candy transitions',
      'Live collaboration & revision checkpoints',
      'Clean 24-bit multi-track stems exported for mixing',
    ],
    images: [
      { id: 'mp1', title: 'Production Suite & Sound Design Desk', category: 'Production', image_url: '/assets/album1.png', is_published: true },
      { id: 'mp2', title: 'Control Room Monitoring Environment', category: 'Control Room', image_url: '/assets/hero.png', is_published: true },
      { id: 'mp3', title: 'Console Routing & Stem Prep', category: 'Arrangement', image_url: '/assets/console.png', is_published: true },
    ],
    tracks: [
      {
        id: 'mp-t1',
        title: 'Midnight Trap Sketch (Raw Beat)',
        tag: 'Instrumental Stem',
        bpm: '138 BPM',
        durationSec: 112,
        durationLabel: '1:52',
        notes: 'Unmixed drum bus, 808 sub, and dark bell lead before vocal tracking.',
        chordHz: [146.83, 174.61, 220.0, 261.63],
      },
      {
        id: 'mp-t2',
        title: 'Thergaon Lo-Fi Keys (Arrangement)',
        tag: 'Raw Keys & Rhodes',
        bpm: '86 BPM',
        durationSec: 138,
        durationLabel: '2:18',
        notes: 'Electric piano chord progression with subtle tape warmth and rimshot groove.',
        chordHz: [196.0, 246.94, 293.66, 369.99],
      },
      {
        id: 'mp-t3',
        title: 'Punjabi Pop Hook Rough Draft',
        tag: 'Synth + Percussion',
        bpm: '104 BPM',
        durationSec: 96,
        durationLabel: '1:36',
        notes: 'Early structural bounce prepared for reference vocal recording.',
        chordHz: [164.81, 196.0, 246.94, 329.63],
      },
    ],
  },
  'recording-sessions': {
    slug: 'recording-sessions',
    eyebrow: 'Service 02 • Signature',
    title: 'Recording Sessions',
    subtitle:
      'Step into an acoustically isolated booth with your choice of Beginner (Rode NT1 5th Gen — ₹800/hr) or Advance (Neumann TLM 103 — ₹1,000/hr).',
    rateBadge: '₹800 / hr Beginner • ₹1,000 / hr Advance',
    bookingMode: 'Recording Sessions',
    ctaLabel: 'Book Recording Session',
    highlights: [
      'Beginner Package: Rode NT1 5th Gen (₹800/hr)',
      'Advance Package: Neumann TLM 103 (₹1,000/hr)',
      'Whisper-quiet treated vocal booth with zero room bleed',
      'Engineer-guided takes & 24-bit / 96kHz WAV exports',
    ],
    images: [
      { id: 'rs1', title: 'Acoustic Vocal Booth — Neumann TLM 103', category: 'Advance Suite', image_url: '/assets/booth.png', is_published: true },
      { id: 'rs2', title: 'Control Room Talkback & Monitoring', category: 'Studio A', image_url: '/assets/hero.png', is_published: true },
      { id: 'rs3', title: 'Tracking Desk & Preamp Chain', category: 'Signal Chain', image_url: '/assets/console.png', is_published: true },
    ],
    tracks: [
      {
        id: 'rs-t1',
        title: 'Dry Vocal Take — Neumann TLM 103 (Raw)',
        tag: 'Advance Mic • Unprocessed',
        bpm: '92 BPM',
        durationSec: 84,
        durationLabel: '1:24',
        notes: 'Straight out of the vocal booth with zero EQ, compression, or tuning applied.',
        chordHz: [220.0, 261.63, 329.63, 392.0],
      },
      {
        id: 'rs-t2',
        title: 'Acoustic Cover Take — Rode NT1 5th Gen',
        tag: 'Beginner Mic • Raw Take',
        bpm: '78 BPM',
        durationSec: 105,
        durationLabel: '1:45',
        notes: 'Ultra-low-noise condenser capture suited for reels, covers, and intimate vocals.',
        chordHz: [174.61, 220.0, 261.63, 349.23],
      },
      {
        id: 'rs-t3',
        title: 'Rap Verse Double & Ad-Lib Stack (Raw)',
        tag: 'Booth Session',
        bpm: '124 BPM',
        durationSec: 68,
        durationLabel: '1:08',
        notes: 'Lead dry verse paired with panned left/right hype doubles prior to mixing.',
        chordHz: [130.81, 155.56, 196.0, 233.08],
      },
    ],
  },
  'mix-and-master': {
    slug: 'mix-and-master',
    eyebrow: 'Service 03',
    title: 'Mix & Master',
    subtitle:
      'Surgical EQ, natural vocal tuning, tight low-end control, and LUFS-calibrated mastering built to translate across every speaker system.',
    rateBadge: 'Streaming-Ready Delivery',
    bookingMode: 'Enquiry',
    ctaLabel: 'Enquire for Mix & Master',
    highlights: [
      'Dynamic EQ, de-essing & transparent vocal tuning',
      'Stereo imaging and reverb/delay depth automation',
      'Punchy low-end phase alignment with 808s and kicks',
      'Final 24-bit WAV masters tuned for Spotify & Apple Music',
    ],
    images: [
      { id: 'mm1', title: 'Mixing Console & Precision Outboard', category: 'Mixing', image_url: '/assets/console.png', is_published: true },
      { id: 'mm2', title: 'Reference Listening Position', category: 'Mastering', image_url: '/assets/hero.png', is_published: true },
      { id: 'mm3', title: 'Final Export & QC Session', category: 'Delivery', image_url: '/assets/album1.png', is_published: true },
    ],
    tracks: [
      {
        id: 'mm-t1',
        title: 'Pre-Mix Raw Bounce vs Polished Headroom',
        tag: 'Raw Stem Check',
        bpm: '98 BPM',
        durationSec: 120,
        durationLabel: '2:00',
        notes: 'Balanced static fader reference prepared before surgical EQ and compression.',
        chordHz: [196.0, 233.08, 293.66, 349.23],
      },
      {
        id: 'mm-t2',
        title: 'Vocal Chain Dry Bus (Before Tuning)',
        tag: 'Raw Vocal Bus',
        bpm: '110 BPM',
        durationSec: 76,
        durationLabel: '1:16',
        notes: 'Unprocessed lead group ready for de-essing, saturation, and parallel compression.',
        chordHz: [261.63, 311.13, 392.0, 466.16],
      },
      {
        id: 'mm-t3',
        title: 'Master Reference Print (-14 LUFS Target)',
        tag: 'Final Stereo Print',
        bpm: '128 BPM',
        durationSec: 144,
        durationLabel: '2:24',
        notes: 'Loudness-normalized streaming master preview checked for mono compatibility.',
        chordHz: [146.83, 220.0, 261.63, 329.63],
      },
    ],
  },
};

function formatClock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ServiceDetailPage() {
  const { slug = '' } = useParams();
  const detail = SERVICE_DETAILS[slug];
  const { openBooking } = useBookingModal();

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);
  const pulseTimerRef = useRef<number | null>(null);

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (pulseTimerRef.current) {
      window.clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    oscsRef.current.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    oscsRef.current = [];
    if (ctxRef.current) {
      try {
        ctxRef.current.close();
      } catch {
        // ignore
      }
      ctxRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopPlayback();
  }, [stopPlayback, slug]);

  // Reset track playback when navigating between services
  useEffect(() => {
    stopPlayback();
    setActiveTrackId(null);
    setIsPlaying(false);
    setElapsed(0);
  }, [slug, stopPlayback]);

  const startSynthPreview = useCallback((track: RawTrack) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      master.gain.value = 0.035;
      filter.connect(master);
      master.connect(ctx.destination);

      const oscs = track.chordHz.map((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        const subGain = ctx.createGain();
        subGain.gain.value = idx === 0 ? 0.45 : 0.25;
        osc.connect(subGain);
        subGain.connect(filter);
        osc.start();
        return osc;
      });

      // Gentle rhythmic breathing to feel like a live studio pad loop
      let step = 0;
      pulseTimerRef.current = window.setInterval(() => {
        step += 1;
        const now = ctx.currentTime;
        const target = step % 2 === 0 ? 0.042 : 0.016;
        master.gain.setTargetAtTime(target, now, 0.22);
        filter.frequency.setTargetAtTime(step % 4 === 0 ? 1350 : 720, now, 0.28);
      }, 650);

      ctxRef.current = ctx;
      oscsRef.current = oscs;
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    if (!isPlaying || !activeTrackId || !detail) return;
    const track = detail.tracks.find((t) => t.id === activeTrackId);
    if (!track) return;

    const id = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= track.durationSec) {
          stopPlayback();
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, activeTrackId, detail, stopPlayback]);

  if (!detail) {
    return <Navigate to="/services" replace />;
  }

  const handleToggleTrack = (track: RawTrack) => {
    if (activeTrackId === track.id && isPlaying) {
      stopPlayback();
      setIsPlaying(false);
      return;
    }

    stopPlayback();
    setActiveTrackId(track.id);
    setElapsed(0);
    setIsPlaying(true);

    if (track.audioUrl) {
      const audio = new Audio(track.audioUrl);
      audioRef.current = audio;
      audio.play().catch(() => startSynthPreview(track));
    } else {
      startSynthPreview(track);
    }
  };

  const handleScrub = (track: RawTrack, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const sec = Math.floor(ratio * track.durationSec);
    if (activeTrackId !== track.id) {
      handleToggleTrack(track);
    }
    setElapsed(sec);
    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime = ratio * audioRef.current.duration;
    }
  };

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.25rem' }}>
          <div className="container">
            <Link to="/services" className="btn btn-secondary btn-sm" style={{ marginBottom: '1.75rem' }}>
              <IconArrowLeft size={15} />
              <span>All Services</span>
            </Link>

            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">{detail.eyebrow}</span>
                <h1 className="section-title">{detail.title}</h1>
                <p className="section-subtitle">{detail.subtitle}</p>
                <span className="rate-chip" style={{ marginTop: '0.35rem' }}>
                  {detail.rateBadge}
                </span>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => openBooking(detail.bookingMode)}
              >
                {detail.ctaLabel}
              </button>
            </div>

            <div className="service-detail-highlights">
              {detail.highlights.map((item) => (
                <div className="service-detail-pill" key={item}>
                  <IconCheck size={15} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Studio Photos Gallery */}
        <section className="section surface-white">
          <div className="container">
            <div className="section-header-stack" style={{ marginBottom: '2rem' }}>
              <Reveal><span className="eyebrow">Gallery</span></Reveal>
              <Reveal variant="mask" delay={70}>
                <h2 className="section-title" style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.45rem)' }}>
                  Inside the {detail.title} Setup
                </h2>
              </Reveal>
            </div>

            <div className="service-photos-grid">
              {detail.images.map((img, idx) => (
                <Reveal key={img.id} delay={idx * 80}>
                  <button
                    type="button"
                    className="service-photo-card"
                    onClick={() => setLightboxIdx(idx)}
                  >
                    <img src={img.image_url} alt={img.title} loading="lazy" decoding="async" />
                    <div className="service-photo-caption">
                      <span>{img.category}</span>
                      <strong>{img.title}</strong>
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Playable Raw Tracks */}
        <section className="section surface-soft">
          <div className="container">
            <div className="section-header-stack" style={{ marginBottom: '2rem' }}>
              <Reveal><span className="eyebrow">Raw Audio Previews</span></Reveal>
              <Reveal variant="mask" delay={70}>
                <h2 className="section-title" style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.45rem)' }}>
                  Raw Tracks &amp; Session Cuts
                </h2>
              </Reveal>
              <p className="section-subtitle">
                Click any track below to audition a live preview (replace with your studio stem
                files in <code>public/audio/</code> anytime).
              </p>
            </div>

            <div className="raw-tracks-list">
              {detail.tracks.map((track, idx) => {
                const active = activeTrackId === track.id;
                const playing = active && isPlaying;
                const progress = active ? (elapsed / track.durationSec) * 100 : 0;

                return (
                  <Reveal key={track.id} delay={idx * 70}>
                    <div className={`raw-track-row${active ? ' active' : ''}`}>
                      <button
                        type="button"
                        className="raw-track-play-btn"
                        onClick={() => handleToggleTrack(track)}
                        aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
                      >
                        {playing ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <rect x="6" y="4" width="4" height="16" rx="1" />
                            <rect x="14" y="4" width="4" height="16" rx="1" />
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'translateX(1px)' }}>
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        )}
                      </button>

                      <div className="raw-track-info">
                        <div className="raw-track-title-line">
                          <h4>{track.title}</h4>
                          <span className="raw-track-tag">{track.tag}</span>
                          <span className="raw-track-bpm">{track.bpm}</span>
                        </div>
                        <p className="raw-track-notes">{track.notes}</p>
                        <div
                          className="raw-track-scrubber"
                          role="slider"
                          aria-label={`Progress for ${track.title}`}
                          aria-valuenow={active ? elapsed : 0}
                          aria-valuemin={0}
                          aria-valuemax={track.durationSec}
                          onClick={(e) => handleScrub(track, e)}
                        >
                          <div className="raw-track-fill" style={{ width: `${progress}%` }} />
                        </div>
                      </div>

                      <div className="raw-track-meta">
                        {playing && (
                          <span className="raw-eq-bars" aria-hidden="true">
                            <span /><span /><span />
                          </span>
                        )}
                        <span className="raw-track-time">
                          {active ? formatClock(elapsed) : '0:00'} / {track.durationLabel}
                        </span>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div>
                <h2>Like what you hear? Let&apos;s cut your next record.</h2>
                <p>
                  {detail.slug === 'recording-sessions'
                    ? 'Pick Beginner (₹800/hr) or Advance (₹1,000/hr) and lock your hourly slot.'
                    : 'Send us a quick enquiry with your track mood and deadline.'}
                </p>
              </div>
              <div className="cta-actions">
                <button
                  type="button"
                  className="btn btn-on-orange btn-lg"
                  onClick={() => openBooking(detail.bookingMode)}
                >
                  {detail.ctaLabel}
                </button>
                <Link to="/services" className="btn btn-outline-light btn-lg">
                  Explore Other Services
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LightboxModal
        items={detail.images.map((img) => ({
          src: img.image_url,
          caption: `${img.title} — ${img.category}`,
        }))}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={(idx) => setLightboxIdx(idx)}
      />
    </Layout>
  );
}
