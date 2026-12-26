import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  buildUpiUri,
  computeSessionEndTime,
  formatDurationLabel,
  formatINR,
  parseDurationHours,
} from '../lib/booking-math';
import {
  buildPaymentLinkWhatsAppUrl,
  buildPublicQrImageUrl,
  getPaymentConfig,
  getStudioProfile,
} from '../lib/config';
import { BookingRecord, getBookingTotal } from '../lib/supabase';
import { IconClose, IconCopy, IconDownload, IconMessage } from './Icons';

interface PaymentQrModalProps {
  booking: BookingRecord | null;
  onClose: () => void;
}

export function PaymentQrModal({ booking, onClose }: PaymentQrModalProps) {
  const studio = useMemo(() => getStudioProfile(), []);
  const payCfg = useMemo(() => getPaymentConfig(), []);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedField, setCopiedField] = useState('');

  const upiId = (payCfg.upiId || '7507726146@okbizaxis').trim();
  const businessName = payCfg.businessName || studio.name;

  const amount = booking ? getBookingTotal(booking) : 0;
  const hrs = booking ? booking.duration_hours || parseDurationHours(booking.duration) : 1;
  const endTime = booking ? computeSessionEndTime(booking.time_slot, hrs) : '';

  const upiUri = useMemo(() => {
    if (!booking || amount <= 0) return '';
    return buildUpiUri({
      upiId,
      businessName,
      amount,
      bookingRef: booking.reference,
    });
  }, [booking, upiId, businessName, amount]);

  const qrImageUrl = useMemo(() => (upiUri ? buildPublicQrImageUrl(upiUri) : ''), [upiUri]);

  useEffect(() => {
    if (!upiUri) {
      setQrDataUrl('');
      return;
    }
    let alive = true;
    QRCode.toDataURL(upiUri, {
      width: 280,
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

  if (!booking) return null;

  const copyText = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // ignore
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `sharrix-upi-qr-${booking.reference}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const shareQrImage = async () => {
    if (!qrDataUrl) return;
    try {
      const res = await fetch(qrDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `sharrix-upi-qr-${booking.reference}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Pay ${formatINR(amount)} — ${studio.name}`,
          text: `Scan to pay ${formatINR(amount)} (${booking.reference}) via UPI: ${upiId}`,
          files: [file],
        });
        return;
      }
    } catch {
      // fall through to download
    }
    downloadQr();
  };

  const whatsappUrl = buildPaymentLinkWhatsAppUrl({
    phone: booking.customer_phone,
    customerName: booking.customer_name,
    reference: booking.reference,
    service: booking.service,
    bookingDate: booking.booking_date,
    timeSlot: booking.time_slot,
    endTime,
    durationLabel: formatDurationLabel(hrs),
    durationHours: hrs,
    hourlyRate: booking.hourly_rate || payCfg.hourlyRate,
    grandTotal: amount,
    upiId,
    studioName: studio.name,
  });

  return (
    <div className="admin-modal-backdrop" onClick={onClose}>
      <div
        className="admin-modal-card"
        style={{ maxWidth: '500px', textAlign: 'center' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal-header">
          <h3>Payment Link &amp; QR — {booking.reference}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <IconClose size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--a-muted)', marginBottom: '0.75rem' }}>
          {booking.customer_name} &bull; {booking.service} &bull; {formatDurationLabel(hrs)}
        </p>

        <div
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '2rem',
            fontWeight: 700,
            color: 'var(--a-accent)',
            marginBottom: '0.9rem',
          }}
        >
          {formatINR(amount, amount % 1 !== 0)}
        </div>

        {qrDataUrl ? (
          <div
            style={{
              display: 'inline-flex',
              padding: '0.75rem',
              borderRadius: '14px',
              background: '#FFFFFF',
              border: '1px solid var(--a-border)',
              marginBottom: '0.85rem',
            }}
          >
            <img
              src={qrDataUrl}
              alt={`UPI QR for ${booking.reference}`}
              style={{ width: '210px', height: '210px', display: 'block' }}
            />
          </div>
        ) : (
          <p style={{ color: 'var(--a-muted)', padding: '2rem 0' }}>Generating QR...</p>
        )}

        <div style={{ fontSize: '0.8rem', color: 'var(--a-muted)', marginBottom: '0.9rem' }}>
          UPI ID: <strong style={{ color: 'var(--a-text)' }}>{upiId}</strong>
        </div>

        <div
          style={{
            background: 'var(--a-input-bg)',
            border: '1px solid var(--a-border)',
            borderRadius: '10px',
            padding: '0.65rem 0.75rem',
            fontSize: '0.73rem',
            fontFamily: 'monospace',
            wordBreak: 'break-all',
            color: 'var(--a-text)',
            textAlign: 'left',
            marginBottom: '1rem',
          }}
        >
          {upiUri}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', justifyContent: 'center' }}>
          <a href={upiUri} className="a-btn a-btn-primary">
            Open UPI App
          </a>
          <button
            type="button"
            className="a-btn a-btn-ghost"
            onClick={() => copyText(upiUri, 'link')}
          >
            <IconCopy size={14} />
            <span>{copiedField === 'link' ? 'Link Copied!' : 'Copy UPI Link'}</span>
          </button>
          <button
            type="button"
            className="a-btn a-btn-ghost"
            onClick={() => copyText(qrImageUrl, 'qrlink')}
          >
            <IconCopy size={14} />
            <span>{copiedField === 'qrlink' ? 'QR Link Copied!' : 'Copy QR Link'}</span>
          </button>
          <button
            type="button"
            className="a-btn a-btn-ghost"
            onClick={() => copyText(upiId, 'upi')}
          >
            <IconCopy size={14} />
            <span>{copiedField === 'upi' ? 'UPI Copied!' : 'Copy UPI ID'}</span>
          </button>
          <button type="button" className="a-btn a-btn-ghost" onClick={shareQrImage}>
            <IconDownload size={14} />
            <span>Share / Save QR</span>
          </button>
          <a
            href={qrImageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="a-btn a-btn-ghost"
          >
            Open QR Image
          </a>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="a-btn a-btn-msg"
          >
            <IconMessage size={14} />
            <span>Send via WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
