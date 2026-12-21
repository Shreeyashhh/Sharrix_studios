export const DEFAULT_HOURLY_RATE = 1000;
export const DEFAULT_MIN_HOURS = 1;
export const DEFAULT_MAX_HOURS = 8;
export const DEFAULT_CLOSE_MINUTES = 24 * 60; // 12:00 AM midnight

export interface BusyInterval {
  start_minutes: number;
  end_minutes: number;
  kind: 'booked' | 'closed' | 'blocked_day';
}

export interface SessionPricing {
  hourlyRate: number;
  durationHours: number;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
}

/**
 * Parses a slot label like "10:00 AM" or "02:30 PM" to minutes since midnight.
 */
export function parseSlotToMinutes(slot: string): number {
  const match = slot.trim().toUpperCase().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (!match) {
    throw new Error(`Invalid time slot format: ${slot}`);
  }
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const meridiem = match[3];

  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

/**
 * Formats minutes since midnight back to 12-hour format ("02:00 PM").
 * Handles 1440 cleanly as "12:00 AM".
 */
export function formatMinutesToTime(totalMinutes: number): string {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const meridiem = h24 >= 12 ? 'PM' : 'AM';
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${meridiem}`;
}

export function formatDurationLabel(hours: number): string {
  const safe = Math.max(1, Math.round(hours));
  return `${safe} ${safe === 1 ? 'Hour' : 'Hours'}`;
}

export function parseDurationHours(duration?: string | number | null): number {
  if (typeof duration === 'number' && Number.isFinite(duration) && duration >= 1) {
    return Math.round(duration);
  }
  const m = String(duration || '').match(/\d+/);
  return m ? Math.max(1, parseInt(m[0], 10)) : 1;
}

export function computeSessionEndTime(startSlot: string, durationHours: number): string {
  const start = parseSlotToMinutes(startSlot);
  return formatMinutesToTime(start + durationHours * 60);
}

/**
 * Half-open interval overlap check: [startA, endA) ∩ [startB, endB) ≠ ∅
 */
export function intervalsOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export type SlotAvailabilityStatus = 'available' | 'booked' | 'closed' | 'overflow' | 'overlap';

export function evaluateSlotAvailability(
  slot: string,
  durationHours: number,
  busyIntervals: BusyInterval[],
  closeMinutes: number = DEFAULT_CLOSE_MINUTES
): { available: boolean; status: SlotAvailabilityStatus; reason?: string } {
  const start = parseSlotToMinutes(slot);
  const end = start + durationHours * 60;

  // Check studio closing time
  if (end > closeMinutes) {
    return {
      available: false,
      status: 'overflow',
      reason: `Ends at ${formatMinutesToTime(end)}, past closing time (${formatMinutesToTime(closeMinutes)})`,
    };
  }

  for (const interval of busyIntervals) {
    if (interval.kind === 'blocked_day') {
      return { available: false, status: 'closed', reason: 'Studio closed on this date' };
    }
    if (intervalsOverlap(start, end, interval.start_minutes, interval.end_minutes)) {
      if (interval.kind === 'booked') {
        const isExactStart = start >= interval.start_minutes && start < interval.end_minutes;
        return {
          available: false,
          status: isExactStart ? 'booked' : 'overlap',
          reason: isExactStart
            ? 'Already reserved by another artist'
            : `${durationHours}h session overlaps a booking at ${formatMinutesToTime(interval.start_minutes)}`,
        };
      }
      return {
        available: false,
        status: 'closed',
        reason: 'Overlaps a closed studio slot',
      };
    }
  }

  return { available: true, status: 'available' };
}

/**
 * Exact deterministic pricing calculation for Recording Sessions.
 * Default: ₹1,000/hour with optional tax percentage.
 */
export function calculateRecordingPricing(
  durationHours: number,
  hourlyRate: number = DEFAULT_HOURLY_RATE,
  taxPercent: number = 0
): SessionPricing {
  const hours = Math.max(1, Math.min(12, Math.round(durationHours)));
  const rate = Math.max(0, Number(hourlyRate) || DEFAULT_HOURLY_RATE);
  const safeTaxPct = Math.max(0, Math.min(100, Number(taxPercent) || 0));

  const subtotal = Math.round(hours * rate * 100) / 100;
  const taxAmount = Math.round(subtotal * (safeTaxPct / 100) * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;

  return {
    hourlyRate: rate,
    durationHours: hours,
    subtotal,
    taxPercent: safeTaxPct,
    taxAmount,
    total,
  };
}

export function formatINR(amount: number, showDecimals = false): string {
  const value = Number(amount) || 0;
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function isValidUpiId(upiId: string): boolean {
  const trimmed = upiId.trim();
  return /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(trimmed);
}

export function isValidUtr(utr: string): boolean {
  const clean = utr.trim().toUpperCase();
  return /^[A-Z0-9\-/]{8,30}$/.test(clean);
}

/**
 * Generates standard NPCI UPI intent URI compatible with GPay, PhonePe, Paytm, BHIM, etc.
 */
export function buildUpiUri(params: {
  upiId: string;
  businessName: string;
  amount: number;
  bookingRef: string;
  note?: string;
}): string {
  const formattedAmount = (Number(params.amount) || 0).toFixed(2);
  const note = params.note || `Sharrix Booking ${params.bookingRef}`;
  const query = new URLSearchParams({
    pa: params.upiId.trim(),
    pn: params.businessName.trim() || 'Sharrix Studios',
    am: formattedAmount,
    cu: 'INR',
    tn: note,
    tr: params.bookingRef.trim(),
  });
  return `upi://pay?${query.toString().replace(/\+/g, '%20')}`;
}

export function generateInvoiceNumber(prefix: string, seq: number, year?: number): string {
  const cleanPrefix = (prefix || 'SHX-INV').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const y = year || new Date().getFullYear();
  return `${cleanPrefix}-${y}-${String(Math.max(1, seq)).padStart(4, '0')}`;
}
