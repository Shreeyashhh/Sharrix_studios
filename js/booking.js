/**
 * SHARRIX STUDIOS — BOOKING SYSTEM WIZARD
 * Powers both dedicated booking.html and index.html Booking Modal
 */

import { CONFIG } from './config.js';
import { createBooking, getBookedSlotsForDate, getBlockedDates } from './supabase-client.js';

export class BookingWizard {
  constructor(options = {}) {
    this.containerId = options.containerId || 'booking-wizard';
    this.isModal = options.isModal || false;
    this.initialService = options.initialService || CONFIG.STUDIO.defaultService;
    this.onSuccess = options.onSuccess || null;
    this.onClose = options.onClose || null;

    this.currentStep = 1;
    this.formData = {
      service: this.initialService,
      date: new Date().toISOString().split('T')[0],
      timeSlot: '10:00 AM',
      duration: '2 Hours',
      fullName: '',
      phone: '',
      email: '',
      projectNotes: '',
    };

    this.services = [
      { id: 'Music Production', title: 'Music Production', icon: 'sparkles' },
      { id: 'Professional Recording', title: 'Professional Recording', icon: 'mic' },
      { id: 'Mix & Master', title: 'Mix & Master', icon: 'sliders' },
    ];

    this.availableDates = [];
    this.bookedSlots = [];
    this.blockedDates = [];
    this.isSubmitting = false;

    this.init();
  }

  async init() {
    this.generate14Days();
    try {
      this.blockedDates = await getBlockedDates();
    } catch (e) {
      this.blockedDates = [];
    }
    await this.refreshBookedSlots();
    this.render();
    this.attachEvents();
  }

