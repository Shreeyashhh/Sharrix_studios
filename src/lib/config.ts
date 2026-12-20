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
}

export const STORAGE_KEYS = {
  BOOKINGS: 'sharrix_local_bookings',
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

export const DEFAULT_STUDIO: StudioProfile = {
  name: 'Sharrix Studios',
  tagline: 'Same Game, Different Level',
  phone: '+91 7507726146',
  directContact: '917507726146',
  email: 'contact@sharrixstudios.com',
  instagram: 'sharrixstudios',
  instagramUrl: 'https://instagram.com/sharrixstudios',
  address:
    'Ground Floor, Shri Hari Niwas, RNB School Road, Pawar Nagar, Samarth Colony, Thergaon, Pimpri-Chinchwad, Maharashtra – 411033',
  mapsUrl: 'https://maps.google.com/?q=Sharrix+Studios+Thergaon+Pimpri-Chinchwad',
  directionsUrl:
    'https://www.google.com/maps/dir//Thergaon,+Pimpri-Chinchwad,+Maharashtra+411033',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3781.365416248317!2d73.7820!3d18.6015!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2b9a7fbffffff%3A0x1234567890abcdef!2sThergaon%2C%20Pimpri-Chinchwad%2C%20Maharashtra%20411033!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  timeSlots: ['10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
  durations: [
    '1 Hour',
    '2 Hours',
    '3 Hours',
    '4 Hours',
    '5 Hours',
    '6 Hours',
    '7 Hours',
    '8 Hours',
    '8+ Hours (Custom Project)',
  ],
  defaultService: 'Music Production',
  pricing: {
    'Music Production': 4000,
    'Professional Recording': 1200,
    'Mix & Master': 2500,
    'Release & Streaming': 1500,
  },
};

export function getStudioProfile(): StudioProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<StudioProfile>;
      return {
        ...DEFAULT_STUDIO,
        ...saved,
        directContact: saved.directContact || DEFAULT_STUDIO.directContact,
      };
    }
  } catch {
    // ignore invalid localStorage data
  }
  return DEFAULT_STUDIO;
}

export function saveStudioProfile(partial: Partial<StudioProfile>): StudioProfile {
  const updated = { ...getStudioProfile(), ...partial };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
  return updated;
}

export function buildDirectMessageUrl(phone: string, text?: string): string {
  const clean = phone.replace(/\D/g, '');
  const normalized = clean.length === 10 ? `91${clean}` : clean;
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function getSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
  return {
    url: (localStorage.getItem(STORAGE_KEYS.SUPABASE_URL) || envUrl).trim(),
    anonKey: (localStorage.getItem(STORAGE_KEYS.SUPABASE_KEY) || envKey).trim(),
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
