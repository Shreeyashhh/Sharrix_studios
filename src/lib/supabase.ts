import type { SupabaseClient } from '@supabase/supabase-js';
import {
  BusyInterval,
  calculateRecordingPricing,
  computeSessionEndTime,
  evaluateSlotAvailability,
  formatDurationLabel,
  generateInvoiceNumber,
  isValidUtr,
  parseDurationHours,
  parseSlotToMinutes,
} from './booking-math';
import {
  getPaymentConfig,
  getStudioProfile,
  getSupabaseConfig,
  isSupabaseConfigured,
  PaymentConfig,
  saveStudioProfile,
  STORAGE_KEYS,
} from './config';

export type PaymentStatus =
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'PAYMENT_REJECTED'
  | 'REFUNDED'
  | 'NOT_APPLICABLE';

export interface BookingRecord {
  id: string;
  reference: string;
  service: string;
  booking_date: string;
  time_slot: string;
  duration: string;
  duration_hours?: number;
  hourly_rate?: number;
  subtotal_amount?: number;
  tax_percent?: number;
  tax_amount?: number;
  total_amount?: number;
  estimated_amount?: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  project_notes: string | null;
  internal_notes?: string | null;
  status: 'Pending' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled' | 'Rejected' | string;
  payment_status?: PaymentStatus;
  payment_method?: string;
  submitted_utr?: string | null;
  verified_utr?: string | null;
  amount_paid?: number;
  paid_at?: string | null;
  verified_by?: string | null;
  payment_rejection_reason?: string | null;
  is_paid?: boolean;
  created_at: string;
  updated_at: string;
}

export interface PaymentRecord {
  id: string;
  booking_id: string;
  booking_reference: string;
  amount_expected: number;
  amount_paid: number;
  currency: string;
  method: string;
  utr_reference: string | null;
  status: PaymentStatus;
  notes: string | null;
  submitted_by?: string;
  verified_by?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  booking_id: string;
  payment_id: string;
  booking_reference: string;
  invoice_date: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  service_name: string;
  session_date: string;
  session_time_slot: string;
  session_end_time: string;
  duration_hours: number;
  duration_label?: string;
  hourly_rate: number;
  subtotal_amount: number;
  tax_percent: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  transaction_reference: string;
  payment_status: string;
  storage_path?: string | null;
  pdf_generated_at?: string | null;
  resent_count: number;
  last_resent_at?: string | null;
  created_at: string;
}

export interface BlockedDateRecord {
  id: string;
  blocked_date: string;
  reason: string;
  created_at: string;
}

export interface BlockedSlotRecord {
  id: string;
  date?: string;
  slot?: string;
  slot_date?: string;
  time_slot?: string;
  reason?: string;
  created_at?: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  service: string;
  message: string;
  status: string;
  created_at: string;
}

export interface GalleryItemRecord {
  id: string;
  title: string;
  category: string;
  image_url: string;
  is_published: boolean;
  span?: 'span-2-2' | 'span-2-1' | '';
}

export interface ServiceItemRecord {
  id: string;
  number: string;
  title: string;
  intro: string;
  description: string;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
}

export interface AdminSession {
  user: {
    id: string;
    email?: string;
    role?: string;
    user_metadata?: { full_name?: string };
  };
  access_token?: string;
  expires_at?: number;
}

export const DEFAULT_SERVICES: ServiceItemRecord[] = [
  {
    id: 'srv_3',
    number: '01',
    title: 'Music Production',
    intro: 'Original arrangements, beats & modern soundscapes.',
    description:
      'From lyrics, melodies, or voice notes, we craft full arrangements, synthesis, and release-ready instrumentals built around your artistic identity.',
    features: [
      'Custom beat & arrangement',
      'Modern sound design & synths',
      'Song structure & direction',
      'Full multi-track stems export',
    ],
    is_popular: false,
    is_active: true,
  },
  {
    id: 'srv_1',
    number: '02',
    title: 'Recording Sessions',
    intro: 'From ₹800 / hour — Rode NT1 5th Gen & Neumann TLM 103 suites.',
    description:
      'Reserve our acoustically treated recording suite by the hour with transparent pricing. Ideal for singles, covers, voiceovers, podcasts, and guided vocal performances.',
    features: [
      'Beginner: Rode NT1 5th Gen (₹800/hr)',
      'Advance: Neumann TLM 103 (₹1,000/hr)',
      'Acoustically isolated vocal booth',
      '24-bit / 96kHz WAV exports',
    ],
    is_popular: true,
    is_active: true,
  },
  {
    id: 'srv_2',
    number: '03',
    title: 'Mix & Master',
    intro: 'Industry-standard balance, clarity & streaming loudness.',
    description:
      'Balance, enhance, and polish your raw tracks into powerful, clean, streaming-ready sound across Spotify, Apple Music, YouTube, and club audio systems.',
    features: [
      'Surgical EQ & dynamic compression',
      'Vocal cleaning & pitch alignment',
      'Stereo imaging & spatial width',
      'Streaming loudness optimization (LUFS)',
    ],
    is_popular: false,
    is_active: true,
  },
];

