import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { useBookingModal } from '../context/BookingModalContext';
import { DEFAULT_SERVICES, fetchServices, ServiceItemRecord } from '../lib/supabase';

const WHY_US = [
  { num: '01', title: 'Reference-Grade Gear', desc: 'Neumann microphones, calibrated monitoring, and industry-standard preamps and processing.' },
  { num: '02', title: 'Treated Acoustics', desc: 'Custom absorption and bass trapping built for clean, warm vocal capture with zero bleed.' },
  { num: '03', title: 'Commercial Mixing', desc: 'Balanced low-end, clarity, and stereo width engineered for radio and streaming.' },
  { num: '04', title: 'Creative Direction', desc: 'Producers who help refine arrangements, chord progressions, and song dynamics.' },
  { num: '05', title: 'Modern Sound Design', desc: 'Custom synths, layered textures, and punchy percussion crafted for each artist.' },
  { num: '06', title: 'Guided Tracking', desc: 'Calm coaching on phrasing, harmonies, and emotion inside the booth.' },
  { num: '07', title: 'Reliable Delivery', desc: 'Structured turnaround times with stems, mixes, and revision checkpoints.' },
  { num: '08', title: 'Streaming Masters', desc: 'High-resolution 24-bit WAV exports verified for Spotify, Apple Music, and YouTube.' },
];

export function ServicesPage() {
  const { openBooking } = useBookingModal();
  const [services, setServices] = useState<ServiceItemRecord[]>(DEFAULT_SERVICES);

  useEffect(() => {
    fetchServices()
      .then((list) => setServices(list.filter((s) => s.is_active)))
      .catch(() => setServices(DEFAULT_SERVICES));
  }, []);

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">Services</span>
                <h1 className="section-title">Production, Recording &amp; Mastering</h1>
                <p className="section-subtitle">
                  Comprehensive audio engineering designed around independent artists, vocalists,
                  and creators who want release-ready clarity.
                </p>
              </div>
              <Link to="/booking" className="btn btn-primary">
                Book Session
              </Link>
            </div>

            <div className="services-ledger">
              {services.map((srv, idx) => (
                <Reveal key={srv.id} variant="line" delay={idx * 85}>
                  <div className={`service-row${srv.is_popular ? ' featured' : ''}`}>
                    <span className="service-row-num">{srv.number}</span>
                    <div className="service-row-title">
                      <h3>{srv.title}</h3>
                      <span className="service-row-tagline">{srv.intro}</span>
                    </div>
                    <div className="service-row-content">
                      <p className="service-row-desc">{srv.description}</p>
                      <div className="service-specs">
                        {srv.features.map((feat) => (
                          <span className="service-spec" key={feat}>
                            <span className="service-spec-dot" />
                            <span>{feat}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="service-row-action">
                      <button
                        type="button"
                        className={`btn ${srv.is_popular ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                        onClick={() =>
                          openBooking(
                            srv.title.toLowerCase().includes('recording')
                              ? 'Recording Sessions'
                              : 'Enquiry'
                          )
                        }
                      >
                        {srv.title.toLowerCase().includes('recording') ? 'Book Session' : 'Enquire'}
                      </button>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section surface-white" id="why-us">
          <div className="container">
            <div className="section-header-stack" style={{ marginBottom: '2.5rem' }}>
              <span className="eyebrow">Standards</span>
              <h2 className="section-title">Built for Serious Releases</h2>
            </div>

            <div className="steps-horizontal" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
              {WHY_US.map((item) => (
                <div className="step-block" key={item.num} style={{ paddingBottom: '1.5rem', borderBottom: '1px solid var(--line)' }}>
                  <span className="step-block-num">{item.num}</span>
                  <h4>{item.title}</h4>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div>
                <h2>Ready to reserve your session?</h2>
                <p>Select Recording Sessions (₹1,000/hour) to lock a slot or submit a quick project enquiry.</p>
              </div>
              <div className="cta-actions">
                <Link to="/booking" className="btn btn-on-orange btn-lg">Book Session</Link>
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
