import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import {
  computeSessionEndTime,
  formatDurationLabel,
  formatINR,
  parseDurationHours,
} from '../../lib/booking-math';
import {
  buildDirectMessageUrl,
  buildPaymentLinkWhatsAppUrl,
  buildPaymentReminderWhatsAppUrl,
  buildQrOnlyWhatsAppUrl,
  getPaymentConfig,
  getStudioProfile,
} from '../../lib/config';
import { generateInvoicePdfBlob, shareInvoicePdfToClient, triggerPdfDownload } from '../../lib/invoice-pdf';
import {
  BookingRecord,
  getAdminSession,
  getAllBookings,
  getAllPayments,
  getBookingTotal,
  getSignedInvoiceUrl,
  InvoiceRecord,
  markInvoiceResent,
  PaymentRecord,
  rejectBookingPayment,
  storeInvoicePdf,
  verifyBookingPayment,
} from '../../lib/supabase';
import { IconCheck, IconClose, IconDownload, IconEye, IconMessage, IconSearch } from '../../components/Icons';
import { PaymentQrModal } from '../../components/PaymentQrModal';

export function AdminPaymentsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [adminEmail, setAdminEmail] = useState('admin@sharrixstudios.com');
  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [search, setSearch] = useState('');

  // Verify Modal
  const [verifyTarget, setVerifyTarget] = useState<BookingRecord | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState<BookingRecord | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  // Post-verification Invoice Card
  const [issuedInvoice, setIssuedInvoice] = useState<InvoiceRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<BookingRecord | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [allB, allP, session] = await Promise.all([
        getAllBookings(),
        getAllPayments(),
        getAdminSession(),
      ]);
      setBookings(allB);
      setPayments(allP);
      if (session?.user?.email) setAdminEmail(session.user.email);
    } catch {
      showToast('Could not load payments', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const pendingBookings = useMemo(() => {
    const q = search.toLowerCase().trim();
    return bookings
      .filter((b) => (b.payment_status || 'PAYMENT_PENDING') !== 'PAID' && b.status !== 'Cancelled')
      .filter(
        (b) =>
          !q ||
          b.reference.toLowerCase().includes(q) ||
          b.customer_name.toLowerCase().includes(q) ||
          b.customer_phone.includes(q) ||
          (b.submitted_utr || '').toLowerCase().includes(q)
      );
  }, [bookings, search]);

  const filteredHistory = useMemo(() => {
    const q = search.toLowerCase().trim();
    return payments.filter(
      (p) =>
        !q ||
        p.booking_reference.toLowerCase().includes(q) ||
        (p.utr_reference || '').toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [payments, search]);

  const totals = useMemo(() => {
    const verifiedTotal = bookings
      .filter((b) => b.payment_status === 'PAID')
      .reduce((sum, b) => sum + (b.amount_paid || getBookingTotal(b)), 0);
    const pendingTotal = bookings
      .filter((b) => (b.payment_status || 'PAYMENT_PENDING') === 'PAYMENT_PENDING' && b.status !== 'Cancelled')
      .reduce((sum, b) => sum + getBookingTotal(b), 0);
    const pendingCount = bookings.filter(
      (b) => (b.payment_status || 'PAYMENT_PENDING') === 'PAYMENT_PENDING' && b.status !== 'Cancelled'
    ).length;
    const paidCount = bookings.filter((b) => b.payment_status === 'PAID').length;
    return { verifiedTotal, pendingTotal, pendingCount, paidCount };
  }, [bookings]);

  const openVerify = (b: BookingRecord) => {
    setVerifyTarget(b);
    setUtrInput(b.submitted_utr || '');
    setAmountInput(String(getBookingTotal(b)));
    setNotesInput('');
  };

  const handleVerify = async () => {
    if (!verifyTarget) return;
    setVerifying(true);
    try {
      const expected = getBookingTotal(verifyTarget);
      const parsedAmount = Number(amountInput);
      if (!Number.isFinite(parsedAmount) || Math.round(parsedAmount * 100) !== Math.round(expected * 100)) {
        throw new Error(`Amount paid must exactly match expected total (${formatINR(expected, true)}).`);
      }

      const result = await verifyBookingPayment({
        bookingId: verifyTarget.id,
        utr: utrInput,
        amountPaid: parsedAmount,
        notes: notesInput,
        adminEmail,
      });

      // Automatically generate actual A4 PDF invoice & store in private Supabase bucket if configured
      const pdfBlob = await generateInvoicePdfBlob(result.invoice);
      await storeInvoicePdf(result.invoice, pdfBlob);

      setVerifyTarget(null);
      setIssuedInvoice(result.invoice);
      await loadData();

      showToast(
        result.alreadyVerified
          ? `Already verified — Invoice ${result.invoice.invoice_number} opened.`
          : `Payment verified! Invoice ${result.invoice.invoice_number} generated.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    } finally {
      setVerifying(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setRejecting(true);
    try {
      await rejectBookingPayment({
        bookingId: rejectTarget.id,
        reason: rejectReason || 'Transaction reference could not be matched in bank/UPI statement.',
        adminEmail,
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
      showToast('Payment claim rejected', 'warning');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reject failed', 'error');
    } finally {
      setRejecting(false);
    }
  };

  const handlePreviewIssued = async () => {
    if (!issuedInvoice) return;
    const blob = await generateInvoicePdfBlob(issuedInvoice);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(blob));
  };

  const handleDownloadIssued = async () => {
    if (!issuedInvoice) return;
    const blob = await generateInvoicePdfBlob(issuedInvoice);
    triggerPdfDownload(blob, `${issuedInvoice.invoice_number}.pdf`);
  };

  const handleSendIssuedInvoice = async () => {
    if (!issuedInvoice) return;
    try {
      const studio = getStudioProfile();
      const blob = await generateInvoicePdfBlob(issuedInvoice);
      let signedLink: string | null = null;
      if (issuedInvoice.storage_path) {
        signedLink = await getSignedInvoiceUrl(issuedInvoice.storage_path);
      } else {
        const path = await storeInvoicePdf(issuedInvoice, blob);
        if (path) signedLink = await getSignedInvoiceUrl(path);
      }

      const msg = `Hello ${issuedInvoice.customer_name}, thank you for recording with ${studio.name}!
Your payment has been verified and your official PDF invoice is ready:

Invoice No: ${issuedInvoice.invoice_number}
Booking ID: ${issuedInvoice.booking_reference}
Service: ${issuedInvoice.service_name}
Session: ${issuedInvoice.session_date}, ${issuedInvoice.session_time_slot} - ${issuedInvoice.session_end_time} (${formatDurationLabel(issuedInvoice.duration_hours)})
Hourly Rate: ${formatINR(issuedInvoice.hourly_rate)}/hr
Grand Total Paid: ${formatINR(issuedInvoice.amount_paid, true)}
Verified UTR: ${issuedInvoice.transaction_reference}
Status: ${issuedInvoice.payment_status}${signedLink ? `\n\nDownload PDF Invoice (24h link): ${signedLink}` : '\n\n(PDF invoice attached with this message.)'}`;

      const outcome = await shareInvoicePdfToClient({
        invoice: issuedInvoice,
        pdfBlob: blob,
        studioName: studio.name,
        signedUrl: signedLink,
        whatsappUrl: buildDirectMessageUrl(issuedInvoice.customer_phone, msg),
      });
      if (outcome !== 'cancelled') {
        await markInvoiceResent(issuedInvoice.id);
        showToast(
          outcome === 'shared'
            ? `Shared ${issuedInvoice.invoice_number}.pdf`
            : `${issuedInvoice.invoice_number}.pdf downloaded — attach it in the opened WhatsApp chat.`,
          'success'
        );
      }
    } catch {
      showToast('Could not share PDF invoice', 'error');
    }
  };

  const payCfg = useMemo(() => getPaymentConfig(), []);
  const studioInfo = useMemo(() => getStudioProfile(), []);

  return (
    <AdminLayout
      title="Payments & Verification"
      topbarRight={
        <Link to="/admin/invoices" className="a-btn a-btn-ghost">
          View All Invoices
        </Link>
      }
    >
      {/* Payment Metrics */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Pending Verification</div>
          <div className="metric-value">{totals.pendingCount}</div>
          <div className="metric-sub">{formatINR(totals.pendingTotal)} awaiting check</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Verified Payments</div>
          <div className="metric-value">{totals.paidCount}</div>
          <div className="metric-sub">Manually confirmed with UTR</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Verified Revenue</div>
          <div className="metric-value">{formatINR(totals.verifiedTotal)}</div>
          <div className="metric-sub">Matches issued invoices</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Audit Entries</div>
          <div className="metric-value">{payments.length}</div>
          <div className="metric-sub">Claims, verifications &amp; rejections</div>
        </div>
      </div>

      {/* Recently Generated Invoice Banner */}
      {issuedInvoice && (
        <div className="admin-card" style={{ marginBottom: '1.35rem', borderColor: 'rgba(21,127,86,0.4)' }}>
          <div className="admin-card-header" style={{ marginBottom: 0, paddingBottom: 0, borderBottom: 'none' }}>
            <div>
              <span className="status-pill confirmed" style={{ marginBottom: '0.35rem' }}>
                PAID &bull; INVOICE GENERATED
              </span>
              <h3 className="admin-card-title">
                {issuedInvoice.invoice_number} — {issuedInvoice.customer_name} ({formatINR(issuedInvoice.amount_paid, true)})
              </h3>
              <p className="admin-card-sub">
                Booking {issuedInvoice.booking_reference} &bull; UTR: {issuedInvoice.transaction_reference}
              </p>
            </div>
            <div className="filter-row">
              <button type="button" className="a-btn a-btn-ghost" onClick={handlePreviewIssued}>
                <IconEye size={14} /><span>Preview PDF</span>
              </button>
              <button type="button" className="a-btn a-btn-primary" onClick={handleDownloadIssued}>
                <IconDownload size={14} /><span>Download PDF</span>
              </button>
              <button type="button" className="a-btn a-btn-msg" onClick={handleSendIssuedInvoice}>
                <IconMessage size={14} /><span>Send Invoice</span>
              </button>
              <button type="button" className="icon-btn" onClick={() => setIssuedInvoice(null)} aria-label="Dismiss">
                <IconClose size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Card */}
      <div className="admin-card">
        <div className="table-controls">
          <div className="tab-group">
            <button
              type="button"
              className={`tab-btn${tab === 'pending' ? ' active' : ''}`}
              onClick={() => setTab('pending')}
            >
              Pending Verification ({pendingBookings.length})
            </button>
            <button
              type="button"
              className={`tab-btn${tab === 'history' ? ' active' : ''}`}
              onClick={() => setTab('history')}
            >
              Payment History ({payments.length})
            </button>
          </div>

          <div className="search-wrap">
            <IconSearch size={15} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search Booking ID, client, phone, UTR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {tab === 'pending' ? (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Session &amp; Duration</th>
                  <th>Grand Total</th>
                  <th>Claimed UTR</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingBookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                      No pending payments to verify.
                    </td>
                  </tr>
                ) : (
                  pendingBookings.map((b) => {
                    const hrs = b.duration_hours || parseDurationHours(b.duration);
                    const total = getBookingTotal(b);
                    const pStatus = b.payment_status || 'PAYMENT_PENDING';
                    const endTime = computeSessionEndTime(b.time_slot, hrs);
                    const payLinkUrl = buildPaymentLinkWhatsAppUrl({
                      phone: b.customer_phone,
                      customerName: b.customer_name,
                      reference: b.reference,
                      service: b.service,
                      bookingDate: b.booking_date,
                      timeSlot: b.time_slot,
                      endTime,
                      durationLabel: formatDurationLabel(hrs),
                      durationHours: hrs,
                      hourlyRate: b.hourly_rate || payCfg.hourlyRate,
                      grandTotal: total,
                      upiId: payCfg.upiId,
                      studioName: studioInfo.name,
                    });
                    const reminderUrl = buildPaymentReminderWhatsAppUrl({
                      phone: b.customer_phone,
                      customerName: b.customer_name,
                      reference: b.reference,
                      service: b.service,
                      bookingDate: b.booking_date,
                      timeSlot: b.time_slot,
                      endTime,
                      durationLabel: formatDurationLabel(hrs),
                      durationHours: hrs,
                      hourlyRate: b.hourly_rate || payCfg.hourlyRate,
                      grandTotal: total,
                      upiId: payCfg.upiId,
                      studioName: studioInfo.name,
                    });
                    return (
                      <tr key={b.id}>
                        <td className="ref-cell">{b.reference}</td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                          <div className="muted-cell">{b.customer_phone}</div>
                        </td>
                        <td>
                          <div>{b.booking_date} &bull; {b.time_slot}</div>
                          <div className="muted-cell">{formatDurationLabel(hrs)} ({formatINR(b.hourly_rate || payCfg.hourlyRate)}/hr)</div>
                        </td>
                        <td style={{ fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                          {formatINR(total, total % 1 !== 0)}
                        </td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                          {b.submitted_utr || <span className="muted-cell">Not submitted</span>}
                        </td>
                        <td>
                          <span className={`status-pill ${pStatus === 'PAYMENT_REJECTED' ? 'cancelled' : 'pending'}`}>
                            {pStatus}
                          </span>
                        </td>
                        <td>
                          <div className="action-btn-row" style={{ flexWrap: 'wrap' }}>
                            <a
                              href={payLinkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="a-btn a-btn-primary"
                              style={{ padding: '0.35rem 0.68rem', fontSize: '0.74rem' }}
                              title="Send auto-filled UPI payment link via WhatsApp"
                            >
                              <IconMessage size={13} /><span>Send Link</span>
                            </a>
                            <a
                              href={buildQrOnlyWhatsAppUrl({
                                phone: b.customer_phone,
                                customerName: b.customer_name,
                                reference: b.reference,
                                grandTotal: total,
                                upiId: payCfg.upiId,
                                studioName: studioInfo.name,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="a-btn a-btn-msg"
                              style={{ padding: '0.35rem 0.62rem', fontSize: '0.74rem' }}
                              title="Send scannable QR code directly to client WhatsApp"
                            >
                              Send QR
                            </a>
                            <button
                              type="button"
                              className="a-btn a-btn-ghost"
                              style={{ padding: '0.35rem 0.54rem', fontSize: '0.74rem' }}
                              onClick={() => setQrTarget(b)}
                              title="Preview prefilled UPI QR code"
                            >
                              View QR
                            </button>
                            <a
                              href={reminderUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="a-btn a-btn-ghost"
                              style={{ padding: '0.35rem 0.68rem', fontSize: '0.74rem' }}
                              title="Send payment reminder via WhatsApp"
                            >
                              <span>Reminder</span>
                            </a>
                            <button type="button" className="a-btn a-btn-msg" style={{ padding: '0.35rem 0.72rem', fontSize: '0.74rem' }} onClick={() => openVerify(b)}>
                              <IconCheck size={13} /><span>Verify</span>
                            </button>
                            <button type="button" className="a-btn a-btn-danger" style={{ padding: '0.35rem 0.68rem', fontSize: '0.74rem' }} onClick={() => { setRejectTarget(b); setRejectReason(''); }}>
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Booking Ref</th>
                  <th>Expected</th>
                  <th>Paid</th>
                  <th>UTR / Ref</th>
                  <th>Status</th>
                  <th>Verified By / Notes</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                      No payment records yet.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((p) => (
                    <tr key={p.id}>
                      <td className="muted-cell">
                        {new Date(p.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="ref-cell">{p.booking_reference}</td>
                      <td>{formatINR(p.amount_expected, true)}</td>
                      <td style={{ fontWeight: 600 }}>{formatINR(p.amount_paid, true)}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>{p.utr_reference || '—'}</td>
                      <td>
                        <span className={`status-pill ${p.status === 'PAID' ? 'confirmed' : p.status === 'PAYMENT_REJECTED' ? 'cancelled' : 'pending'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="muted-cell" style={{ maxWidth: '280px' }}>
                        {p.verified_by ? `${p.verified_by} — ` : ''}
                        {p.notes || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Verify Payment Modal */}
      {verifyTarget && (
        <div className="admin-modal-backdrop" onClick={() => setVerifyTarget(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Verify Payment — {verifyTarget.reference}</h3>
              <button type="button" className="icon-btn" onClick={() => setVerifyTarget(null)}>
                <IconClose size={16} />
              </button>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--a-muted)', marginBottom: '1rem' }}>
              Confirm this payment in your bank or UPI app before marking it <strong>PAID</strong>.
              A unique A4 PDF invoice will be generated automatically.
            </p>

            <div className="admin-form-group">
              <label className="admin-form-label">Expected Amount</label>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--a-accent)' }}>
                {formatINR(getBookingTotal(verifyTarget), true)}
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="verify-utr">UTR / Transaction Reference *</label>
              <input
                id="verify-utr"
                className="admin-input"
                placeholder="e.g. 435612345678"
                value={utrInput}
                onChange={(e) => setUtrInput(e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="verify-amt">Exact Verified Amount (INR) *</label>
              <input
                id="verify-amt"
                type="number"
                step="0.01"
                className="admin-input"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="verify-notes">Verification Notes (Optional)</label>
              <input
                id="verify-notes"
                className="admin-input"
                placeholder="e.g. Received via GPay business account"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setVerifyTarget(null)}>Cancel</button>
              <button type="button" className="a-btn a-btn-primary" disabled={verifying} onClick={handleVerify}>
                {verifying ? 'Verifying & Creating PDF...' : 'Mark PAID & Generate Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Claim Modal */}
      {rejectTarget && (
        <div className="admin-modal-backdrop" onClick={() => setRejectTarget(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Reject Payment Claim — {rejectTarget.reference}</h3>
              <button type="button" className="icon-btn" onClick={() => setRejectTarget(null)}>
                <IconClose size={16} />
              </button>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="reject-reason">Reason</label>
              <textarea
                id="reject-reason"
                className="admin-textarea"
                rows={3}
                placeholder="e.g. UTR not found in bank statement / amount mismatch"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setRejectTarget(null)}>Cancel</button>
              <button type="button" className="a-btn a-btn-danger" disabled={rejecting} onClick={handleReject}>
                {rejecting ? 'Rejecting...' : 'Reject Claim'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewUrl && (
        <div className="admin-modal-backdrop" onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}>
          <div className="admin-modal-card" style={{ maxWidth: '860px', height: '88svh', display: 'flex', flexDirection: 'column' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Invoice Preview (A4 PDF)</h3>
              <button type="button" className="icon-btn" onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }}>
                <IconClose size={16} />
              </button>
            </div>
            <iframe
              src={previewUrl}
              title="PDF Invoice Preview"
              style={{ flex: 1, width: '100%', border: '1px solid var(--a-border)', borderRadius: '10px', background: '#FFF' }}
            />
          </div>
        </div>
      )}
      {/* Prefilled UPI QR & Direct Link Modal */}
      <PaymentQrModal booking={qrTarget} onClose={() => setQrTarget(null)} />
    </AdminLayout>
  );
}
