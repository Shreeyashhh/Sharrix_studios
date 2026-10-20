/**
 * SHARRIX STUDIOS — AUDIO PLAYER COMPONENT (VANILLA JS)
 * Web Audio API synthesizer fallback, scrubber, visualizer bars, and playlist
 */

export class AudioPlayer {
  constructor(containerId = 'audio-player-container') {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.tracks = [
      {
        id: '1',
        title: 'Cyber Beats (Sharrix Original)',
        artist: 'Sharrix Studios Producer Collective',
        subtitle: 'Production & Mastering',
        durationSec: 225,
        durationStr: '3:45',
        coverImage: '/assets/album1.png',
      },
      {
        id: '2',
        title: 'Midnight Vocal Symphony',
        artist: 'Artist Featuring Neumann TLM 103',
        subtitle: 'Vocal Recording & Mixing',
        durationSec: 252,
        durationStr: '4:12',
        coverImage: '/assets/booth.png',
      },
      {
        id: '3',
        title: 'Pimpri Nights (Indie Anthem)',
        artist: 'Local Independent Collective',
        subtitle: 'Full Song Production',
        durationSec: 198,
        durationStr: '3:18',
        coverImage: '/assets/console.png',
      },
    ];

    this.currentTrackIndex = 0;
    this.isPlaying = false;
    this.currentTime = 0;
    this.isMuted = false;

    this.audioCtx = null;
    this.oscillator = null;
    this.gainNode = null;
    this.timer = null;

    this.render();
    this.attachEvents();
  }

  get currentTrack() {
    return this.tracks[this.currentTrackIndex];
  }

  render() {
    if (!this.container) return;
    const track = this.currentTrack;
    const progressPercent = (this.currentTime / track.durationSec) * 100;

    this.container.innerHTML = `
      <div class="trending-container">
        <!-- Top bar indicator & controls -->
        <div class="trending-header-bar">
          <div style="display: flex; align-items: center; gap: 0.5rem; font-family: var(--font-heading); font-size: 0.8rem; font-weight: 700; color: var(--studio-orange); text-transform: uppercase;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="${this.isPlaying ? 'animate-spin' : ''}"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
            <span>SONG ${this.currentTrackIndex + 1} OF ${this.tracks.length}</span>
          </div>

          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <button class="social-circle-btn" id="audio-prev-btn" aria-label="Previous Track">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <button class="social-circle-btn" id="audio-next-btn" aria-label="Next Track">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>

        <!-- Audio Player Main Card -->
        <div class="audio-player-card">
          <div class="audio-artwork">
            <img src="${track.coverImage}" alt="${track.title}" />
            ${this.isPlaying ? `
              <div class="audio-visualizer-overlay">
                <span class="audio-visualizer-bar"></span>
                <span class="audio-visualizer-bar"></span>
                <span class="audio-visualizer-bar"></span>
                <span class="audio-visualizer-bar"></span>
                <span class="audio-visualizer-bar"></span>
              </div>
            ` : ''}
          </div>

          <div class="audio-details">
            <div>
              <span class="badge badge-orange" style="font-size: 0.65rem; margin-bottom: 0.4rem;">
                SHARRIX FEATURED TRACK
              </span>
              <h3 style="font-size: 1.6rem; font-weight: 800; color: var(--studio-dark); margin: 0.2rem 0;">
                ${track.title}
              </h3>
              <p style="font-size: 0.9rem; color: var(--studio-muted); font-weight: 500;">
                ${track.artist}
              </p>
            </div>

            <!-- Controls and Scrubber -->
            <div class="audio-controls-row">
              <button class="play-pause-btn" id="audio-play-toggle" aria-label="${this.isPlaying ? 'Pause' : 'Play'}">
                ${this.isPlaying ? `
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                ` : `
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="transform: translateX(1px);"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                `}
              </button>

              <div class="scrubber-container">
                <div class="scrubber-bar" id="audio-scrubber">
                  <div class="scrubber-progress" style="width: ${progressPercent}%;"></div>
                </div>
                <div class="scrubber-time">
                  <span>${this.formatTime(this.currentTime)}</span>
                  <span>${track.durationStr}</span>
                </div>
              </div>

              <button class="social-circle-btn" id="audio-mute-toggle" aria-label="Toggle Mute" style="flex-shrink: 0;">
                ${this.isMuted ? `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="1" x2="23" y1="1" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/></svg>
                ` : `
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                `}
              </button>
            </div>
          </div>
        </div>

        <!-- Dot Indicators -->
        <div class="carousel-dots">
          ${this.tracks.map((t, idx) => `
            <div class="carousel-dot ${this.currentTrackIndex === idx ? 'active' : ''}" data-index="${idx}"></div>
          `).join('')}
        </div>
      </div>
    `;
  }

