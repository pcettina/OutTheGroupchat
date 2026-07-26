'use client';

import { useEffect, useState } from 'react';

/**
 * BeforeInstallPromptEvent is not in the standard TS lib DOM types.
 * Minimal shape for the fields we use.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Registers the service worker (production only) and renders a lightweight,
 * dismissible "Install" affordance when the browser offers `beforeinstallprompt`.
 *
 * Mounted once in the root layout. Renders nothing until the browser signals
 * the app is installable, so it has zero visual footprint in normal use.
 */
export function PwaManager() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register the service worker. Guarded to production so local dev HMR is
    // never shadowed by a cached shell.
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      const register = () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          /* SW registration is best-effort; app works without it. */
        });
      };
      if (document.readyState === 'complete') register();
      else window.addEventListener('load', register, { once: true });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!installEvent || dismissed) return null;

  const handleInstall = async () => {
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } finally {
      setInstallEvent(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Install OutTheGroupchat"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-otg-bg-dark/95 p-4 shadow-xl backdrop-blur"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-mark.svg" alt="" aria-hidden="true" className="h-10 w-10 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-otg-text-bright">Add OutTheGroupchat</p>
        <p className="truncate text-xs text-otg-text-bright/60">
          Install the app for one-tap plans.
        </p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="shrink-0 rounded-full bg-otg-text-bright px-4 py-1.5 text-sm font-medium text-otg-bg-dark"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install prompt"
        className="shrink-0 rounded-full px-2 py-1 text-otg-text-bright/50 hover:text-otg-text-bright"
      >
        ✕
      </button>
    </div>
  );
}
