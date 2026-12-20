import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildDirectMessageUrl, getStudioProfile } from '../lib/config';
import {
  BlockedDateRecord,
  BookingRecord,
  createBooking,
  createEnquiry,
  EnquiryRecord,
  getBlockedDates,
  getBookedSlotsForDate,
  getClosedSlotsForDate,
} from '../lib/supabase';
import { IconCheck, IconMessage, IconMic, IconSparkles } from './Icons';

interface BookingWizardProps {
  initialService?: string;
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: (booking: BookingRecord) => void;
}

type ServiceMode = 'Music Production' | 'Enquiry';

const SESSION_GROUPS = [
  { name: 'Morning', slots: ['10:00 AM', '12:00 PM'] },
  { name: 'Afternoon', slots: ['02:00 PM', '04:00 PM'] },
  { name: 'Evening', slots: ['06:00 PM', '08:00 PM'] },
];

const ENQUIRY_TOPICS = [
  'Vocal Recording',
  'Mixing & Mastering',
  'Academics & Courses',
  'Music Distribution',
  'Custom Project',
];

function normalizeService(raw?: string): ServiceMode {
  if (raw && raw.toLowerCase().includes('enquir')) return 'Enquiry';
  return 'Music Production';
}

export function BookingWizard({
  initialService = 'Music Production',
  isModal = false,
  onClose,
  onSuccess,
}: BookingWizardProps) {
  const studio = useMemo(() => getStudioProfile(), []);

  const availableDates = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      return {
        dateStr: d.toISOString().split('T')[0],
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: d.getDate(),
        monthName: d.toLocaleDateString('en-US', { month: 'short' }),
      };
    });
  }, []);

  const [step, setStep] = useState(1);
  const [service, setService] = useState<ServiceMode>(normalizeService(initialService));
  const [date, setDate] = useState(availableDates[0]?.dateStr || '');
  const [timeSlot, setTimeSlot] = useState('10:00 AM');
  const [duration, setDuration] = useState('2 Hours');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryTopic, setEnquiryTopic] = useState(ENQUIRY_TOPICS[0]);
  const [notes, setNotes] = useState('');

  const [blockedDates, setBlockedDates] = useState<BlockedDateRecord[]>([]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [closedSlots, setClosedSlots] = useState<string[]>([]);
  const [slotNotice, setSlotNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [confirmedEnquiry, setConfirmedEnquiry] = useState<EnquiryRecord | null>(null);

  useEffect(() => {
    setService(normalizeService(initialService));
  }, [initialService]);

  useEffect(() => {
    getBlockedDates()
      .then(setBlockedDates)
      .catch(() => setBlockedDates([]));
  }, []);

  const refreshSlots = useCallback(
    async (targetDate: string) => {
      try {
        const [booked, closed] = await Promise.all([
          getBookedSlotsForDate(targetDate),
          getClosedSlotsForDate(targetDate),
        ]);
        setBookedSlots(booked);
        setClosedSlots(closed);
        setTimeSlot((current) => {
          if (booked.includes(current) || closed.includes(current)) {
            return studio.timeSlots.find((s) => !booked.includes(s) && !closed.includes(s)) || '';
          }
          return current;
        });
      } catch {
        setBookedSlots([]);
        setClosedSlots([]);
      }
    },
    [studio.timeSlots]
  );

  useEffect(() => {
    if (service === 'Music Production' && date) {
      refreshSlots(date);
    }
  }, [service, date, refreshSlots]);

  const handleSelectSlot = (slot: string) => {
    if (bookedSlots.includes(slot)) {
      setSlotNotice(`${slot} is already reserved. Please choose another slot.`);
      return;
    }
    if (closedSlots.includes(slot)) {
      setSlotNotice(`${slot} is currently unavailable.`);
      return;
    }
    setSlotNotice('');
    setTimeSlot(slot);
  };

  const handleBookSubmit = async () => {
    setErrorMsg('');
    if (!timeSlot) {
      setErrorMsg('Please select an available time slot.');
      setStep(3);
      return;
    }
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid contact number.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createBooking({
        service: 'Music Production',
        booking_date: date,
        time_slot: timeSlot,
        duration,
        customer_name: fullName,
        customer_phone: phone,
        customer_email: email,
        project_notes: notes,
      });
      setConfirmedBooking(saved);
      onSuccess?.(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnquirySubmit = async () => {
    setErrorMsg('');
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid contact number.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createEnquiry({
        name: fullName,
        phone,
        email,
        service: enquiryTopic,
        message: notes.trim() || `Enquiry regarding ${enquiryTopic}`,
      });
      setConfirmedEnquiry(saved);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    if (isModal && onClose) onClose();
    setConfirmedBooking(null);
    setConfirmedEnquiry(null);
    setStep(1);
    setFullName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setErrorMsg('');
    setSlotNotice('');
  };

  // Confirmation — Music Production Booking
  if (confirmedBooking) {
    const msg = `Hello Sharrix Studios, I have reserved a session.\nReference: ${confirmedBooking.reference}\nService: ${confirmedBooking.service}\nDate: ${confirmedBooking.booking_date}\nTime: ${confirmedBooking.time_slot} (${confirmedBooking.duration})\nName: ${confirmedBooking.customer_name}\nPhone: ${confirmedBooking.customer_phone}${confirmedBooking.project_notes ? `\nNotes: ${confirmedBooking.project_notes}` : ''}`;

    return (
      <div className="confirmation-card">
        <div className="confirmation-icon"><IconCheck size={28} /></div>
        <div>
          <span className="eyebrow center" style={{ marginBottom: '0.5rem' }}>Session Reserved</span>
          <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>Your slot is held</h2>
          <p style={{ maxWidth: '440px', marginTop: '0.45rem' }}>
            Please save your reference number below. Our team will confirm shortly.
          </p>
        </div>
        <div className="booking-ref-badge">{confirmedBooking.reference}</div>
        <div className="booking-summary-box" style={{ textAlign: 'left', width: '100%', maxWidth: '460px' }}>
          <div><strong>Service:</strong> {confirmedBooking.service}</div>
          <div><strong>Schedule:</strong> {confirmedBooking.booking_date} at {confirmedBooking.time_slot} ({confirmedBooking.duration})</div>
          <div><strong>Name:</strong> {confirmedBooking.customer_name}</div>
          <div><strong>Status:</strong> Pending Confirmation</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', width: '100%', maxWidth: '460px' }}>
          <a
            href={buildDirectMessageUrl(studio.directContact, msg)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
          >
            <IconMessage size={17} />
            <span>Message Studio Directly</span>
          </a>
          <button type="button" className="btn btn-secondary" onClick={resetWizard}>
            Done
          </button>
        </div>
      </div>
    );
  }

  // Confirmation — Enquiry
  if (confirmedEnquiry) {
    const msg = `Hello Sharrix Studios, I submitted an enquiry.\nName: ${confirmedEnquiry.name}\nPhone: ${confirmedEnquiry.phone}\nTopic: ${confirmedEnquiry.service}\nMessage: ${confirmedEnquiry.message}`;

    return (
      <div className="confirmation-card">
        <div className="confirmation-icon"><IconCheck size={28} /></div>
        <div>
          <span className="eyebrow center" style={{ marginBottom: '0.5rem' }}>Enquiry Received</span>
          <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>We&apos;ll be in touch</h2>
          <p style={{ maxWidth: '440px', marginTop: '0.45rem' }}>
            Your enquiry has been logged with our studio team. You can also send a quick direct
            message below.
          </p>
        </div>
        <div className="booking-summary-box" style={{ textAlign: 'left', width: '100%', maxWidth: '460px' }}>
          <div><strong>Topic:</strong> {confirmedEnquiry.service}</div>
          <div><strong>Name:</strong> {confirmedEnquiry.name}</div>
          <div><strong>Phone:</strong> {confirmedEnquiry.phone}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', width: '100%', maxWidth: '460px' }}>
          <a
            href={buildDirectMessageUrl(studio.directContact, msg)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
          >
            <IconMessage size={17} />
            <span>Message Studio Directly</span>
          </a>
          <button type="button" className="btn btn-secondary" onClick={resetWizard}>
            Done
          </button>
        </div>
      </div>
    );
  }

  const steps =
    service === 'Music Production'
      ? ['Service', 'Date', 'Time', 'Details']
      : ['Service', 'Details'];

  return (
    <div className="booking-wizard-card">
      <div className="wizard-steps-bar">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const cls = step === num ? 'active' : step > num ? 'completed' : '';
          return (
            <button
              type="button"
              key={label}
              className={`wizard-step-btn ${cls}`}
              onClick={() => setStep(num)}
            >
              <span className="wizard-step-circle">{num}</span>
              <span className="step-label">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Just two clean choices — Music Production & Enquiry */}
      {step === 1 && (
        <div>
          <p className="form-label" style={{ marginBottom: '1rem' }}>
            How can we help you?
          </p>
          <div className="service-two-grid">
            <button
              type="button"
              className={`service-choice-btn${service === 'Music Production' ? ' selected' : ''}`}
              onClick={() => setService('Music Production')}
            >
              <div className="service-choice-icon"><IconSparkles size={20} /></div>
              <h4>Music Production</h4>
              <p>Reserve a dedicated studio date and time slot for production or recording.</p>
            </button>

            <button
              type="button"
              className={`service-choice-btn${service === 'Enquiry' ? ' selected' : ''}`}
              onClick={() => setService('Enquiry')}
            >
              <div className="service-choice-icon"><IconMic size={20} /></div>
              <h4>Enquiry</h4>
              <p>Ask about recording, mixing, academics, distribution, or custom rates.</p>
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
              {service === 'Music Production' ? 'Continue to Date' : 'Continue to Details'} &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Enquiry Flow — Step 2 */}
      {service === 'Enquiry' && step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {errorMsg && <div className="slot-notice" role="alert">{errorMsg}</div>}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="enq-name">Full Name *</label>
              <input
                id="enq-name"
                type="text"
                className="form-input"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="enq-phone">Phone Number *</label>
              <input
                id="enq-phone"
                type="tel"
                className="form-input"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="enq-email">Email (Optional)</label>
              <input
                id="enq-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="enq-topic">Topic</label>
              <select
                id="enq-topic"
                className="form-select"
                value={enquiryTopic}
                onChange={(e) => setEnquiryTopic(e.target.value)}
              >
                {ENQUIRY_TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="enq-notes">Message / Project Details</label>
            <textarea
              id="enq-notes"
              className="form-textarea"
              rows={4}
              placeholder="Share your idea, preferred timing, or questions..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleEnquirySubmit}>
              {submitting ? 'Sending...' : 'Submit Enquiry'}
            </button>
          </div>
        </div>
      )}

      {/* Music Production Flow — Step 2: Date */}
      {service === 'Music Production' && step === 2 && (
        <div>
          <p className="form-label" style={{ marginBottom: '1rem' }}>
            Select a preferred date (next 14 days)
          </p>
          <div className="date-selector-grid">
            {availableDates.map((d) => {
              const isBlocked = blockedDates.some((b) => b.blocked_date === d.dateStr);
              const isSelected = date === d.dateStr;
              return (
                <button
                  type="button"
                  key={d.dateStr}
                  disabled={isBlocked}
                  className={`date-selector-item${isSelected ? ' selected' : ''}`}
                  onClick={() => {
                    setSlotNotice('');
                    setDate(d.dateStr);
                  }}
                >
                  <div style={{ fontSize: '0.7rem', opacity: 0.72, textTransform: 'uppercase' }}>
                    {d.dayName}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontFamily: 'var(--font-heading)', fontWeight: 600, margin: '0.15rem 0' }}>
                    {d.dayNum}
                  </div>
                  <div style={{ fontSize: '0.7rem', opacity: 0.72, textTransform: 'uppercase' }}>
                    {d.monthName}
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
              Continue to Time &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Music Production Flow — Step 3: Time Slot */}
      {service === 'Music Production' && step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p className="form-label">Available slots for {date}</p>
            <div className="slot-legend">
              <span>Available</span>
              <span style={{ color: 'var(--status-err)' }}>Reserved</span>
              <span style={{ color: 'var(--ink-subtle)' }}>Closed</span>
            </div>
          </div>

          {slotNotice && <div className="slot-notice">{slotNotice}</div>}

          <div className="slot-groups-wrap">
            {SESSION_GROUPS.map((group) => (
              <div key={group.name}>
                <div className="slot-group-title">{group.name}</div>
                <div className="slot-grid-row">
                  {group.slots.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    const isClosed = closedSlots.includes(slot);
                    const isSelected = timeSlot === slot;
                    const state = isBooked
                      ? 'booked'
                      : isClosed
                      ? 'closed'
                      : isSelected
                      ? 'selected'
                      : '';
                    const tag = isBooked
                      ? 'Reserved'
                      : isClosed
                      ? 'Closed'
                      : isSelected
                      ? 'Selected'
                      : 'Available';
                    return (
                      <button
                        type="button"
                        key={slot}
                        disabled={isBooked || isClosed}
                        className={`slot-btn ${state}`}
                        onClick={() => handleSelectSlot(slot)}
                      >
                        <span>{slot}</span>
                        <span className="slot-state-tag">{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="wizard-duration">Session Duration</label>
            <select
              id="wizard-duration"
              className="form-select"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            >
              {studio.durations.map((dur) => (
                <option key={dur} value={dur}>{dur}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" disabled={!timeSlot} onClick={() => setStep(4)}>
              Continue to Details &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Music Production Flow — Step 4: Contact Details */}
      {service === 'Music Production' && step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {errorMsg && <div className="slot-notice" role="alert">{errorMsg}</div>}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="wizard-name">Full Name *</label>
              <input
                id="wizard-name"
                type="text"
                className="form-input"
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="wizard-phone">Phone Number *</label>
              <input
                id="wizard-phone"
                type="tel"
                className="form-input"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="wizard-email">Email (Optional)</label>
              <input
                id="wizard-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="wizard-notes">Project Notes</label>
              <input
                id="wizard-notes"
                type="text"
                className="form-input"
                placeholder="Genre, reference track, or goals"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="booking-summary-box">
            <strong>Booking Summary</strong>
            <span>
              Music Production &bull; {date} &bull; {timeSlot || 'No slot'} ({duration})
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleBookSubmit}>
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
