import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { buildDirectMessageUrl, getStudioProfile } from '../../lib/config';
import {
  BookingRecord,
  calculateBookingFee,
  closeSlot,
  createBooking,
  deleteBooking,
  getAllBookings,
  getClosedSlotsForDate,
  getEnquiries,
  openSlot,
  updateBookingStatus,
} from '../../lib/supabase';
import {
  IconClose,
  IconDownload,
  IconMessage,
  IconPlus,
  IconSearch,
  IconTrash,
} from '../../components/Icons';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const studio = useMemo(() => getStudioProfile(), []);
  const todayStr = new Date().toISOString().split('T')[0];

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [closedToday, setClosedToday] = useState<string[]>([]);
  const [unreadEnquiries, setUnreadEnquiries] = useState(0);
  const [clockText, setClockText] = useState('');

  const [search, setSearch] = useState('');
  const [dateTab, setDateTab] = useState<'all' | 'today' | 'upcoming'>('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [walkInOpen, setWalkInOpen] = useState(false);

  const [walkIn, setWalkIn] = useState({
    customer_name: '',
    customer_phone: '',
    service: 'Music Production',
    duration: '2 Hours',
    booking_date: todayStr,
    time_slot: studio.timeSlots[0],
    status: 'Confirmed',
    estimated_amount: '',
    project_notes: '',
  });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Kolkata',
        }) +
          ' IST • ' +
          now.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            timeZone: 'Asia/Kolkata',
          })
      );
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [all, closed, enquiries] = await Promise.all([
        getAllBookings(),
        getClosedSlotsForDate(todayStr),
        getEnquiries(),
      ]);
      setBookings(all);
      setClosedToday(closed);
      setUnreadEnquiries(enquiries.filter((e) => e.status === 'Unread').length);
    } catch {
      showToast('Could not load studio data', 'error');
    }
  }, [todayStr, showToast]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const metrics = useMemo(() => {
    const todayActive = bookings.filter(
      (b) => b.booking_date === todayStr && ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
    );
    const totalValue = bookings.reduce(
      (sum, b) =>
        b.status === 'Cancelled'
          ? sum
          : sum + (b.estimated_amount ?? calculateBookingFee(b.service, b.duration)),
      0
    );
    return {
      todayCount: todayActive.length,
      pending: bookings.filter((b) => b.status === 'Pending').length,
      totalValue,
      unreadEnquiries,
    };
  }, [bookings, todayStr, unreadEnquiries]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchSearch =
        !q ||
        b.reference.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_phone.includes(q);
      const matchStatus = statusFilter === 'all' || b.status === statusFilter;
      let matchDate = true;
      if (dateTab === 'today') matchDate = b.booking_date === todayStr;
      if (dateTab === 'upcoming') matchDate = b.booking_date >= todayStr;
      return matchSearch && matchStatus && matchDate;
    });
  }, [bookings, search, statusFilter, dateTab, todayStr]);

  const toggleTodaySlot = async (slot: string, action: 'open' | 'close') => {
    try {
      if (action === 'open') await openSlot(todayStr, slot);
      else await closeSlot(todayStr, slot, 'Closed from Overview');
      setClosedToday(await getClosedSlotsForDate(todayStr));
      showToast(`Slot ${slot} ${action === 'open' ? 'opened' : 'closed'}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await updateBookingStatus(id, status);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      showToast(`Booking marked ${status}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this booking?')) return;
    await deleteBooking(id);
    setBookings((prev) => prev.filter((b) => b.id !== id));
    showToast('Booking removed', 'success');
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const esc = (s: string) => `"${(s || '').replace(/"/g, '""')}"`;
    const headers = ['Reference', 'Date', 'Time', 'Duration', 'Client', 'Phone', 'Service', 'Estimate (INR)', 'Status', 'Notes'];
    const csv = [
      headers.join(','),
      ...filtered.map((b) =>
        [
          esc(b.reference),
          esc(b.booking_date),
          esc(b.time_slot),
          esc(b.duration),
          esc(b.customer_name),
          esc(b.customer_phone),
          esc(b.service),
          b.estimated_amount ?? calculateBookingFee(b.service, b.duration),
          esc(b.status),
          esc(b.project_notes || ''),
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sharrix-bookings-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddWalkIn = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createBooking({
        ...walkIn,
        project_notes: walkIn.project_notes || 'Walk-in session',
        estimated_amount: walkIn.estimated_amount ? Number(walkIn.estimated_amount) : null,
      });
      setWalkInOpen(false);
      setWalkIn({
        customer_name: '',
        customer_phone: '',
        service: 'Music Production',
        duration: '2 Hours',
        booking_date: todayStr,
        time_slot: studio.timeSlots[0],
        status: 'Confirmed',
        estimated_amount: '',
        project_notes: '',
      });
      await refresh();
      showToast('Walk-in booking added', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add booking', 'error');
    }
  };

  const todayActiveBookings = bookings.filter(
    (b) => b.booking_date === todayStr && ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );

  const filteredTotal = filtered.reduce(
    (sum, b) =>
      b.status === 'Cancelled'
        ? sum
        : sum + (b.estimated_amount ?? calculateBookingFee(b.service, b.duration)),
    0
  );

  return (
    <AdminLayout
      title="Overview"
      topbarRight={
        <>
          <span className="studio-clock">{clockText}</span>
          <button type="button" className="a-btn a-btn-primary" onClick={() => setWalkInOpen(true)}>
            <IconPlus size={14} />
            <span>Add Booking</span>
          </button>
        </>
      }
    >
      {/* Clean KPIs */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label"><span>Today&apos;s Sessions</span></div>
          <div className="metric-value">{metrics.todayCount}</div>
          <div className="metric-sub">Active bookings for {todayStr}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label"><span>Needs Confirmation</span></div>
          <div className="metric-value">{metrics.pending}</div>
          <div className="metric-sub">Pending review</div>
        </div>
        <div className="metric-card">
          <div className="metric-label"><span>Unread Enquiries</span></div>
          <div className="metric-value">{metrics.unreadEnquiries}</div>
          <div className="metric-sub">Waiting for a reply</div>
        </div>
        <div className="metric-card">
          <div className="metric-label"><span>Estimated Total</span></div>
          <div className="metric-value">₹{metrics.totalValue.toLocaleString('en-IN')}</div>
          <div className="metric-sub">Active &amp; completed bookings</div>
        </div>
      </div>

      {/* Today's Slot Availability */}
      <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">Today&apos;s Slots</h3>
            <p className="admin-card-sub">Open or close studio time slots in one click.</p>
          </div>
        </div>

        <div className="slots-strip">
          {studio.timeSlots.map((slot) => {
            const booked = todayActiveBookings.find((b) => b.time_slot === slot);
            const isClosed = closedToday.includes(slot);

            if (booked) {
              return (
                <div className="slot-tile" key={slot}>
                  <div className="slot-tile-head">
                    <span className="slot-tile-time">{slot}</span>
                    <span className="status-pill confirmed">Booked</span>
                  </div>
                  <div className="slot-tile-artist">{booked.customer_name}</div>
                  <a
                    href={buildDirectMessageUrl(
                      booked.customer_phone,
                      `Hello ${booked.customer_name}, checking in about your ${booked.time_slot} session at Sharrix Studios today (Ref: ${booked.reference}).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="a-btn a-btn-msg"
                    style={{ marginTop: '0.35rem', padding: '0.38rem 0.7rem', fontSize: '0.76rem' }}
                  >
                    <IconMessage size={13} />
                    <span>Message Client</span>
                  </a>
                </div>
              );
            }

            if (isClosed) {
              return (
                <div className="slot-tile" key={slot}>
                  <div className="slot-tile-head">
                    <span className="slot-tile-time">{slot}</span>
                    <span className="status-pill closed">Closed</span>
                  </div>
                  <div className="slot-tile-meta">Hidden from booking</div>
                  <button
                    type="button"
                    className="a-btn a-btn-ghost"
                    style={{ marginTop: '0.35rem', padding: '0.38rem 0.7rem', fontSize: '0.76rem' }}
                    onClick={() => toggleTodaySlot(slot, 'open')}
                  >
                    Open Slot
                  </button>
                </div>
              );
            }

            return (
              <div className="slot-tile" key={slot}>
                <div className="slot-tile-head">
                  <span className="slot-tile-time">{slot}</span>
                  <span className="status-pill open">Open</span>
                </div>
                <div className="slot-tile-meta">Available to book</div>
                <button
                  type="button"
                  className="a-btn a-btn-danger"
                  style={{ marginTop: '0.35rem', padding: '0.38rem 0.7rem', fontSize: '0.76rem' }}
                  onClick={() => toggleTodaySlot(slot, 'close')}
                >
                  Close Slot
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">All Bookings</h3>
            <p className="admin-card-sub">Update status or message any client directly.</p>
          </div>
          <button type="button" className="a-btn a-btn-ghost" onClick={handleExportCSV}>
            <IconDownload size={14} />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="table-controls">
          <div className="search-wrap">
            <IconSearch size={15} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search name, phone, or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-row">
            <div className="tab-group">
              {(['all', 'today', 'upcoming'] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  className={`tab-btn${dateTab === t ? ' active' : ''}`}
                  onClick={() => setDateTab(t)}
                >
                  {t === 'all' ? 'All' : t === 'today' ? 'Today' : 'Upcoming'}
                </button>
              ))}
            </div>

            <select className="admin-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Client</th>
                <th>Date &amp; Time</th>
                <th>Estimate</th>
                <th>Status</th>
                <th>Contact</th>
                <th>Remove</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2.5rem' }}>
                    No bookings match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const fee = b.estimated_amount ?? calculateBookingFee(b.service, b.duration);
                  return (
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
                      <td style={{ fontWeight: 600, fontFamily: 'var(--font-heading)' }}>
                        ₹{fee.toLocaleString('en-IN')}
                      </td>
                      <td>
                        <select
                          className="inline-status"
                          value={b.status}
                          onChange={(e) => handleStatusChange(b.id, e.target.value)}
                          aria-label={`Status for ${b.customer_name}`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td>
                        <a
                          href={buildDirectMessageUrl(
                            b.customer_phone,
                            `Hello ${b.customer_name}, regarding your booking (${b.reference}) on ${b.booking_date} at ${b.time_slot} with Sharrix Studios.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="a-btn a-btn-msg"
                          style={{ padding: '0.38rem 0.78rem', fontSize: '0.76rem' }}
                        >
                          <IconMessage size={13} />
                          <span>Message</span>
                        </a>
                      </td>
                      <td>
                        <button type="button" className="icon-btn danger" onClick={() => handleDelete(b.id)} aria-label={`Delete ${b.reference}`}>
                          <IconTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer-bar">
          <span>Showing <strong>{filtered.length}</strong> booking{filtered.length === 1 ? '' : 's'}</span>
          <span>Estimated Total: <strong>₹{filteredTotal.toLocaleString('en-IN')}</strong></span>
        </div>
      </div>

      {/* Add Walk-In Modal */}
      {walkInOpen && (
        <div className="admin-modal-backdrop" onClick={() => setWalkInOpen(false)}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Add New Booking</h3>
              <button type="button" className="icon-btn" onClick={() => setWalkInOpen(false)} aria-label="Close">
                <IconClose size={16} />
              </button>
            </div>

            <form onSubmit={handleAddWalkIn}>
              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Client Name *</label>
                  <input required className="admin-input" value={walkIn.customer_name} onChange={(e) => setWalkIn((f) => ({ ...f, customer_name: e.target.value }))} />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Phone Number *</label>
                  <input required className="admin-input" value={walkIn.customer_phone} onChange={(e) => setWalkIn((f) => ({ ...f, customer_phone: e.target.value }))} />
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Date</label>
                  <input type="date" required className="admin-input" value={walkIn.booking_date} onChange={(e) => setWalkIn((f) => ({ ...f, booking_date: e.target.value }))} />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Time Slot</label>
                  <select className="admin-select" value={walkIn.time_slot} onChange={(e) => setWalkIn((f) => ({ ...f, time_slot: e.target.value }))}>
                    {studio.timeSlots.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="admin-form-group">
                  <label className="admin-form-label">Duration</label>
                  <select className="admin-select" value={walkIn.duration} onChange={(e) => setWalkIn((f) => ({ ...f, duration: e.target.value }))}>
                    {studio.durations.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Estimate (₹ Optional)</label>
                  <input type="number" className="admin-input" placeholder="Auto-calculated" value={walkIn.estimated_amount} onChange={(e) => setWalkIn((f) => ({ ...f, estimated_amount: e.target.value }))} />
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">Notes</label>
                <input className="admin-input" value={walkIn.project_notes} onChange={(e) => setWalkIn((f) => ({ ...f, project_notes: e.target.value }))} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
                <button type="button" className="a-btn a-btn-ghost" onClick={() => setWalkInOpen(false)}>Cancel</button>
                <button type="submit" className="a-btn a-btn-primary">Save Booking</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