export const DEFAULT_GALLERY: GalleryItemRecord[] = [
  {
    id: 'g_1',
    title: 'Control Room Atmosphere',
    category: 'Studio A',
    image_url: '/assets/hero.png',
    is_published: true,
    span: 'span-2-2',
  },
  {
    id: 'g_2',
    title: 'Mixing Console & Outboard',
    category: 'Audio Desk',
    image_url: '/assets/console.png',
    is_published: true,
    span: '',
  },
  {
    id: 'g_3',
    title: 'Acoustic Vocal Booth',
    category: 'Neumann TLM 103',
    image_url: '/assets/booth.png',
    is_published: true,
    span: '',
  },
  {
    id: 'g_4',
    title: 'Sound Design & Synths',
    category: 'Production Suite',
    image_url: '/assets/album1.png',
    is_published: true,
    span: 'span-2-1',
  },
];

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured()) return null;

  const { url, anonKey } = getSupabaseConfig();
  const key = `${url}::${anonKey}`;
  if (cachedClient && cachedConfigKey === key) return cachedClient;

  try {
    const { createClient } = await import('@supabase/supabase-js');
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        storageKey: 'sharrix_sb_auth',
        autoRefreshToken: true,
      },
    });
    cachedConfigKey = key;
    return cachedClient;
  } catch (err) {
    console.warn('Supabase init failed, falling back to local storage:', err);
    return null;
  }
}

