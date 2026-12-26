import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { generateInvoicePdfBlob, shareInvoicePdfToClient } from '../../lib/invoice-pdf';
import {
  BookingRecord,
  getAllBookings,
  getBookingTotal,
  getInvoiceByBookingId,
  getSignedInvoiceUrl,
  markInvoiceResent,
  PaymentStatus,
  rescheduleBooking,
  storeInvoicePdf,
  updateBookingStatus,
} from '../../lib/supabase';
import {
  IconCalendar,
  IconCheck,
  IconClose,
  IconDownload,
  IconEdit,
  IconEye,
  IconMessage,
  IconSearch,
} from '../../components/Icons';
import { PaymentQrModal } from '../../components/PaymentQrModal';

const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

function paymentStatusLabel(status?: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return 'PAID';
    case 'PAYMENT_REJECTED':
      return 'REJECTED';
    case 'REFUNDED':
      return 'REFUNDED';
    case 'NOT_APPLICABLE':
      return 'N/A';
    default:
      return 'PAYMENT_PENDING';
  }
}

function paymentStatusClass(status?: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return 'confirmed';
    case 'PAYMENT_REJECTED':
      return 'cancelled';
    case 'REFUNDED':
      return 'completed';
    case 'NOT_APPLICABLE':
      return 'completed';
    default:
      return 'pending';
  }
}

