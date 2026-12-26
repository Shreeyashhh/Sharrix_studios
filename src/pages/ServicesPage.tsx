import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { useBookingModal } from '../context/BookingModalContext';
import { DEFAULT_SERVICES, fetchServices, ServiceItemRecord } from '../lib/supabase';
import {
  IconArrowUpRight,
  IconAward,
  IconCheck,
  IconClock,
  IconDisc,
  IconLightbulb,
  IconMic,
  IconSliders,
  IconSparkles,
  IconVolume,
} from '../components/Icons';

const WHY_US = [
  {
    num: '01',
    title: 'Reference-Grade Gear',
    desc: 'Neumann TLM 103 & Rode NT1 5th Gen microphones, calibrated monitoring, and clean preamps.',
    Icon: IconMic,
  },
  {
    num: '02',
    title: 'Treated Acoustics',
    desc: 'Custom absorption and bass trapping built for clean, warm vocal capture with zero bleed.',
    Icon: IconVolume,
  },
  {
    num: '03',
    title: 'Commercial Mixing',
    desc: 'Balanced low-end, clarity, and stereo width engineered for radio and streaming.',
    Icon: IconSliders,
  },
  {
    num: '04',
    title: 'Creative Direction',
    desc: 'Producers who help refine arrangements, chord progressions, and song dynamics.',
    Icon: IconLightbulb,
  },
  {
    num: '05',
    title: 'Modern Sound Design',
    desc: 'Custom synths, layered textures, and punchy percussion crafted for each artist.',
    Icon: IconSparkles,
  },
  {
    num: '06',
    title: 'Guided Tracking',
    desc: 'Calm coaching on phrasing, harmonies, and emotion inside the vocal booth.',
    Icon: IconAward,
  },
  {
    num: '07',
    title: 'Reliable Delivery',
    desc: 'Structured turnaround times with stems, mixes, and revision checkpoints.',
    Icon: IconClock,
  },
  {
    num: '08',
    title: 'Streaming Masters',
    desc: 'High-resolution 24-bit WAV exports verified for Spotify, Apple Music, and YouTube.',
    Icon: IconDisc,
  },
];

export function getServiceSlug(title: string): string {
  const t = title.toLowerCase();
  if (t.includes('recording')) return 'recording-sessions';
  if (t.includes('mix')) return 'mix-and-master';
  if (t.includes('production')) return 'music-production';
  return t.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * Guarantees Recording Sessions sits in the middle (index 1) of the 3-card layout.
 */
function orderServicesWithRecordingCenter(list: ServiceItemRecord[]): ServiceItemRecord[] {
  const rec = list.find((s) => s.title.toLowerCase().includes('recording'));
  if (!rec || list.length < 3) return list;
  const others = list.filter((s) => s.id !== rec.id);
  const mid = Math.floor(list.length / 2);
  const ordered = [...others];
  ordered.splice(mid, 0, rec);
  return ordered;
}

export function ServicesPage() {
  const navigate = useNavigate();
  const { openBooking } = useBookingModal();
  const [services, setServices] = useState<ServiceItemRecord[]>(() =>
    orderServicesWithRecordingCenter(DEFAULT_SERVICES)
  );

  useEffect(() => {
    fetchServices()
      .then((list) => {
        const active = list.filter((s) => s.is_active);
        setServices(orderServicesWithRecordingCenter(active.length ? active : DEFAULT_SERVICES));
      })
      .catch(() => setServices(orderServicesWithRecordingCenter(DEFAULT_SERVICES)));
  }, []);

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">Services</span>
                <h1 className="section-title">Popular Services</h1>
                <p className="section-subtitle">
                  Tap any card below to view studio photos and listen to raw demo tracks from that
                  workflow.
                </p>
              </div>
              <Link to="/booking" className="btn btn-primary">
                Book Session
              </Link>
            </div>

            {/* 3-card layout with Recording Sessions guaranteed in the middle */}
            <div className="editorial-cards-grid">
              {services.map((srv, idx) => {
                const isRecording = srv.title.toLowerCase().includes('recording');
                const highlighted = isRecording;
                const slug = getServiceSlug(srv.title);
                const detailPath = `/services/${slug}`;
                const displayNum = String(idx + 1).padStart(2, '0');

                return (
                  <Reveal key={srv.id} delay={idx * 80}>
                    <div
                      role="link"
                      tabIndex={0}
                      className={`editorial-card service-clickable-card${highlighted ? ' highlighted' : ''}`}
                      style={{ height: '100%' }}
                      onClick={() => navigate(detailPath)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          navigate(detailPath);
                        }
                      }}
                    >
                      <div>
                        <div className="service-card-meta-row">
                          <span className="card-meta">
                            {displayNum} &bull; {isRecording ? 'From ₹800 / hr' : 'Custom Scope'}
                          </span>
                          <span className="service-card-open-hint">
                            Explore <IconArrowUpRight size={13} />
                          </span>
                        </div>
                        <h3>{srv.title}</h3>
                        <p style={{ marginTop: '0.7rem', fontSize: '0.94rem', lineHeight: 1.6 }}>
                          {srv.intro}
                        </p>
                        <p
                          style={{
                            marginTop: '0.55rem',
                            fontSize: '0.88rem',
                            lineHeight: 1.6,
                            opacity: 0.9,
                          }}
                        >
                          {srv.description}
                        </p>
                      </div>

                      <div>
                        <div className="card-divider">
                          {srv.features.map((feat) => (
                            <div className="card-feature" key={feat}>
                              <IconCheck size={15} />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                        <div className="service-card-actions-row">
                          <Link
                            to={detailPath}
                            className={`btn ${highlighted ? 'btn-outline-light' : 'btn-secondary'}`}
                            style={{ flex: 1 }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            Photos &amp; Raw Tracks
                          </Link>
                          <button
                            type="button"
                            className={`btn ${highlighted ? 'btn-on-orange' : 'btn-primary'}`}
                            style={{ flex: 1 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              openBooking(isRecording ? 'Recording Sessions' : 'Enquiry');
                            }}
                          >
                            {isRecording ? 'Book Session' : 'Enquire'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section surface-white" id="why-us">
          <div className="container">
            <div className="section-header-stack" style={{ marginBottom: '2.5rem' }}>
              <span className="eyebrow">Standards</span>
              <h2 className="section-title">Built for Serious Releases</h2>
            </div>

            <div className="standards-icon-grid">
              {WHY_US.map((item, idx) => {
                const Icon = item.Icon;
                return (
                  <Reveal key={item.num} delay={idx * 45}>
                    <div className="standard-hover-card">
                      <div className="standard-card-top">
                        <div className="standard-icon-box" aria-hidden="true">
                          <Icon size={20} />
                        </div>
                        <span className="standard-num">{item.num}</span>
                      </div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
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
                <h2>Ready to reserve your session?</h2>
                <p>
                  Choose Beginner (Rode NT1 5th Gen — ₹800/hr) or Advance (Neumann TLM 103 —
                  ₹1,000/hr), or submit a project enquiry.
                </p>
              </div>
              <div className="cta-actions">
                <Link to="/booking" className="btn btn-on-orange btn-lg">
                  Book Session
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-light btn-lg"
                  onClick={() => openBooking('Enquiry')}
                >
                  Send Enquiry
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