export function generateBookingReference(dateStr?: string): string {
  const cleanDate = (dateStr || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SX-${cleanDate}-${rand}`;
}

export function getBookingTotal(b: BookingRecord): number {
  if (typeof b.total_amount === 'number' && Number.isFinite(b.total_amount) && b.total_amount > 0) {
    return b.total_amount;
  }
  if (
    typeof b.estimated_amount === 'number' &&
    Number.isFinite(b.estimated_amount) &&
    b.estimated_amount > 0
  ) {
    return b.estimated_amount;
  }
  const hours = b.duration_hours || parseDurationHours(b.duration);
  const pay = getPaymentConfig();
  return calculateRecordingPricing(hours, b.hourly_rate || pay.hourlyRate, b.tax_percent || 0).total;
}

export function calculateBookingFee(service: string, duration?: string): number {
  const hours = parseDurationHours(duration);
  const pay = getPaymentConfig();
  if (service === 'Recording Sessions' || service === 'Professional Recording') {
    return calculateRecordingPricing(hours, pay.hourlyRate, pay.taxPercent).total;
  }
  const rates = getStudioProfile().pricing;
  if (service === 'Mix & Master') return rates['Mix & Master'] || 2500;
  return calculateRecordingPricing(hours, pay.hourlyRate, pay.taxPercent).total;
}

// ====================================================================
// PAYMENT CONFIG SYNC (Supabase site_settings + localStorage fallback)
// ====================================================================
export async function fetchPaymentConfigRemote(): Promise<PaymentConfig> {
  const local = getPaymentConfig();
  const sb = await getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb
        .from('site_settings')
        .select('value')
        .eq('key', 'payment_config')
        .single();
      if (!error && data?.value) {
        const val = data.value as Record<string, unknown>;
        const synced: PaymentConfig = {
          upiId:
            typeof val.upi_id === 'string' && val.upi_id.trim()
              ? val.upi_id.trim()
              : local.upiId,
          businessName:
            typeof val.business_name === 'string' && val.business_name.trim()
              ? val.business_name.trim()
              : local.businessName,
          hourlyRate:
            typeof val.hourly_rate === 'number' && val.hourly_rate > 0
              ? val.hourly_rate
              : local.hourlyRate,
          taxPercent:
            typeof val.tax_percent === 'number' && val.tax_percent >= 0
              ? val.tax_percent
              : local.taxPercent,
          gstin: typeof val.gstin === 'string' ? val.gstin.trim() : local.gstin,
          invoicePrefix:
            typeof val.invoice_prefix === 'string' && val.invoice_prefix.trim()
              ? val.invoice_prefix.trim().toUpperCase()
              : local.invoicePrefix,
        };
        saveStudioProfile({ payment: synced });
        return synced;
      }
    } catch {
      // fall through to local config
    }
  }
  return local;
}

export async function savePaymentConfigRemote(config: PaymentConfig): Promise<void> {
  saveStudioProfile({ payment: config });
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.from('site_settings').upsert(
      {
        key: 'payment_config',
        value: {
          upi_id: config.upiId.trim(),
          business_name: config.businessName.trim(),
          hourly_rate: Number(config.hourlyRate) || 1000,
          tax_percent: Math.max(0, Number(config.taxPercent) || 0),
          gstin: config.gstin.trim(),
          invoice_prefix: (config.invoicePrefix || 'SHX-INV').trim().toUpperCase(),
        },
        description: 'UPI QR payment settings, hourly recording rate, optional tax, and invoice prefix',
      },
      { onConflict: 'key' }
    );
    if (error) throw error;
  }
}

// ====================================================================
// AUTHENTICATION
// ====================================================================
const LOCAL_PW_HASH_KEY = 'sharrix_local_admin_pw_hash';

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyLocalPassword(password: string): Promise<boolean> {
  const storedHash = localStorage.getItem(LOCAL_PW_HASH_KEY);
  if (!storedHash) {
    return password === 'sharrix2026';
  }
  const candidate = await sha256Hex(password);
  return candidate === storedHash;
}

export async function adminSignIn(
  email: string,
  password: string
): Promise<{ session: AdminSession }> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { session: data.session as unknown as AdminSession };
  }

  const lowerEmail = email.toLowerCase();
  const isLocalAdminEmail =
    lowerEmail === 'admin@sharrixstudios.com' ||
    lowerEmail === 'siddhant@sharrixstudios.com' ||
    lowerEmail === 'sharrixstudios@gmail.com';

  if (isLocalAdminEmail && (await verifyLocalPassword(password))) {
    const mockSession: AdminSession = {
      user: {
        id: 'admin-local-master',
        email: lowerEmail,
        role: 'superadmin',
        user_metadata: { full_name: 'Siddhant Kandalkar' },
      },
      access_token: 'mock-jwt-token-sharrix-demo',
      expires_at: Date.now() + 86400000,
    };
    localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(mockSession));
    return { session: mockSession };
  }

  throw new Error(
    'Invalid email or password. (In Local Mode, use admin@sharrixstudios.com and your current password)'
  );
}

/**
 * Updates the currently signed-in admin's password.
 * Verifies the current password first in both Supabase Auth and Local Mode.
 */
export async function adminUpdatePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (!currentPassword) {
    throw new Error('Please enter your current password.');
  }
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }
  if (newPassword === currentPassword) {
    throw new Error('New password must be different from your current password.');
  }

  const sb = await getSupabase();
  if (sb) {
    const {
      data: { user },
      error: userError,
    } = await sb.auth.getUser();
    if (userError || !user?.email) {
      throw new Error('Please sign in again to change your password.');
    }

    const { error: reauthError } = await sb.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (reauthError) {
      throw new Error('Current password is incorrect.');
    }

    const { error: updateError } = await sb.auth.updateUser({ password: newPassword });
    if (updateError) {
      throw new Error(updateError.message || 'Could not update password.');
    }
    return;
  }

  // Local Mode fallback (stores SHA-256 hash instead of plaintext)
  const valid = await verifyLocalPassword(currentPassword);
  if (!valid) {
    throw new Error('Current password is incorrect.');
  }
  const nextHash = await sha256Hex(newPassword);
  localStorage.setItem(LOCAL_PW_HASH_KEY, nextHash);
}

export async function adminSignOut(): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    await sb.auth.signOut();
  }
  localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const sb = await getSupabase();
  if (sb) {
    const {
      data: { session },
    } = await sb.auth.getSession();
    if (session) return session as unknown as AdminSession;
  }

  const stored = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as AdminSession;
      if (parsed && (!parsed.expires_at || parsed.expires_at > Date.now())) {
        return parsed;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    }
  }
  return null;
}

// ====================================================================
// LOCAL STORAGE HELPERS (No fake mock data in production mode)
// ====================================================================
function getLocalBookings(): BookingRecord[] {
  const raw = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as BookingRecord[];
  } catch {
    return [];
  }
}
function saveLocalBookings(list: BookingRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(list));
}

function getLocalPayments(): PaymentRecord[] {
  const raw = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as PaymentRecord[];
  } catch {
    return [];
  }
}
function saveLocalPayments(list: PaymentRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(list));
}

function getLocalInvoices(): InvoiceRecord[] {
  const raw = localStorage.getItem(STORAGE_KEYS.INVOICES);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as InvoiceRecord[];
  } catch {
    return [];
  }
}
function saveLocalInvoices(list: InvoiceRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(list));
}

function getLocalClosedSlots(): BlockedSlotRecord[] {
  const raw = localStorage.getItem(STORAGE_KEYS.BLOCKED_SLOTS);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as BlockedSlotRecord[];
  } catch {
    return [];
  }
}
function saveLocalClosedSlots(list: BlockedSlotRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.BLOCKED_SLOTS, JSON.stringify(list));
}

// ====================================================================
// INTERVAL OVERLAP AVAILABILITY
// ====================================================================
export async function getBusyIntervalsForDate(dateStr: string): Promise<BusyInterval[]> {
  const sb = await getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.rpc('get_busy_intervals', { p_date: dateStr });
      if (!error && Array.isArray(data)) {
        return data as BusyInterval[];
      }
    } catch {
      // Fall through to table query if migration RPC not applied yet
    }

    const [bookedRes, closedRes, blockedDayRes] = await Promise.all([
      sb
        .from('bookings')
        .select('time_slot, duration, duration_hours')
        .eq('booking_date', dateStr)
        .in('status', ['Pending', 'Confirmed', 'In Progress']),
      sb.from('blocked_slots').select('time_slot').eq('slot_date', dateStr),
      sb.from('blocked_dates').select('blocked_date').eq('blocked_date', dateStr),
    ]);

    if (blockedDayRes.data && blockedDayRes.data.length > 0) {
      return [{ start_minutes: 0, end_minutes: 1440, kind: 'blocked_day' }];
    }

    const intervals: BusyInterval[] = [];
    for (const row of bookedRes.data || []) {
      try {
        const start = parseSlotToMinutes(row.time_slot as string);
        const hrs =
          (row.duration_hours as number | null) || parseDurationHours(row.duration as string);
        intervals.push({ start_minutes: start, end_minutes: start + hrs * 60, kind: 'booked' });
      } catch {
        // skip malformed slot
      }
    }
    for (const row of closedRes.data || []) {
      try {
        const start = parseSlotToMinutes(row.time_slot as string);
        intervals.push({ start_minutes: start, end_minutes: start + 60, kind: 'closed' });
      } catch {
        // skip
      }
    }
    return intervals;
  }

  // Local mode
  const blockedDay = (await getBlockedDates()).some((d) => d.blocked_date === dateStr);
  if (blockedDay) {
    return [{ start_minutes: 0, end_minutes: 1440, kind: 'blocked_day' }];
  }

  const intervals: BusyInterval[] = [];
  for (const b of getLocalBookings()) {
    if (b.booking_date === dateStr && ['Pending', 'Confirmed', 'In Progress'].includes(b.status)) {
      try {
        const start = parseSlotToMinutes(b.time_slot);
        const hrs = b.duration_hours || parseDurationHours(b.duration);
        intervals.push({ start_minutes: start, end_minutes: start + hrs * 60, kind: 'booked' });
      } catch {
        // ignore
      }
    }
  }
  for (const s of getLocalClosedSlots()) {
    if (s.date === dateStr && s.slot) {
      try {
        const start = parseSlotToMinutes(s.slot);
        intervals.push({ start_minutes: start, end_minutes: start + 60, kind: 'closed' });
      } catch {
        // ignore
      }
    }
  }
  return intervals;
}

export async function getBookedSlotsForDate(dateStr: string): Promise<string[]> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('bookings')
      .select('time_slot')
      .eq('booking_date', dateStr)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);
    if (!error && data) return data.map((d) => d.time_slot as string);
  }
  return getLocalBookings()
    .filter(
      (b) => b.booking_date === dateStr && ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
    )
    .map((b) => b.time_slot);
}

export async function getClosedSlotsForDate(dateStr: string): Promise<string[]> {
  const sb = await getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb
        .from('blocked_slots')
        .select('time_slot')
        .eq('slot_date', dateStr);
      if (!error && data) return data.map((d) => d.time_slot as string);
    } catch {
      // fall through
    }
  }
  return getLocalClosedSlots()
    .filter((s) => s.date === dateStr && s.slot)
    .map((s) => s.slot as string);
}

// ====================================================================
// BOOKINGS API
// ====================================================================
export async function createBooking(input: {
  reference?: string;
  service: string;
  booking_date: string;
  time_slot: string;
  duration?: string;
  duration_hours?: number;
  hourly_rate?: number;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  project_notes?: string;
  status?: string;
  estimated_amount?: number | null;
}): Promise<BookingRecord> {
  const hours = input.duration_hours
    ? Math.max(1, Math.min(12, Math.round(input.duration_hours)))
    : parseDurationHours(input.duration);
  const durationLabel = formatDurationLabel(hours);
  const payCfg = await fetchPaymentConfigRemote();
  const effectiveRate =
    input.hourly_rate && input.hourly_rate > 0 ? input.hourly_rate : payCfg.hourlyRate;
  const pricing = calculateRecordingPricing(hours, effectiveRate, payCfg.taxPercent);
  const reference = input.reference || generateBookingReference(input.booking_date);

  const todayStr = new Date().toISOString().split('T')[0];
  if (input.booking_date < todayStr) {
    throw new Error('Cannot book a session in the past.');
  }

  // Client-side pre-check (also enforced server-side by PostgreSQL trigger!)
  const busy = await getBusyIntervalsForDate(input.booking_date);
  const check = evaluateSlotAvailability(input.time_slot, hours, busy);
  if (!check.available) {
    throw new Error(check.reason || 'Selected time slot overlaps an existing booking.');
  }

  const finalTotal =
    input.estimated_amount !== undefined && input.estimated_amount !== null && input.estimated_amount > 0
      ? Number(input.estimated_amount)
      : pricing.total;

  const payload = {
    reference,
    service: input.service || 'Recording Sessions',
    booking_date: input.booking_date,
    time_slot: input.time_slot,
    duration: durationLabel,
    duration_hours: hours,
    hourly_rate: pricing.hourlyRate,
    subtotal_amount: pricing.subtotal,
    tax_percent: pricing.taxPercent,
    tax_amount: pricing.taxAmount,
    total_amount: finalTotal,
    estimated_amount: finalTotal,
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    customer_email: (input.customer_email || '').trim() || null,
    project_notes: (input.project_notes || '').trim() || null,
    status: input.status || 'Pending',
    payment_status: 'PAYMENT_PENDING' as PaymentStatus,
    payment_method: 'UPI',
    is_paid: false,
    amount_paid: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.from('bookings').insert([payload]).select().single();
    if (error) throw new Error(error.message || 'Could not create booking.');
    return data as BookingRecord;
  }

  const created: BookingRecord = {
    ...payload,
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };
  const localBookings = getLocalBookings();
  localBookings.unshift(created);
  saveLocalBookings(localBookings);

  // Initial PAYMENT_PENDING log entry
  const payments = getLocalPayments();
  payments.unshift({
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    booking_id: created.id,
    booking_reference: created.reference,
    amount_expected: created.total_amount || pricing.total,
    amount_paid: 0,
    currency: 'INR',
    method: 'UPI',
    utr_reference: null,
    status: 'PAYMENT_PENDING',
    notes: 'Booking created — awaiting UPI payment and manual admin verification.',
    submitted_by: 'customer',
    created_at: new Date().toISOString(),
  });
  saveLocalPayments(payments);

  return created;
}

/**
 * Customer submits their UPI UTR / transaction reference as a CLAIM only.
 * STRICT RULE: Never marks payment PAID. Always stays PAYMENT_PENDING until admin verifies.
 */
export async function submitPaymentClaim(reference: string, utr: string): Promise<void> {
  const cleanUtr = utr.trim().toUpperCase();
  if (!isValidUtr(cleanUtr)) {
    throw new Error('Please enter a valid UTR / transaction reference (8–30 alphanumeric chars).');
  }

  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.rpc('submit_payment_claim', {
      p_reference: reference.trim(),
      p_utr: cleanUtr,
    });
    if (error) throw new Error(error.message || 'Could not submit transaction reference.');
    return;
  }

  const bookings = getLocalBookings();
  const idx = bookings.findIndex((b) => b.reference === reference.trim());
  if (idx === -1) throw new Error('Booking reference not found.');
  if (bookings[idx].payment_status === 'PAID') return;

  bookings[idx].submitted_utr = cleanUtr;
  bookings[idx].payment_status = 'PAYMENT_PENDING';
  bookings[idx].updated_at = new Date().toISOString();
  saveLocalBookings(bookings);

  const payments = getLocalPayments();
  payments.unshift({
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    booking_id: bookings[idx].id,
    booking_reference: bookings[idx].reference,
    amount_expected: getBookingTotal(bookings[idx]),
    amount_paid: 0,
    currency: 'INR',
    method: 'UPI',
    utr_reference: cleanUtr,
    status: 'PAYMENT_PENDING',
    notes: 'Customer submitted UTR claim awaiting manual admin verification.',
    submitted_by: 'customer',
    created_at: new Date().toISOString(),
  });
  saveLocalPayments(payments);
}

export async function getAllBookings(
  filters: {
    status?: string;
    paymentStatus?: string;
    service?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}
): Promise<BookingRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    let query = sb.from('bookings').select('*').order('created_at', { ascending: false });
    if (filters.status && filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters.paymentStatus && filters.paymentStatus !== 'all') {
      query = query.eq('payment_status', filters.paymentStatus);
    }
    if (filters.service && filters.service !== 'all') query = query.eq('service', filters.service);
    if (filters.dateFrom) query = query.gte('booking_date', filters.dateFrom);
    if (filters.dateTo) query = query.lte('booking_date', filters.dateTo);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BookingRecord[];
  }

  let list = getLocalBookings();
  if (filters.status && filters.status !== 'all') list = list.filter((b) => b.status === filters.status);
  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    list = list.filter((b) => (b.payment_status || 'PAYMENT_PENDING') === filters.paymentStatus);
  }
  if (filters.service && filters.service !== 'all') list = list.filter((b) => b.service === filters.service);
  if (filters.dateFrom) list = list.filter((b) => b.booking_date >= filters.dateFrom!);
  if (filters.dateTo) list = list.filter((b) => b.booking_date <= filters.dateTo!);
  return list;
}

export async function updateBookingStatus(
  id: string,
  newStatus: string,
  internalNotes = ''
): Promise<BookingRecord> {
  const sb = await getSupabase();
  if (sb) {
    const updateData: Record<string, string> = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };
    if (internalNotes) updateData.internal_notes = internalNotes;
    const { data, error } = await sb.from('bookings').update(updateData).eq('id', id).select().single();
    if (error) throw error;
    return data as BookingRecord;
  }

  const list = getLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('Booking not found');
  list[idx].status = newStatus;
  if (internalNotes) list[idx].internal_notes = internalNotes;
  list[idx].updated_at = new Date().toISOString();
  saveLocalBookings(list);
  return list[idx];
}

export async function rescheduleBooking(
  id: string,
  newDate: string,
  newSlot: string,
  newDurationHours?: number
): Promise<BookingRecord> {
  const all = await getAllBookings();
  const target = all.find((b) => b.id === id);
  if (!target) throw new Error('Booking not found');

  const hours = newDurationHours || target.duration_hours || parseDurationHours(target.duration);
  const start = parseSlotToMinutes(newSlot);
  const end = start + hours * 60;

  if (end > 1440) {
    throw new Error('New session extends past closing hours (12:00 AM).');
  }

  const blockedDates = await getBlockedDates();
  if (blockedDates.some((d) => d.blocked_date === newDate)) {
    throw new Error('Selected date is blocked.');
  }

  const otherActive = all.filter(
    (b) =>
      b.id !== id &&
      b.booking_date === newDate &&
      ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );
  for (const b of otherActive) {
    const bStart = parseSlotToMinutes(b.time_slot);
    const bEnd = bStart + (b.duration_hours || parseDurationHours(b.duration)) * 60;
    if (start < bEnd && bStart < end) {
      throw new Error(`Overlaps booking ${b.reference} (${b.time_slot}).`);
    }
  }

  const closedSlots = await getClosedSlotsForDate(newDate);
  for (const cs of closedSlots) {
    const cStart = parseSlotToMinutes(cs);
    if (start < cStart + 60 && cStart < end) {
      throw new Error(`Overlaps closed slot (${cs}).`);
    }
  }

  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('bookings')
      .update({
        booking_date: newDate,
        time_slot: newSlot,
        duration_hours: hours,
        duration: formatDurationLabel(hours),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message || 'Reschedule failed.');
    return data as BookingRecord;
  }

  const list = getLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('Booking not found');
  list[idx].booking_date = newDate;
  list[idx].time_slot = newSlot;
  list[idx].duration_hours = hours;
  list[idx].duration = formatDurationLabel(hours);
  list[idx].updated_at = new Date().toISOString();
  saveLocalBookings(list);
  return list[idx];
}

export async function deleteBooking(id: string): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.from('bookings').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  saveLocalBookings(getLocalBookings().filter((b) => b.id !== id));
}

// ====================================================================
// ADMIN PAYMENT VERIFICATION & INVOICE GENERATION
// ====================================================================
export async function getAllPayments(): Promise<PaymentRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as PaymentRecord[];
  }
  return getLocalPayments();
}

export async function getAllInvoices(): Promise<InvoiceRecord[]> {
  const local = getLocalInvoices();
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('invoices')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      // Merge locally created custom invoices (prefixed cinv_) with Supabase invoices
      const customOnly = local.filter((i) => i.id.startsWith('cinv_'));
      return [...customOnly, ...(data as InvoiceRecord[])].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
  }
  return local;
}

export async function getInvoiceByBookingId(bookingId: string): Promise<InvoiceRecord | null> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('invoices')
      .select('*')
      .eq('booking_id', bookingId)
      .maybeSingle();
    if (!error && data) return data as InvoiceRecord;
    return null;
  }
  return getLocalInvoices().find((inv) => inv.booking_id === bookingId) || null;
}

export async function verifyBookingPayment(params: {
  bookingId: string;
  utr: string;
  amountPaid: number;
  notes?: string;
  adminEmail?: string;
}): Promise<{ alreadyVerified: boolean; invoice: InvoiceRecord; booking?: BookingRecord }> {
  const cleanUtr = params.utr.trim().toUpperCase();
  if (!isValidUtr(cleanUtr)) {
    throw new Error('Please enter a valid UTR / transaction reference (8–30 characters).');
  }

  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.rpc('verify_booking_payment', {
      p_booking_id: params.bookingId,
      p_utr: cleanUtr,
      p_amount_paid: Number(params.amountPaid),
      p_notes: params.notes || null,
    });
    if (error) throw new Error(error.message || 'Verification failed.');
    const result = data as {
      already_verified: boolean;
      invoice: InvoiceRecord;
      booking?: BookingRecord;
    };
    return {
      alreadyVerified: Boolean(result.already_verified),
      invoice: result.invoice,
      booking: result.booking,
    };
  }

  // Local mode verification with identical safety guarantees
  const invoices = getLocalInvoices();
  const existingInv = invoices.find((inv) => inv.booking_id === params.bookingId);
  if (existingInv) {
    return { alreadyVerified: true, invoice: existingInv };
  }

  const bookings = getLocalBookings();
  const idx = bookings.findIndex((b) => b.id === params.bookingId);
  if (idx === -1) throw new Error('Booking not found.');

  const booking = bookings[idx];
  const expected = getBookingTotal(booking);
  if (Math.round(params.amountPaid * 100) !== Math.round(expected * 100)) {
    throw new Error(
      `Verified amount (₹${params.amountPaid.toFixed(2)}) must exactly match expected total (₹${expected.toFixed(2)}).`
    );
  }

  // Prevent duplicate verified UTR
  const payments = getLocalPayments();
  const dupUtr = payments.find(
    (p) => p.status === 'PAID' && p.utr_reference && p.utr_reference.toUpperCase() === cleanUtr
  );
  if (dupUtr) {
    throw new Error(`UTR ${cleanUtr} was already verified on booking ${dupUtr.booking_reference}.`);
  }

  const now = new Date().toISOString();
  const verifier = params.adminEmail || 'admin@sharrixstudios.com';

  const payment: PaymentRecord = {
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    booking_id: booking.id,
    booking_reference: booking.reference,
    amount_expected: expected,
    amount_paid: expected,
    currency: 'INR',
    method: 'UPI',
    utr_reference: cleanUtr,
    status: 'PAID',
    notes: params.notes || 'Manually verified by studio admin.',
    submitted_by: 'admin',
    verified_by: verifier,
    verified_at: now,
    created_at: now,
  };
  payments.unshift(payment);
  saveLocalPayments(payments);

  booking.payment_status = 'PAID';
  booking.is_paid = true;
  booking.verified_utr = cleanUtr;
  booking.amount_paid = expected;
  booking.paid_at = now;
  booking.verified_by = verifier;
  booking.payment_rejection_reason = null;
  if (booking.status === 'Pending') booking.status = 'Confirmed';
  if (params.notes) booking.internal_notes = params.notes;
  booking.updated_at = now;
  saveLocalBookings(bookings);

  // Atomic invoice counter per year
  const year = new Date().getFullYear();
  const rawCounters = localStorage.getItem(STORAGE_KEYS.INVOICE_COUNTERS);
  const counters: Record<string, number> = rawCounters ? JSON.parse(rawCounters) : {};
  const nextSeq = (counters[String(year)] || 0) + 1;
  counters[String(year)] = nextSeq;
  localStorage.setItem(STORAGE_KEYS.INVOICE_COUNTERS, JSON.stringify(counters));

  const payCfg = getPaymentConfig();
  const hours = booking.duration_hours || parseDurationHours(booking.duration);
  const pricing = calculateRecordingPricing(
    hours,
    booking.hourly_rate || payCfg.hourlyRate,
    booking.tax_percent ?? payCfg.taxPercent
  );

  const invoice: InvoiceRecord = {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    invoice_number: generateInvoiceNumber(payCfg.invoicePrefix, nextSeq, year),
    booking_id: booking.id,
    payment_id: payment.id,
    booking_reference: booking.reference,
    invoice_date: now.split('T')[0],
    customer_name: booking.customer_name,
    customer_phone: booking.customer_phone,
    customer_email: booking.customer_email,
    service_name: booking.service,
    session_date: booking.booking_date,
    session_time_slot: booking.time_slot,
    session_end_time: computeSessionEndTime(booking.time_slot, hours),
    duration_hours: hours,
    hourly_rate: pricing.hourlyRate,
    subtotal_amount: pricing.subtotal,
    tax_percent: pricing.taxPercent,
    tax_amount: pricing.taxAmount,
    total_amount: expected,
    amount_paid: expected,
    transaction_reference: cleanUtr,
    payment_status: 'PAID',
    storage_path: null,
    pdf_generated_at: now,
    resent_count: 0,
    last_resent_at: null,
    created_at: now,
  };
  invoices.unshift(invoice);
  saveLocalInvoices(invoices);

  return { alreadyVerified: false, invoice, booking };
}

export async function rejectBookingPayment(params: {
  bookingId: string;
  reason: string;
  adminEmail?: string;
}): Promise<void> {
  const cleanReason = params.reason.trim() || 'Transaction reference could not be verified.';
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.rpc('reject_booking_payment', {
      p_booking_id: params.bookingId,
      p_reason: cleanReason,
    });
    if (error) throw new Error(error.message || 'Could not reject payment.');
    return;
  }

  const bookings = getLocalBookings();
  const idx = bookings.findIndex((b) => b.id === params.bookingId);
  if (idx === -1) throw new Error('Booking not found.');
  if (bookings[idx].payment_status === 'PAID') {
    throw new Error('Cannot reject an already verified PAID booking.');
  }

  const now = new Date().toISOString();
  bookings[idx].payment_status = 'PAYMENT_REJECTED';
  bookings[idx].is_paid = false;
  bookings[idx].payment_rejection_reason = cleanReason;
  bookings[idx].verified_by = params.adminEmail || 'admin@sharrixstudios.com';
  bookings[idx].updated_at = now;
  saveLocalBookings(bookings);

  const payments = getLocalPayments();
  payments.unshift({
    id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    booking_id: bookings[idx].id,
    booking_reference: bookings[idx].reference,
    amount_expected: getBookingTotal(bookings[idx]),
    amount_paid: 0,
    currency: 'INR',
    method: 'UPI',
    utr_reference: bookings[idx].submitted_utr || null,
    status: 'PAYMENT_REJECTED',
    notes: cleanReason,
    submitted_by: 'admin',
    verified_by: params.adminEmail || 'admin@sharrixstudios.com',
    verified_at: now,
    created_at: now,
  });
  saveLocalPayments(payments);
}

/**
 * Upload generated A4 PDF invoice to private Supabase Storage bucket `invoices`
 * and save the storage path on the invoice record.
 */
export async function storeInvoicePdf(invoice: InvoiceRecord, blob: Blob): Promise<string | null> {
  if (invoice.id.startsWith('cinv_')) return null;
  const sb = await getSupabase();
  if (!sb) return null;

  const path = `${new Date(invoice.invoice_date).getFullYear()}/${invoice.invoice_number}.pdf`;
  const { error: uploadError } = await sb.storage
    .from('invoices')
    .upload(path, blob, { contentType: 'application/pdf', upsert: true });

  if (uploadError) {
    console.warn('Could not upload PDF to storage bucket:', uploadError.message);
    return null;
  }

  await sb
    .from('invoices')
    .update({ storage_path: path, pdf_generated_at: new Date().toISOString() })
    .eq('id', invoice.id);

  return path;
}

export async function getSignedInvoiceUrl(storagePath: string): Promise<string | null> {
  const sb = await getSupabase();
  if (!sb || !storagePath) return null;
  const { data, error } = await sb.storage
    .from('invoices')
    .createSignedUrl(storagePath, 60 * 60 * 24); // 24h signed link
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function markInvoiceResent(invoiceId: string): Promise<void> {
  const now = new Date().toISOString();
  const sb = await getSupabase();
  if (sb && !invoiceId.startsWith('cinv_')) {
    const { data } = await sb.from('invoices').select('resent_count').eq('id', invoiceId).single();
    const count = ((data?.resent_count as number) || 0) + 1;
    await sb
      .from('invoices')
      .update({ resent_count: count, last_resent_at: now })
      .eq('id', invoiceId);
    return;
  }
  const list = getLocalInvoices();
  const idx = list.findIndex((i) => i.id === invoiceId);
  if (idx !== -1) {
    list[idx].resent_count = (list[idx].resent_count || 0) + 1;
    list[idx].last_resent_at = now;
    saveLocalInvoices(list);
  }
}

export async function createCustomInvoice(input: {
  invoice_number?: string;
  invoice_date?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  service_name: string;
  session_date?: string;
  session_time_slot?: string;
  session_end_time?: string;
  duration_hours: number;
  duration_label?: string;
  hourly_rate: number;
  tax_percent?: number;
  amount_paid?: number;
  transaction_reference?: string;
  payment_status?: string;
  booking_reference?: string;
}): Promise<InvoiceRecord> {
  const now = new Date().toISOString();
  const today = now.split('T')[0];
  const payCfg = getPaymentConfig();
  const year = new Date().getFullYear();

  const rawCounters = localStorage.getItem(STORAGE_KEYS.INVOICE_COUNTERS);
  const counters: Record<string, number> = rawCounters ? JSON.parse(rawCounters) : {};
  const nextSeq = (counters[String(year)] || 0) + 1;
  counters[String(year)] = nextSeq;
  localStorage.setItem(STORAGE_KEYS.INVOICE_COUNTERS, JSON.stringify(counters));

  const qty = Math.max(1 / 60, Number(input.duration_hours) || 1);
  const rate = Math.max(0, Number(input.hourly_rate) || 0);
  const taxPct = Math.max(0, Math.min(100, Number(input.tax_percent) || 0));
  const subtotal = Math.round(qty * rate * 100) / 100;
  const taxAmount = Math.round(subtotal * (taxPct / 100) * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;
  const status = (input.payment_status || 'PAID').toUpperCase();
  const amountPaid =
    input.amount_paid !== undefined && Number.isFinite(input.amount_paid)
      ? Math.max(0, Math.round(input.amount_paid * 100) / 100)
      : status === 'PAID'
      ? total
      : 0;

  const invNumber =
    (input.invoice_number || '').trim().toUpperCase() ||
    generateInvoiceNumber(`${payCfg.invoicePrefix || 'SHX-INV'}-C`, nextSeq, year);

  const invoice: InvoiceRecord = {
    id: `cinv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    invoice_number: invNumber,
    booking_id: `custom_${Date.now()}`,
    payment_id: `custom_pay_${Date.now()}`,
    booking_reference: (input.booking_reference || '').trim() || `CUSTOM-${String(nextSeq).padStart(3, '0')}`,
    invoice_date: input.invoice_date || today,
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    customer_email: (input.customer_email || '').trim() || null,
    service_name: input.service_name.trim() || 'Custom Studio Service',
    session_date: input.session_date || today,
    session_time_slot: input.session_time_slot || 'Custom',
    session_end_time: input.session_end_time || 'Custom',
    duration_hours: Math.round(qty * 1000) / 1000,
    duration_label: input.duration_label || formatDurationLabel(qty),
    hourly_rate: rate,
    subtotal_amount: subtotal,
    tax_percent: taxPct,
    tax_amount: taxAmount,
    total_amount: total,
    amount_paid: amountPaid,
    transaction_reference: (input.transaction_reference || '').trim() || 'MANUAL / CUSTOM',
    payment_status: status,
    storage_path: null,
    pdf_generated_at: now,
    resent_count: 0,
    last_resent_at: null,
    created_at: now,
  };

  const list = getLocalInvoices();
  list.unshift(invoice);
  saveLocalInvoices(list);
  return invoice;
}

