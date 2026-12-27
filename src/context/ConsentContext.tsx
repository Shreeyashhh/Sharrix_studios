import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const CONSENT_STORAGE_KEY = 'sharrix_cookie_consent_v1';
export const CONSENT_VERSION = 1;

export interface ConsentPreferences {
  version: number;
  decided: boolean;
  necessary: true;
  mediaEmbeds: boolean;
  analytics: boolean;
  updatedAt: string;
}

interface ConsentContextValue {
  preferences: ConsentPreferences;
  hasDecided: boolean;
  isBannerVisible: boolean;
  isPreferencesOpen: boolean;
  acceptAll: () => void;
  rejectOptional: () => void;
  savePreferences: (partial: { mediaEmbeds: boolean; analytics: boolean }) => void;
  allowMediaEmbeds: () => void;
  openPreferences: () => void;
  closePreferences: () => void;
  resetConsent: () => void;
}

const DEFAULT_PREFERENCES: ConsentPreferences = {
  version: CONSENT_VERSION,
  decided: false,
  necessary: true,
  mediaEmbeds: false,
  analytics: false,
  updatedAt: '',
};

function readStoredConsent(): ConsentPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (parsed.version !== CONSENT_VERSION || typeof parsed.decided !== 'boolean') {
      return DEFAULT_PREFERENCES;
    }
    return {
      version: CONSENT_VERSION,
      decided: parsed.decided,
      necessary: true,
      mediaEmbeds: Boolean(parsed.mediaEmbeds),
      analytics: Boolean(parsed.analytics),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function writeStoredConsent(prefs: ConsentPreferences): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota or privacy-mode errors
  }
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<ConsentPreferences>(() => readStoredConsent());
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  // Sync consent choice across browser tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONSENT_STORAGE_KEY) {
        setPreferences(readStoredConsent());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = useCallback((next: { mediaEmbeds: boolean; analytics: boolean }) => {
    const updated: ConsentPreferences = {
      version: CONSENT_VERSION,
      decided: true,
      necessary: true,
      mediaEmbeds: Boolean(next.mediaEmbeds),
      analytics: Boolean(next.analytics),
      updatedAt: new Date().toISOString(),
    };
    setPreferences(updated);
    writeStoredConsent(updated);
    setIsPreferencesOpen(false);
  }, []);

  const acceptAll = useCallback(() => {
    persist({ mediaEmbeds: true, analytics: true });
  }, [persist]);

  const rejectOptional = useCallback(() => {
    persist({ mediaEmbeds: false, analytics: false });
  }, [persist]);

  const savePreferences = useCallback(
    (partial: { mediaEmbeds: boolean; analytics: boolean }) => {
      persist(partial);
    },
    [persist]
  );

  const allowMediaEmbeds = useCallback(() => {
    persist({ mediaEmbeds: true, analytics: preferences.analytics });
  }, [persist, preferences.analytics]);

  const openPreferences = useCallback(() => {
    setIsPreferencesOpen(true);
  }, []);

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false);
  }, []);

  const resetConsent = useCallback(() => {
    try {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setPreferences(DEFAULT_PREFERENCES);
    setIsPreferencesOpen(false);
  }, []);

  const value = useMemo<ConsentContextValue>(
    () => ({
      preferences,
      hasDecided: preferences.decided,
      isBannerVisible: !preferences.decided && !isPreferencesOpen,
      isPreferencesOpen,
      acceptAll,
      rejectOptional,
      savePreferences,
      allowMediaEmbeds,
      openPreferences,
      closePreferences,
      resetConsent,
    }),
    [
      preferences,
      isPreferencesOpen,
      acceptAll,
      rejectOptional,
      savePreferences,
      allowMediaEmbeds,
      openPreferences,
      closePreferences,
      resetConsent,
    ]
  );

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within ConsentProvider');
  return ctx;
}
