import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from './AdminLayout';
import { useToast } from '../../context/ToastContext';
import { buildDirectMessageUrl, getStudioProfile } from '../../lib/config';
import {
  blockDate,
  BlockedDateRecord,
  BookingRecord,
  bulkToggleDateSlots,
  closeSlot,
  getAllBookings,
  getBlockedDates,
  getClosedSlotsForDate,
  openSlot,
  unblockDate,
} from '../../lib/supabase';
import { IconMessage, IconTrash } from '../../components/Icons';

export function AdminAvailabilityPage() {
  const { showToast } = useToast();
  const studio = useMemo(() => getStudioProfile(), []);
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [dateBookings, setDateBookings] = useState<BookingRecord[]>([]);
  const [closedSlots, setClosedSlots] = useState<string[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDateRecord[]>([]);
  const [newBlockDate, setNewBlockDate] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');

  const loadMatrix = useCallback(async () => {
    const [bookings, closed] = await Promise.all([
      getAllBookings({ dateFrom: selectedDate, dateTo: selectedDate }),
      getClosedSlotsForDate(selectedDate),
    ]);
    setDateBookings(bookings.filter((b) => ['Pending', 'Confirmed', 'In Progress'].includes(b.status)));
    setClosedSlots(closed);
  }, [selectedDate]);

  const loadBlocked = useCallback(async () => {
    setBlockedDates(await getBlockedDates());
  }, []);

  useEffect(() => { loadMatrix(); }, [loadMatrix]);
  useEffect(() => { loadBlocked(); }, [loadBlocked]);

  const handleToggleSlot = async (slot: string, action: 'open' | 'close') => {
    if (action === 'open') await openSlot(selectedDate, slot);
    else await closeSlot(selectedDate, slot, 'Closed by Admin');
    await loadMatrix();
  };

  const handleBulk = async (closeAll: boolean) => {
    if (!window.confirm(closeAll ? `Close all slots for ${selectedDate}?` : `Open all closed slots for ${selectedDate}?`)) return;
    await bulkToggleDateSlots(selectedDate, closeAll, studio.timeSlots, 'Studio Closed');
    await loadMatrix();
    showToast(closeAll ? 'Day closed' : 'Day opened', 'success');
  };

  const handleBlockDate = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBlockDate) return;
    try {
      await blockDate(newBlockDate, newBlockReason.trim() || 'Studio Holiday');
      setNewBlockDate('');
      setNewBlockReason('');
      await loadBlocked();
      showToast('Date blocked', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not block date', 'error');
    }
  };

  const handleUnblock = async (id: string) => {
    if (!window.confirm('Unblock this date?')) return;
    await unblockDate(id);
    await loadBlocked();
  };

  const tomorrow = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  return (
    <AdminLayout title="Slot Schedule">
      <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
        <div className="admin-card-header">
          <div>
            <h3 className="admin-card-title">Manage Day Slots</h3>
            <p className="admin-card-sub">Changes update the public booking calendar immediately.</p>
          </div>
          <div className="filter-row">
            <input
              type="date"
              className="admin-input"
              style={{ width: 'auto' }}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            />
            <button type="button" className="a-btn a-btn-ghost" onClick={() => setSelectedDate(todayStr)}>Today</button>
            <button type="button" className="a-btn a-btn-ghost" onClick={tomorrow}>Tomorrow</button>
            <button type="button" className="a-btn a-btn-ghost" onClick={() => handleBulk(false)}>Open All</button>
            <button type="button" className="a-btn a-btn-danger" onClick={() => handleBulk(true)}>Close All</button>
          </div>
        </div>

        <div className="slots-strip" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {studio.timeSlots.map((slot) => {
            const booking = dateBookings.find((b) => b.time_slot === slot);
            const isClosed = closedSlots.includes(slot);

            if (booking) {
              return (
                <div className="slot-tile" key={slot}>
                  <div className="slot-tile-head">
                    <span className="slot-tile-time">{slot}</span>
                    <span className="status-pill confirmed">Booked</span>
                  </div>
                  <div className="slot-tile-artist">{booking.customer_name}</div>
                  <div className="slot-tile-meta">{booking.reference} &bull; {booking.duration}</div>
                  <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.45rem' }}>
                    <a
                      href={buildDirectMessageUrl(
                        booking.customer_phone,
                        `Hello ${booking.customer_name}, checking in on your ${booking.time_slot} session on ${booking.booking_date}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="a-btn a-btn-msg"
                      style={{ flex: 1, padding: '0.38rem', fontSize: '0.74rem' }}
                    >
                      <IconMessage size={13} />
                      <span>Message</span>
                    </a>
                    <Link
                      to={`/admin/bookings?search=${encodeURIComponent(booking.reference)}`}
                      className="a-btn a-btn-ghost"
                      style={{ flex: 1, padding: '0.38rem', fontSize: '0.74rem' }}
                    >
                      View
                    </Link>
                  </div>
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
                  <div className="slot-tile-meta">Blocked from public booking</div>
                  <button
                    type="button"
                    className="a-btn a-btn-ghost"
                    style={{ marginTop: '0.45rem', padding: '0.4rem', fontSize: '0.76rem' }}
                    onClick={() => handleToggleSlot(slot, 'open')}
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
                <div className="slot-tile-meta">Ready for reservations</div>
                <button
                  type="button"
                  className="a-btn a-btn-danger"
                  style={{ marginTop: '0.45rem', padding: '0.4rem', fontSize: '0.76rem' }}
                  onClick={() => handleToggleSlot(slot, 'close')}
                >
                  Close Slot
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="admin-settings-grid">
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Block Full Day</h3>
          </div>
          <form onSubmit={handleBlockDate}>
            <div className="admin-form-group">
              <label className="admin-form-label">Date</label>
              <input type="date" required className="admin-input" value={newBlockDate} onChange={(e) => setNewBlockDate(e.target.value)} />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Reason</label>
              <input type="text" className="admin-input" placeholder="e.g. Studio holiday" value={newBlockReason} onChange={(e) => setNewBlockReason(e.target.value)} />
            </div>
            <button type="submit" className="a-btn a-btn-primary">Block Date</button>
          </form>
        </div>

        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">Blocked Dates</h3>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr><th>Date</th><th>Reason</th><th>Remove</th></tr>
              </thead>
              <tbody>
                {blockedDates.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ textAlign: 'center', color: 'var(--a-dim)', padding: '2rem' }}>
                      No blocked dates.
                    </td>
                  </tr>
                ) : (
                  blockedDates.map((d) => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 600 }}>{d.blocked_date}</td>
                      <td className="muted-cell">{d.reason}</td>
                      <td>
                        <button type="button" className="icon-btn danger" onClick={() => handleUnblock(d.id)}>
                          <IconTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