// ====================================================================
// SLOTS & BLOCKED DATES
// ====================================================================
export async function closeSlot(
  dateStr: string,
  slot: string,
  reason = 'Studio Maintenance / Break'
): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from('blocked_slots').insert([
        { slot_date: dateStr, time_slot: slot, reason },
      ]);
      if (!error) return;
    } catch {
      // fallback to local
    }
  }
  const all = getLocalClosedSlots();
  if (!all.some((s) => s.date === dateStr && s.slot === slot)) {
    all.push({
      id: `bs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: dateStr,
      slot,
      reason,
      created_at: new Date().toISOString(),
    });
    saveLocalClosedSlots(all);
  }
}

export async function openSlot(dateStr: string, slot: string): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    try {
      const { error } = await sb
        .from('blocked_slots')
        .delete()
        .eq('slot_date', dateStr)
        .eq('time_slot', slot);
      if (!error) return;
    } catch {
      // fallback
    }
  }
  saveLocalClosedSlots(getLocalClosedSlots().filter((s) => !(s.date === dateStr && s.slot === slot)));
}

export async function bulkToggleDateSlots(
  dateStr: string,
  shouldCloseAll: boolean,
  slots?: string[],
  reason = 'Studio Reserved / Closed'
): Promise<void> {
  const targetSlots = slots || getStudioProfile().timeSlots;
  for (const slot of targetSlots) {
    if (shouldCloseAll) await closeSlot(dateStr, slot, reason);
    else await openSlot(dateStr, slot);
  }
}

export async function getBlockedDates(): Promise<BlockedDateRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.from('blocked_dates').select('*').order('blocked_date');
    if (!error && data) return data as BlockedDateRecord[];
  }
  const raw = localStorage.getItem(STORAGE_KEYS.BLOCKED_DATES);
  return raw ? (JSON.parse(raw) as BlockedDateRecord[]) : [];
}

export async function blockDate(
  dateStr: string,
  reason = 'Studio Maintenance'
): Promise<BlockedDateRecord> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('blocked_dates')
      .insert([{ blocked_date: dateStr, reason }])
      .select()
      .single();
    if (error) throw error;
    return data as BlockedDateRecord;
  }

  const list = await getBlockedDates();
  if (list.some((b) => b.blocked_date === dateStr)) {
    throw new Error('This date is already blocked.');
  }
  const item: BlockedDateRecord = {
    id: `bd_${Date.now()}`,
    blocked_date: dateStr,
    reason,
    created_at: new Date().toISOString(),
  };
  list.push(item);
  localStorage.setItem(STORAGE_KEYS.BLOCKED_DATES, JSON.stringify(list));
  return item;
}

export async function unblockDate(id: string): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.from('blocked_dates').delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const list = (await getBlockedDates()).filter((b) => b.id !== id && b.blocked_date !== id);
  localStorage.setItem(STORAGE_KEYS.BLOCKED_DATES, JSON.stringify(list));
}

// ====================================================================
// ENQUIRIES
// ====================================================================
export async function createEnquiry(input: {
  name: string;
  phone: string;
  email?: string;
  service?: string;
  message: string;
}): Promise<EnquiryRecord> {
  const payload: Omit<EnquiryRecord, 'id'> = {
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: (input.email || '').trim() || null,
    service: input.service || 'General Inquiry',
    message: input.message.trim(),
    status: 'Unread',
    created_at: new Date().toISOString(),
  };

  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.from('enquiries').insert([payload]).select().single();
    if (error) throw error;
    return data as EnquiryRecord;
  }

  const raw = localStorage.getItem(STORAGE_KEYS.ENQUIRIES);
  const list = raw ? (JSON.parse(raw) as EnquiryRecord[]) : [];
  const created: EnquiryRecord = { ...payload, id: `enq_${Date.now()}` };
  list.unshift(created);
  localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(list));
  return created;
}

export async function getEnquiries(): Promise<EnquiryRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) return data as EnquiryRecord[];
  }
  const raw = localStorage.getItem(STORAGE_KEYS.ENQUIRIES);
  return raw ? (JSON.parse(raw) as EnquiryRecord[]) : [];
}

export async function updateEnquiryStatus(id: string, newStatus: string): Promise<void> {
  const sb = await getSupabase();
  if (sb) {
    const { error } = await sb.from('enquiries').update({ status: newStatus }).eq('id', id);
    if (error) throw error;
    return;
  }
  const list = await getEnquiries();
  const idx = list.findIndex((e) => e.id === id);
  if (idx !== -1) {
    list[idx].status = newStatus;
    localStorage.setItem(STORAGE_KEYS.ENQUIRIES, JSON.stringify(list));
  }
}

// ====================================================================
// GALLERY & SERVICES
// ====================================================================
export async function fetchGalleryItems(publishedOnly = false): Promise<GalleryItemRecord[]> {
  let items: GalleryItemRecord[] = DEFAULT_GALLERY;

  const sb = await getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.from('gallery_items').select('*').order('display_order');
      if (!error && data && data.length > 0) items = data as GalleryItemRecord[];
    } catch {
      // fall through
    }
  } else {
    const stored = localStorage.getItem(STORAGE_KEYS.GALLERY);
    if (stored) {
      try {
        items = JSON.parse(stored) as GalleryItemRecord[];
      } catch {
        items = DEFAULT_GALLERY;
      }
    }
  }

  return publishedOnly ? items.filter((item) => item.is_published) : items;
}

export function saveLocalGalleryItems(items: GalleryItemRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.GALLERY, JSON.stringify(items));
}

export async function fetchServices(): Promise<ServiceItemRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.from('services').select('*').order('display_order');
      if (!error && data && data.length > 0) return data as ServiceItemRecord[];
    } catch {
      // fall through
    }
  }
  const stored = localStorage.getItem(STORAGE_KEYS.SERVICES);
  if (stored) {
    try {
      return JSON.parse(stored) as ServiceItemRecord[];
    } catch {
      // ignore
    }
  }
  return DEFAULT_SERVICES;
}

export function saveLocalServices(services: ServiceItemRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
}
