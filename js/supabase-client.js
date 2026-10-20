/**
 * SHARRIX STUDIOS — SUPABASE CLIENT & BACKEND INTEGRATION
 * Handles database operations, authentication, and graceful offline fallback
 */

import { CONFIG, isSupabaseConfigured } from './config.js';

let supabaseClient = null;

/**
 * Initialize or get Supabase Client instance
 */
export function getSupabase() {
  if (supabaseClient) return supabaseClient;

  if (isSupabaseConfigured() && window.supabase) {
    try {
      supabaseClient = window.supabase.createClient(
        CONFIG.SUPABASE_URL,
        CONFIG.SUPABASE_ANON_KEY,
        {
          auth: {
            persistSession: true,
            storageKey: 'sharrix_sb_auth',
            autoRefreshToken: true,
          }
        }
      );
      return supabaseClient;
    } catch (err) {
      console.warn('Supabase initialization failed, falling back to local storage:', err);
    }
  }

  return null;
}

// ====================================================================
// AUTHENTICATION HELPERS
// ====================================================================

/**
 * Sign in admin with email & password
 */
export async function adminSignIn(email, password) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  // Graceful Local Fallback for Demo / Setup Testing
  // Default master admin account: admin@sharrixstudios.com / sharrix2026
  if (
    (email.toLowerCase() === 'admin@sharrixstudios.com' && password === 'sharrix2026') ||
    (email.toLowerCase() === 'siddhant@sharrixstudios.com' && password === 'sharrix2026')
  ) {
    const mockSession = {
      user: {
        id: 'admin-local-master',
        email: email.toLowerCase(),
        role: 'superadmin',
        user_metadata: { full_name: 'Siddhant Kandalkar' }
      },
      access_token: 'mock-jwt-token-sharrix-demo',
      expires_at: Date.now() + 86400000,
    };
    localStorage.setItem(CONFIG.STORAGE_KEYS.AUTH_SESSION, JSON.stringify(mockSession));
    return { session: mockSession, user: mockSession.user };
  }

  throw new Error('Invalid email or password. (For initial setup/demo, use admin@sharrixstudios.com / sharrix2026)');
}

/**
 * Sign out admin
 */
export async function adminSignOut() {
  const sb = getSupabase();
  if (sb) {
    await sb.auth.signOut();
  }
  localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_SESSION);
  return { success: true };
}

/**
 * Get current admin session
 */
export async function getAdminSession() {
  const sb = getSupabase();
  if (sb) {
    const { data: { session } } = await sb.auth.getSession();
    if (session) return session;
  }

  // Check fallback storage session
  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.AUTH_SESSION);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (parsed && parsed.expires_at > Date.now()) {
        return parsed;
      }
    } catch (e) {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.AUTH_SESSION);
    }
  }
  return null;
}

// ====================================================================
// BOOKINGS API
// ====================================================================

/**
 * Generate unique human-readable booking reference
 * Format: SX-YYYYMMDD-XXXX (e.g. SX-20261021-9B4F)
 */
