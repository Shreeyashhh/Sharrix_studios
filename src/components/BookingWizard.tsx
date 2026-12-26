import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BusyInterval,
  calculateRecordingPricing,
  computeSessionEndTime,
  evaluateSlotAvailability,
  formatDurationLabel,
  formatINR,
  getRecordingPackage,
  RECORDING_PACKAGES,
  RecordingPackageId,
} from '../lib/booking-math';
import { buildDirectMessageUrl, getStudioProfile, PaymentConfig } from '../lib/config';
import {
  BlockedDateRecord,
  BookingRecord,
  createBooking,
  createEnquiry,
  EnquiryRecord,
  fetchPaymentConfigRemote,
  getBlockedDates,
  getBusyIntervalsForDate,
} from '../lib/supabase';
import { IconCheck, IconMessage, IconMic } from './Icons';

interface BookingWizardProps {
  initialService?: string;
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: (booking: BookingRecord) => void;
}

type ServiceMode = 'Recording Sessions' | 'Enquiry';

const DURATION_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8];

const SESSION_GROUPS = [
  { name: 'Morning', slots: ['10:00 AM', '11:00 AM'] },
  {
    name: 'Afternoon',
    slots: ['12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM'],
  },
  {
    name: 'Evening',
    slots: ['05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM', '09:00 PM'],
  },
];

const ENQUIRY_TOPICS = [
  'Music Production (Full Song)',
  'Mixing & Mastering',
  'Vocal Mixing & Tuning',
  'Beat Making / Custom Instrumental',
  'Podcast / Voiceover Production',
  'Film / Ad / Jingle Score',
  'Sharrix Academics & Courses',
  'Global Music Distribution',
  'Album / EP Project Package',
  'Studio Collaboration / Custom Project',
];

function normalizeService(raw?: string): ServiceMode {
  if (raw && raw.toLowerCase().includes('enquir')) return 'Enquiry';
  return 'Recording Sessions';
}

