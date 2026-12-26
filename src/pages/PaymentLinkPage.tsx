import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  buildUpiUri,
  computeSessionEndTime,
  formatDurationLabel,
  formatINR,
} from '../lib/booking-math';
import { getPaymentConfig, getStudioProfile } from '../lib/config';
import { IconArrowLeft, IconCopy, IconMessage } from '../components/Icons';

export function PaymentLinkPage() {
  const [searchParams] = useSearchParams();
  const studio = useMemo(() => getStudioProfile(), []);
  const payCfg = useMemo(() => getPaymentConfig(), []);
  const autoLaunchedRef = useRef(false);

  const reference = (searchParams.get('ref') || 'SHARRIX').trim();
  const rawAmount = Number(searchParams.get('am') || 0);
  const amount = Number.isFinite(rawAmount) && rawAmount > 0 ? Math.round(rawAmount * 100) / 100 : 0;
  const customerName = (searchParams.get('name') || '').trim();
  const service = (searchParams.get('service') || 'Recording Sessions').trim();
  const bookingDate = (searchParams.get('date') || '').trim();
  const timeSlot = (searchParams.get('slot') || '').trim();
  const durationHours = Number(searchParams.get('hrs') || 0);

  const upiId = (payCfg.upiId || '7507726146@okbizaxis').trim();
  const businessName = payCfg.businessName || studio.name;

  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const endTime = useMemo(() => {
    if (!timeSlot || !durationHours) return '';
    try {
      return computeSessionEndTime(timeSlot, durationHours);
    } catch {
      return '';
    }
  }, [timeSlot, durationHours]);

  const upiUri = useMemo(() => {
    if (amount <= 0) return '';
    return buildUpiUri({
      upiId,
      businessName,
      amount,
      bookingRef: reference,
    });
  }, [upiId, businessName, amount, reference]);

  // Immediately redirect to the pre-filled UPI app URI as soon as the link opens on mobile
  useEffect(() => {
    if (!upiUri || autoLaunchedRef.current) return;
    autoLaunchedRef.current = true;
    const isTouchOrMobile =
      /Android|iPhone|iPad|iPod|Mobile|wv/i.test(navigator.userAgent) ||
      window.matchMedia('(pointer: coarse)').matches;
    if (isTouchOrMobile) {
      window.location.href = upiUri;
    }
  }, [upiUri]);

  useEffect(() => {
    if (!upiUri) return;
    let alive = true;
    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#342A23', light: '#FFFFFF' },
    })
      .then((url) => {
        if (alive) setQrDataUrl(url);
      })
      .catch(() => {
        if (alive) setQrDataUrl('');
      });
    return () => {
      alive = false;
    };
  }, [upiUri]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="booking-page-shell">
      <div
        className="container-wide"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '2rem',
        }}
      >
        <Link to="/" className="btn btn-secondary btn-sm">
          <IconArrowLeft size={15} />
          <span>Back to Studio</span>
        </Link>
        <Link to="/">
          <img src="/logo3.png" alt="Sharrix Studios" style={{ height: '2rem', width: 'auto' }} />
        </Link>
      </div>

      <main className="container" style={{ maxWidth: '560px', width: '100%', margin: 'auto' }}>
        <div className="booking-wizard-card" style={{ textAlign: 'center' }}>
          <span className="payment-status-chip pending" style={{ marginBottom: '0.65rem' }}>
            PAYMENT_PENDING
          </span>
          <h1 style={{ fontSize: 'clamp(1.75rem, 3.5vw, 2.3rem)', marginBottom: '0.35rem' }}>
            Complete Studio Payment
          </h1>
          <p style={{ fontSize: '0.92rem', color: 'var(--ink-muted)', marginBottom: '1.5rem' }}>
            {customerName ? `Hi ${customerName}, tap` : 'Tap'} below to open your UPI app with the
            exact amount pre-filled.
          </p>

          {amount > 0 ? (
            <>
              <div
                style={{
                  background: 'var(--bg-soft)',
                  border: '1px solid var(--line-orange)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.25rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div className="upi-amount-label">Grand Total Payable</div>
                <div className="upi-amount-value" style={{ marginTop: '0.2rem' }}>
                  {formatINR(amount, amount % 1 !== 0)}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.4rem' }}>
                  To: <strong>{businessName}</strong> ({upiId})
                </div>
              </div>

              <a
                href={upiUri}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginBottom: '0.85rem' }}
              >
                Pay {formatINR(amount, amount % 1 !== 0)} via UPI App
              </a>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', marginBottom: '0.9rem' }}
                onClick={handleCopyUpi}
              >
                <IconCopy size={14} />
                <span>{copied ? 'UPI ID Copied!' : `Copy UPI ID (${upiId})`}</span>
              </button>

              <div
                style={{
                  background: 'var(--bg-soft)',
                  border: '1px solid var(--line)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.6rem 0.75rem',
                  fontSize: '0.72rem',
                  fontFamily: 'monospace',
                  wordBreak: 'break-all',
                  color: 'var(--ink-muted)',
                  textAlign: 'left',
                  marginBottom: '1.25rem',
                }}
              >
                {upiUri}
              </div>

              <div
                className="booking-summary-box"
                style={{ textAlign: 'left', marginBottom: '1.35rem' }}
              >
                <div className="upi-summary-row">
                  <span>Booking ID</span>
                  <strong>{reference}</strong>
                </div>
                <div className="upi-summary-row">
                  <span>Service</span>
                  <strong>{service}</strong>
                </div>
                {bookingDate && (
                  <div className="upi-summary-row">
                    <span>Date &amp; Time</span>
                    <strong>
                      {bookingDate}
                      {timeSlot ? ` • ${timeSlot}${endTime ? ` – ${endTime}` : ''}` : ''}
                    </strong>
                  </div>
                )}
                {durationHours > 0 && (
                  <div className="upi-summary-row">
                    <span>Duration</span>
                    <strong>{formatDurationLabel(durationHours)}</strong>
                  </div>
                )}
              </div>

              {qrDataUrl && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.55rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div className="upi-qr-frame" style={{ width: '196px', height: '196px' }}>
                    <img src={qrDataUrl} alt={`UPI QR for ${formatINR(amount)}`} />
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>
                    Or scan using GPay, PhonePe, Paytm, or BHIM
                  </span>
                </div>
              )}

              <p className="upi-verification-disclaimer" style={{ textAlign: 'left' }}>
                After paying, please reply to Sharrix Studios on WhatsApp with your 12-digit UTR /
                transaction reference. Your booking stays <strong>PAYMENT_PENDING</strong> until
                manually verified, after which your official PDF invoice will be sent.
              </p>

              <a
                href={`https://wa.me/${studio.directContact}?text=${encodeURIComponent(
                  `Hello ${studio.name}, I have completed UPI payment of ${formatINR(
                    amount,
                    amount % 1 !== 0
                  )} for Booking ID ${reference}. My UTR / transaction reference is: `
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', marginTop: '0.9rem' }}
              >
                <IconMessage size={15} />
                <span>Share Payment Reference with Studio</span>
              </a>
            </>
          ) : (
            <div className="upi-missing-notice">
              <strong>Invalid or missing payment amount.</strong>
              <p>
                Please use the exact payment link sent to you by Sharrix Studios, or contact us at{' '}
                {studio.phone}.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer
        style={{
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--ink-subtle)',
          paddingTop: '2.5rem',
        }}
      >
        &copy; {new Date().getFullYear()} Sharrix Studios &bull; Same Game, Different Level
      </footer>
    </div>
  );
}
