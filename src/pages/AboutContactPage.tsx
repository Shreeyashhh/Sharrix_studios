import { FormEvent, useState } from 'react';
import { Layout } from '../components/Layout';
import { Reveal } from '../components/Reveal';
import { ParallaxFrame } from '../components/ParallaxFrame';
import { useToast } from '../context/ToastContext';
import { buildDirectMessageUrl, getStudioProfile } from '../lib/config';
import { createEnquiry } from '../lib/supabase';
import { IconCheck, IconInstagram, IconPhone, IconSend } from '../components/Icons';

export function AboutContactPage() {
  const studio = getStudioProfile();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('Music Production');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      showToast('Please provide your name and phone number.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await createEnquiry({ name, phone, email, service, message });
      showToast('Your message has been sent.', 'success');

      const msgText = `Hello Sharrix Studios! Enquiry:\nName: ${name}\nPhone: ${phone}${email ? `\nEmail: ${email}` : ''}\nTopic: ${service}${message ? `\nDetails: ${message}` : ''}`;
      window.open(
        buildDirectMessageUrl(studio.directContact, msgText),
        '_blank',
        'noopener,noreferrer'
      );

      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch {
      showToast('Could not submit enquiry. Please try messaging us directly.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout alwaysScrolledHeader>
      <main className="page-main offset-top">
        <section className="section no-border" style={{ paddingTop: '2.5rem' }}>
          <div className="container">
            <div className="editorial-split no-margin">
              <Reveal variant="curtain">
                <ParallaxFrame className="editorial-media portrait" intensity={24}>
                  <img
                    src="/assets/founder.jpeg"
                    alt="Siddhant Kandalkar — Founder"
                    loading="lazy"
                    decoding="async"
                  />
                </ParallaxFrame>
              </Reveal>

              <div className="editorial-body">
                <span className="eyebrow">Founder &amp; Lead Engineer</span>
                <h1 className="section-title">Siddhant Kandalkar</h1>
                <p style={{ fontSize: '1.04rem', lineHeight: 1.7 }}>
                  Sharrix Studios was founded to bridge raw musical ideas and commercial,
                  release-ready sound—combining a calm creative room with reliable audio
                  engineering.
                </p>
                <p>
                  Guided by <strong style={{ color: 'var(--ink)' }}>Same Game, Different Level</strong>,
                  the studio centers on the Neumann TLM 103 vocal chain, calibrated monitoring, and
                  direct 1-on-1 collaboration with every artist.
                </p>
                <ul className="editorial-list">
                  <li><IconCheck size={16} /><span>100+ commercial tracks produced &amp; engineered</span></li>
                  <li><IconCheck size={16} /><span>Neumann TLM 103 vocal recording specialist</span></li>
                  <li><IconCheck size={16} /><span>Streaming-compliant LUFS mastering</span></li>
                  <li><IconCheck size={16} /><span>Mentorship through Sharrix Academics</span></li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="section surface-white" id="contact-form-section">
          <div className="container">
            <div className="booking-wizard-card" style={{ maxWidth: '800px' }}>
              <div style={{ marginBottom: '2rem' }}>
                <span className="eyebrow" style={{ marginBottom: '0.6rem' }}>Contact</span>
                <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)' }}>Send a Direct Message</h2>
                <p style={{ marginTop: '0.4rem' }}>
                  Share your project goals, timeline, or questions and our team will reply promptly.
                </p>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-name">Full Name *</label>
                    <input id="c-name" type="text" required className="form-input" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-phone">Phone Number *</label>
                    <input id="c-phone" type="tel" required className="form-input" placeholder="+91 98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-email">Email (Optional)</label>
                    <input id="c-email" type="email" className="form-input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="c-service">Interest</label>
                    <select id="c-service" className="form-select" value={service} onChange={(e) => setService(e.target.value)}>
                      <option value="Music Production">Music Production</option>
                      <option value="Vocal Recording">Vocal Recording</option>
                      <option value="Mix & Master">Mix &amp; Master</option>
                      <option value="Academics">Academics</option>
                      <option value="Distribution">Distribution</option>
                      <option value="General Enquiry">General Enquiry</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="c-msg">Project Details</label>
                  <textarea id="c-msg" className="form-textarea" rows={4} placeholder="Tell us about your song, course interest, or release timeline..." value={message} onChange={(e) => setMessage(e.target.value)} />
                </div>

                <div>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                    <IconSend size={16} />
                    <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="location-grid">
              <div className="location-info">
                <span className="eyebrow">Studio Address</span>
                <h2 className="section-title" style={{ fontSize: 'clamp(1.85rem, 2.8vw, 2.4rem)' }}>
                  Visit Thergaon
                </h2>
                <div className="location-address">
                  <h4 style={{ fontSize: '1.05rem', marginBottom: '0.35rem' }}>{studio.name}</h4>
                  <p style={{ lineHeight: 1.65 }}>{studio.address}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <a href={`tel:${studio.phone.replace(/\s+/g, '')}`} className="btn btn-secondary btn-sm">
                    <IconPhone size={14} />
                    <span>{studio.phone}</span>
                  </a>
                  <a href={studio.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                    <IconInstagram size={14} />
                    <span>@{studio.instagram}</span>
                  </a>
                </div>
              </div>

              <div className="location-map">
                <iframe
                  src={studio.mapEmbedUrl}
                  title="Sharrix Studios Location Map"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