export function generateBookingReference(dateStr) {
  const cleanDate = (dateStr || new Date().toISOString().split('T')[0]).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SX-${cleanDate}-${rand}`;
}

/**
 * Create a new studio booking
 */
export async function createBooking(bookingData) {
  const reference = bookingData.reference || generateBookingReference(bookingData.booking_date);
  
  const payload = {
    reference,
    service: bookingData.service,
    booking_date: bookingData.booking_date,
    time_slot: bookingData.time_slot,
    duration: bookingData.duration || '2 Hours',
    customer_name: bookingData.customer_name.trim(),
    customer_phone: bookingData.customer_phone.trim(),
    customer_email: (bookingData.customer_email || '').trim() || null,
    project_notes: (bookingData.project_notes || '').trim() || null,
    status: 'Pending',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const sb = getSupabase();
  if (sb) {
    // 1. Check double booking
    const { data: existing } = await sb
      .from('bookings')
      .select('id')
      .eq('booking_date', payload.booking_date)
      .eq('time_slot', payload.time_slot)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);

    if (existing && existing.length > 0) {
      throw new Error(`The slot ${payload.time_slot} on ${payload.booking_date} has already been reserved.`);
    }

    const { data, error } = await sb.from('bookings').insert([payload]).select().single();
    if (error) throw error;
    return data;
  }

  // Fallback storage mode
  const localBookings = getLocalBookings();
  const conflict = localBookings.find(
    (b) => b.booking_date === payload.booking_date &&
           b.time_slot === payload.time_slot &&
           ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );

  if (conflict) {
    throw new Error(`The slot ${payload.time_slot} on ${payload.booking_date} has already been reserved.`);
  }

  payload.id = 'b_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  localBookings.unshift(payload);
  saveLocalBookings(localBookings);
  return payload;
}

/**
 * Fetch all bookings (Admin only)
 */
export async function getAllBookings(filters = {}) {
  const sb = getSupabase();
  if (sb) {
    let query = sb.from('bookings').select('*').order('created_at', { ascending: false });

    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    if (filters.service && filters.service !== 'all') {
      query = query.eq('service', filters.service);
    }
    if (filters.dateFrom) {
      query = query.gte('booking_date', filters.dateFrom);
    }
    if (filters.dateTo) {
      query = query.lte('booking_date', filters.dateTo);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  // Fallback
  let list = getLocalBookings();
  if (filters.status && filters.status !== 'all') {
    list = list.filter((b) => b.status === filters.status);
  }
  if (filters.service && filters.service !== 'all') {
    list = list.filter((b) => b.service === filters.service);
  }
  if (filters.dateFrom) {
    list = list.filter((b) => b.booking_date >= filters.dateFrom);
  }
  if (filters.dateTo) {
    list = list.filter((b) => b.booking_date <= filters.dateTo);
  }
  if (filters.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(
      (b) =>
        b.customer_name.toLowerCase().includes(q) ||
        b.reference.toLowerCase().includes(q) ||
        b.customer_phone.includes(q)
    );
  }
  return list;
}

/**
 * Get booking by unique reference (Customer tracking)
 */
export async function getBookingByRef(reference) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('bookings').select('*').eq('reference', reference).single();
    if (error) throw error;
    return data;
  }

  const local = getLocalBookings();
  return local.find((b) => b.reference === reference) || null;
}

/**
 * Update booking status (Admin only)
 */
export async function updateBookingStatus(id, newStatus, internalNotes = '') {
  const sb = getSupabase();
  if (sb) {
    const updateData = { status: newStatus, updated_at: new Date().toISOString() };
    if (internalNotes) updateData.internal_notes = internalNotes;

    const { data, error } = await sb.from('bookings').update(updateData).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  const list = getLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx !== -1) {
    list[idx].status = newStatus;
    if (internalNotes) list[idx].internal_notes = internalNotes;
    list[idx].updated_at = new Date().toISOString();
    saveLocalBookings(list);
    return list[idx];
  }
  throw new Error('Booking not found');
}

/**
 * Reschedule booking (Admin only)
 */
export async function rescheduleBooking(id, newDate, newSlot) {
  const sb = getSupabase();
  if (sb) {
    // Check conflicts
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
    return data;
  }

  const list = getLocalBookings();
  const idx = list.findIndex((b) => b.id === id);
  if (idx !== -1) {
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
  throw new Error('Booking not found');
}

/**
 * Check if a slot on a given date is available
 */
export async function checkSlotAvailability(dateStr, slot) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.rpc('check_slot_availability', {
      p_date: dateStr,
      p_slot: slot,
    });
    if (!error && typeof data === 'boolean') {
      return data;
    }

    // Direct check if RPC is not deployed yet
    const { data: booked } = await sb
      .from('bookings')
      .select('id')
      .eq('booking_date', dateStr)
      .eq('time_slot', slot)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);

    return !booked || booked.length === 0;
  }

  // Fallback
  const list = getLocalBookings();
  const taken = list.some(
    (b) =>
      b.booking_date === dateStr &&
      b.time_slot === slot &&
      ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
  );
  return !taken;
}

/**
 * Get all booked slots for a specific date
 */
export async function getBookedSlotsForDate(dateStr) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb
      .from('bookings')
      .select('time_slot')
      .eq('booking_date', dateStr)
      .in('status', ['Pending', 'Confirmed', 'In Progress']);

    if (!error && data) {
      return data.map((d) => d.time_slot);
    }
  }

  const list = getLocalBookings();
  return list
    .filter(
      (b) =>
        b.booking_date === dateStr &&
        ['Pending', 'Confirmed', 'In Progress'].includes(b.status)
    )
    .map((b) => b.time_slot);
}

// ====================================================================
// BLOCKED DATES & AVAILABILITY
// ====================================================================

export async function getBlockedDates() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('blocked_dates').select('*').order('blocked_date');
    if (!error && data) return data;
  }

  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.BLOCKED_DATES);
  return stored ? JSON.parse(stored) : [];
}

export async function blockDate(dateStr, reason = 'Studio Maintenance') {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('blocked_dates').insert([{ blocked_date: dateStr, reason }]).select().single();
    if (error) throw error;
    return data;
  }

  const list = await getBlockedDates();
  if (list.some((b) => b.blocked_date === dateStr)) {
    throw new Error('This date is already blocked.');
  }
  const item = { id: 'bd_' + Date.now(), blocked_date: dateStr, reason, created_at: new Date().toISOString() };
  list.push(item);
  localStorage.setItem(CONFIG.STORAGE_KEYS.BLOCKED_DATES, JSON.stringify(list));
  return item;
}

export async function unblockDate(id) {
  const sb = getSupabase();
  if (sb) {
    const { error } = await sb.from('blocked_dates').delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  let list = await getBlockedDates();
  list = list.filter((b) => b.id !== id && b.blocked_date !== id);
  localStorage.setItem(CONFIG.STORAGE_KEYS.BLOCKED_DATES, JSON.stringify(list));
  return true;
}

// ====================================================================
// ENQUIRIES / CONTACT MESSAGES
// ====================================================================

export async function createEnquiry(enquiry) {
  const payload = {
    name: enquiry.name.trim(),
    phone: enquiry.phone.trim(),
    email: (enquiry.email || '').trim() || null,
    service: enquiry.service || 'General Inquiry',
    message: enquiry.message.trim(),
    status: 'Unread',
    created_at: new Date().toISOString(),
  };

  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('enquiries').insert([payload]).select().single();
    if (error) throw error;
    return data;
  }

  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.ENQUIRIES);
  const list = stored ? JSON.parse(stored) : [];
  payload.id = 'enq_' + Date.now();
  list.unshift(payload);
  localStorage.setItem(CONFIG.STORAGE_KEYS.ENQUIRIES, JSON.stringify(list));
  return payload;
}

export async function getEnquiries() {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('enquiries').select('*').order('created_at', { ascending: false });
    if (!error && data) return data;
  }

  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.ENQUIRIES);
  return stored ? JSON.parse(stored) : [];
}

export async function updateEnquiryStatus(id, newStatus) {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from('enquiries').update({ status: newStatus }).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.ENQUIRIES);
  const list = stored ? JSON.parse(stored) : [];
  const idx = list.findIndex((e) => e.id === id);
  if (idx !== -1) {
    list[idx].status = newStatus;
    localStorage.setItem(CONFIG.STORAGE_KEYS.ENQUIRIES, JSON.stringify(list));
    return list[idx];
  }
  throw new Error('Enquiry not found');
}

// ====================================================================
// LOCAL STORAGE PERSISTENCE HELPERS
// ====================================================================

function getLocalBookings() {
  const stored = localStorage.getItem(CONFIG.STORAGE_KEYS.BOOKINGS);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {}
  }
  // Initialize with initial sample bookings for demonstration
  const initial = [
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
    }
  ];
  saveLocalBookings(initial);
  return initial;
}

function saveLocalBookings(bookings) {
  localStorage.setItem(CONFIG.STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
}
