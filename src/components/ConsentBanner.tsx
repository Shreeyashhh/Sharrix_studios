import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useConsent } from '../context/ConsentContext';
import { IconClose, IconLock, IconSliders } from './Icons';

export function ConsentBanner() {
  const { pathname } = useLocation();
  const {
    preferences,
    isBannerVisible,
    isPreferencesOpen,
    acceptAll,
    rejectOptional,
    savePreferences,
    openPreferences,
    closePreferences,
  } = useConsent();

  const [preloaderDone, setPreloaderDone] = useState(() => {
    if (typeof document === 'undefined') return true;
    return !document.body.classList.contains('preloader-active');
  });

  const [draftMedia, setDraftMedia] = useState(preferences.mediaEmbeds);
  const [draftAnalytics, setDraftAnalytics] = useState(preferences.analytics);

  // Sync draft state whenever preferences modal opens
  useEffect(() => {
    if (isPreferencesOpen) {
      setDraftMedia(preferences.mediaEmbeds);
      setDraftAnalytics(preferences.analytics);
    }
  }, [isPreferencesOpen, preferences.mediaEmbeds, preferences.analytics]);

  // Wait until the opening logo preloader lifts before showing the consent popup
  useEffect(() => {
    if (preloaderDone) return;
    const check = () => {
      if (!document.body.classList.contains('preloader-active')) {
        setPreloaderDone(true);
      }
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const fallback = window.setTimeout(() => setPreloaderDone(true), 2400);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [preloaderDone]);

  // Close preferences modal on Escape
  useEffect(() => {
    if (!isPreferencesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreferences();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPreferencesOpen, closePreferences]);

  // Keep the admin portal clean and free of public consent popups
  if (pathname.startsWith('/admin')) return null;

  const showBanner = preloaderDone && isBannerVisible;

  return (
    <>
      {showBanner && (
        <aside
          className="consent-banner"
          role="dialog"
          aria-live="polite"
          aria-label="Cookie and privacy preferences"
        >
          <div className="consent-banner-head">
            <span className="consent-badge">
              <IconLock size={12} />
              <span>Privacy &amp; Cookies</span>
            </span>
            <Link to="/privacy-policy" className="consent-policy-link">
              Read Privacy Policy
            </Link>
          </div>

          <p className="consent-banner-text">
            We use essential browser storage to keep bookings running smoothly and zero advertising
            cookies. With your permission, we also enable interactive third-party embeds (Google
            Maps &amp; Spotify).
          </p>

          <div className="consent-banner-actions">
            <button
              type="button"
              className="consent-btn consent-btn-primary"
              onClick={acceptAll}
            >
              Accept All
            </button>
            <button
              type="button"
              className="consent-btn consent-btn-ghost"
              onClick={rejectOptional}
            >
              Essential Only
            </button>
            <button
              type="button"
              className="consent-btn consent-btn-subtle"
              onClick={openPreferences}
            >
              <IconSliders size={13} />
              <span>Customize</span>
            </button>
          </div>
        </aside>
      )}

      {isPreferencesOpen && (
        <div
          className="consent-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-modal-title"
          onClick={closePreferences}
        >
          <div className="consent-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="consent-modal-header">
              <div>
                <span className="consent-badge" style={{ marginBottom: '0.45rem' }}>
                  <IconLock size={12} />
                  <span>Privacy Controls</span>
                </span>
                <h2 id="consent-modal-title">Cookie &amp; Privacy Preferences</h2>
              </div>
              <button
                type="button"
                className="consent-close-btn"
                onClick={closePreferences}
                aria-label="Close privacy preferences"
              >
                <IconClose size={16} />
              </button>
            </div>

            <p className="consent-modal-intro">
              Choose what Sharrix Studios may store or load in your browser. Changes apply
              immediately and can be updated anytime from the footer. Review our{' '}
              <Link to="/privacy-policy" onClick={closePreferences} className="consent-inline-link">
                Privacy Policy
              </Link>
              .
            </p>

            <div className="consent-category-list">
              <div className="consent-category-row">
                <div className="consent-category-info">
                  <div className="consent-category-title">
                    <h3>Strictly Necessary</h3>
                    <span className="consent-always-on">Always On</span>
                  </div>
                  <p>
                    Saves your privacy choices, booking form state, and (for studio staff only)
                    admin theme/session data. No tracking or ad identifiers.
                  </p>
                </div>
                <label className="consent-switch disabled" aria-label="Strictly necessary storage (always active)">
                  <input type="checkbox" checked disabled readOnly />
                  <span className="consent-switch-track" />
                </label>
              </div>

              <div className="consent-category-row">
                <div className="consent-category-info">
                  <div className="consent-category-title">
                    <h3>Interactive Media Embeds</h3>
                  </div>
                  <p>
                    Allows loading external Google Maps iframes (studio directions) and the
                    embedded Spotify player inside the Listening Room. These providers may set
                    their own cookies when loaded.
                  </p>
                </div>
                <label className="consent-switch" aria-label="Toggle interactive media embeds">
                  <input
                    type="checkbox"
                    checked={draftMedia}
                    onChange={(e) => setDraftMedia(e.target.checked)}
                  />
                  <span className="consent-switch-track" />
                </label>
              </div>

              <div className="consent-category-row">
                <div className="consent-category-info">
                  <div className="consent-category-title">
                    <h3>Usage Analytics</h3>
                    <span className="consent-inactive-tag">Currently Inactive</span>
                  </div>
                  <p>
                    No third-party analytics or advertising scripts run on this site today. Your
                    preference is saved should we introduce privacy-friendly analytics later.
                  </p>
                </div>
                <label className="consent-switch" aria-label="Toggle optional usage analytics">
                  <input
                    type="checkbox"
                    checked={draftAnalytics}
                    onChange={(e) => setDraftAnalytics(e.target.checked)}
                  />
                  <span className="consent-switch-track" />
                </label>
              </div>
            </div>

            <div className="consent-modal-footer">
              <button
                type="button"
                className="consent-btn consent-btn-ghost"
                onClick={rejectOptional}
              >
                Essential Only
              </button>
              <div className="consent-modal-footer-right">
                <button
                  type="button"
                  className="consent-btn consent-btn-secondary"
                  onClick={() =>
                    savePreferences({ mediaEmbeds: draftMedia, analytics: draftAnalytics })
                  }
                >
                  Save Selection
                </button>
                <button
                  type="button"
                  className="consent-btn consent-btn-primary"
                  onClick={acceptAll}
                >
                  Accept All
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
