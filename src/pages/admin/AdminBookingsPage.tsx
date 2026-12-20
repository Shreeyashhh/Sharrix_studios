import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { buildDirectMessageUrl, getStudioProfile } from '../../lib/config';
import {
  BookingRecord,
  getAllBookings,
  rescheduleBooking,
  updateBookingStatus,
} from '../../lib/supabase';
import {
  IconCalendar,
  IconClose,
  IconDownload,
  IconEdit,
  IconEye,
  IconMessage,
  IconSearch,
} from '../../components/Icons';

export function AdminBookingsPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const studio = useMemo(() => getStudioProfile(), []);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');

  const [detailsModal, setDetailsModal] = useState<BookingRecord | null>(null);
  const [statusModal, setStatusModal] = useState<BookingRecord | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<BookingRecord | null>(null);

  const [newStatus, setNewStatus] = useState('Pending');
  const [internalNotes, setInternalNotes] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newSlot, setNewSlot] = useState('');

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
        b.customer_phone.includes(q);
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [bookings, search, statusFilter]);

  const handleSaveStatus = async () => {
    if (!statusModal) return;
    await updateBookingStatus(statusModal.id, newStatus, internalNotes);
    setStatusModal(null);
    await loadBookings();
    showToast('Status updated', 'success');
  };

  const handleSaveReschedule = async () => {
    if (!rescheduleModal || !newDate || !newSlot) return;
    try {
      await rescheduleBooking(rescheduleModal.id, newDate, newSlot);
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
    const headers = ['Reference', 'Client', 'Phone', 'Email', 'Service', 'Date', 'Time', 'Duration', 'Status', 'Notes'];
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
        <button type="button" className="a-btn a-btn-ghost" onClick={handleExportCSV}>
          <IconDownload size={14} />
          <span>Export CSV</span>
        </button>
      }
    >
      <div className="admin-card">
        <div className="table-controls">
          <div className="search-wrap">
            <IconSearch size={15} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search reference, client, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-row">
            <select className="admin-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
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
                <th>Schedule</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                    No bookings found.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id}>
                    <td className="ref-cell">{b.reference}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                      <div className="muted-cell">{b.customer_phone}</div>
                    </td>
                    <td>
                      <div>{b.booking_date}</div>
                      <div className="muted-cell">{b.time_slot} &bull; {b.duration}</div>
                    </td>
                    <td>
                      <span className={`status-pill ${b.status.toLowerCase().replace(/\s+/g, '')}`}>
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
                        <button type="button" className="icon-btn" title="View Details" onClick={() => setDetailsModal(b)}>
                          <IconEye size={15} />
                        </button>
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
                          }}
                        >
                          <IconCalendar size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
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
              <button type="button" className="icon-btn" onClick={() => setDetailsModal(null)}><IconClose size={16} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.9rem', color: 'var(--a-muted)' }}>
              <div><strong style={{ color: 'var(--a-text)' }}>Client:</strong> {detailsModal.customer_name}</div>
              <div><strong style={{ color: 'var(--a-text)' }}>Phone:</strong> {detailsModal.customer_phone}</div>
              <div><strong style={{ color: 'var(--a-text)' }}>Email:</strong> {detailsModal.customer_email || '—'}</div>
              <div><strong style={{ color: 'var(--a-text)' }}>Schedule:</strong> {detailsModal.booking_date} at {detailsModal.time_slot} ({detailsModal.duration})</div>
              <div><strong style={{ color: 'var(--a-text)' }}>Notes:</strong> {detailsModal.project_notes || '—'}</div>
              <div><strong style={{ color: 'var(--a-text)' }}>Internal Note:</strong> {detailsModal.internal_notes || '—'}</div>
            </div>
            <div style={{ marginTop: '1.35rem', display: 'flex', justifyContent: 'flex-end' }}>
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
              <button type="button" className="icon-btn" onClick={() => setStatusModal(null)}><IconClose size={16} /></button>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Status</label>
              <select className="admin-select" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Private Note</label>
              <textarea className="admin-textarea" rows={3} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setStatusModal(null)}>Cancel</button>
              <button type="button" className="a-btn a-btn-primary" onClick={handleSaveStatus}>Save</button>
            </div>
          </div>
        </div>
      )}

      {rescheduleModal && (
        <div className="admin-modal-backdrop" onClick={() => setRescheduleModal(null)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Reschedule — {rescheduleModal.reference}</h3>
              <button type="button" className="icon-btn" onClick={() => setRescheduleModal(null)}><IconClose size={16} /></button>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">New Date</label>
              <input type="date" className="admin-input" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">New Time Slot</label>
              <select className="admin-select" value={newSlot} onChange={(e) => setNewSlot(e.target.value)}>
                {studio.timeSlots.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setRescheduleModal(null)}>Cancel</button>
              <button type="button" className="a-btn a-btn-primary" onClick={handleSaveReschedule}>Save Schedule</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
