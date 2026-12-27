import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const DISMISS_KEY = 'sharrix_pwa_dismissed_until';
const INSTALLED_KEY = 'sharrix_pwa_installed';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

interface PwaInstallContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isDismissed: boolean;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  dismissForSevenDays: () => void;
}

function checkIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
    if (window.matchMedia('(display-mode: window-controls-overlay)').matches) return true;
    if ((window.navigator as unknown as { standalone?: boolean }).standalone === true) return true;
    if (window.localStorage.getItem(INSTALLED_KEY) === 'true') return true;
  } catch {
    // ignore
  }
  return false;
}

function checkIsDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const until = Number(raw);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

export function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsInstalled());
  const [isDismissed, setIsDismissed] = useState<boolean>(() => checkIsDismissed());

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      // Intercept Chrome's default mini-infobar so we can present our branded popup
      e.preventDefault();
      if (checkIsInstalled()) {
        setIsInstalled(true);
        return;
      }
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      try {
        window.localStorage.setItem(INSTALLED_KEY, 'true');
        window.localStorage.removeItem(DISMISS_KEY);
      } catch {
        // ignore
      }
    };

    const displayModeMq = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    displayModeMq.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      displayModeMq.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        try {
          window.localStorage.setItem(INSTALLED_KEY, 'true');
        } catch {
          // ignore
        }
        return 'accepted';
      }
      // User closed Chrome's native dialog — respect for 7 days
      const until = Date.now() + SEVEN_DAYS_MS;
      try {
        window.localStorage.setItem(DISMISS_KEY, String(until));
      } catch {
        // ignore
      }
      setIsDismissed(true);
      return 'dismissed';
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const dismissForSevenDays = useCallback(() => {
    const until = Date.now() + SEVEN_DAYS_MS;
    try {
      window.localStorage.setItem(DISMISS_KEY, String(until));
    } catch {
      // ignore
    }
    setIsDismissed(true);
  }, []);

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      canInstall: Boolean(deferredPrompt) && !isInstalled,
      isInstalled,
      isDismissed,
      triggerInstall,
      dismissForSevenDays,
    }),
    [deferredPrompt, isInstalled, isDismissed, triggerInstall, dismissForSevenDays]
  );

  return <PwaInstallContext.Provider value={value}>{children}</PwaInstallContext.Provider>;
}

export function usePwaInstall(): PwaInstallContextValue {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) throw new Error('usePwaInstall must be used within PwaInstallProvider');
  return ctx;
}
