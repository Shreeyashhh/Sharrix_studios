/**
 * SHARRIX STUDIOS — GALLERY LIGHTBOX (VANILLA JS)
 * Fullscreen image preview modal with keyboard and gesture support
 */

export class GalleryLightbox {
  constructor() {
    this.modal = null;
    this.imgEl = null;
    this.captionEl = null;
    this.init();
  }

  init() {
    // Create lightbox DOM elements if not already existing
    let modal = document.getElementById('lightbox-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'lightbox-modal';
      modal.className = 'lightbox-modal';
      modal.innerHTML = `
        <button class="lightbox-close-btn" id="lightbox-close-btn" aria-label="Close Lightbox">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
        <div class="lightbox-content" id="lightbox-content">
          <img id="lightbox-img" src="" alt="Studio Gallery Image" />
          <p class="lightbox-caption" id="lightbox-caption"></p>
        </div>
      `;
      document.body.appendChild(modal);
    }

    this.modal = modal;
    this.imgEl = modal.querySelector('#lightbox-img');
    this.captionEl = modal.querySelector('#lightbox-caption');

    this.attachEvents();
  }

  attachEvents() {
    // Open on gallery item click
    document.addEventListener('click', (e) => {
      const item = e.target.closest('.gallery-item') || e.target.closest('[data-lightbox-src]');
      if (item) {
        const src = item.dataset.lightboxSrc || (item.querySelector('img') ? item.querySelector('img').src : '');
        const caption = item.dataset.lightboxCaption || (item.querySelector('h3') ? item.querySelector('h3').textContent : '');
        if (src) {
          this.open(src, caption);
        }
      }
    });

    // Close handlers
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal || e.target.closest('#lightbox-close-btn')) {
        this.close();
      }
    });

    // ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.classList.contains('open')) {
        this.close();
      }
    });
  }

  open(src, caption = '') {
    this.imgEl.src = src;
    this.captionEl.textContent = caption;
    this.modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}
