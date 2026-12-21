import { FormEvent, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  buildUpiUri,
  computeSessionEndTime,
  formatDurationLabel,
  formatINR,
  isValidUpiId,
  parseDurationHours,
} from '../lib/booking-math';
import { buildDirectMessageUrl, PaymentConfig, StudioProfile } from '../lib/config';
import { BookingRecord, submitPaymentClaim } from '../lib/supabase';
import { IconCheck, IconCopy, IconMessage } from './Icons';

interface UpiPaymentPanelProps {
  booking: BookingRecord;
  paymentConfig: PaymentConfig;
  studio: StudioProfile;
  onDone: () => void;
}

export function UpiPaymentPanel({ booking, paymentConfig, studio, onDone }: UpiPaymentPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string>('');
  const [utrInput, setUtrInput] = useState(booking.submitted_utr || '');
  const [utrSaved, setUtrSaved] = useState(Boolean(booking.submitted_utr));
  const [utrError, setUtrError] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);

  const durationHours = booking.duration_hours || parseDurationHours(booking.duration);
  const hourlyRate = booking.hourly_rate || paymentConfig.hourlyRate;
  const subtotal = booking.subtotal_amount ?? durationHours * hourlyRate;
  const taxPercent = booking.tax_percent ?? paymentConfig.taxPercent;
  const taxAmount = booking.tax_amount ?? 0;
  const totalAmount = booking.total_amount ?? booking.estimated_amount ?? subtotal + taxAmount;
  const endTime = computeSessionEndTime(booking.time_slot, durationHours);

  const hasValidUpi = isValidUpiId(paymentConfig.upiId);
  const upiUri = hasValidUpi
    ? buildUpiUri({
        upiId: paymentConfig.upiId,
        businessName: paymentConfig.businessName,
        amount: totalAmount,
        bookingRef: booking.reference,
        note: `Sharrix ${booking.reference} (${durationHours}h)`,
      })
    : '';

  useEffect(() => {
    if (!upiUri) {
      setQrDataUrl('');
      return;
    }
    let alive = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#342A23',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (alive) {
          setQrDataUrl(url);
          setQrError('');
        }
      })
      .catch(() => {
        if (alive) setQrError('Could not render QR code. You can copy the UPI ID below.');
      });
    return () => {
      alive = false;
    };
  }, [upiUri]);

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(''), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleUtrSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUtrError('');
    setSubmittingUtr(true);
    try {
      await submitPaymentClaim(booking.reference, utrInput);
      setUtrSaved(true);
    } catch (err) {
      setUtrError(err instanceof Error ? err.message : 'Could not save transaction reference.');
    } finally {
      setSubmittingUtr(false);
    }
  };

  const shareText = `Hello ${studio.name}! I have reserved a Recording Session.
Booking ID: ${booking.reference}
Service: ${booking.service}
Date: ${booking.booking_date}
Time: ${booking.time_slot} - ${endTime} (${formatDurationLabel(durationHours)})
Rate: ${formatINR(hourlyRate)}/hour
Total Amount: ${formatINR(totalAmount, taxAmount > 0)}${hasValidUpi ? `\nUPI ID: ${paymentConfig.upiId}` : ''}${utrSaved && utrInput ? `\nSubmitted UTR: ${utrInput.trim().toUpperCase()}` : ''}
Payment Status: PAYMENT_PENDING (awaiting admin verification)
Name: ${booking.customer_name}
Phone: ${booking.customer_phone}`;

  return (
    <div className="upi-payment-panel">
      <div className="upi-panel-head">
        <div className="confirmation-icon" style={{ width: '3rem', height: '3rem' }}>
          <IconCheck size={22} />
        </div>
        <div>
          <span className="payment-status-chip pending">PAYMENT_PENDING</span>
          <h2 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 1.95rem)', marginTop: '0.4rem' }}>
            Complete Your UPI Payment
          </h2>
          <p style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Your slot is held temporarily. Payment is manually verified by the studio owner before
            confirming your booking and issuing your PDF invoice.
          </p>
        </div>
      </div>

      <div className="upi-grid">
        {/* Left: Dynamic QR */}
        <div className="upi-qr-card">
          <div className="upi-amount-label">Exact Payable Amount</div>
          <div className="upi-amount-value">{formatINR(totalAmount, taxAmount > 0)}</div>

          {hasValidUpi ? (
            <>
              <div className="upi-qr-frame">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`UPI QR for ${formatINR(totalAmount)}`} />
                ) : (
                  <div className="upi-qr-placeholder">{qrError || 'Generating QR...'}</div>
                )}
              </div>

              <p className="upi-apps-note">
                Scan with Google Pay, PhonePe, Paytm, BHIM, or any UPI app
              </p>

              <a href={upiUri} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                Open UPI App ({formatINR(totalAmount)})
              </a>

              <div className="upi-copy-row">
                <div className="upi-id-box">
                  <span className="upi-id-label">UPI ID</span>
                  <strong className="upi-id-value">{paymentConfig.upiId}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => copyText(paymentConfig.upiId, 'upi')}
                >
                  <IconCopy size={14} />
                  <span>{copiedField === 'upi' ? 'Copied' : 'Copy UPI ID'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="upi-missing-notice">
              <strong>Studio UPI ID not configured yet.</strong>
              <p>
                Please configure your UPI ID in <strong>Admin &rarr; Settings</strong> so the
                dynamic QR code can be generated, or share your booking details with the studio to
                receive payment instructions.
              </p>
            </div>
          )}
        </div>

        {/* Right: Booking summary, instructions, UTR claim, share */}
        <div className="upi-details-col">
          <div className="upi-summary-card">
            <div className="upi-summary-row">
              <span>Booking ID</span>
              <span className="upi-ref-inline">
                <strong>{booking.reference}</strong>
                <button
                  type="button"
                  className="upi-mini-copy"
                  onClick={() => copyText(booking.reference, 'ref')}
                  aria-label="Copy Booking ID"
                >
                  {copiedField === 'ref' ? 'Copied' : 'Copy'}
                </button>
              </span>
            </div>
            <div className="upi-summary-row">
              <span>Service</span>
              <strong>{booking.service}</strong>
            </div>
            <div className="upi-summary-row">
              <span>Date &amp; Time</span>
              <strong>
                {booking.booking_date} &bull; {booking.time_slot} – {endTime}
              </strong>
            </div>
            <div className="upi-summary-row">
              <span>Hourly Rate</span>
              <strong>{formatINR(hourlyRate)} / hour</strong>
            </div>
            <div className="upi-summary-row">
              <span>Duration</span>
              <strong>{formatDurationLabel(durationHours)}</strong>
            </div>
            <div className="upi-summary-row">
              <span>Subtotal</span>
              <strong>{formatINR(subtotal, taxAmount > 0)}</strong>
            </div>
            {taxPercent > 0 && (
              <div className="upi-summary-row">
                <span>Tax / GST ({taxPercent}%)</span>
                <strong>{formatINR(taxAmount, true)}</strong>
              </div>
            )}
            <div className="upi-summary-row total">
              <span>Total Amount</span>
              <strong>{formatINR(totalAmount, taxAmount > 0)}</strong>
            </div>
          </div>

          <ol className="upi-steps-list">
            <li>Scan the QR code or tap <strong>Open UPI App</strong> to pay exact amount.</li>
            <li>Keep Booking ID <strong>{booking.reference}</strong> in the payment note.</li>
            <li>Optionally enter your 12-digit UTR below so the admin can verify faster.</li>
          </ol>

          <form onSubmit={handleUtrSubmit} className="upi-utr-form">
            <label className="form-label" htmlFor="utr-claim-input">
              UTR / Transaction Reference (Optional Claim)
            </label>
            <div className="upi-utr-row">
              <input
                id="utr-claim-input"
                type="text"
                className="form-input"
                placeholder="e.g. 435612345678"
                value={utrInput}
                onChange={(e) => {
                  setUtrInput(e.target.value);
                  setUtrSaved(false);
                }}
              />
              <button
                type="submit"
                className="btn btn-secondary btn-sm"
                disabled={submittingUtr || !utrInput.trim()}
              >
                {submittingUtr ? 'Saving...' : 'Save UTR'}
              </button>
            </div>
            {utrError && <p className="upi-inline-error">{utrError}</p>}
            {utrSaved && (
              <p className="upi-inline-ok">
                UTR saved. Status remains <strong>PAYMENT_PENDING</strong> until manually verified
                by the studio admin.
              </p>
            )}
          </form>

          <div className="upi-actions">
            <a
              href={buildDirectMessageUrl(studio.directContact, shareText)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ flex: 1 }}
            >
              <IconMessage size={16} />
              <span>Share Details on WhatsApp</span>
            </a>
            <button type="button" className="btn btn-secondary" onClick={onDone}>
              Done
            </button>
          </div>
        </div>
      </div>

      <p className="upi-verification-disclaimer">
        Scanning the QR code or sharing a screenshot does not automatically confirm your payment.
        Your booking status stays <strong>PAYMENT_PENDING</strong> until verified by Sharrix
        Studios.
      </p>
    </div>
  );
}
