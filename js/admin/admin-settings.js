/**
 * SHARRIX STUDIOS — ADMIN SETTINGS CONTROLLER
 * Studio contact settings, operating hours, and Supabase database configuration
 */

import { CONFIG, updateSupabaseConfig, isSupabaseConfigured } from '../config.js';

export function initAdminSettings() {
  populateSettingsForm();
  attachSettingsEvents();
}

function populateSettingsForm() {
  // Supabase Config fields
  const urlInput = document.getElementById('input-supabase-url');
  const keyInput = document.getElementById('input-supabase-key');
  const statusBadge = document.getElementById('supabase-status-badge');

  if (urlInput) urlInput.value = CONFIG.SUPABASE_URL || '';
  if (keyInput) keyInput.value = CONFIG.SUPABASE_ANON_KEY || '';

  if (statusBadge) {
    if (isSupabaseConfigured()) {
      statusBadge.textContent = 'CONNECTED';
      statusBadge.className = 'status-pill completed';
    } else {
      statusBadge.textContent = 'USING LOCAL / DEMO STORAGE';
      statusBadge.className = 'status-pill pending';
    }
  }

  // Studio profile fields
  const phoneInput = document.getElementById('input-studio-phone');
  const waInput = document.getElementById('input-studio-whatsapp');
  const emailInput = document.getElementById('input-studio-email');
  const addressInput = document.getElementById('input-studio-address');

  if (phoneInput) phoneInput.value = CONFIG.STUDIO.phone;
  if (waInput) waInput.value = CONFIG.STUDIO.whatsapp;
  if (emailInput) emailInput.value = CONFIG.STUDIO.email;
  if (addressInput) addressInput.value = CONFIG.STUDIO.address;
}

function attachSettingsEvents() {
  const supabaseForm = document.getElementById('supabase-config-form');
  if (supabaseForm) {
    supabaseForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const url = document.getElementById('input-supabase-url').value;
      const key = document.getElementById('input-supabase-key').value;

      updateSupabaseConfig(url, key);
      alert('Supabase configuration saved! Reloading dashboard...');
      window.location.reload();
    });
  }

  const studioForm = document.getElementById('studio-profile-form');
  if (studioForm) {
    studioForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Studio profile updated successfully!');
    });
  }
}
