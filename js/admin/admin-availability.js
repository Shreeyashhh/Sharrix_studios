/**
 * SHARRIX STUDIOS — ADMIN AVAILABILITY & SCHEDULING
 * Block dates, configure working hours, and prevent scheduling collisions
 */

import { getBlockedDates, blockDate, unblockDate } from '../supabase-client.js';

export async function initAdminAvailability() {
  await renderBlockedDates();
  attachAvailabilityEvents();
}

async function renderBlockedDates() {
  const tbody = document.getElementById('blocked-dates-tbody');
  if (!tbody) return;

  try {
    const list = await getBlockedDates();
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--admin-text-dim); padding: 2rem;">No dates currently blocked. All studio slots open.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((item) => `
      <tr>
        <td><strong style="color: #FFFFFF;">${item.blocked_date}</strong></td>
        <td>${escapeHtml(item.reason || 'Studio Maintenance')}</td>
        <td style="font-size: 0.78rem; color: var(--admin-text-dim);">${formatDate(item.created_at)}</td>
        <td>
          <button class="action-icon-btn danger" data-unblock-id="${item.id}" title="Unblock Date">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="4" style="color: var(--admin-danger); text-align: center;">Failed to load blocked dates.</td></tr>`;
  }
}

function attachAvailabilityEvents() {
  const form = document.getElementById('block-date-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dateInput = form.querySelector('[name="blocked_date"]');
      const reasonInput = form.querySelector('[name="reason"]');
      const submitBtn = form.querySelector('button[type="submit"]');

      if (!dateInput.value) {
        alert('Please select a date to block.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Blocking...';

      try {
        await blockDate(dateInput.value, reasonInput.value.trim() || 'Studio Maintenance');
        form.reset();
        await renderBlockedDates();
      } catch (err) {
        alert(err.message || 'Failed to block date');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Block Date';
      }
    });
  }

  const tbody = document.getElementById('blocked-dates-tbody');
  if (tbody) {
    tbody.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-unblock-id]');
      if (!btn) return;

      const id = btn.dataset.unblockId;
      if (confirm('Unblock this date? Customers will be able to book this date again.')) {
        await unblockDate(id);
        await renderBlockedDates();
      }
    });
  }
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch (e) {
    return isoStr;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
