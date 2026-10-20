/**
 * SHARRIX STUDIOS — ADMIN BOOKINGS MANAGEMENT
 * Search, filters, status transitions, rescheduling, details modal, and CSV export
 */

import { getAllBookings, updateBookingStatus, rescheduleBooking } from '../supabase-client.js';

let allBookingsCache = [];
let currentSelectedBooking = null;

export async function initAdminBookings() {
  await loadBookings();
  attachEventListeners();

  // Check URL query search param
  const urlParams = new URLSearchParams(window.location.search);
  const searchParam = urlParams.get('search');
  if (searchParam) {
    const searchInput = document.getElementById('search-bookings-input');
    if (searchInput) {
      searchInput.value = searchParam;
      filterAndRender();
    }
  }
}

async function loadBookings() {
  try {
    allBookingsCache = await getAllBookings();
    filterAndRender();
  } catch (err) {
    console.error('Failed to load bookings:', err);
    alert('Failed to load bookings. Check Supabase connection or local cache.');
  }
}

function filterAndRender() {
  const searchInput = document.getElementById('search-bookings-input');
  const statusFilter = document.getElementById('filter-status');
  const serviceFilter = document.getElementById('filter-service');

  const query = (searchInput ? searchInput.value : '').toLowerCase().trim();
  const statusVal = statusFilter ? statusFilter.value : 'all';
  const serviceVal = serviceFilter ? serviceFilter.value : 'all';

  let filtered = allBookingsCache.filter((b) => {
    const matchesSearch =
      !query ||
      b.reference.toLowerCase().includes(query) ||
      b.customer_name.toLowerCase().includes(query) ||
      b.customer_phone.includes(query) ||
      (b.customer_email && b.customer_email.toLowerCase().includes(query));

    const matchesStatus = statusVal === 'all' || b.status === statusVal;
    const matchesService = serviceVal === 'all' || b.service === serviceVal;

    return matchesSearch && matchesStatus && matchesService;
  });

  renderTable(filtered);
}

function renderTable(bookings) {
  const tbody = document.getElementById('bookings-tbody');
  const countEl = document.getElementById('bookings-count-label');
  if (countEl) countEl.textContent = `Showing ${bookings.length} reservations`;
  if (!tbody) return;

  if (bookings.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--admin-text-dim); padding: 3rem;">No matching reservations found.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map((b) => `
    <tr>
      <td>
        <span style="font-family: monospace; font-weight: 700; color: var(--studio-orange);">${b.reference}</span>
      </td>
      <td>
        <div style="font-weight: 700; color: #FFFFFF;">${escapeHtml(b.customer_name)}</div>
        <div style="font-size: 0.78rem; color: var(--admin-text-dim);">${escapeHtml(b.customer_phone)}</div>
      </td>
      <td>${escapeHtml(b.service)}</td>
      <td>
        <div>${b.booking_date}</div>
        <div style="font-size: 0.75rem; color: var(--admin-text-dim);">${b.time_slot} (${b.duration})</div>
      </td>
      <td>
        <span class="status-pill ${b.status.toLowerCase().replace(/\s+/g, '')}">${b.status}</span>
      </td>
      <td style="font-size: 0.75rem; color: var(--admin-text-dim);">
        ${formatDate(b.created_at)}
      </td>
      <td>
        <div class="action-btn-row">
          <button class="action-icon-btn" data-action="view" data-id="${b.id}" title="View Details">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button class="action-icon-btn" data-action="status" data-id="${b.id}" title="Change Status">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-icon-btn" data-action="reschedule" data-id="${b.id}" title="Reschedule Date/Slot">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function attachEventListeners() {
  const searchInput = document.getElementById('search-bookings-input');
  const statusFilter = document.getElementById('filter-status');
  const serviceFilter = document.getElementById('filter-service');
  const exportBtn = document.getElementById('btn-export-csv');

  if (searchInput) searchInput.addEventListener('input', filterAndRender);
  if (statusFilter) statusFilter.addEventListener('change', filterAndRender);
  if (serviceFilter) serviceFilter.addEventListener('change', filterAndRender);
  if (exportBtn) exportBtn.addEventListener('click', exportBookingsToCSV);

  // Table action clicks
  const tbody = document.getElementById('bookings-tbody');
  if (tbody) {
    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const booking = allBookingsCache.find((b) => b.id === id);
      if (!booking) return;

      currentSelectedBooking = booking;

      if (action === 'view') {
        openDetailsModal(booking);
      } else if (action === 'status') {
        openStatusModal(booking);
      } else if (action === 'reschedule') {
        openRescheduleModal(booking);
      }
    });
  }

  // Modals close triggers
  document.querySelectorAll('.admin-modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('.modal-close-btn') || e.target.closest('[data-close-modal]')) {
        backdrop.classList.remove('open');
      }
    });
  });
}

