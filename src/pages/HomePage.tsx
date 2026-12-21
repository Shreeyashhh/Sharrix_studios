import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { AudioPlayer } from '../components/AudioPlayer';
import { ReviewsSlider } from '../components/ReviewsSlider';
import { Reveal } from '../components/Reveal';
import { SectionIndex, SectionItem } from '../components/SectionIndex';
import { useBookingModal } from '../context/BookingModalContext';
import { getStudioProfile } from '../lib/config';
import { IconArrowUpRight, IconMap, IconNavigation, IconPhone } from '../components/Icons';

const SECTION_ITEMS: SectionItem[] = [
  { id: 'home', num: '01', label: 'Studio' },
  { id: 'services', num: '02', label: 'Services' },
  { id: 'listen', num: '03', label: 'Listening' },
  { id: 'reviews', num: '04', label: 'Voices' },
  { id: 'location', num: '05', label: 'Visit' },
];

const CORE_SERVICES = [
  {
    num: '01',
    title: 'Recording Sessions',
    meta: '₹1,000 / Hour',
    tagline: 'Neumann TLM 103 vocal & instrument tracking',
    desc: 'Step into an acoustically treated booth built for emotional, noise-free takes. Track singles, covers, voiceovers, and acoustic layers with real-time engineer guidance—and leave with clean, organized 24-bit stems ready for the mix.',
    specs: ['₹1,000 per hour', 'Neumann TLM 103', 'Treated vocal booth', '24-bit / 96kHz WAV'],
    actionLabel: 'Book Session',
    actionMode: 'Recording Sessions',
    featured: true,
  },
  {
    num: '02',
    title: 'Music Production',
    meta: 'Custom Scope',
    tagline: 'From a rough voice note to a finished arrangement',
    desc: 'Bring a hummed melody, lyrics, or a reference mood. We shape harmony, drums, live-feeling textures, and modern sound design around your vocal range so every section hits with intention and commercial polish.',
    specs: ['Original arrangements', 'Bespoke sound design', 'Vocal & chord direction', 'Full multi-track stems'],
    actionLabel: 'Enquire',
    actionMode: 'Enquiry',
    featured: false,
  },
  {
    num: '03',
    title: 'Mix & Master',
    meta: 'Release Ready',
    tagline: 'Translation across earbuds, cars & club rigs',
    desc: 'Surgical EQ, controlled low-end, natural pitch alignment, and balanced stereo depth. Every master is loudness-tuned to Spotify, Apple Music, and YouTube targets without sacrificing punch or headroom.',
    specs: ['Dynamic EQ & tone', 'Natural vocal tuning', 'Wide stereo imaging', 'LUFS streaming master'],
    actionLabel: 'Enquire',
    actionMode: 'Enquiry',
    featured: false,
  },
];

