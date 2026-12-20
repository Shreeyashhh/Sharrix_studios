import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { IconMenu } from './Icons';

interface NavbarProps {
  alwaysScrolled?: boolean;
  onOpenMobile: () => void;
}

export function Navbar({ alwaysScrolled = false, onOpenMobile }: NavbarProps) {
  const [scrolled, setScrolled] = useState(alwaysScrolled);

  useEffect(() => {
    if (alwaysScrolled) {
      setScrolled(true);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [alwaysScrolled]);

  return (
    <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
      <div className="container-wide header-container">
        <Link to="/" className="header-logo" aria-label="Sharrix Studios Home">
          <img src="/logo3.png" alt="Sharrix Studios" decoding="async" />
        </Link>

        <nav className="nav-desktop" aria-label="Main Navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/services" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Services
          </NavLink>
          <NavLink to="/academics" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Academics
          </NavLink>
          <NavLink to="/distribution" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Distribution
          </NavLink>
          <NavLink to="/gallery" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Gallery
          </NavLink>
          <NavLink to="/about-contact" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            Contact
          </NavLink>
        </nav>

        <div className="header-actions">
          <Link to="/booking" className="btn btn-primary btn-sm">
            Book Session
          </Link>
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobile}
          aria-label="Open Navigation Menu"
        >
          <IconMenu size={20} />
        </button>
      </div>
    </header>
  );
}