function openDetailsModal(b) {
  const modal = document.getElementById('booking-details-modal');
  if (!modal) return;

  modal.querySelector('#detail-ref').textContent = b.reference;
  modal.querySelector('#detail-status').innerHTML = `<span class="status-pill ${b.status.toLowerCase().replace(/\s+/g, '')}">${b.status}</span>`;
  modal.querySelector('#detail-name').textContent = b.customer_name;
  modal.querySelector('#detail-phone').textContent = b.customer_phone;
  modal.querySelector('#detail-email').textContent = b.customer_email || 'Not provided';
  modal.querySelector('#detail-service').textContent = b.service;
  modal.querySelector('#detail-date').textContent = `${b.booking_date} at ${b.time_slot} (${b.duration})`;
  modal.querySelector('#detail-notes').textContent = b.project_notes || 'None';
  modal.querySelector('#detail-internal-notes').textContent = b.internal_notes || 'None';
  modal.querySelector('#detail-created').textContent = formatDate(b.created_at);

  modal.classList.add('open');
}

function openStatusModal(b) {
  const modal = document.getElementById('booking-status-modal');
  if (!modal) return;

  modal.querySelector('#status-booking-ref').textContent = b.reference;
  const select = modal.querySelector('#select-new-status');
  const notes = modal.querySelector('#input-status-notes');

  if (select) select.value = b.status;
  if (notes) notes.value = b.internal_notes || '';

  const saveBtn = modal.querySelector('#btn-save-status');
  saveBtn.onclick = async () => {
    const newStatus = select.value;
    const internalNotes = notes.value.trim();

    saveBtn.disabled = true;
    saveBtn.textContent = 'Updating...';

    try {
      await updateBookingStatus(b.id, newStatus, internalNotes);
      modal.classList.remove('open');
      await loadBookings();
    } catch (err) {
      alert(`Error updating status: ${err.message}`);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Changes';
    }
  };

  modal.classList.add('open');
}

function openRescheduleModal(b) {
  const modal = document.getElementById('booking-reschedule-modal');
  if (!modal) return;

  modal.querySelector('#reschedule-booking-ref').textContent = b.reference;
  const dateInput = modal.querySelector('#input-reschedule-date');
  const slotSelect = modal.querySelector('#select-reschedule-slot');

  if (dateInput) dateInput.value = b.booking_date;
  if (slotSelect) slotSelect.value = b.time_slot;

  const saveBtn = modal.querySelector('#btn-save-reschedule');
  saveBtn.onclick = async () => {
    const newDate = dateInput.value;
    const newSlot = slotSelect.value;

    if (!newDate || !newSlot) {
      alert('Please select both a valid date and time slot.');
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Rescheduling...';

    try {
      await rescheduleBooking(b.id, newDate, newSlot);
      modal.classList.remove('open');
      await loadBookings();
    } catch (err) {
      alert(`Error rescheduling: ${err.message}`);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save New Schedule';
    }
  };

  modal.classList.add('open');
}

// ====================================================================
// EXCEL / CSV EXPORT
// ====================================================================
function exportBookingsToCSV() {
  if (allBookingsCache.length === 0) {
    alert('No bookings available to export.');
    return;
  }

  const headers = [
    'Booking Reference',
    'Customer Name',
    'Phone',
    'Email',
    'Service',
    'Booking Date',
    'Time Slot',
    'Duration',
    'Status',
    'Project Notes',
    'Internal Admin Notes',
    'Created Timestamp'
  ];

  const rows = allBookingsCache.map((b) => [
    `"${b.reference}"`,
    `"${(b.customer_name || '').replace(/"/g, '""')}"`,
    `"${(b.customer_phone || '').replace(/"/g, '""')}"`,
    `"${(b.customer_email || '').replace(/"/g, '""')}"`,
    `"${b.service}"`,
    `"${b.booking_date}"`,
    `"${b.time_slot}"`,
    `"${b.duration}"`,
    `"${b.status}"`,
    `"${(b.project_notes || '').replace(/"/g, '""')}"`,
    `"${(b.internal_notes || '').replace(/"/g, '""')}"`,
    `"${b.created_at}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `sharrix-bookings-${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return isoStr;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