export function AdminBookingsPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const studio = useMemo(() => getStudioProfile(), []);
  const payCfg = useMemo(() => getPaymentConfig(), []);

  const getPaymentUrls = (b: BookingRecord) => {
    const hrs = b.duration_hours || parseDurationHours(b.duration);
    const total = getBookingTotal(b);
    const endTime = computeSessionEndTime(b.time_slot, hrs);
    const common = {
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
      studioName: studio.name,
    };
    return {
      payLinkUrl: buildPaymentLinkWhatsAppUrl(common),
      reminderUrl: buildPaymentReminderWhatsAppUrl(common),
    };
  };

  const handleSendInvoiceForBooking = async (b: BookingRecord) => {
    try {
      const inv = await getInvoiceByBookingId(b.id);
      if (!inv) {
        showToast('No invoice found yet — verify payment first in Payments.', 'warning');
        return;
      }
      const blob = await generateInvoicePdfBlob(inv);
      let signedLink: string | null = null;
      if (inv.storage_path) {
        signedLink = await getSignedInvoiceUrl(inv.storage_path);
      } else {
        const path = await storeInvoicePdf(inv, blob);
        if (path) signedLink = await getSignedInvoiceUrl(path);
      }
      const msg = `Hello ${inv.customer_name}, thank you for recording with ${studio.name}!
Invoice No: ${inv.invoice_number}
Booking ID: ${inv.booking_reference}
Service: ${inv.service_name}
Session: ${inv.session_date}, ${inv.session_time_slot} - ${inv.session_end_time} (${formatDurationLabel(inv.duration_hours)})
Grand Total Paid: ${formatINR(inv.amount_paid, true)}
Verified UTR: ${inv.transaction_reference}
Status: ${inv.payment_status}${signedLink ? `\n\nDownload PDF Invoice (24h link): ${signedLink}` : '\n\n(PDF invoice attached with this message.)'}`;
      const outcome = await shareInvoicePdfToClient({
        invoice: inv,
        pdfBlob: blob,
        studioName: studio.name,
        signedUrl: signedLink,
        whatsappUrl: buildDirectMessageUrl(inv.customer_phone, msg),
      });
      if (outcome !== 'cancelled') {
        await markInvoiceResent(inv.id);
        showToast(
          outcome === 'shared'
            ? `Shared ${inv.invoice_number}.pdf`
            : `${inv.invoice_number}.pdf downloaded — attach it in the opened WhatsApp chat.`,
          'success'
        );
      }
    } catch {
      showToast('Could not send PDF invoice', 'error');
    }
  };

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const [detailsModal, setDetailsModal] = useState<BookingRecord | null>(null);
  const [statusModal, setStatusModal] = useState<BookingRecord | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<BookingRecord | null>(null);
  const [qrTarget, setQrTarget] = useState<BookingRecord | null>(null);

  const [newStatus, setNewStatus] = useState('Pending');
  const [internalNotes, setInternalNotes] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('');
  const [newDurationHours, setNewDurationHours] = useState(1);

  const loadBookings = useCallback(async () => {
    try {
      setBookings(await getAllBookings());
    } catch {
      showToast('Failed to load bookings', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchSearch =
        !q ||
        b.reference.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_phone.includes(q) ||
        (b.submitted_utr || '').toLowerCase().includes(q) ||
        (b.verified_utr || '').toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      const pStatus = b.payment_status || 'PAYMENT_PENDING';
      const matchPayment = paymentFilter === 'all' || pStatus === paymentFilter;
      return matchSearch && matchStatus && matchPayment;
    });
  }, [bookings, search, statusFilter, paymentFilter]);

  const handleSaveStatus = async () => {
    if (!statusModal) return;
    try {
      await updateBookingStatus(statusModal.id, newStatus, internalNotes);
      setStatusModal(null);
      await loadBookings();
      showToast('Status updated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const handleQuickCancel = async (b: BookingRecord) => {
    if (!window.confirm(`Cancel booking ${b.reference} for ${b.customer_name}?`)) return;
    try {
      await updateBookingStatus(b.id, 'Cancelled', 'Cancelled by studio admin.');
      await loadBookings();
      showToast(`Booking ${b.reference} cancelled`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cancel failed', 'error');
    }
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleModal || !newDate || !newSlot) return;
    try {
      await rescheduleBooking(rescheduleModal.id, newDate, newSlot, newDurationHours);
      setRescheduleModal(null);
      await loadBookings();
      showToast('Session rescheduled', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reschedule failed', 'error');
    }
  };

  const handleExportCSV = () => {
    if (bookings.length === 0) return;
    const esc = (s: string) => `"${(s || '').replace(/"/g, '""')}"`;
    const headers = [
      'Reference',
      'Client',
      'Phone',
      'Email',
      'Service',
      'Date',
      'Time',
      'Duration',
      'Total (INR)',
      'Payment Status',
      'UTR',
      'Booking Status',
      'Notes',
    ];
    const csv = [
      headers.join(','),
      ...bookings.map((b) =>
        [
          esc(b.reference),
          esc(b.customer_name),
          esc(b.customer_phone),
          esc(b.customer_email || ''),
          esc(b.service),
          esc(b.booking_date),
          esc(b.time_slot),
          esc(b.duration),
          getBookingTotal(b),
          esc(paymentStatusLabel(b.payment_status)),
          esc(b.verified_utr || b.submitted_utr || ''),
          esc(b.status),
          esc(b.project_notes || ''),
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sharrix-bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout
      title="Bookings"
      topbarRight={
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/admin/payments" className="a-btn a-btn-ghost">
            <IconCheck size={14} />
            <span>Verify Payments</span>
          </Link>
          <button type="button" className="a-btn a-btn-ghost" onClick={handleExportCSV}>
            <IconDownload size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      }
    >
      <div className="admin-card">
        <div className="table-controls">
          <div className="search-wrap">
            <IconSearch size={15} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search reference, client, phone, or UTR..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-row">
            <select
              className="admin-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Booking Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Rejected">Rejected</option>
            </select>
            <select
              className="admin-select"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <option value="all">All Payments</option>
              <option value="PAYMENT_PENDING">Pending Payment</option>
              <option value="PAID">Paid</option>
              <option value="PAYMENT_REJECTED">Rejected</option>
            </select>
            <span style={{ fontSize: '0.82rem', color: 'var(--a-muted)' }}>
              {filtered.length} total
            </span>
          </div>
        </div>

        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Client</th>
                <th>Schedule &amp; Service</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Booking Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}
                  >
                    No bookings found.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const total = getBookingTotal(b);
                  const hrs = b.duration_hours || parseDurationHours(b.duration);
                  const rate = b.hourly_rate || 1000;
                  const utr = b.verified_utr || b.submitted_utr;
                  return (
                    <tr key={b.id}>
                      <td className="ref-cell">{b.reference}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                        <div className="muted-cell">{b.customer_phone}</div>
                      </td>
                      <td>
                        <div>
                          {b.booking_date} &bull; {b.time_slot}
                        </div>
                        <div className="muted-cell">
                          {b.service} &bull; {formatDurationLabel(hrs)} ({formatINR(rate)}/hr)
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontFamily: 'var(--font-heading)' }}>
                          {formatINR(total)}
                        </div>
                        {utr && (
                          <div className="muted-cell" style={{ fontFamily: 'monospace' }}>
                            UTR: {utr}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`status-pill ${paymentStatusClass(b.payment_status)}`}>
                          {paymentStatusLabel(b.payment_status)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${b.status.toLowerCase().replace(/\s+/g, '')}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-btn-row">
                          <a
                            href={buildDirectMessageUrl(
                              b.customer_phone,
                              `Hello ${b.customer_name}, regarding your booking (${b.reference}) at Sharrix Studios on ${b.booking_date} at ${b.time_slot}.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="icon-btn msg"
                            title="Message Client"
                            aria-label={`Message ${b.customer_name}`}
                          >
                            <IconMessage size={15} />
                          </a>
                          <button
                            type="button"
                            className="icon-btn"
                            title="View Details"
                            onClick={() => setDetailsModal(b)}
                          >
                            <IconEye size={15} />
                          </button>
                          {b.payment_status === 'PAID' ? (
                            <button
                              type="button"
                              className="icon-btn msg"
                              title="Send Invoice via WhatsApp"
                              onClick={() => handleSendInvoiceForBooking(b)}
                            >
                              <IconDownload size={15} />
                            </button>
                          ) : (
                            <>
                              <a
                                href={getPaymentUrls(b).payLinkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="a-btn a-btn-primary"
                                style={{ padding: '0.28rem 0.56rem', fontSize: '0.72rem' }}
                                title="Send auto-filled UPI payment link via WhatsApp"
                              >
                                Pay Link
                              </a>
                              <a
                                href={buildQrOnlyWhatsAppUrl({
                                  phone: b.customer_phone,
                                  customerName: b.customer_name,
                                  reference: b.reference,
                                  grandTotal: getBookingTotal(b),
                                  upiId: payCfg.upiId,
                                  studioName: studio.name,
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="a-btn a-btn-msg"
                                style={{ padding: '0.28rem 0.52rem', fontSize: '0.72rem' }}
                                title="Send QR code directly to client WhatsApp"
                              >
                                Send QR
                              </a>
                              <button
                                type="button"
                                className="a-btn a-btn-ghost"
                                style={{ padding: '0.28rem 0.52rem', fontSize: '0.72rem' }}
                                onClick={() => setQrTarget(b)}
                                title="Preview prefilled UPI QR code"
                              >
                                QR
                              </button>
                              <a
                                href={getPaymentUrls(b).reminderUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="a-btn a-btn-ghost"
                                style={{ padding: '0.28rem 0.56rem', fontSize: '0.72rem' }}
                                title="Send payment reminder via WhatsApp"
                              >
                                Remind
                              </a>
                              <Link
                                to="/admin/payments"
                                className="icon-btn"
                                title="Verify Payment"
                                aria-label={`Verify payment for ${b.reference}`}
                              >
                                <IconCheck size={15} />
                              </Link>
                            </>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            title="Update Status"
                            onClick={() => {
                              setStatusModal(b);
                              setNewStatus(b.status);
                              setInternalNotes(b.internal_notes || '');
                            }}
                          >
                            <IconEdit size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Reschedule"
                            onClick={() => {
                              setRescheduleModal(b);
                              setNewDate(b.booking_date);
                              setNewSlot(b.time_slot);
                              setNewDurationHours(hrs);
                            }}
                          >
                            <IconCalendar size={15} />
                          </button>
                          {b.status !== 'Cancelled' && (
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Cancel Booking"
                              onClick={() => handleQuickCancel(b)}
                            >
                              <IconClose size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {detailsModal && (
        <div className="admin-modal-backdrop" onClick={() => setDetailsModal(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Booking {detailsModal.reference}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDetailsModal(null)}
              >
                <IconClose size={16} />
              </button>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem',
                fontSize: '0.9rem',
                color: 'var(--a-muted)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Client:</strong>{' '}
                {detailsModal.customer_name}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Phone:</strong>{' '}
                {detailsModal.customer_phone}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Email:</strong>{' '}
                {detailsModal.customer_email || '—'}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Service:</strong>{' '}
                {detailsModal.service}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Schedule:</strong>{' '}
                {detailsModal.booking_date} at {detailsModal.time_slot} ({detailsModal.duration})
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Total Amount:</strong>{' '}
                {formatINR(getBookingTotal(detailsModal))} (
                {formatINR(detailsModal.hourly_rate || 1000)}/hr)
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Payment Status:</strong>{' '}
                {paymentStatusLabel(detailsModal.payment_status)}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Submitted / Verified UTR:</strong>{' '}
                {detailsModal.verified_utr || detailsModal.submitted_utr || '—'}
              </div>
              {detailsModal.payment_rejection_reason && (
                <div>
                  <strong style={{ color: 'var(--a-text)' }}>Rejection Reason:</strong>{' '}
                  {detailsModal.payment_rejection_reason}
                </div>
              )}
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Notes:</strong>{' '}
                {detailsModal.project_notes || '—'}
              </div>
              <div>
                <strong style={{ color: 'var(--a-text)' }}>Internal Note:</strong>{' '}
                {detailsModal.internal_notes || '—'}
              </div>
            </div>
            <div
              style={{
                marginTop: '1.35rem',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.6rem',
                flexWrap: 'wrap',
              }}
            >
              {detailsModal.payment_status === 'PAID' ? (
                <>
                  <button
                    type="button"
                    className="a-btn a-btn-msg"
                    onClick={() => handleSendInvoiceForBooking(detailsModal)}
                  >
                    <IconMessage size={14} />
                    <span>Send Invoice</span>
                  </button>
                  <Link to="/admin/invoices" className="a-btn a-btn-ghost">
                    View Invoice
                  </Link>
                </>
              ) : (
                <>
                  <a
                    href={getPaymentUrls(detailsModal).payLinkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-primary"
                  >
                    <IconMessage size={14} />
                    <span>Send Payment Link</span>
                  </a>
                  <a
                    href={getPaymentUrls(detailsModal).reminderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-ghost"
                  >
                    <span>Payment Reminder</span>
                  </a>
                  <Link to="/admin/payments" className="a-btn a-btn-msg">
                    Verify Payment
                  </Link>
                </>
              )}
              <a
                href={buildDirectMessageUrl(
                  detailsModal.customer_phone,
                  `Hello ${detailsModal.customer_name}, regarding your booking (${detailsModal.reference}) at Sharrix Studios.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-msg"
              >
                <IconMessage size={14} />
                <span>Message Client</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {statusModal && (
        <div className="admin-modal-backdrop" onClick={() => setStatusModal(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Update Status — {statusModal.reference}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setStatusModal(null)}
              >
                <IconClose size={16} />
              </button>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Status</label>
              <select
                className="admin-select"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Private Note</label>
              <textarea
                className="admin-textarea"
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="a-btn a-btn-ghost"
                onClick={() => setStatusModal(null)}
              >
                Cancel
              </button>
              <button type="button" className="a-btn a-btn-primary" onClick={handleSaveStatus}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {rescheduleModal && (
        <div className="admin-modal-backdrop" onClick={() => setRescheduleModal(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Reschedule — {rescheduleModal.reference}</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setRescheduleModal(null)}
              >
                <IconClose size={16} />
              </button>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">New Date</label>
              <input
                type="date"
                className="admin-input"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div className="form-row">
              <div className="admin-form-group">
                <label className="admin-form-label">New Time Slot</label>
                <select
                  className="admin-select"
                  value={newSlot}
                  onChange={(e) => setNewSlot(e.target.value)}
                >
                  {studio.timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Duration</label>
                <select
                  className="admin-select"
                  value={newDurationHours}
                  onChange={(e) => setNewDurationHours(Number(e.target.value))}
                >
                  {DURATION_OPTIONS.map((hrs) => (
                    <option key={hrs} value={hrs}>
                      {formatDurationLabel(hrs)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p style={{ fontSize: '0.78rem', color: 'var(--a-muted)', marginBottom: '1rem' }}>
              Overlap checks run automatically against active bookings, closed slots, and studio closing time (12:00 AM).
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="a-btn a-btn-ghost"
                onClick={() => setRescheduleModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="a-btn a-btn-primary"
                onClick={handleSaveReschedule}
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
      <PaymentQrModal booking={qrTarget} onClose={() => setQrTarget(null)} />
    </AdminLayout>
  );
}
