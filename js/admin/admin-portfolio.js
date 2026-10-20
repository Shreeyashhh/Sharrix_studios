/**
 * SHARRIX STUDIOS — ADMIN PORTFOLIO / GALLERY MANAGEMENT
 * Add, edit, publish/unpublish, and remove portfolio images
 */

import { getSupabase } from '../supabase-client.js';

const DEFAULT_GALLERY = [
  { id: 'g_1', title: 'Control Room Atmosphere', category: 'Studio A', image_url: '/assets/hero.png', is_published: true },
  { id: 'g_2', title: 'Mixing Console & Outboard Gear', category: 'Audio Desk', image_url: '/assets/console.png', is_published: true },
  { id: 'g_3', title: 'Acoustic Vocal Booth', category: 'Neumann TLM 103 Suite', image_url: '/assets/booth.png', is_published: true },
  { id: 'g_4', title: 'Sound Design & Production Suite', category: 'Production Room', image_url: '/assets/album1.png', is_published: true },
];

export async function initAdminPortfolio() {
  await renderPortfolioGrid();
  attachPortfolioEvents();
}

async function renderPortfolioGrid() {
  const container = document.getElementById('portfolio-grid-container');
  if (!container) return;

  const items = await fetchGallery();

  container.innerHTML = items.map((item) => `
    <div class="admin-card" style="display: flex; flex-direction: column; justify-content: space-between;">
      <div style="height: 180px; border-radius: 8px; overflow: hidden; margin-bottom: 1rem; border: 1px solid var(--admin-border); background: #000;">
        <img src="${item.image_url}" alt="${item.title}" style="width: 100%; height: 100%; object-fit: cover;" />
      </div>

      <div>
        <span class="status-pill pending" style="margin-bottom: 0.35rem; font-size: 0.65rem;">${escapeHtml(item.category)}</span>
        <h4 style="font-size: 1.05rem; font-weight: 700; color: #FFFFFF; margin: 0.35rem 0;">${escapeHtml(item.title)}</h4>
        <span class="status-pill ${item.is_published ? 'completed' : 'rejected'}" style="margin-top: 0.5rem;">
          ${item.is_published ? 'Published' : 'Hidden'}
        </span>
      </div>

      <div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; border-top: 1px solid var(--admin-border); padding-top: 0.75rem;">
        <button class="action-icon-btn danger" data-delete-portfolio-id="${item.id}" title="Delete Item">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

function attachPortfolioEvents() {
  const form = document.getElementById('add-portfolio-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = form.querySelector('[name="title"]').value.trim();
      const category = form.querySelector('[name="category"]').value.trim();
      const imageUrl = form.querySelector('[name="image_url"]').value.trim();

      if (!title || !imageUrl) {
        alert('Please provide a project title and image URL.');
        return;
      }

      const items = await fetchGallery();
      items.push({
        id: 'g_' + Date.now(),
        title,
        category: category || 'Studio',
        image_url: imageUrl,
        is_published: true,
      });

      localStorage.setItem('sharrix_local_gallery', JSON.stringify(items));
      form.reset();
      const modal = document.getElementById('add-portfolio-modal');
      if (modal) modal.classList.remove('open');
      await renderPortfolioGrid();
    });
  }

  const container = document.getElementById('portfolio-grid-container');
  if (container) {
    container.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-delete-portfolio-id]');
      if (!btn) return;
      const id = btn.dataset.deletePortfolioId;
      if (confirm('Are you sure you want to delete this portfolio project?')) {
        let items = await fetchGallery();
        items = items.filter((i) => i.id !== id);
        localStorage.setItem('sharrix_local_gallery', JSON.stringify(items));
        await renderPortfolioGrid();
      }
    });
  }
}

async function fetchGallery() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('gallery_items').select('*').order('display_order');
    if (!error && data && data.length > 0) return data;
  }

  const stored = localStorage.getItem('sharrix_local_gallery');
  if (stored) {
    try { return JSON.parse(stored); } catch (e) {}
  }
  return DEFAULT_GALLERY;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
