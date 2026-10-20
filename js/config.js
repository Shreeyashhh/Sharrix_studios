/**
 * SHARRIX STUDIOS — CONFIGURATION & ENVIRONMENT
 * "Same Game, Different Level"
 */

// Default configuration with fallback capability
export const CONFIG = {
  // Replace these with your actual Supabase project credentials in production
  // or via localStorage in admin settings without touching code!
  SUPABASE_URL: window.__ENV_SUPABASE_URL || localStorage.getItem('sharrix_supabase_url') || '',
  SUPABASE_ANON_KEY: window.__ENV_SUPABASE_ANON_KEY || localStorage.getItem('sharrix_supabase_anon_key') || '',
  
  // Studio Defaults
  STUDIO: {
    name: 'Sharrix Studios',
    tagline: 'Same Game, Different Level',
    phone: '+91 7507726146',
    whatsapp: '917507726146',
    email: 'contact@sharrixstudios.com',
    instagram: 'sharrixstudios',
    instagramUrl: 'https://instagram.com/sharrixstudios',
    address: 'Ground Floor, Shri Hari Niwas, RNB School Road, Pawar Nagar, Samarth Colony, Thergaon, Pimpri-Chinchwad, Maharashtra – 411033',
    mapsUrl: 'https://maps.google.com/?q=Sharrix+Studios+Thergaon+Pimpri-Chinchwad',
    timeSlots: ['10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
    durations: ['1 Hour', '2 Hours', '3 Hours', '4 Hours', '5 Hours', '6 Hours', '7 Hours', '8 Hours', '8+ Hours (Custom Project)'],
    defaultService: 'Music Production',
  },

  // Storage Keys for Offline / Fallback Mode (lets the site work smoothly even before DB setup!)
  STORAGE_KEYS: {
    BOOKINGS: 'sharrix_local_bookings',
    BLOCKED_DATES: 'sharrix_local_blocked_dates',
    SERVICES: 'sharrix_local_services',
    GALLERY: 'sharrix_local_gallery',
    ENQUIRIES: 'sharrix_local_enquiries',
    SETTINGS: 'sharrix_local_settings',
    AUTH_SESSION: 'sharrix_admin_session',
  }
};

/**
 * Check if live Supabase is configured
 */
export function isSupabaseConfigured() {
  const url = CONFIG.SUPABASE_URL.trim();
  const key = CONFIG.SUPABASE_ANON_KEY.trim();
  return Boolean(url && key && url.startsWith('http') && key.length > 20);
}

/**
 * Save new Supabase credentials from admin panel
 */
export function updateSupabaseConfig(url, key) {
  CONFIG.SUPABASE_URL = url.trim();
  CONFIG.SUPABASE_ANON_KEY = key.trim();
  localStorage.setItem('sharrix_supabase_url', CONFIG.SUPABASE_URL);
  localStorage.setItem('sharrix_supabase_anon_key', CONFIG.SUPABASE_ANON_KEY);
}
