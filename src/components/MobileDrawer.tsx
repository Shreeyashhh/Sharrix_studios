import { useEffect } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { getStudioProfile } from '../lib/config';
import { IconArrowUpRight, IconClose, IconMessage, IconPhone } from './Icons';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const LINKS = [
  { to: '/', title: 'Home', sub: 'Studio Overview & Listening Room', end: true },
  { to: '/services', title: 'Services', sub: 'Production, Recording & Mastering' },
  { to: '/academics', title: 'Academics', sub: 'Hands-On Music & Audio Programs' },
  { to: '/distribution', title: 'Distribution', sub: 'Release Worldwide & Collect Royalties' },
  { to: '/gallery', title: 'Gallery', sub: 'Inside Our Rooms & Equipment' },
  { to: '/about-contact', title: 'About & Contact', sub: 'Founder, Location & Enquiries' },
];

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  const studio = getStudioProfile();

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <>
      <div
        className={`mobile-drawer-backdrop${isOpen ? ' open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`mobile-drawer${isOpen ? ' open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation"
      >
        <div className="mobile-drawer-header">
          <img src="/logo3.png" alt="Sharrix Studios" />
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={onClose}
            aria-label="Close Navigation Menu"
          >
            <IconClose size={18} />
          </button>
        </div>

        <div className="mobile-drawer-body">
          <div>
            <div className="mobile-nav-group-label">Navigation</div>
            <div className="mobile-nav-list">
              {LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) => `mobile-nav-item${isActive ? ' active' : ''}`}
                >
                  <span className="mobile-nav-item-text">
                    <span className="mobile-nav-title">{item.title}</span>
                    <span className="mobile-nav-sub">{item.sub}</span>
                  </span>
                  <IconArrowUpRight size={17} style={{ opacity: 0.45 }} />
                </NavLink>
              ))}
            </div>
          </div>

          <div>
            <div className="mobile-nav-group-label">Direct Connect</div>
            <div className="mobile-quick-actions">
              <a href={`tel:${studio.phone.replace(/\s+/g, '')}`} className="mobile-action-btn">
                <IconPhone size={15} />
                <span>Call Studio</span>
              </a>
              <a
                href={`https://wa.me/${studio.directContact}?text=${encodeURIComponent(
                  "Hi Sharrix Studios, I'd like to enquire about a session."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mobile-action-btn"
              >
                <IconMessage size={15} />
                <span>Message Us</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mobile-drawer-footer">
          <Link to="/booking" onClick={onClose} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            Book Studio Session
          </Link>
        </div>
      </div>
    </>
  );
}
