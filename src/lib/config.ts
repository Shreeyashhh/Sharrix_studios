import { buildUpiUri, DEFAULT_HOURLY_RATE } from './booking-math';

export interface PaymentConfig {
  upiId: string;
  businessName: string;
  hourlyRate: number;
  taxPercent: number;
  gstin: string;
  invoicePrefix: string;
}

export interface StudioProfile {
  name: string;
  tagline: string;
  phone: string;
  directContact: string;
  email: string;
  instagram: string;
  instagramUrl: string;
  address: string;
  mapsUrl: string;
  directionsUrl: string;
  mapEmbedUrl: string;
  timeSlots: string[];
  durations: string[];
  defaultService: string;
  pricing: Record<string, number>;
  payment: PaymentConfig;
}

export const STORAGE_KEYS = {
  BOOKINGS: 'sharrix_local_bookings',
  PAYMENTS: 'sharrix_local_payments',
  INVOICES: 'sharrix_local_invoices',
  INVOICE_COUNTERS: 'sharrix_local_invoice_counters',
  BLOCKED_DATES: 'sharrix_local_blocked_dates',
  BLOCKED_SLOTS: 'sharrix_local_blocked_slots',
  SERVICES: 'sharrix_local_services',
  GALLERY: 'sharrix_local_gallery',
  ENQUIRIES: 'sharrix_local_enquiries',
  SETTINGS: 'sharrix_local_settings',
  AUTH_SESSION: 'sharrix_admin_session',
  ADMIN_THEME: 'sharrix_admin_theme',
  SUPABASE_URL: 'sharrix_supabase_url',
  SUPABASE_KEY: 'sharrix_supabase_anon_key',
} as const;

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  upiId:
    (import.meta.env.VITE_STUDIO_UPI_ID as string | undefined)?.trim() ||
    '7507726146@okbizaxis',
  businessName:
    (import.meta.env.VITE_STUDIO_UPI_NAME as string | undefined)?.trim() ||
    'Sharrix Studios',
  hourlyRate: DEFAULT_HOURLY_RATE,
  taxPercent: 0,
  gstin: '',
  invoicePrefix: 'SHX-INV',
};

export const DEFAULT_STUDIO: StudioProfile = {
  name: 'Sharrix Studios',
  tagline: 'Same Game, Different Level',
  phone: '+91 7507726146',
  directContact: '917507726146',
  email: 'sharrixstudios@gmail.com',
  instagram: 'sharrixstudios',
  instagramUrl: 'https://instagram.com/sharrixstudios',
  address:
    'Ground Floor, Shri Hari Niwas, RNB School Road, Pawar Nagar, Samarth Colony, Thergaon, Pimpri-Chinchwad, Maharashtra – 411033',
  mapsUrl: 'https://maps.google.com/?q=Sharrix+Studios+Thergaon+Pimpri-Chinchwad',
  directionsUrl:
    'https://www.google.com/maps/dir/18.6305786,73.7544707/Sharrix+Studios,+RNB+School+Rd,+Pawar+Nagar,+Samarth+Colony,+Thergaon,+Pimpri-Chinchwad,+Maharashtra+411033/@18.6229332,73.7360171,15z/data=!4m8!4m7!1m0!1m5!1m1!1s0x3bc2c1c8734bbbcf:0xf698b89c88c7f64e!2m2!1d73.7755141!2d18.6071799?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3781.2642733862435!2d73.77294247614321!3d18.607179482503927!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2c1c8734bbbcf%3A0xf698b89c88c7f64e!2sSharrix%20Studios!5e0!3m2!1sen!2sin!4v1798109873731!5m2!1sen!2sin',
  timeSlots: [
    '10:00 AM',
    '11:00 AM',
    '12:00 PM',
    '01:00 PM',
    '02:00 PM',
    '03:00 PM',
    '04:00 PM',
    '05:00 PM',
    '06:00 PM',
    '07:00 PM',
    '08:00 PM',
    '09:00 PM',
  ],
  durations: [
    '1 Hour',
    '2 Hours',
    '3 Hours',
    '4 Hours',
    '5 Hours',
    '6 Hours',
    '7 Hours',
    '8 Hours',
  ],
  defaultService: 'Recording Sessions',
  pricing: {
    'Recording Sessions': DEFAULT_HOURLY_RATE,
    'Professional Recording': DEFAULT_HOURLY_RATE,
    'Mix & Master': 2500,
    'Release & Streaming': 1500,
  },
  payment: DEFAULT_PAYMENT_CONFIG,
};

