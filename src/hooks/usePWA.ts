import { useEffect, useState, useCallback } from 'react';

interface PWAState {
  needRefresh: boolean;
  offlineReady: boolean;
  updateServiceWorker: (reload?: boolean) => Promise<void>;
}

export function usePWA(): PWAState {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let registration: ServiceWorkerRegistration | null = null;
    let refreshing = false;

    const init = async () => {
      registration = await navigator.serviceWorker.ready;

      // Detect when a new service worker is found
      registration.addEventListener('updatefound', () => {
        const newWorker = registration?.installing;
        if (!newWorker) return;

        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version is installed and waiting to activate
            setNeedRefresh(true);
          }
        });
      });

      // Listen for controller change (new SW takes control)
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      // Listen for messages from the service worker (vite-plugin-pwa)
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'UPDATE_AVAILABLE') {
          setNeedRefresh(true);
        }
      });

      // Check if already waiting
      if (registration.waiting) {
        setNeedRefresh(true);
      }

      // Check for offline ready
      if (registration.active?.state === 'activated') {
        setOfflineReady(true);
      }
    };

    init();

    return () => {
      // Cleanup if needed
    };
  }, []);

  const updateServiceWorker = useCallback(async (reload = true): Promise<void> => {
    if (!navigator.serviceWorker.controller) return;

    // Tell the waiting service worker to skip waiting and become active
    navigator.serviceWorker.controller.postMessage({ type: 'SKIP_WAITING' });

    if (reload) {
      // Wait for the new service worker to take control
      await new Promise<void>((resolve) => {
        const handler = () => resolve();
        navigator.serviceWorker.addEventListener('controllerchange', handler, { once: true });
      });
      window.location.reload();
    }
  }, []);

  return {
    needRefresh,
    offlineReady,
    updateServiceWorker,
  };
}

export function usePWAInstall() {
  // Keep the existing usePWAInstall for backwards compatibility
  const { needRefresh, offlineReady, updateServiceWorker } = usePWA();
  
  // Re-export the original usePWAInstall functionality
  // This is a simplified version - the full implementation is in usePWAInstall.ts
  return {
    needRefresh,
    offlineReady,
    updateServiceWorker,
    isInstallable: false,
    isInstalled: false,
    isIOS: false,
    install: async () => false,
    referenceSpots: [] as any,
    clearError: () => {},
    setManualReference: () => {},
    gpsStatus: 'idle' as const,
    errorMessage: null,
    permissionState: 'prompt' as const,
    requestGps: () => {},
    coords: null,
  };
}