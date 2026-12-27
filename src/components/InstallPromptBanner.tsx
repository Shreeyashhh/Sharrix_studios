import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usePwaInstall } from '../context/PwaInstallContext';
import { IconClose, IconDownload } from './Icons';

interface InstallPromptBannerProps {
  /** 'public' runs outside /admin/*; 'admin' runs inside AdminLayout after login */
  context: 'public' | 'admin';
  delayMs?: number;
}

export function InstallPromptBanner({ context, delayMs = 15000 }: InstallPromptBannerProps) {
  const { pathname } = useLocation();
  const { canInstall, isInstalled, isDismissed, triggerInstall, dismissForSevenDays } =
    usePwaInstall();

  const [delayElapsed, setDelayElapsed] = useState(false);
  const [installing, setInstalling] = useState(false);

  const isAdminRoute = pathname.startsWith('/admin');
  const routeMatches = context === 'admin' ? isAdminRoute && pathname !== '/admin/login' : !isAdminRoute;

  useEffect(() => {
    if (!routeMatches || !canInstall || isInstalled || isDismissed) {
      setDelayElapsed(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setDelayElapsed(true);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [routeMatches, canInstall, isInstalled, isDismissed, delayMs]);

  if (!routeMatches || !canInstall || isInstalled || isDismissed || !delayElapsed) {
    return null;
  }

  const handleInstall = async () => {
    setInstalling(true);
    try {
      await triggerInstall();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <aside
      className={`pwa-install-banner${context === 'admin' ? ' is-admin' : ''}`}
      role="dialog"
      aria-live="polite"
      aria-label="Install Sharrix Studios app"
    >
      <button
        type="button"
        className="pwa-install-close"
        onClick={dismissForSevenDays}
        aria-label="Dismiss install prompt"
      >
        <IconClose size={14} />
      </button>

      <div className="pwa-install-head">
        <img
          src="/icons/icon-192.png"
          alt="Sharrix Studios"
          className="pwa-install-icon"
          width={48}
          height={48}
        />
        <div className="pwa-install-copy">
          <span className="pwa-install-eyebrow">
            {context === 'admin' ? 'Studio Admin App' : 'Web App'}
          </span>
          <h3>Install Sharrix Studios</h3>
          <p>
            {context === 'admin'
              ? 'Launch bookings, payments & invoices directly from your home screen.'
              : 'Book sessions faster with one-tap launch right from your home screen.'}
          </p>
        </div>
      </div>

      <div className="pwa-install-actions">
        <button
          type="button"
          className="pwa-btn-install"
          disabled={installing}
          onClick={handleInstall}
        >
          <IconDownload size={14} />
          <span>{installing ? 'Opening...' : 'Install App'}</span>
        </button>
        <button
          type="button"
          className="pwa-btn-later"
          onClick={dismissForSevenDays}
        >
          Not Now
        </button>
      </div>
    </aside>
  );
}