export function getStudioProfile(): StudioProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<StudioProfile>;
      const mergedPayment: PaymentConfig = {
        ...DEFAULT_PAYMENT_CONFIG,
        ...(saved.payment || {}),
      };
      return {
        ...DEFAULT_STUDIO,
        ...saved,
        email:
          !saved.email || saved.email === 'contact@sharrixstudios.com'
            ? DEFAULT_STUDIO.email
            : saved.email,
        directContact: saved.directContact || DEFAULT_STUDIO.directContact,
        payment: mergedPayment,
      };
    }
  } catch {
    // ignore invalid localStorage data
  }
  return DEFAULT_STUDIO;
}

export function saveStudioProfile(partial: Partial<StudioProfile>): StudioProfile {
  const current = getStudioProfile();
  const updated: StudioProfile = {
    ...current,
    ...partial,
    payment: partial.payment ? { ...current.payment, ...partial.payment } : current.payment,
  };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
  return updated;
}

export function getPaymentConfig(): PaymentConfig {
  const cfg = getStudioProfile().payment;
  return {
    ...cfg,
    upiId: (cfg.upiId || '').trim() || DEFAULT_PAYMENT_CONFIG.upiId,
  };
}

export function buildDirectMessageUrl(phone: string, text?: string): string {
  const clean = phone.replace(/\D/g, '');
  const normalized = clean.length === 10 ? `91${clean}` : clean;
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function isLocalHostOrigin(): boolean {
  if (typeof window === 'undefined' || !window.location?.hostname) return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host.endsWith('.local');
}

/**
 * Public HTTPS QR code image URL encoding the exact UPI payment URI.
 * Opens reliably on any client phone inside WhatsApp even while admin runs on localhost!
 */
export function buildPublicQrImageUrl(upiUri: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=520x520&margin=16&color=342A23&bgcolor=FFFFFF&data=${encodeURIComponent(upiUri)}`;
}

/**
 * Generates a clickable HTTPS payment launcher link (safe & tappable in WhatsApp)
 * that auto-opens the client's UPI app with the studio UPI ID and exact amount prefilled.
 */
export function buildQrOnlyWhatsAppUrl(params: {
  phone: string;
  customerName: string;
  reference: string;
  grandTotal: number;
  upiId?: string;
  studioName?: string;
}): string {
  const upiId = (params.upiId || getPaymentConfig().upiId || '7507726146@okbizaxis').trim();
  const studioName = params.studioName || getStudioProfile().name;
  const formattedAmt = `₹${Number(params.grandTotal).toLocaleString('en-IN', {
    minimumFractionDigits: params.grandTotal % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
  const upiUri = buildUpiUri({
    upiId,
    businessName: studioName,
    amount: params.grandTotal,
    bookingRef: params.reference,
  });
  const qrImageUrl = buildPublicQrImageUrl(upiUri);
  const message = `Hello ${params.customerName},
Here is your UPI QR Code for ${studioName} Booking ${params.reference} (${formattedAmt}):

QR Code Image:
${qrImageUrl}

Direct UPI Link (auto-filled ${formattedAmt}):
${upiUri}

UPI ID: ${upiId}`;
  return buildDirectMessageUrl(params.phone, message);
}

export function buildHostedPaymentUrl(params: {
  reference: string;
  amount: number;
  customerName?: string;
  service?: string;
  bookingDate?: string;
  timeSlot?: string;
  durationHours?: number;
  hourlyRate?: number;
}): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sharrixstudios.com';
  const query = new URLSearchParams({
    ref: params.reference,
    am: (Number(params.amount) || 0).toFixed(2),
  });
  if (params.customerName) query.set('name', params.customerName);
  if (params.service) query.set('service', params.service);
  if (params.bookingDate) query.set('date', params.bookingDate);
  if (params.timeSlot) query.set('slot', params.timeSlot);
  if (params.durationHours) query.set('hrs', String(params.durationHours));
  if (params.hourlyRate) query.set('rate', String(params.hourlyRate));
  return `${origin}/pay?${query.toString()}`;
}

export function buildPaymentLinkWhatsAppUrl(params: {
  phone: string;
  customerName: string;
  reference: string;
  service: string;
  bookingDate: string;
  timeSlot: string;
  endTime: string;
  durationLabel: string;
  durationHours: number;
  hourlyRate: number;
  grandTotal: number;
  upiId?: string;
  studioName?: string;
}): string {
  const upiId = (params.upiId || getPaymentConfig().upiId || '7507726146@okbizaxis').trim();
  const studioName = params.studioName || getStudioProfile().name;
  const formattedAmt = `₹${Number(params.grandTotal).toLocaleString('en-IN', {
    minimumFractionDigits: params.grandTotal % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
  const upiUri = buildUpiUri({
    upiId,
    businessName: studioName,
    amount: params.grandTotal,
    bookingRef: params.reference,
  });
  const qrImageUrl = buildPublicQrImageUrl(upiUri);
  const payUrl = isLocalHostOrigin()
    ? ''
    : buildHostedPaymentUrl({
        reference: params.reference,
        amount: params.grandTotal,
        customerName: params.customerName,
        service: params.service,
        bookingDate: params.bookingDate,
        timeSlot: params.timeSlot,
        durationHours: params.durationHours,
        hourlyRate: params.hourlyRate,
      });

  const message = `Hello ${params.customerName},
Your ${params.service} booking at ${studioName} is received!

Booking ID: ${params.reference}
Date: ${params.bookingDate}
Time: ${params.timeSlot} – ${params.endTime} (${params.durationLabel})
Grand Total: ${formattedAmt}

Direct UPI Payment Link (auto-filled ${formattedAmt}):
${upiUri}

View Scannable UPI QR Code (works on any phone):
${qrImageUrl}${payUrl ? `\n\nPayment Page:\n${payUrl}` : ''}

UPI ID: ${upiId}

After paying, please reply with your 12-digit UTR / transaction reference so we can verify your payment and send your official PDF invoice.`;

  return buildDirectMessageUrl(params.phone, message);
}

export function buildPaymentReminderWhatsAppUrl(params: {
  phone: string;
  customerName: string;
  reference: string;
  service: string;
  bookingDate: string;
  timeSlot: string;
  endTime: string;
  durationLabel: string;
  durationHours: number;
  hourlyRate: number;
  grandTotal: number;
  upiId?: string;
  studioName?: string;
}): string {
  const upiId = (params.upiId || getPaymentConfig().upiId || '7507726146@okbizaxis').trim();
  const studioName = params.studioName || getStudioProfile().name;
  const formattedAmt = `₹${Number(params.grandTotal).toLocaleString('en-IN', {
    minimumFractionDigits: params.grandTotal % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
  const upiUri = buildUpiUri({
    upiId,
    businessName: studioName,
    amount: params.grandTotal,
    bookingRef: params.reference,
  });
  const qrImageUrl = buildPublicQrImageUrl(upiUri);
  const payUrl = isLocalHostOrigin()
    ? ''
    : buildHostedPaymentUrl({
        reference: params.reference,
        amount: params.grandTotal,
        customerName: params.customerName,
        service: params.service,
        bookingDate: params.bookingDate,
        timeSlot: params.timeSlot,
        durationHours: params.durationHours,
        hourlyRate: params.hourlyRate,
      });

  const message = `Hello ${params.customerName},
This is a friendly payment reminder from ${studioName} for your upcoming session.

Booking ID: ${params.reference}
Date: ${params.bookingDate}
Time: ${params.timeSlot} – ${params.endTime} (${params.durationLabel})
Pending Amount: ${formattedAmt}

Direct UPI Payment Link (auto-filled ${formattedAmt}):
${upiUri}

View Scannable UPI QR Code:
${qrImageUrl}${payUrl ? `\n\nPayment Page:\n${payUrl}` : ''}

UPI ID: ${upiId}

Please complete payment and share your UTR / transaction reference so we can confirm your slot and send your PDF invoice. Thank you!`;

  return buildDirectMessageUrl(params.phone, message);
}

export function getSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || '').trim();
  const envKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '').trim();
  const storedUrl = (localStorage.getItem(STORAGE_KEYS.SUPABASE_URL) || '').trim();
  const storedKey = (localStorage.getItem(STORAGE_KEYS.SUPABASE_KEY) || '').trim();
  // Prefer valid stored override, otherwise fall back to build-time .env / Netlify env vars
  const useStored =
    Boolean(storedUrl && storedKey && storedUrl.startsWith('http') && storedKey.length > 20);
  return {
    url: useStored ? storedUrl : envUrl,
    anonKey: useStored ? storedKey : envKey,
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey && url.startsWith('http') && anonKey.length > 20);
}

export function updateSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, url.trim());
  localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, anonKey.trim());
}