  attachEvents() {
    if (!this.container) return;

    this.container.addEventListener('click', (e) => {
      if (e.target.closest('#audio-play-toggle')) {
        this.togglePlay();
      } else if (e.target.closest('#audio-prev-btn')) {
        this.prevTrack();
      } else if (e.target.closest('#audio-next-btn')) {
        this.nextTrack();
      } else if (e.target.closest('#audio-mute-toggle')) {
        this.toggleMute();
      } else {
        const dot = e.target.closest('.carousel-dot');
        if (dot) {
          const idx = parseInt(dot.dataset.index, 10);
          this.switchTrack(idx);
        } else {
          const scrubber = e.target.closest('#audio-scrubber');
          if (scrubber) {
            const rect = scrubber.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const ratio = Math.max(0, Math.min(1, clickX / rect.width));
            this.currentTime = Math.floor(ratio * this.currentTrack.durationSec);
            this.updateScrubberUI();
          }
        }
      }
    });
  }

  togglePlay() {
    this.isPlaying = !this.isPlaying;
    if (this.isPlaying) {
      this.startAudio();
      this.timer = setInterval(() => {
        this.currentTime++;
        if (this.currentTime >= this.currentTrack.durationSec) {
          this.nextTrack();
        } else {
          this.updateScrubberUI();
        }
      }, 1000);
    } else {
      this.stopAudio();
      if (this.timer) clearInterval(this.timer);
    }
    this.render();
  }

  startAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.audioCtx = new AudioCtx();
      this.oscillator = this.audioCtx.createOscillator();
      this.gainNode = this.audioCtx.createGain();

      this.oscillator.type = 'triangle';
      this.oscillator.frequency.setValueAtTime(432, this.audioCtx.currentTime);
      this.gainNode.gain.setValueAtTime(this.isMuted ? 0 : 0.03, this.audioCtx.currentTime);

      this.oscillator.connect(this.gainNode);
      this.gainNode.connect(this.audioCtx.destination);
      this.oscillator.start();
    } catch (e) {
      // Audio playback fallback
    }
  }

  stopAudio() {
    if (this.oscillator) {
      try { this.oscillator.stop(); } catch (e) {}
      this.oscillator = null;
    }
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch (e) {}
      this.audioCtx = null;
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setValueAtTime(this.isMuted ? 0 : 0.03, this.audioCtx.currentTime);
    }
    this.render();
  }

  nextTrack() {
    this.switchTrack((this.currentTrackIndex + 1) % this.tracks.length);
  }

  prevTrack() {
    this.switchTrack((this.currentTrackIndex - 1 + this.tracks.length) % this.tracks.length);
  }

  switchTrack(index) {
    this.stopAudio();
    if (this.timer) clearInterval(this.timer);
    this.currentTrackIndex = index;
    this.currentTime = 0;
    this.isPlaying = false;
    this.render();
  }

  updateScrubberUI() {
    const progressEl = this.container.querySelector('.scrubber-progress');
    const timeEl = this.container.querySelector('.scrubber-time span:first-child');
    if (progressEl) {
      const percent = (this.currentTime / this.currentTrack.durationSec) * 100;
      progressEl.style.width = `${percent}%`;
    }
    if (timeEl) {
      timeEl.textContent = this.formatTime(this.currentTime);
    }
  }

  formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }
}