export function BookingWizard({
  initialService = 'Recording Sessions',
  isModal = false,
  onClose,
  onSuccess,
}: BookingWizardProps) {
  const studio = useMemo(() => getStudioProfile(), []);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(studio.payment);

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
  const [packageId, setPackageId] = useState<RecordingPackageId>('advance');
  const [durationHours, setDurationHours] = useState(2);
  const [timeSlot, setTimeSlot] = useState('10:00 AM');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryTopic, setEnquiryTopic] = useState(ENQUIRY_TOPICS[0]);
  const [notes, setNotes] = useState('');

  const [blockedDates, setBlockedDates] = useState<BlockedDateRecord[]>([]);
  const [busyIntervals, setBusyIntervals] = useState<BusyInterval[]>([]);
  const [slotNotice, setSlotNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [confirmedEnquiry, setConfirmedEnquiry] = useState<EnquiryRecord | null>(null);

  const selectedPackage = useMemo(() => getRecordingPackage(packageId), [packageId]);

  const pricing = useMemo(
    () =>
      calculateRecordingPricing(
        durationHours,
        selectedPackage.hourlyRate,
        paymentConfig.taxPercent
      ),
    [durationHours, selectedPackage.hourlyRate, paymentConfig.taxPercent]
  );

  useEffect(() => {
    setService(normalizeService(initialService));
  }, [initialService]);

  useEffect(() => {
    fetchPaymentConfigRemote()
      .then(setPaymentConfig)
      .catch(() => setPaymentConfig(studio.payment));
    getBlockedDates()
      .then(setBlockedDates)
      .catch(() => setBlockedDates([]));
  }, [studio.payment]);

  const refreshAvailability = useCallback(async (targetDate: string) => {
    try {
      const intervals = await getBusyIntervalsForDate(targetDate);
      setBusyIntervals(intervals);
    } catch {
      setBusyIntervals([]);
    }
  }, []);

  useEffect(() => {
    if (service === 'Recording Sessions' && date) {
      refreshAvailability(date);
    }
  }, [service, date, refreshAvailability]);

  // Auto-clear / reselect slot if selected duration causes an overlap
  useEffect(() => {
    if (service !== 'Recording Sessions' || !timeSlot) return;
    const status = evaluateSlotAvailability(timeSlot, durationHours, busyIntervals);
    if (!status.available) {
      const firstValid = studio.timeSlots.find(
        (s) => evaluateSlotAvailability(s, durationHours, busyIntervals).available
      );
      setTimeSlot(firstValid || '');
      if (firstValid) {
        setSlotNotice('');
      } else {
        setSlotNotice(
          `No ${formatDurationLabel(durationHours)} window is available on ${date}. Try a shorter duration or another date.`
        );
      }
    }
  }, [durationHours, busyIntervals, service, studio.timeSlots, date, timeSlot]);

  const handleSelectSlot = (slot: string) => {
    const check = evaluateSlotAvailability(slot, durationHours, busyIntervals);
    if (!check.available) {
      setSlotNotice(check.reason || `${slot} is unavailable for ${formatDurationLabel(durationHours)}.`);
      return;
    }
    setSlotNotice('');
    setTimeSlot(slot);
  };

  const handleBookSubmit = async () => {
    setErrorMsg('');
    if (!timeSlot) {
      setErrorMsg('Please select an available time slot.');
      setStep(4);
      return;
    }
    const check = evaluateSlotAvailability(timeSlot, durationHours, busyIntervals);
    if (!check.available) {
      setErrorMsg(check.reason || 'Selected time slot overlaps an existing booking.');
      setStep(4);
      return;
    }
    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid WhatsApp / contact number.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = await createBooking({
        service: `Recording Sessions — ${selectedPackage.name}`,
        booking_date: date,
        time_slot: timeSlot,
        duration: formatDurationLabel(durationHours),
        duration_hours: durationHours,
        hourly_rate: selectedPackage.hourlyRate,
        customer_name: fullName,
        customer_phone: phone,
        customer_email: email,
        project_notes: `[${selectedPackage.name}: ${selectedPackage.mic}]${notes.trim() ? ` ${notes.trim()}` : ''}`,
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
    if (date) refreshAvailability(date);
  };

  // Confirmation — Recording Sessions (Admin sends UPI payment link via text)
  if (confirmedBooking) {
    const hrs = confirmedBooking.duration_hours || durationHours;
    const endTime = computeSessionEndTime(confirmedBooking.time_slot, hrs);
    const totalAmt = confirmedBooking.total_amount ?? confirmedBooking.estimated_amount ?? pricing.total;
    const rate = confirmedBooking.hourly_rate || paymentConfig.hourlyRate;

    return (
      <div className="booking-wizard-card">
        <div className="confirmation-card">
          <div className="confirmation-icon">
            <IconCheck size={28} />
          </div>
          <div>
            <span className="payment-status-chip pending" style={{ marginBottom: '0.6rem' }}>
              PAYMENT_PENDING
            </span>
            <h2 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.2rem)' }}>
              Booking Confirmed
            </h2>
            <p style={{ maxWidth: '460px', marginTop: '0.55rem', fontSize: '0.98rem', lineHeight: 1.65 }}>
              The admin will send you the payment link via text shortly on{' '}
              <strong>{confirmedBooking.customer_phone}</strong>.
            </p>
          </div>

          <div className="booking-ref-badge">{confirmedBooking.reference}</div>

          <div
            className="booking-summary-box"
            style={{ textAlign: 'left', width: '100%', maxWidth: '480px' }}
          >
            <div className="upi-summary-row">
              <span>Service</span>
              <strong>{confirmedBooking.service}</strong>
            </div>
            <div className="upi-summary-row">
              <span>Date &amp; Time</span>
              <strong>
                {confirmedBooking.booking_date} &bull; {confirmedBooking.time_slot} – {endTime}
              </strong>
            </div>
            <div className="upi-summary-row">
              <span>Duration</span>
              <strong>{formatDurationLabel(hrs)}</strong>
            </div>
            <div className="upi-summary-row">
              <span>Hourly Rate</span>
              <strong>{formatINR(rate)} / hour</strong>
            </div>
            <div className="upi-summary-row total">
              <span>Grand Total</span>
              <strong>{formatINR(totalAmt, totalAmt % 1 !== 0)}</strong>
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--ink-subtle)', maxWidth: '440px', lineHeight: 1.55 }}>
            Your slot is reserved pending payment verification. Please keep your Booking ID handy
            when completing payment.
          </p>

          <button type="button" className="btn btn-primary" onClick={resetWizard}>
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
      <div className="booking-wizard-card">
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
              <span>Share on WhatsApp</span>
            </a>
            <button type="button" className="btn btn-secondary" onClick={resetWizard}>
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  const steps =
    service === 'Recording Sessions'
      ? ['Service', 'Date', 'Package', 'Duration & Slot', 'Details & Confirm']
      : ['Service', 'Details'];

  const selectedEndTime = timeSlot ? computeSessionEndTime(timeSlot, durationHours) : '';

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

      {/* Step 1: Recording Sessions & Enquiry */}
      {step === 1 && (
        <div>
          <p className="form-label" style={{ marginBottom: '1rem' }}>
            Select Service
          </p>
          <div className="service-two-grid">
            <button
              type="button"
              className={`service-choice-btn${service === 'Recording Sessions' ? ' selected' : ''}`}
              onClick={() => setService('Recording Sessions')}
            >
              <div className="service-choice-icon"><IconMic size={20} /></div>
              <h4>Recording Sessions</h4>
              <p>
                Beginner (Rode NT1 5th Gen — <strong>₹800/hr</strong>) or Advance (Neumann TLM 103 —{' '}
                <strong>₹1,000/hr</strong>) with hourly start times.
              </p>
            </button>

            <button
              type="button"
              className={`service-choice-btn${service === 'Enquiry' ? ' selected' : ''}`}
              onClick={() => setService('Enquiry')}
            >
              <div className="service-choice-icon"><IconMessage size={20} /></div>
              <h4>Enquiry</h4>
              <p>Ask about mixing, music production, academics, distribution, or projects.</p>
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem' }}>
            <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
              {service === 'Recording Sessions' ? 'Continue to Date' : 'Continue to Details'} &rarr;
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
              <label className="form-label" htmlFor="enq-phone">WhatsApp / Phone Number *</label>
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

      {/* Recording Sessions Flow — Step 2: Date */}
      {service === 'Recording Sessions' && step === 2 && (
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
              Continue to Package &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Recording Sessions Flow — Step 3: Beginner vs Advance Package */}
      {service === 'Recording Sessions' && step === 3 && (
        <div>
          <p className="form-label" style={{ marginBottom: '1rem' }}>
            Select Recording Package
          </p>
          <div className="service-two-grid">
            {RECORDING_PACKAGES.map((pkg) => {
              const isSelected = packageId === pkg.id;
              return (
                <button
                  type="button"
                  key={pkg.id}
                  className={`service-choice-btn${isSelected ? ' selected' : ''}`}
                  onClick={() => setPackageId(pkg.id)}
                >
                  <div className="package-card-head">
                    <div className="service-choice-icon"><IconMic size={20} /></div>
                    <span className="package-price-pill">
                      {formatINR(pkg.hourlyRate)} / hr
                    </span>
                  </div>
                  <h4>{pkg.name}</h4>
                  <p style={{ fontWeight: 600, fontSize: '0.88rem', opacity: 0.92 }}>
                    {pkg.mic}
                  </p>
                  <p>{pkg.tagline}</p>
                  <ul className="package-feat-list">
                    {pkg.features.map((feat) => (
                      <li key={feat}>
                        <IconCheck size={13} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep(4)}>
              Continue to Duration &amp; Time &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Recording Sessions Flow — Step 4: Duration + Time Slot + Live Pricing */}
      {service === 'Recording Sessions' && step === 4 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {/* Dynamic Duration Picker */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <p className="form-label">Select Session Duration — {selectedPackage.name}</p>
              <span className="rate-chip">
                {selectedPackage.mic} &bull; {formatINR(selectedPackage.hourlyRate)} / hour
              </span>
            </div>

            <div className="duration-grid">
              {DURATION_OPTIONS.map((hrs) => {
                const amt = calculateRecordingPricing(
                  hrs,
                  selectedPackage.hourlyRate,
                  paymentConfig.taxPercent
                ).subtotal;
                const isSelected = durationHours === hrs;
                return (
                  <button
                    type="button"
                    key={hrs}
                    className={`duration-btn${isSelected ? ' selected' : ''}`}
                    onClick={() => {
                      setSlotNotice('');
                      setDurationHours(hrs);
                    }}
                  >
                    <span className="duration-btn-hrs">{hrs} {hrs === 1 ? 'Hr' : 'Hrs'}</span>
                    <span className="duration-btn-price">{formatINR(amt)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slot Picker with Overlap Protection */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p className="form-label">Available start times for {date}</p>
            <div className="slot-legend">
              <span>Available</span>
              <span style={{ color: 'var(--status-err)' }}>Reserved / Overlap</span>
              <span style={{ color: 'var(--ink-subtle)' }}>Closed</span>
            </div>
          </div>

          {slotNotice && <div className="slot-notice" role="alert">{slotNotice}</div>}

          <div className="slot-groups-wrap">
            {SESSION_GROUPS.map((group) => (
              <div key={group.name}>
                <div className="slot-group-title">{group.name}</div>
                <div className="slot-grid-row">
                  {group.slots.map((slot) => {
                    const check = evaluateSlotAvailability(slot, durationHours, busyIntervals);
                    const isSelected = check.available && timeSlot === slot;
                    const end = computeSessionEndTime(slot, durationHours);
                    const state = !check.available
                      ? check.status === 'closed' || check.status === 'overflow'
                        ? 'closed'
                        : 'booked'
                      : isSelected
                      ? 'selected'
                      : '';
                    const tag = !check.available
                      ? check.status === 'booked'
                        ? 'Reserved'
                        : check.status === 'overlap'
                        ? 'Overlaps'
                        : check.status === 'overflow'
                        ? 'Past Closing'
                        : 'Closed'
                      : isSelected
                      ? 'Selected'
                      : 'Available';
                    return (
                      <button
                        type="button"
                        key={slot}
                        disabled={!check.available}
                        title={check.reason || `${slot} – ${end}`}
                        className={`slot-btn ${state}`}
                        onClick={() => handleSelectSlot(slot)}
                      >
                        <span className="slot-btn-main">
                          <span>{slot}</span>
                          <span className="slot-btn-sub">until {end}</span>
                        </span>
                        <span className="slot-state-tag">{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Live Pricing Summary */}
          <div className="pricing-live-bar">
            <div className="pricing-live-meta">
              <span>Hourly Rate: <strong>{formatINR(pricing.hourlyRate)}/hr</strong></span>
              <span>Duration: <strong>{formatDurationLabel(pricing.durationHours)}</strong></span>
              {pricing.taxPercent > 0 && (
                <span>Tax ({pricing.taxPercent}%): <strong>{formatINR(pricing.taxAmount, true)}</strong></span>
              )}
            </div>
            <div className="pricing-live-total">
              <span>Total</span>
              <strong>{formatINR(pricing.total, pricing.taxAmount > 0)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
              &larr; Back
            </button>
            <button type="button" className="btn btn-primary" disabled={!timeSlot} onClick={() => setStep(5)}>
              Continue to Details &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Recording Sessions Flow — Step 5: Details + Final Matching Summary */}
      {service === 'Recording Sessions' && step === 5 && (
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
              <label className="form-label" htmlFor="wizard-phone">WhatsApp Number *</label>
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
              <label className="form-label" htmlFor="wizard-notes">Session Notes</label>
              <input
                id="wizard-notes"
                type="text"
                className="form-input"
                placeholder="Vocal type, track reference, or mic needs"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {/* Exact Matching Summary before Confirmation */}
          <div className="booking-summary-box">
            <strong>Final Booking &amp; Payment Summary</strong>
            <div className="upi-summary-row">
              <span>Package</span>
              <strong>{selectedPackage.name} ({selectedPackage.mic})</strong>
            </div>
            <div className="upi-summary-row">
              <span>Date &amp; Time</span>
              <strong>
                {date} &bull; {timeSlot} – {selectedEndTime}
              </strong>
            </div>
            <div className="upi-summary-row">
              <span>Hourly Rate</span>
              <strong>{formatINR(pricing.hourlyRate)} / hour</strong>
            </div>
            <div className="upi-summary-row">
              <span>Selected Duration</span>
              <strong>{formatDurationLabel(pricing.durationHours)}</strong>
            </div>
            <div className="upi-summary-row">
              <span>Subtotal</span>
              <strong>{formatINR(pricing.subtotal, pricing.taxAmount > 0)}</strong>
            </div>
            {pricing.taxPercent > 0 && (
              <div className="upi-summary-row">
                <span>Tax / GST ({pricing.taxPercent}%)</span>
                <strong>{formatINR(pricing.taxAmount, true)}</strong>
              </div>
            )}
            <div className="upi-summary-row total">
              <span>Grand Total</span>
              <strong>{formatINR(pricing.total, pricing.taxAmount > 0)}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-primary btn-lg" disabled={submitting} onClick={handleBookSubmit} style={{ width: '100%' }}>
              {submitting ? 'Confirming Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
