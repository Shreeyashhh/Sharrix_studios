/**
 * SHARRIX STUDIOS — ADMIN SERVICES CONTROLLER
 * Allows updating services, features, and descriptions without editing HTML
 */

import { getSupabase } from '../supabase-client.js';

const DEFAULT_SERVICES = [
  {
    id: 'srv_1',
    number: '01',
    title: 'Music Production',
    intro: 'Turning your ideas into professional, release-ready songs.',
    description: 'From lyrics, melodies, or simple voice notes, we produce full professional tracks with modern sound design, arrangements, beatmaking, and industry-standard quality ready for release across all streaming platforms.',
    features: ['Custom Beat & Arrangement', 'Modern Sound Design & Synths', 'Song Structure & Composition', 'Full Multi-track Stems Export'],
    is_popular: false,
    is_active: true,
  },
  {
    id: 'srv_2',
    number: '02',
    title: 'Professional Recording',
    intro: 'Record vocals in an acoustically treated booth.',
    description: 'Utilizing the world-renowned Neumann TLM 103 Condenser Microphone, receive expert guidance to capture your best emotional and vocal performance for Songs, Covers, Voiceovers, and Instagram Reels.',
    features: ['Neumann TLM 103 Mic Capture', 'Acoustically Isolated Vocal Booth', 'Vocal Coaching & Tuning Support', 'High-Res Audio Export (24-bit/96kHz)'],
    is_popular: true,
    is_active: true,
  },
  {
    id: 'srv_3',
    number: '03',
    title: 'Mix & Master',
    intro: 'Industry Standard Sound Balance & Polish.',
    description: 'Balance, enhance, and polish your raw tracks into powerful, clean, streaming-ready sound across Spotify, Apple Music, YouTube, and club audio systems with precise EQ, compression, and loudness mastering.',
    features: ['Surgical EQ & Dynamic Compression', 'Vocal Cleaning & Pitch Correction', 'Stereo Imaging & Spatial Width', 'Streaming Loudness Optimization (LUFS)'],
    is_popular: false,
    is_active: true,
  }
];

export async function initAdminServices() {
  await renderServicesList();
}

async function renderServicesList() {
  const container = document.getElementById('admin-services-list');
  if (!container) return;

  const services = await fetchServices();

  container.innerHTML = services.map((s) => `
    <div class="admin-card" style="margin-bottom: 1.5rem;">
      <div class="admin-card-header">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <span style="font-family: monospace; font-size: 1.25rem; font-weight: 800; color: var(--studio-orange);">${s.number}</span>
          <h3 class="admin-card-title">${escapeHtml(s.title)}</h3>
          ${s.is_popular ? '<span class="status-pill confirmed">Popular</span>' : ''}
        </div>
        <span class="status-pill ${s.is_active ? 'completed' : 'rejected'}">${s.is_active ? 'Active' : 'Disabled'}</span>
      </div>

      <div style="display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.88rem; color: var(--admin-text-muted);">
        <p><strong style="color: #FFFFFF;">Tagline:</strong> ${escapeHtml(s.intro)}</p>
        <p><strong style="color: #FFFFFF;">Description:</strong> ${escapeHtml(s.description)}</p>
        <div>
          <strong style="color: #FFFFFF;">Features:</strong>
          <ul style="margin-top: 0.35rem; padding-left: 1.25rem;">
            ${(s.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `).join('');
}

async function fetchServices() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('services').select('*').order('display_order');
    if (!error && data && data.length > 0) return data;
  }

  const stored = localStorage.getItem('sharrix_local_services');
  if (stored) {
    try { return JSON.parse(stored); } catch (e) {}
  }
  return DEFAULT_SERVICES;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