export function HomePage() {
  const { openBooking } = useBookingModal();
  const studio = getStudioProfile();
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);

  // Cinema-style scroll-scrub exit on the monumental hero headline
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      const max = Math.max(480, window.innerHeight * 0.9);
      if (y <= max) {
        const p = Math.min(1, y / max);
        if (line1Ref.current) {
          line1Ref.current.style.transform = `translate3d(${(-p * 46).toFixed(1)}px, ${(-p * 20).toFixed(1)}px, 0)`;
        }
        if (line2Ref.current) {
          line2Ref.current.style.transform = `translate3d(${(p * 46).toFixed(1)}px, ${(-p * 20).toFixed(1)}px, 0)`;
        }
        if (heroCopyRef.current) {
          heroCopyRef.current.style.opacity = String(Math.max(0.22, 1 - p * 0.82));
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
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <Layout>
      <SectionIndex items={SECTION_ITEMS} />

      <main className="page-main">
        {/* 1. MONUMENTAL FULL-SCREEN HERO */}
        <section className="hero-editorial hero-centered" id="home">
          <div className="container-wide">
            <div className="hero-copy-centered" ref={heroCopyRef}>
              <span className="eyebrow center hero-fade" style={{ animationDelay: '0.06s' }}>
                Sharrix Studios
              </span>

              <h1 className="hero-headline hero-headline-monumental">
                <span className="hero-scrub-line" ref={line1Ref}>
                  <span className="mask-line">
                    <span className="mask-line-inner" style={{ animationDelay: '0.14s' }}>
                      Where sound
                    </span>
                  </span>
                </span>
                <span className="hero-scrub-line" ref={line2Ref}>
                  <span className="mask-line">
                    <span className="mask-line-inner" style={{ animationDelay: '0.28s' }}>
                      becomes <span className="accent-text">art.</span>
                    </span>
                  </span>
                </span>
              </h1>

              <p className="hero-lead hero-lead-wide hero-fade" style={{ animationDelay: '0.44s' }}>
                Music production, Neumann TLM 103 recording, audio academics, and worldwide
                distribution, crafted in Pune.
              </p>

              <div className="hero-cta-row hero-fade" style={{ animationDelay: '0.56s' }}>
                <Link to="/booking" className="btn btn-primary btn-lg">
                  Book Session
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-lg"
                  onClick={() => openBooking('Enquiry')}
                >
                  Make an Enquiry
                </button>
              </div>

              <div className="hero-meta-strip hero-fade" style={{ animationDelay: '0.68s' }}>
                <div className="hero-meta-item">
                  <span className="hero-meta-value">TLM 103</span>
                  <span className="hero-meta-label">Vocal Chain</span>
                </div>
                <div className="hero-meta-item">
                  <span className="hero-meta-value">100+</span>
                  <span className="hero-meta-label">Releases</span>
                </div>
                <div className="hero-meta-item">
                  <span className="hero-meta-value">Pune</span>
                  <span className="hero-meta-label">Thergaon</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. CORE SERVICES — Animated hairline ledger */}
        <section className="section surface-white section-layered" id="services">
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <Reveal><span className="eyebrow">Services</span></Reveal>
                <Reveal variant="mask" delay={80}>
                  <h2 className="section-title">Everything your record needs.</h2>
                </Reveal>
                <Reveal delay={130}>
                  <p className="section-subtitle">
                    Honest hourly rates, calibrated acoustics, and an engineering workflow focused
                    on taking your idea from the first take to global streaming.
                  </p>
                </Reveal>
              </div>
              <Reveal delay={140}>
                <Link to="/services" className="btn btn-secondary btn-sm">
                  All Services <IconArrowUpRight size={14} />
                </Link>
              </Reveal>
            </div>

            <div className="services-ledger">
              {CORE_SERVICES.map((srv, idx) => (
                <Reveal key={srv.num} variant="line" delay={idx * 90}>
                  <div className={`service-row${srv.featured ? ' featured' : ''}`}>
                    <span className="service-row-num">{srv.num}</span>
                    <div className="service-row-title">
                      <span className="service-row-meta">{srv.meta}</span>
                      <h3>{srv.title}</h3>
                      <span className="service-row-tagline">{srv.tagline}</span>
                    </div>
                    <div className="service-row-content">
                      <p className="service-row-desc">{srv.desc}</p>
                      <div className="service-specs">
                        {srv.specs.map((spec) => (
                          <span className="service-spec" key={spec}>
                            <span className="service-spec-dot" />
                            <span>{spec}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="service-row-action">
                      <button
                        type="button"
                        className={`btn ${srv.featured ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() => openBooking(srv.actionMode)}
                      >
                        {srv.actionLabel}
                      </button>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. SELECTED STUDIO FEATURE */}
        <section className="section surface-soft section-layered" id="listen">
          <div className="container">
            <div className="section-header-center">
              <Reveal><span className="eyebrow center">Listening Room</span></Reveal>
              <Reveal variant="mask" delay={80}>
                <h2 className="section-title">Selected Studio Cuts</h2>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <AudioPlayer />
            </Reveal>
          </div>
        </section>

        {/* 4. REVIEWS */}
        <section className="section surface-white section-layered" id="reviews">
          <div className="container">
            <div className="section-header-center">
              <Reveal><span className="eyebrow center">Client Voices</span></Reveal>
              <Reveal variant="mask" delay={80}>
                <h2 className="section-title">Trusted by Artists</h2>
              </Reveal>
            </div>
            <Reveal delay={120}>
              <ReviewsSlider />
            </Reveal>
          </div>
        </section>

        {/* 5. VISIT */}
        <section className="section section-layered" id="location">
          <div className="container">
            <div className="location-grid">
              <div className="location-info" style={{ height: '100%' }}>
                <Reveal><span className="eyebrow">Visit Us</span></Reveal>
                <Reveal variant="mask" delay={80}>
                  <h2 className="section-title" style={{ fontSize: 'clamp(1.9rem, 3vw, 2.75rem)' }}>
                    Pimpri-Chinchwad, Pune
                  </h2>
                </Reveal>
                <Reveal delay={140}>
                  <div className="location-address">
                    <h4 style={{ fontSize: '1.05rem', marginBottom: '0.35rem' }}>{studio.name}</h4>
                    <p style={{ fontSize: '0.94rem', lineHeight: 1.65 }}>{studio.address}</p>
                  </div>
                </Reveal>
                <Reveal delay={200}>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <a href={studio.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                      <IconMap size={15} />
                      <span>Open Maps</span>
                    </a>
                    <a href={studio.directionsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      <IconNavigation size={15} />
                      <span>Directions</span>
                    </a>
                    <a href={`tel:${studio.phone.replace(/\s+/g, '')}`} className="btn btn-secondary btn-sm">
                      <IconPhone size={14} />
                      <span>{studio.phone}</span>
                    </a>
                  </div>
                </Reveal>
              </div>

              <Reveal variant="curtain" delay={140}>
                <div className="location-map" style={{ height: '100%' }}>
                  <iframe
                    src={studio.mapEmbedUrl}
                    title="Sharrix Studios Location Map"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
