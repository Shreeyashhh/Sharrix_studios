import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { useBookingModal } from '../context/BookingModalContext';
import { IconCheck } from '../components/Icons';

const PLATFORMS = [
  'Spotify',
  'Apple Music',
  'YouTube Music',
  'JioSaavn',
  'Wynk',
  'Amazon Music',
  'Instagram Reels',
  'Deezer',
  'Tidal',
];

const PLANS = [
  {
    id: 'single',
    meta: 'Single Release',
    title: 'One Track Worldwide',
    price: '₹1,500',
    desc: 'Ideal for independent artists releasing a single with clean metadata, store delivery, and artwork validation.',
    highlighted: false,
    features: [
      'Delivery to 150+ global streaming stores',
      'ISRC & UPC code registration included',
      'Custom release date scheduling',
      'Artist profile linking & royalty reports',
    ],
  },
  {
    id: 'ep',
    meta: 'EP / Album Release',
    title: 'Full Project Rollout',
    price: '₹4,500',
    desc: 'Designed for EPs or albums (up to 6 tracks) with pitch preparation, loudness QC, and coordinated launch support.',
    highlighted: true,
    features: [
      'Up to 6 tracks delivered worldwide',
      'Pre-save link & editorial pitch checklist',
      'Final streaming loudness (LUFS) check',
      'Priority support for takedowns or updates',
    ],
  },
  {
    id: 'label',
    meta: 'Catalog / Custom',
    title: 'Ongoing Artist Support',
    price: 'Custom',
    desc: 'For frequent releasers, collectives, and regional labels needing recurring distribution and rights management.',
    highlighted: false,
    features: [
      'Multi-artist catalog organization',
      'YouTube Content ID guidance',
      'Transparent quarterly royalty splits',
      'Dedicated studio release coordinator',
    ],
  },
];

const RELEASE_STEPS = [
  {
    num: '01',
    title: 'Master & Artwork Check',
    desc: 'We verify 24-bit/44.1kHz WAV masters, loudness compliance, and 3000×3000 px cover art.',
  },
  {
    num: '02',
    title: 'Metadata & Codes',
    desc: 'Clean credits, lyrics, language tags, ISRC/UPC codes, and exact streaming profile mapping.',
  },
  {
    num: '03',
    title: 'Global Store Delivery',
    desc: 'Scheduled submission across major international and Indian platforms ahead of release day.',
  },
  {
    num: '04',
    title: 'Tracking & Royalties',
    desc: 'Clear reporting and guidance for artist claiming, editorial pitching, and post-launch momentum.',
  },
];

export function DistributionPage() {
  const { openBooking } = useBookingModal();

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top distribution-coming-soon-wrap">
        <div className="distribution-overlay" role="status" aria-live="polite">
          <div className="distribution-overlay-inner">
            <span className="eyebrow center" style={{ marginBottom: '0.6rem' }}>
              Global Distribution
            </span>
            <h2 className="distribution-overlay-title">Coming Soon</h2>
            <p className="distribution-overlay-sub">
              We&apos;re putting the final touches on worldwide release delivery.
            </p>
          </div>
        </div>

        <div className="distribution-underlay" aria-hidden="true">
          <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="section-header-row">
              <div className="section-header-stack">
                <span className="eyebrow">Global Distribution</span>
                <h1 className="section-title">
                  Take Your Music From Studio Desk to Every Store
                </h1>
                <p className="section-subtitle">
                  Clean, reliable release delivery across Indian and global streaming platforms—with
                  studio-grade quality checks before your song goes live.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openBooking('Enquiry')}
              >
                Submit a Release
              </button>
            </div>

            <div className="platform-strip" aria-label="Supported streaming platforms">
              <span style={{ fontSize: '0.72rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-subtle)' }}>
                Delivered To
              </span>
              {PLATFORMS.map((p) => (
                <span key={p}>{p}</span>
              ))}
            </div>

            <div className="editorial-cards-grid" style={{ marginTop: '3rem' }}>
              {PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`editorial-card${plan.highlighted ? ' highlighted' : ''}`}
                >
                  <div>
                    <span className="card-meta">{plan.meta}</span>
                    <h3>{plan.title}</h3>
                    <p style={{ marginTop: '0.75rem', fontSize: '0.94rem', lineHeight: 1.6 }}>
                      {plan.desc}
                    </p>
                  </div>

                  <div>
                    <div className="card-price" style={{ marginBottom: '1.15rem' }}>
                      {plan.price}
                    </div>
                    <div className="card-divider">
                      {plan.features.map((feat) => (
                        <div className="card-feature" key={feat}>
                          <IconCheck size={15} />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ marginTop: '1.5rem' }}>
                      <button
                        type="button"
                        className={`btn ${plan.highlighted ? 'btn-on-orange' : 'btn-secondary'}`}
                        style={{ width: '100%' }}
                        onClick={() => openBooking('Enquiry')}
                      >
                        Start Release Enquiry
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
            <div className="section-header-stack" style={{ marginBottom: '2.5rem' }}>
              <span className="eyebrow">Release Workflow</span>
              <h2 className="section-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.75rem)' }}>
                Four Clear Steps to Launch Day
              </h2>
            </div>

            <div className="steps-horizontal">
              {RELEASE_STEPS.map((step, idx) => (
                <Reveal key={step.num} delay={idx * 90}>
                  <div className="step-block">
                    <span className="step-block-num">{step.num}</span>
                    <h4>{step.title}</h4>
                    <p>{step.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="cta-panel">
              <div>
                <h2>Have a finished master ready to release?</h2>
                <p>
                  Send us an enquiry with your planned release date and track details—our team will
                  handle checks and delivery.
                </p>
              </div>
              <div className="cta-actions">
                <button
                  type="button"
                  className="btn btn-on-orange btn-lg"
                  onClick={() => openBooking('Enquiry')}
                >
                  Enquire About Distribution
                </button>
                <Link
                  to="/booking"
                  className="btn btn-outline-light btn-lg"
                >
                  Book Production
                </Link>
              </div>
            </div>
          </div>
        </section>
        </div>
      </main>
    </Layout>
  );
}
