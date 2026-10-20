/**
 * SHARRIX STUDIOS — VERIFIED REVIEWS SLIDER
 * Auto-advances every 2 seconds with touch/swipe support
 */

export class ReviewsSlider {
  constructor(containerId = 'reviews-slider-container') {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.reviews = [
      {
        id: '1',
        name: 'Aditya Deshmukh',
        initials: 'AD',
        timeAgo: '2 weeks ago',
        rating: 5,
        text: 'Recorded my acoustic single at Sharrix Studios using their Neumann TLM 103 microphone. The vocal clarity and studio acoustics are phenomenal! The engineer guided me through every take.',
      },
      {
        id: '2',
        name: 'Sneha Patil',
        initials: 'SP',
        timeAgo: '1 month ago',
        rating: 5,
        text: 'Sharrix turned my basic voice note humming into a full commercial track ready for Spotify! Amazing beat production, modern arrangement, and super quick turnaround. Highly recommended in Pune/PCMC.',
      },
      {
        id: '3',
        name: 'Vikram Kulkarni',
        initials: 'VK',
        timeAgo: '3 weeks ago',
        rating: 5,
        text: 'Best mixing and mastering quality in Pimpri-Chinchwad! My song sounds so loud and balanced across all car speakers and headphones. Same Game, Different Level indeed!',
      },
      {
        id: '4',
        name: 'Rohan Mehta',
        initials: 'RM',
        timeAgo: '2 months ago',
        rating: 5,
        text: 'Great vibe, clean studio atmosphere, professional gear, and patient sound engineers. Recorded Instagram reel covers here and the audio quality blew my followers away.',
      },
      {
        id: '5',
        name: 'Pooja Sharma',
        initials: 'PS',
        timeAgo: '1 week ago',
        rating: 5,
        text: 'Siddhant and the Sharrix team are absolute masters of their craft. Vocal tuning was completely natural, and the mix sounds pristine on Apple Music lossless!',
      },
      {
        id: '6',
        name: 'Tanmay Joshi',
        initials: 'TJ',
        timeAgo: '3 months ago',
        rating: 5,
        text: 'I recorded an indie hip-hop EP here. The acoustic treatment in the booth creates zero bleed, and the bass response from the monitoring setup is pinpoint accurate.',
      },
      {
        id: '7',
        name: 'Ananya Roy',
        initials: 'AR',
        timeAgo: '1 month ago',
        rating: 5,
        text: 'Top-notch audio engineering! They transformed my rough demo into a radio-ready track with punchy 808s and crisp high-end clarity. Will definitely book again.',
      },
      {
        id: '8',
        name: 'Karan Malhotra',
        initials: 'KM',
        timeAgo: '4 weeks ago',
        rating: 5,
        text: 'Super professional environment! Booking was effortless and the final master LUFS loudness passed streaming compliance without any distortion.',
      },
    ];

    this.currentIndex = 0;
    this.timer = null;
    this.startX = 0;

    this.render();
    this.startAutoSlide();
    this.attachEvents();
  }

  get currentReview() {
    return this.reviews[this.currentIndex];
  }

  render() {
    if (!this.container) return;
    const r = this.currentReview;

    this.container.innerHTML = `
      <div class="review-card-container">
        <div class="review-card" id="active-review-card">
          <div class="review-card-header">
            <div class="review-author">
              <div class="author-avatar">${r.initials}</div>
              <div>
                <h4 style="font-size: 1.15rem; font-weight: 700; color: var(--studio-dark);">${r.name}</h4>
                <span style="font-size: 0.75rem; color: var(--studio-muted);">${r.timeAgo}</span>
              </div>
            </div>

            <div class="star-rating">
              ${[...Array(r.rating)].map(() => `
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              `).join('')}
            </div>
          </div>

          <div class="review-quote-box">
            <p class="review-text">"${r.text}"</p>
          </div>

          <!-- Bottom controls & dots -->
          <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--studio-border); padding-top: 1.5rem; margin-top: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap;">
              ${this.reviews.map((_, idx) => `
                <div class="carousel-dot ${this.currentIndex === idx ? 'active' : ''}" data-review-idx="${idx}" style="cursor: pointer;"></div>
              `).join('')}
            </div>

            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <button class="social-circle-btn" id="review-prev-btn" aria-label="Previous Review">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <button class="social-circle-btn" id="review-next-btn" aria-label="Next Review">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  attachEvents() {
    if (!this.container) return;

    this.container.addEventListener('click', (e) => {
      if (e.target.closest('#review-prev-btn')) {
        this.prevReview();
        this.restartTimer();
      } else if (e.target.closest('#review-next-btn')) {
        this.nextReview();
        this.restartTimer();
      } else {
        const dot = e.target.closest('[data-review-idx]');
        if (dot) {
          this.currentIndex = parseInt(dot.dataset.reviewIdx, 10);
          this.render();
          this.restartTimer();
        }
      }
    });

    // Touch swipe support
    this.container.addEventListener('touchstart', (e) => {
      this.startX = e.touches[0].clientX;
    }, { passive: true });

    this.container.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].clientX;
      const diff = endX - this.startX;
      if (diff > 45) {
        this.prevReview();
        this.restartTimer();
      } else if (diff < -45) {
        this.nextReview();
        this.restartTimer();
      }
    }, { passive: true });
  }

  startAutoSlide() {
    this.timer = setInterval(() => {
      this.nextReview();
    }, 2000); // Auto-slides inline every 2 seconds
  }

  restartTimer() {
    if (this.timer) clearInterval(this.timer);
    this.startAutoSlide();
  }

  nextReview() {
    this.currentIndex = (this.currentIndex + 1) % this.reviews.length;
    this.render();
  }

  prevReview() {
    this.currentIndex = (this.currentIndex - 1 + this.reviews.length) % this.reviews.length;
    this.render();
  }
}
