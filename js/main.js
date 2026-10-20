/**
 * SHARRIX STUDIOS — MAIN JAVASCRIPT MODULE
 * Navbar scroll, mobile menu, hero logo zoom, booking modal, and toast alerts
 */

import { AudioPlayer } from './audio-player.js';
import { ReviewsSlider } from './reviews-slider.js';
import { GalleryLightbox } from './gallery-lightbox.js';
import { BookingWizard } from './booking.js';
import { createEnquiry } from './supabase-client.js';

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initMobileMenu();
  initHeroLogoScrollZoom();
  initBookingModal();
  initLightbox();
  initAudioPlayer();
  initReviewsSlider();
  initContactForm();
});

// ====================================================================
// NAVBAR SCROLL & ACTIVE LINKS
// ====================================================================
function initNavbar() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  const handleScroll = () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
}

// ====================================================================
// MOBILE DRAWER MENU
// ====================================================================
function initMobileMenu() {
  const openBtn = document.getElementById('mobile-menu-open');
  const closeBtn = document.getElementById('mobile-menu-close');
  const drawer = document.getElementById('mobile-drawer');

  if (openBtn && drawer) {
    openBtn.addEventListener('click', () => {
      drawer.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
  }

  if (closeBtn && drawer) {
    closeBtn.addEventListener('click', () => {
      drawer.classList.remove('open');
      document.body.style.overflow = '';
    });
  }

  // Close on mobile link click
  if (drawer) {
    drawer.querySelectorAll('a, button').forEach(link => {
      link.addEventListener('click', () => {
        drawer.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }
}

// ====================================================================
// HERO LOGO ULTRA-ZOOM SCROLL EFFECT (Pure CSS / RequestAnimationFrame)
// Matches the original Framer Motion ultra-zoom scale
// ====================================================================
function initHeroLogoScrollZoom() {
  const heroLogo = document.getElementById('hero-logo-centerpiece');
  const smallLogo = document.getElementById('hero-small-indicator');
  if (!heroLogo) return;

  let ticking = false;

  const onScroll = () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        const scrollY = window.scrollY;

        // Centerpiece logo2: scale from 1 up to 2.8, then fade out
        if (scrollY <= 600) {
          const progress = scrollY / 600; // 0 to 1
          const scale = 1 + progress * 2.2;
          const translateY = -progress * 60;
          const opacity = Math.max(0.15, 1 - progress * 0.9);
          heroLogo.style.transform = `translateY(${translateY}px) scale(${scale})`;
          heroLogo.style.opacity = opacity;
        }

        // Small indicator logo1
        if (smallLogo && scrollY <= 450) {
          const progress = scrollY / 450;
          const smallScale = 1 + progress * 4.5;
          const translateY = -progress * 120;
          smallLogo.style.transform = `translateY(${translateY}px) scale(${smallScale})`;
        }

        ticking = false;
      });
      ticking = true;
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
}

// ====================================================================
// POPUP BOOKING MODAL
// ====================================================================
let globalModalWizard = null;

function initBookingModal() {
  let modalBackdrop = document.getElementById('booking-modal');
  if (!modalBackdrop) {
    modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'booking-modal';
    modalBackdrop.className = 'modal-backdrop';
    modalBackdrop.innerHTML = `
      <div class="modal-card">
        <button class="modal-close-btn" id="modal-close-btn" aria-label="Close Booking Modal">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>

        <div style="text-align: center; margin-bottom: 2rem; padding-right: 1.5rem;">
          <span class="badge badge-orange" style="margin-bottom: 0.5rem;">INSTANT RESERVATION</span>
          <h2 style="font-size: 2rem; font-weight: 800; color: var(--studio-dark);">
            Book Your <span class="text-orange-gradient">Studio Session</span>
          </h2>
          <p style="font-size: 0.88rem; color: var(--studio-muted); max-width: 440px; margin: 0.5rem auto 0 auto;">
            Choose your service, select a date & slot. We'll secure your session and prepare your booking reference.
          </p>
        </div>

        <div id="modal-wizard-container"></div>
      </div>
    `;
    document.body.appendChild(modalBackdrop);
  }

  // Trigger buttons
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-booking]');
    if (trigger) {
      e.preventDefault();
      const service = trigger.dataset.service || 'Music Production';
      openBookingModal(service);
    }
  });

  // Close handlers
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop || e.target.closest('#modal-close-btn')) {
      closeBookingModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) {
      closeBookingModal();
    }
  });
}

export function openBookingModal(initialService = 'Music Production') {
  const modal = document.getElementById('booking-modal');
  if (!modal) return;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Instantiate or update wizard
  if (!globalModalWizard) {
    globalModalWizard = new BookingWizard({
      containerId: 'modal-wizard-container',
      isModal: true,
      initialService,
      onClose: closeBookingModal,
    });
  } else {
    globalModalWizard.setService(initialService);
  }
}

export function closeBookingModal() {
  const modal = document.getElementById('booking-modal');
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// ====================================================================
// GALLERY LIGHTBOX
// ====================================================================
function initLightbox() {
  if (document.querySelector('.gallery-item') || document.querySelector('[data-lightbox-src]')) {
    new GalleryLightbox();
  }
}

// ====================================================================
// AUDIO PLAYER
// ====================================================================
function initAudioPlayer() {
  const el = document.getElementById('audio-player-container');
  if (el) {
    new AudioPlayer('audio-player-container');
  }
}

// ====================================================================
// REVIEWS SLIDER
// ====================================================================
function initReviewsSlider() {
  const el = document.getElementById('reviews-slider-container');
  if (el) {
    new ReviewsSlider('reviews-slider-container');
  }
}

// ====================================================================
// CONTACT FORM SUBMISSION
// ====================================================================
function initContactForm() {
  const form = document.getElementById('studio-contact-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.querySelector('[name="name"]').value.trim();
    const phone = form.querySelector('[name="phone"]').value.trim();
    const email = form.querySelector('[name="email"]') ? form.querySelector('[name="email"]').value.trim() : '';
    const service = form.querySelector('[name="service"]') ? form.querySelector('[name="service"]').value : 'General Inquiry';
    const message = form.querySelector('[name="message"]') ? form.querySelector('[name="message"]').value.trim() : '';

    if (!name || !phone) {
      alert('Please provide your name and phone number.');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    try {
      await createEnquiry({ name, phone, email, service, message });
      showToast('Your message was submitted successfully!', 'success');

      // WhatsApp direct message trigger as in original
      const waMsg = `Hello Sharrix Studios! Studio Inquiry:
👤 Name: ${name}
📞 Phone: ${phone}
${email ? `✉️ Email: ${email}\n` : ''}📌 Service Interest: ${service}
${message ? `📝 Project Details: ${message}` : ''}`;

      const waUrl = `https://wa.me/917507726146?text=${encodeURIComponent(waMsg)}`;
      window.open(waUrl, '_blank');
      form.reset();
    } catch (err) {
      showToast('Failed to send inquiry. Please try WhatsApp directly.', 'error');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          <span>Send Direct Message</span>
        `;
      }
    }
  });
}

// ====================================================================
// TOAST NOTIFICATIONS
// ====================================================================
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}
