import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { ParallaxFrame } from '../components/ParallaxFrame';
import { useBookingModal } from '../context/BookingModalContext';
import { IconCheck } from '../components/Icons';

const PROGRAMS = [
  {
    id: 'foundation',
    level: 'Foundation • 6 Weeks',
    title: 'Music Production Essentials',
    price: '₹18,000',
    desc: 'Learn DAW workflow, rhythm programming, harmony, and arranging complete songs from scratch inside a working studio.',
    highlighted: false,
    features: [
      'DAW setup, MIDI & drum programming',
      'Chord progressions & song structure',
      'Sound selection & basic vocal tracking',
      'Finish one complete original demo track',
    ],
  },
  {
    id: 'diploma',
    level: 'Signature • 12 Weeks',
    title: 'Complete Producer & Engineer Program',
    price: '₹42,000',
    desc: 'Our flagship small-batch mentorship covering modern production, Neumann vocal recording, mixing, and streaming-ready mastering.',
    highlighted: true,
    features: [
      'Full arrangement, sound design & synthesis',
      'Vocal tracking on Neumann TLM 103',
      'EQ, compression, spatial FX & loudness',
      'Portfolio review + release preparation',
    ],
  },
  {
    id: 'mix-master',
    level: 'Specialist • 4 Weeks',
    title: 'Mixing & Mastering Lab',
    price: '₹15,000',
    desc: 'Sharpen your ear on real multi-tracks with surgical EQ, vocal tuning, dynamic control, and commercial loudness targets.',
    highlighted: false,
    features: [
      'Session prep, gain staging & cleanup',
      'Natural vocal tuning & bus processing',
      'Stereo imaging & translation checks',
      'Spotify & Apple Music loudness standards',
    ],
  },
];

const FORMAT_POINTS = [
  {
    num: '01',
    title: 'Small Batch Sizes',
    desc: 'Maximum 4 students per batch so every learner gets direct time at the desk and vocal booth.',
  },
  {
    num: '02',
    title: 'Real Studio Sessions',
    desc: 'Train on the same acoustic rooms, monitors, and microphones used for commercial releases.',
  },
  {
    num: '03',
    title: 'Mentor Feedback',
    desc: 'Weekly 1-on-1 track critiques from Siddhant Kandalkar focused on practical release quality.',
  },
  {
    num: '04',
    title: 'Studio Hours Included',
    desc: 'Supervised practice hours to record, mix, and finalize your graduation project.',
  },
];

export function AcademicsPage() {
  const { openBooking } = useBookingModal();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">Sharrix Academics</span>
                <h1 className="section-title">
                  Learn Music Production Inside a Real Studio
                </h1>
                <p className="section-subtitle">
                  Practical, mentorship-led audio courses in Pimpri-Chinchwad built for aspiring
                  producers, independent artists, and engineers ready to release commercial music.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openBooking('Enquiry')}
              >
                Request Syllabus
              </button>
            </div>

            <div className="editorial-cards-grid">
              {PROGRAMS.map((prog) => (
                <div
                  key={prog.id}
                  className={`editorial-card${prog.highlighted ? ' highlighted' : ''}`}
                >
                  <div>
                    <span className="card-meta">{prog.level}</span>
                    <h3>{prog.title}</h3>
                    <p style={{ marginTop: '0.75rem', fontSize: '0.94rem', lineHeight: 1.6 }}>
                      {prog.desc}
                    </p>
                  </div>

                  <div>
                    <div className="card-price" style={{ marginBottom: '1.15rem' }}>
                      {prog.price}
                    </div>
                    <div className="card-divider">
                      {prog.features.map((feat) => (
                        <div className="card-feature" key={feat}>
                          <IconCheck size={15} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: '1.5rem' }}>
                      <button
                        type="button"
                        className={`btn ${prog.highlighted ? 'btn-on-orange' : 'btn-secondary'}`}
                        style={{ width: '100%' }}
                        onClick={() => openBooking('Enquiry')}
                      >
                        Enquire for Next Batch
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section surface-white">
          <div className="container">
            <div className="editorial-split no-margin">
              <Reveal variant="curtain">
                <ParallaxFrame className="editorial-media" intensity={24}>
                  <img
                    src="/assets/console.png"
                    alt="Mixing console used in Sharrix Academics sessions"
                    loading="lazy"
                    decoding="async"
                  />
                </ParallaxFrame>
              </Reveal>

              <div className="editorial-body">
                <span className="eyebrow">How You Learn</span>
                <h2 className="section-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.75rem)' }}>
                  Less Theory Slides. More Time Behind the Desk.
                </h2>
                <p>
                  Every session combines structured listening, live project breakdowns, and
                  hands-on recording so you leave with finished tracks—not just notes.
                </p>
                <div className="pillars-grid" style={{ gridTemplateColumns: '1fr 1fr', border: 'none', borderTop: '1px solid var(--line)', marginTop: '0.5rem' }}>
                  {FORMAT_POINTS.map((pt) => (
                    <div
                      key={pt.num}
                      style={{
                        padding: '1.25rem 1rem 0.75rem 0',
                        borderBottom: '1px solid var(--line)',
                      }}
                    >
                      <span className="pillar-num">{pt.num}</span>
                      <h4 style={{ fontSize: '1.05rem', margin: '0.35rem 0' }}>{pt.title}</h4>
                      <p style={{ fontSize: '0.86rem', lineHeight: 1.55 }}>{pt.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div>
                <h2>Ready to start your next batch?</h2>
                <p>
                  Visit the studio in Thergaon for a quick walkthrough and choose the program that
                  fits your goals and schedule.
                </p>
              </div>
              <div className="cta-actions">
                <button
                  type="button"
                  className="btn btn-on-orange btn-lg"
                  onClick={() => openBooking('Enquiry')}
                >
                  Book a Consultation
                </button>
                <Link
                  to="/services"
                  className="btn btn-outline-light btn-lg"
                >
                  View Studio Services
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
