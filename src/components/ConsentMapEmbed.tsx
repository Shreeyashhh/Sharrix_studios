import { useConsent } from '../context/ConsentContext';
import { IconMap, IconNavigation, IconSliders } from './Icons';

interface ConsentMapEmbedProps {
  src: string;
  title: string;
  mapsUrl?: string;
  directionsUrl?: string;
}

export function ConsentMapEmbed({ src, title, mapsUrl, directionsUrl }: ConsentMapEmbedProps) {
  const { preferences, allowMediaEmbeds, openPreferences } = useConsent();

  if (preferences.mediaEmbeds) {
    return (
      <div className="location-map" style={{ height: '100%' }}>
        <iframe
          src={src}
          title={title}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  return (
    <div className="location-map consent-embed-gate" style={{ height: '100%' }}>
      <div className="consent-embed-gate-inner">
        <div className="consent-embed-icon" aria-hidden="true">
          <IconMap size={22} />
        </div>
        <h3>Interactive Map Paused</h3>
        <p>
          Google Maps is blocked until you enable <strong>Interactive Media Embeds</strong> so no
          third-party cookies load without your consent.
        </p>
        <div className="consent-embed-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={allowMediaEmbeds}
          >
            Load Google Maps
          </button>
          <button
            type="button"
            className="consent-btn consent-btn-ghost"
            onClick={openPreferences}
          >
            <IconSliders size={13} />
            <span>Preferences</span>
          </button>
        </div>
        {(mapsUrl || directionsUrl) && (
          <a
            href={directionsUrl || mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="consent-embed-ext-link"
          >
            <IconNavigation size={13} />
            <span>Open directly in Google Maps</span>
          </a>
        )}
      </div>
    </div>
  );
}
