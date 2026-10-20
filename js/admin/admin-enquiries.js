/**
 * SHARRIX STUDIOS — ADMIN ENQUIRIES CONTROLLER
 * View and manage customer inquiries from the contact form
 */

import { getEnquiries, updateEnquiryStatus } from '../supabase-client.js';

export async function initAdminEnquiries() {
  await renderEnquiriesTable();
  attachEnquiryEvents();
}

async function renderEnquiriesTable() {
  const tbody = document.getElementById('enquiries-tbody');
  if (!tbody) return;

  try {
    const list = await getEnquiries();
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--admin-text-dim); padding: 3rem;">No inquiries received yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((enq) => `
      <tr>
        <td>
          <div style="font-weight: 700; color: #FFFFFF;">${escapeHtml(enq.name)}</div>
          <div style="font-size: 0.75rem; color: var(--admin-text-dim);">${formatDate(enq.created_at)}</div>
        </td>
        <td>
          <div><a href="tel:${escapeHtml(enq.phone)}" style="color: var(--studio-orange);">${escapeHtml(enq.phone)}</a></div>
          <div style="font-size: 0.75rem; color: var(--admin-text-dim);">${escapeHtml(enq.email || 'No email')}</div>
        </td>
        <td><span class="status-pill pending">${escapeHtml(enq.service || 'General')}</span></td>
        <td style="max-width: 320px;">
          <p style="font-size: 0.85rem; color: var(--admin-text-muted); line-height: 1.5;">${escapeHtml(enq.message)}</p>
        </td>
        <td><span class="status-pill ${enq.status === 'Unread' ? 'pending' : 'completed'}">${enq.status}</span></td>
        <td>
          <div class="action-btn-row">
            ${enq.status === 'Unread' ? `
              <button class="action-icon-btn" data-mark-read="${enq.id}" title="Mark as Read">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
            ` : ''}
            <a href="https://wa.me/${cleanPhone(enq.phone)}" target="_blank" rel="noopener noreferrer" class="action-icon-btn" title="Chat on WhatsApp">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </a>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" style="color: var(--admin-danger); text-align: center;">Failed to load inquiries.</td></tr>`;
  }
}

function attachEnquiryEvents() {
  const tbody = document.getElementById('enquiries-tbody');
  if (tbody) {
    tbody.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-mark-read]');
      if (!btn) return;
      const id = btn.dataset.markRead;
      await updateEnquiryStatus(id, 'Read');
      await renderEnquiriesTable();
    });
  }
}

function cleanPhone(phone) {
  return (phone || '').replace(/[^0-9]/g, '');
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return isoStr;
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
