import { FormEvent, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { ParallaxFrame } from '../components/ParallaxFrame';
import { IconCheck, IconDownload, IconMessage } from '../components/Icons';
import { buildDirectMessageUrl, getStudioProfile } from '../lib/config';
import { createEnquiry } from '../lib/supabase';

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

const EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const BATCH_SCHEDULES = ['Weekday Evening', 'Weekend Batch', 'Flexible / Not Sure'];

export function AcademicsPage() {
  const studio = getStudioProfile();
  const formSectionRef = useRef<HTMLElement>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [program, setProgram] = useState(PROGRAMS[1].title);
  const [experience, setExperience] = useState(EXPERIENCE_LEVELS[0]);
  const [schedule, setSchedule] = useState(BATCH_SCHEDULES[1]);
  const [goals, setGoals] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedData, setSubmittedData] = useState<{
    name: string;
    phone: string;
    program: string;
    experience: string;
    schedule: string;
    message: string;
  } | null>(null);

  const jumpToEnquiry = (selectedProgram?: string) => {
    if (selectedProgram) setProgram(selectedProgram);
    setSubmittedData(null);
    setErrorMsg('');
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid WhatsApp / phone number.');
      return;
    }

    const compiledMessage = [
      `Program: ${program}`,
      `Experience Level: ${experience}`,
      `Preferred Schedule: ${schedule}`,
      goals.trim() ? `Goals: ${goals.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    try {
      await createEnquiry({
        name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        service: `Academics — ${program}`,
        message: compiledMessage,
      });
      setSubmittedData({
        name: fullName.trim(),
        phone: phone.trim(),
        program,
        experience,
        schedule,
        message: goals.trim(),
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setGoals('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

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
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <a
                  href="/Sharrix_Academics_Brochure.pdf"
                  download="Sharrix_Academics_Brochure.pdf"
                  className="btn btn-secondary"
                >
                  <IconDownload size={16} />
                  <span>Download Brochure</span>
                </a>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => jumpToEnquiry()}
                >
                  Request Syllabus
                </button>
              </div>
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
                        onClick={() => jumpToEnquiry(prog.title)}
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
                <div
                  className="pillars-grid"
                  style={{
                    gridTemplateColumns: '1fr 1fr',
                    border: 'none',
                    borderTop: '1px solid var(--line)',
                    marginTop: '0.5rem',
                  }}
                >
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

        {/* Dedicated Academics Enquiry Form */}
        <section className="section" id="academics-enquiry" ref={formSectionRef}>
          <div className="container" style={{ maxWidth: '880px' }}>
            <div className="section-header-center" style={{ marginBottom: '2.25rem' }}>
              <Reveal><span className="eyebrow center">Admissions &amp; Syllabus</span></Reveal>
              <Reveal variant="mask" delay={80}>
                <h2 className="section-title" style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.8rem)' }}>
                  Academics Enquiry Form
                </h2>
              </Reveal>
              <Reveal delay={130}>
                <p className="section-subtitle" style={{ margin: '0.6rem auto 0' }}>
                  Tell us which program interests you and our mentor team will share upcoming batch
                  dates, syllabus PDF, and studio tour availability.
                </p>
              </Reveal>
            </div>

            <div className="booking-wizard-card">
              {submittedData ? (
                <div className="confirmation-card">
                  <div className="confirmation-icon">
                    <IconCheck size={28} />
                  </div>
                  <div>
                    <span className="eyebrow center" style={{ marginBottom: '0.5rem' }}>
                      Enquiry Received
                    </span>
                    <h3 style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)' }}>
                      We&apos;ve saved your seat enquiry
                    </h3>
                    <p style={{ maxWidth: '460px', marginTop: '0.45rem' }}>
                      Thank you, <strong>{submittedData.name}</strong>. Our admissions team will
                      contact you on <strong>{submittedData.phone}</strong> with batch schedules
                      and syllabus details.
                    </p>
                  </div>
                  <div
                    className="booking-summary-box"
                    style={{ textAlign: 'left', width: '100%', maxWidth: '480px' }}
                  >
                    <div><strong>Program:</strong> {submittedData.program}</div>
                    <div><strong>Experience:</strong> {submittedData.experience}</div>
                    <div><strong>Preferred Batch:</strong> {submittedData.schedule}</div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                    }}
                  >
                    <a
                      href={buildDirectMessageUrl(
                        studio.directContact,
                        `Hello ${studio.name}, I submitted an Academics enquiry.\nName: ${submittedData.name}\nPhone: ${submittedData.phone}\nProgram: ${submittedData.program}\nLevel: ${submittedData.experience}\nPreferred Batch: ${submittedData.schedule}${submittedData.message ? `\nGoals: ${submittedData.message}` : ''}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <IconMessage size={16} />
                      <span>Message on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setSubmittedData(null)}
                    >
                      Submit Another Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
                >
                  {errorMsg && (
                    <div className="slot-notice" role="alert">
                      {errorMsg}
                    </div>
                  )}

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-name">
                        Full Name *
                      </label>
                      <input
                        id="acad-name"
                        type="text"
                        required
                        className="form-input"
                        placeholder="Your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-phone">
                        WhatsApp / Phone Number *
                      </label>
                      <input
                        id="acad-phone"
                        type="tel"
                        required
                        className="form-input"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-email">
                        Email (Optional)
                      </label>
                      <input
                        id="acad-email"
                        type="email"
                        className="form-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-program">
                        Program of Interest
                      </label>
                      <select
                        id="acad-program"
                        className="form-select"
                        value={program}
                        onChange={(e) => setProgram(e.target.value)}
                      >
                        {PROGRAMS.map((p) => (
                          <option key={p.id} value={p.title}>
                            {p.title} ({p.price})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-exp">
                        Current Experience Level
                      </label>
                      <select
                        id="acad-exp"
                        className="form-select"
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                      >
                        {EXPERIENCE_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="acad-schedule">
                        Preferred Batch Timing
                      </label>
                      <select
                        id="acad-schedule"
                        className="form-select"
                        value={schedule}
                        onChange={(e) => setSchedule(e.target.value)}
                      >
                        {BATCH_SCHEDULES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="acad-goals">
                      Your Musical Goals or Questions (Optional)
                    </label>
                    <textarea
                      id="acad-goals"
                      rows={4}
                      className="form-textarea"
                      placeholder="Genres you want to produce, DAW you currently use, or any questions..."
                      value={goals}
                      onChange={(e) => setGoals(e.target.value)}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.85rem',
                      marginTop: '0.35rem',
                    }}
                  >
                    <Link to="/services" className="btn btn-secondary btn-sm">
                      View Studio Services
                    </Link>
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={submitting}
                    >
                      {submitting ? 'Submitting Enquiry...' : 'Submit Academics Enquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
