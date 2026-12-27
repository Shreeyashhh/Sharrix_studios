import { Link } from 'react-router-dom';
import { getStudioProfile } from '../lib/config';
import { useBookingModal } from '../context/BookingModalContext';
import { useConsent } from '../context/ConsentContext';
import { IconInstagram, IconLock, IconMapPin, IconMessage, IconPhone } from './Icons';

export function Footer() {
  const studio = getStudioProfile();
  const { openBooking } = useBookingModal();
  const { openPreferences } = useConsent();

  return (
    <footer className="site-footer">
      <div className="container-wide">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <img src="/logo3.png" alt="Sharrix Studios" loading="lazy" decoding="async" />
            </Link>
            <p className="footer-tagline">{studio.tagline}</p>
            <p className="footer-desc">
              Bespoke music production, Neumann TLM 103 recording, mixing &amp; mastering, audio
              academics, and global distribution in Pimpri-Chinchwad.
            </p>
          </div>

          <div className="footer-col">
            <h4>Studio</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/services">Services</Link></li>
              <li><Link to="/academics">Academics</Link></li>
              <li><Link to="/distribution">Distribution</Link></li>
              <li><Link to="/gallery">Gallery</Link></li>
              <li><Link to="/about-contact">About &amp; Contact</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Bookings</h4>
            <ul className="footer-links">
              <li>
                <button type="button" onClick={() => openBooking('Recording Sessions')}>
                  Recording Sessions
                </button>
              </li>
              <li>
                <button type="button" onClick={() => openBooking('Enquiry')}>
                  General Enquiry
                </button>
              </li>
              <li><Link to="/booking">Schedule Session</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Connect</h4>
            <ul className="footer-connect-list">
              <li>
                <IconPhone size={15} style={{ color: 'var(--accent)' }} />
                <a href={`tel:${studio.phone.replace(/\s+/g, '')}`}>{studio.phone}</a>
              </li>
              <li>
                <IconInstagram size={15} style={{ color: 'var(--accent)' }} />
                <a href={studio.instagramUrl} target="_blank" rel="noopener noreferrer">
                  @{studio.instagram}
                </a>
              </li>
              <li>
                <IconMapPin size={15} style={{ color: 'var(--accent)' }} />
                <span>Thergaon, Pimpri-Chinchwad</span>
              </li>
            </ul>

            <div className="footer-social-row">
              <a
                href={studio.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-btn"
                aria-label="Instagram"
              >
                <IconInstagram size={16} />
              </a>
              <a
                href={`https://wa.me/${studio.directContact}`}
                target="_blank"
                rel="noopener noreferrer"
                className="social-circle-btn"
                aria-label="Direct Message"
              >
                <IconMessage size={16} />
              </a>
              <a
                href={`tel:${studio.phone.replace(/\s+/g, '')}`}
                className="social-circle-btn"
                aria-label="Call Studio"
              >
                <IconPhone size={16} />
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            <p>&copy; {new Date().getFullYear()} Sharrix Studios. All Rights Reserved.</p>
            <nav className="footer-legal-links" aria-label="Legal policies">
              <Link to="/refund-policy">Refund Policy</Link>
              <span aria-hidden="true">&bull;</span>
              <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
              <span aria-hidden="true">&bull;</span>
              <Link to="/privacy-policy">Privacy Policy</Link>
              <span aria-hidden="true">&bull;</span>
              <button
                type="button"
                className="footer-legal-btn"
                onClick={openPreferences}
              >
                Cookie Settings
              </button>
            </nav>
            <Link to="/admin/login" className="minimal-admin-link">
              <IconLock size={12} />
              <span>Studio Staff</span>
            </Link>
          </div>
          <p className="footer-watermark">
            <span className="footer-watermark-rule" aria-hidden="true" />
            Design by <strong>Veenly Studios</strong>
          </p>
        </div>
      </div>
    </footer>
  );
}