  generate14Days() {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      dates.push({
        dateStr: d.toISOString().split('T')[0],
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      });
    }
    this.availableDates = dates;
    if (dates.length > 0 && !this.formData.date) {
      this.formData.date = dates[0].dateStr;
    }
  }

  async refreshBookedSlots() {
    try {
      this.bookedSlots = await getBookedSlotsForDate(this.formData.date);
    } catch (err) {
      this.bookedSlots = [];
    }
  }

  setService(serviceName) {
    if (serviceName) {
      this.formData.service = serviceName;
      this.render();
    }
  }

  goToStep(step) {
    if (step < 1 || step > 4) return;
    this.currentStep = step;
    this.render();
  }

  async setDate(dateStr) {
    this.formData.date = dateStr;
    await this.refreshBookedSlots();
    this.render();
  }

  setTimeSlot(slot) {
    if (this.bookedSlots.includes(slot)) return;
    this.formData.timeSlot = slot;
    this.render();
  }

  render() {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    let html = `
      <div class="booking-wizard-card">
        <!-- Progress Steps -->
        <div class="wizard-steps-bar">
          ${[1, 2, 3, 4].map(step => {
            const label = step === 1 ? 'Service' : step === 2 ? 'Date' : step === 3 ? 'Time' : 'Details';
            const stateClass = this.currentStep === step ? 'active' : this.currentStep > step ? 'completed' : '';
            return `
              <button type="button" class="wizard-step-btn ${stateClass}" data-step="${step}">
                <div class="wizard-step-circle">${step}</div>
                <span class="step-label">${label}</span>
              </button>
            `;
          }).join('')}
        </div>

        <form id="booking-form" onsubmit="return false;">
    `;

    // Step 1: Select Service
    if (this.currentStep === 1) {
      html += `
        <div class="wizard-step-pane">
          <label class="form-label" style="margin-bottom: 1rem;">1. Select Service</label>
          <div class="service-options-grid">
            ${this.services.map(s => {
              const isSelected = this.formData.service === s.id;
              let iconSvg = '';
              if (s.icon === 'sparkles') {
                iconSvg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`;
              } else if (s.icon === 'mic') {
                iconSvg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`;
              } else {
                iconSvg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" x2="20" y1="21" y2="21"/><line x1="4" x2="20" y1="3" y2="3"/><line x1="12" x2="12" y1="8" y2="16"/><circle cx="12" cy="12" r="3"/></svg>`;
              }
              return `
                <div class="service-option-item ${isSelected ? 'selected' : ''}" data-service="${s.id}">
                  <div class="service-option-icon">${iconSvg}</div>
                  <h4 style="font-family: var(--font-heading); font-size: 1rem; font-weight: 700;">${s.title}</h4>
                </div>
              `;
            }).join('')}
          </div>
          <div style="display: flex; justify-content: flex-end; margin-top: 2rem;">
            <button type="button" class="btn btn-primary" id="btn-next-step">
              Next: Select Date &rarr;
            </button>
          </div>
        </div>
      `;
    }

    // Step 2: Select Date
    else if (this.currentStep === 2) {
      html += `
        <div class="wizard-step-pane">
          <label class="form-label" style="margin-bottom: 1rem;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
            2. Select Date (Next 14 Days)
          </label>
          <div class="date-selector-grid">
            ${this.availableDates.map(d => {
              const isSelected = this.formData.date === d.dateStr;
              const isBlocked = this.blockedDates.some(b => b.blocked_date === d.dateStr);
              return `
                <div class="date-selector-item ${isSelected ? 'selected' : ''} ${isBlocked ? 'disabled' : ''}" data-date="${d.dateStr}" title="${isBlocked ? 'Studio closed/booked' : ''}">
                  <div style="font-size: 0.65rem; font-family: monospace; text-transform: uppercase; opacity: 0.7;">${d.dayName}</div>
                  <div style="font-size: 1.25rem; font-family: var(--font-heading); font-weight: 800; margin: 0.15rem 0;">${d.dayNum}</div>
                  <div style="font-size: 0.65rem; font-family: monospace; text-transform: uppercase; opacity: 0.7;">${d.monthName}</div>
                </div>
              `;
            }).join('')}
          </div>
          <div style="display: flex; justify-content: space-between; margin-top: 2rem;">
            <button type="button" class="btn btn-secondary" id="btn-prev-step">&larr; Back</button>
            <button type="button" class="btn btn-primary" id="btn-next-step">Next: Select Time Slot &rarr;</button>
          </div>
        </div>
      `;
    }

    // Step 3: Time Slot & Duration
    else if (this.currentStep === 3) {
      html += `
        <div class="wizard-step-pane" style="display: flex; flex-direction: column; gap: 1.5rem;">
          <div>
            <label class="form-label" style="margin-bottom: 0.75rem;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              3. Select Start Time Slot
            </label>
            <div class="slots-grid">
              ${CONFIG.STUDIO.timeSlots.map(slot => {
                const isSelected = this.formData.timeSlot === slot;
                const isBooked = this.bookedSlots.includes(slot);
                return `
                  <div class="slot-item ${isSelected ? 'selected' : ''} ${isBooked ? 'booked' : ''}" data-slot="${slot}">
                    ${slot} ${isBooked ? '<span style="font-size: 0.65rem; display: block; opacity: 0.7;">(Reserved)</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Session Duration</label>
            <select class="form-select" id="input-duration">
              ${CONFIG.STUDIO.durations.map(dur => `
                <option value="${dur}" ${this.formData.duration === dur ? 'selected' : ''}>${dur}</option>
              `).join('')}
            </select>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 1rem;">
            <button type="button" class="btn btn-secondary" id="btn-prev-step">&larr; Back</button>
            <button type="button" class="btn btn-primary" id="btn-next-step">Next: Your Details &rarr;</button>
          </div>
        </div>
      `;
    }

    // Step 4: Contact Details & Submit
    else if (this.currentStep === 4) {
      html += `
        <div class="wizard-step-pane" style="display: flex; flex-direction: column; gap: 1.25rem;">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Full Name *</label>
              <input type="text" class="form-input" id="input-fullname" required placeholder="e.g. Rahul Sharma" value="${this.escapeHtml(this.formData.fullName)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Phone / WhatsApp *</label>
              <input type="tel" class="form-input" id="input-phone" required placeholder="e.g. +91 9876543210" value="${this.escapeHtml(this.formData.phone)}" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Email Address (Optional)</label>
              <input type="email" class="form-input" id="input-email" placeholder="e.g. artist@gmail.com" value="${this.escapeHtml(this.formData.email)}" />
            </div>
            <div class="form-group">
              <label class="form-label">Project Notes</label>
              <input type="text" class="form-input" id="input-notes" placeholder="e.g. Vocal recording for Hindi acoustic cover" value="${this.escapeHtml(this.formData.projectNotes)}" />
            </div>
          </div>

          <div class="booking-summary-box">
            <div class="booking-summary-header">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--studio-orange);"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              <span>Booking Summary:</span>
            </div>
            <div style="font-weight: 600; color: var(--studio-dark);">
              ${this.formData.service} • ${this.formData.date} • ${this.formData.timeSlot} (${this.formData.duration})
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-top: 1rem;">
            <button type="button" class="btn btn-secondary" id="btn-prev-step">&larr; Back</button>
            <button type="button" class="btn btn-primary" id="btn-submit-booking" ${this.isSubmitting ? 'disabled' : ''}>
              ${this.isSubmitting ? 'Securing Booking...' : 'Confirm & Secure Booking'}
            </button>
          </div>
        </div>
      `;
    }

    html += `
        </form>
      </div>
    `;

    container.innerHTML = html;
    this.attachEvents();
  }

  attachEvents() {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    // Wizard step indicators
    container.querySelectorAll('.wizard-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const step = parseInt(btn.dataset.step, 10);
        this.goToStep(step);
      });
    });

    // Step 1: Services
    container.querySelectorAll('.service-option-item').forEach(item => {
      item.addEventListener('click', () => {
        this.formData.service = item.dataset.service;
        this.render();
      });
    });

    // Step 2: Dates
    container.querySelectorAll('.date-selector-item').forEach(item => {
      item.addEventListener('click', () => {
        if (!item.classList.contains('disabled')) {
          this.setDate(item.dataset.date);
        }
      });
    });

    // Step 3: Slots
    container.querySelectorAll('.slot-item').forEach(item => {
      item.addEventListener('click', () => {
        this.setTimeSlot(item.dataset.slot);
      });
    });

    const durationSelect = container.querySelector('#input-duration');
    if (durationSelect) {
      durationSelect.addEventListener('change', (e) => {
        this.formData.duration = e.target.value;
      });
    }

    // Step 4: Contact inputs
    const nameInput = container.querySelector('#input-fullname');
    if (nameInput) {
      nameInput.addEventListener('input', (e) => { this.formData.fullName = e.target.value; });
    }
    const phoneInput = container.querySelector('#input-phone');
    if (phoneInput) {
      phoneInput.addEventListener('input', (e) => { this.formData.phone = e.target.value; });
    }
    const emailInput = container.querySelector('#input-email');
    if (emailInput) {
      emailInput.addEventListener('input', (e) => { this.formData.email = e.target.value; });
    }
    const notesInput = container.querySelector('#input-notes');
    if (notesInput) {
      notesInput.addEventListener('input', (e) => { this.formData.projectNotes = e.target.value; });
    }

    // Prev / Next navigation
    const nextBtn = container.querySelector('#btn-next-step');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => this.goToStep(this.currentStep + 1));
    }

    const prevBtn = container.querySelector('#btn-prev-step');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => this.goToStep(this.currentStep - 1));
    }

    // Submit booking
    const submitBtn = container.querySelector('#btn-submit-booking');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => this.handleSubmit());
    }
  }

  async handleSubmit() {
    if (!this.formData.fullName || this.formData.fullName.trim().length < 2) {
      alert('Please enter your full name.');
      return;
    }
    if (!this.formData.phone || this.formData.phone.trim().length < 7) {
      alert('Please enter a valid phone number.');
      return;
    }

    this.isSubmitting = true;
    this.render();

    try {
      const savedBooking = await createBooking({
        service: this.formData.service,
        booking_date: this.formData.date,
        time_slot: this.formData.timeSlot,
        duration: this.formData.duration,
        customer_name: this.formData.fullName,
        customer_phone: this.formData.phone,
        customer_email: this.formData.email,
        project_notes: this.formData.projectNotes,
      });

      this.renderConfirmation(savedBooking);

      if (typeof this.onSuccess === 'function') {
        this.onSuccess(savedBooking);
      }
    } catch (err) {
      alert(`Booking Error: ${err.message || 'Could not complete booking. Please try again.'}`);
      this.isSubmitting = false;
      this.render();
    }
  }

  renderConfirmation(booking) {
    const container = document.getElementById(this.containerId);
    if (!container) return;

    const whatsappMessage = `Hello Sharrix Studios! I just secured a booking on your website:
📌 *Booking Reference*: ${booking.reference}
🎵 *Service*: ${booking.service}
📅 *Date*: ${booking.booking_date}
⏰ *Time*: ${booking.time_slot} (${booking.duration})
👤 *Name*: ${booking.customer_name}
📞 *Phone*: ${booking.customer_phone}
${booking.customer_email ? `✉️ *Email*: ${booking.customer_email}\n` : ''}${booking.project_notes ? `📝 *Notes*: ${booking.project_notes}` : ''}`;

    const whatsappUrl = `https://wa.me/${CONFIG.STUDIO.whatsapp}?text=${encodeURIComponent(whatsappMessage)}`;

    container.innerHTML = `
      <div class="confirmation-card">
        <div class="confirmation-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </div>

        <div>
          <span class="badge badge-orange" style="margin-bottom: 0.5rem;">SESSION RESERVED</span>
          <h2 style="font-size: 2.2rem; font-weight: 800; color: var(--studio-dark);">You're Booked In!</h2>
          <p style="color: var(--studio-muted); font-size: 0.95rem; margin-top: 0.5rem; max-width: 460px;">
            Your session has been logged in our studio calendar. Please save your reference ID below.
          </p>
        </div>

        <div class="booking-ref-badge">${booking.reference}</div>

        <div class="booking-summary-box" style="text-align: left; width: 100%; max-width: 480px;">
          <div><strong>Service:</strong> ${booking.service}</div>
          <div><strong>Date & Time:</strong> ${booking.booking_date} at ${booking.time_slot} (${booking.duration})</div>
          <div><strong>Artist Name:</strong> ${booking.customer_name}</div>
          <div><strong>Status:</strong> <span class="badge badge-orange">Pending Studio Confirmation</span></div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-width: 480px; margin-top: 0.5rem;">
          <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg" style="width: 100%;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span>Notify Studio on WhatsApp</span>
          </a>

          <button type="button" class="btn btn-secondary" id="btn-reset-booking">
            Done / Book Another Session
          </button>
        </div>
      </div>
    `;

    const resetBtn = container.querySelector('#btn-reset-booking');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (this.isModal && typeof this.onClose === 'function') {
          this.onClose();
        }
        this.currentStep = 1;
        this.isSubmitting = false;
        this.formData.fullName = '';
        this.formData.phone = '';
        this.formData.projectNotes = '';
        this.init();
      });
    }
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}
