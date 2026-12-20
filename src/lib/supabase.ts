import type { SupabaseClient } from '@supabase/supabase-js';
import { getStudioProfile, getSupabaseConfig, isSupabaseConfigured, STORAGE_KEYS } from './config';

export interface BookingRecord {
  id: string;
  reference: string;
  service: string;
  booking_date: string;
  time_slot: string;
  duration: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  project_notes: string | null;
  internal_notes?: string | null;
  status: 'Pending' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled' | string;
  estimated_amount?: number;
  created_at: string;
  updated_at: string;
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
    id: 'srv_1',
    number: '01',
    title: 'Music Production',
    intro: 'Turning your ideas into professional, release-ready songs.',
    description:
      'From lyrics, melodies, or simple voice notes, we produce full professional tracks with modern sound design, arrangements, beatmaking, and industry-standard quality ready for release across all streaming platforms.',
    features: [
      'Custom Beat & Arrangement',
      'Modern Sound Design & Synths',
      'Song Structure & Composition',
      'Full Multi-track Stems Export',
    ],
    is_popular: false,
    is_active: true,
  },
  {
    id: 'srv_2',
    number: '02',
    title: 'Professional Recording',
    intro: 'Record vocals in an acoustically treated booth.',
    description:
      'Utilizing the world-renowned Neumann TLM 103 Condenser Microphone, receive expert guidance to capture your best emotional and vocal performance for Songs, Covers, Voiceovers, and Instagram Reels.',
    features: [
      'Neumann TLM 103 Mic Capture',
      'Acoustically Isolated Vocal Booth',
      'Vocal Coaching & Tuning Support',
      'High-Res Audio Export (24-bit/96kHz)',
    ],
    is_popular: true,
    is_active: true,
  },
  {
    id: 'srv_3',
    number: '03',
    title: 'Mix & Master',
    intro: 'Industry Standard Sound Balance & Polish.',
    description:
      'Balance, enhance, and polish your raw tracks into powerful, clean, streaming-ready sound across Spotify, Apple Music, YouTube, and club audio systems with precise EQ, compression, and loudness mastering.',
    features: [
      'Surgical EQ & Dynamic Compression',
      'Vocal Cleaning & Pitch Correction',
      'Stereo Imaging & Spatial Width',
      'Streaming Loudness Optimization (LUFS)',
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

/**
 * Dynamically imports @supabase/supabase-js only when configured,
 * keeping the public initial bundle super lightweight.
 */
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

export function calculateBookingFee(service: string, duration?: string): number {
  const hoursMatch = (duration || '').match(/\d+/);
  const hours = hoursMatch ? parseInt(hoursMatch[0], 10) : 2;
  const rates = getStudioProfile().pricing;

  if (service === 'Professional Recording') {
    return hours * (rates['Professional Recording'] || 1200);
  }
  if (service === 'Music Production') {
    const base = rates['Music Production'] || 4000;
    return hours > 2 ? base + (hours - 2) * 800 : base;
  }
  if (service === 'Mix & Master') {
    return rates['Mix & Master'] || 2500;
  }
  return hours * 1000;
}

// ====================================================================
// AUTHENTICATION
// ====================================================================
export async function adminSignIn(email: string, password: string): Promise<{ session: AdminSession }> {
  const sb = await getSupabase();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { session: data.session as unknown as AdminSession };
  }

  if (
    (email.toLowerCase() === 'admin@sharrixstudios.com' && password === 'sharrix2026') ||
    (email.toLowerCase() === 'siddhant@sharrixstudios.com' && password === 'sharrix2026')
  ) {
    const mockSession: AdminSession = {
      user: {
        id: 'admin-local-master',
        email: email.toLowerCase(),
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
    'Invalid email or password. (For initial setup/demo, use admin@sharrixstudios.com / sharrix2026)'
  );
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
// LOCAL BOOKINGS HELPERS
// ====================================================================
function getLocalBookings(): BookingRecord[] {
  const stored = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
  if (stored) {
    try {
      return JSON.parse(stored) as BookingRecord[];
    } catch {
      // fall through to seed
    }
  }
  const initial: BookingRecord[] = [
    {
      id: 'b_sample_1',
      reference: 'SX-20261022-AD42',
      service: 'Professional Recording',
      booking_date: new Date(Date.now() + 86400000).toISOString().split('T')[0],
      time_slot: '02:00 PM',
      duration: '3 Hours',
      customer_name: 'Aditya Deshmukh',
      customer_phone: '+91 9822334455',
      customer_email: 'aditya.music@gmail.com',
      project_notes: 'Acoustic vocal recording for upcoming Hindi indie single',
      status: 'Confirmed',
      created_at: new Date(Date.now() - 3600000 * 4).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 2).toISOString(),
    },
    {
      id: 'b_sample_2',
      reference: 'SX-20261023-SP89',
      service: 'Music Production',
      booking_date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      time_slot: '10:00 AM',
      duration: '4 Hours',
      customer_name: 'Sneha Patil',
      customer_phone: '+91 9766554433',
      customer_email: 'sneha.patil@yahoo.com',
      project_notes: 'Converting rough voice note melodies into full Spotify production',
      status: 'Pending',
      created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 12).toISOString(),
    },
    {
      id: 'b_sample_3',
      reference: 'SX-20261024-VK11',
      service: 'Mix & Master',
      booking_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      time_slot: '04:00 PM',
      duration: '2 Hours',
      customer_name: 'Vikram Kulkarni',
      customer_phone: '+91 9422001122',
      customer_email: 'vikram.kulkarni@outlook.com',
      project_notes: 'Stem mixing and LUFS loudness mastering for 5-track hip hop EP',
      status: 'In Progress',
      created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
      updated_at: new Date(Date.now() - 3600000 * 6).toISOString(),
    },
  ];
  saveLocalBookings(initial);
  return initial;
}

function saveLocalBookings(list: BookingRecord[]): void {
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(list));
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
// BOOKINGS API
// ====================================================================
export async function createBooking(input: {
  reference?: string;
  service: string;
  booking_date: string;
  time_slot: string;
  duration?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  project_notes?: string;
  status?: string;
  estimated_amount?: number | null;
}): Promise<BookingRecord> {
  const reference = input.reference || generateBookingReference(input.booking_date);
  const estimatedAmount =
    input.estimated_amount !== undefined && input.estimated_amount !== null
      ? Number(input.estimated_amount)
      : calculateBookingFee(input.service, input.duration || '2 Hours');

  const payload: Omit<BookingRecord, 'id'> = {
    reference,
    service: input.service,
    booking_date: input.booking_date,
    time_slot: input.time_slot,
    duration: input.duration || '2 Hours',
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    customer_email: (input.customer_email || '').trim() || null,
    project_notes: (input.project_notes || '').trim() || null,
    status: input.status || 'Pending',
    estimated_amount: estimatedAmount,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const closedSlots = await getClosedSlotsForDate(payload.booking_date);
  if (closedSlots.includes(payload.time_slot)) {
    throw new Error(
      `The slot ${payload.time_slot} on ${payload.booking_date} is currently closed by studio administration.`
    );
  }

  const sb = await getSupabase();
  if (sb) {
    const { data: existing } = await sb
      .from('bookings')
      .select('id')
      .eq('booking_date', payload.booking_date)
      .eq('time_slot', payload.time_slot)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);

    if (existing && existing.length > 0) {
      throw new Error(
        `The slot ${payload.time_slot} on ${payload.booking_date} has already been reserved.`
      );
    }

    const { data, error } = await sb.from('bookings').insert([payload]).select().single();
    if (error) throw error;
    return data as BookingRecord;
  }

  const localBookings = getLocalBookings();
  const conflict = localBookings.find(
    (b) =>
      b.booking_date === payload.booking_date &&
      b.time_slot === payload.time_slot &&
      ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );
  if (conflict) {
    throw new Error(
      `The slot ${payload.time_slot} on ${payload.booking_date} has already been reserved.`
    );
  }

  const created: BookingRecord = {
    ...payload,
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };
  localBookings.unshift(created);
  saveLocalBookings(localBookings);
  return created;
}

export async function getAllBookings(filters: {
  status?: string;
  service?: string;
  dateFrom?: string;
  dateTo?: string;
} = {}): Promise<BookingRecord[]> {
  const sb = await getSupabase();
  if (sb) {
    let query = sb.from('bookings').select('*').order('created_at', { ascending: false });
    if (filters.status && filters.status !== 'all') query = query.eq('status', filters.status);
    if (filters.service && filters.service !== 'all') query = query.eq('service', filters.service);
    if (filters.dateFrom) query = query.gte('booking_date', filters.dateFrom);
    if (filters.dateTo) query = query.lte('booking_date', filters.dateTo);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as BookingRecord[];
  }

  let list = getLocalBookings();
  if (filters.status && filters.status !== 'all') list = list.filter((b) => b.status === filters.status);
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
  newSlot: string
): Promise<BookingRecord> {
  const sb = await getSupabase();
  if (sb) {
    const { data: conflict } = await sb
      .from('bookings')
      .select('id')
      .eq('booking_date', newDate)
      .eq('time_slot', newSlot)
      .neq('id', id)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);

    if (conflict && conflict.length > 0) {
      throw new Error(`The slot ${newSlot} on ${newDate} is already reserved.`);
    }

    const { data, error } = await sb
      .from('bookings')
      .update({ booking_date: newDate, time_slot: newSlot, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as BookingRecord;
  }

  const list = getLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx === -1) throw new Error('Booking not found');
  const conflict = list.find(
    (b) =>
      b.id !== id &&
      b.booking_date === newDate &&
      b.time_slot === newSlot &&
      ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );
  if (conflict) {
    throw new Error(`The slot ${newSlot} on ${newDate} is already reserved.`);
  }
  list[idx].booking_date = newDate;
  list[idx].time_slot = newSlot;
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

// ====================================================================
// SLOTS & BLOCKED DATES
// ====================================================================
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
    if (shouldCloseAll) {
      await closeSlot(dateStr, slot, reason);
    } else {
      await openSlot(dateStr, slot);
    }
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

export async function blockDate(dateStr: string, reason = 'Studio Maintenance'): Promise<BlockedDateRecord> {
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
      if (!error && data && data.length > 0) {
        items = data as GalleryItemRecord[];
      }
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
