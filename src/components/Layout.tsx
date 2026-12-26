import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildDirectMessageUrl, getStudioProfile } from '../lib/config';
import { Navbar } from './Navbar';
import { MobileDrawer } from './MobileDrawer';
import { Footer } from './Footer';
import { ScrollProgress } from './ScrollProgress';
import { IconMessage } from './Icons';

interface LayoutProps {
  children: React.ReactNode;
  alwaysScrolledHeader?: boolean;
  sideRail?: React.ReactNode;
}

export function Layout({ children, alwaysScrolledHeader = false, sideRail }: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const footerSentinelRef = useRef<HTMLDivElement>(null);
  const studio = getStudioProfile();
  const chatUrl = buildDirectMessageUrl(
    studio.directContact,
    'Hello Sharrix Studios, I would like to enquire about a session.'
  );

  useEffect(() => {
    const sentinel = footerSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setFooterInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.08 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <ScrollProgress />
      <Navbar alwaysScrolled={alwaysScrolledHeader} onOpenMobile={() => setDrawerOpen(true)} />
      <MobileDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <div className="page-enter">{children}</div>
      {sideRail}

      <div ref={footerSentinelRef}>
        <Footer />
      </div>

      <a
        href={chatUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`floating-dm-btn${footerInView ? ' is-hidden' : ''}`}
        aria-label="Message Studio Directly"
        aria-hidden={footerInView}
        tabIndex={footerInView ? -1 : 0}
      >
        <IconMessage size={16} />
        <span>Message Studio</span>
      </a>

      <div className="mobile-bottom-bar">
        <a
          href={chatUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="social-circle-btn"
          aria-label="Message Studio Directly"
        >
          <IconMessage size={17} />
        </a>
        <Link to="/booking" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
          Book Studio Session
        </Link>
      </div>
    </>
  );
}
