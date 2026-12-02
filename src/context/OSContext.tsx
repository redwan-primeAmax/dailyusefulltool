import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppId,
  DeviceSettings,
  InstalledAppRecord,
  OSRoute,
  ScreenId,
  ToastMessage,
} from '../types';
import { DEFAULT_DEVICE, SETTINGS_KEYS, appService, seedIfFirstRun, settingsService } from '../db/trackerService';
import { useIndexedDB } from '../hooks/useIndexedDB';
import {
  DEFAULT_DOCUMENT_TITLE,
  formatAppHash,
  getAppRouteMeta,
  parseAppHash,
} from '../utils/appRouting';
import { uid } from '../utils/format';

interface OSContextValue {
  ready: boolean;
  booted: boolean;
  persistent: boolean;
  installed: AppId[];
  installedMap: Record<AppId, InstalledAppRecord>;
  installing: Partial<Record<AppId, number>>;
  route: OSRoute | null;
  stack: OSRoute[];
  device: DeviceSettings;
  toasts: ToastMessage[];
  shadeOpen: boolean;
  immersive: boolean;
  recent: AppId[];
  launchApp: (appId: AppId) => void;
  openScreen: (appId: AppId, screen: ScreenId) => void;
  goBack: () => void;
  goHome: () => void;
  install: (appId: AppId, version: string, durationMs?: number) => Promise<void>;
  uninstall: (appId: AppId) => Promise<void>;
  setDevice: (patch: Partial<DeviceSettings>) => void;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  setShadeOpen: (open: boolean) => void;
  setImmersive: (next: boolean) => void;
  pushRecent: (appId: AppId) => void;
  clearRecents: () => void;
  /** Re-reads installed apps + device prefs from IndexedDB. */
  refresh: () => Promise<void>;
}

const OSContext = createContext<OSContextValue | null>(null);

/**
 * Core apps are derived from a static list to avoid circular dependencies
 * with the app registry.
 */
const CORE_APPS: AppId[] = ['store', 'backup'];

function replaceLocationHash(nextHash: string) {
  if (typeof window === 'undefined') return;
  const targetUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
  window.history.replaceState(null, '', targetUrl);
}

function pushLocationHash(nextHash: string) {
  if (typeof window === 'undefined') return;
  const targetUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
  window.history.pushState(null, '', targetUrl);
}

function buildRouteStack(appId: AppId, screen: ScreenId): OSRoute[] {
  if (screen === 'settings') {
    return [
      { appId, screen: 'main', key: `${appId}-main-${uid()}` },
      { appId, screen: 'settings', key: `${appId}-settings-${uid()}` },
    ];
  }
  return [{ appId, screen: 'main', key: `${appId}-main-${uid()}` }];
}

export function OSProvider({ children }: { children: ReactNode }) {
  const { ready, persistent } = useIndexedDB();
  const [booted, setBooted] = useState(false);
  const [installed, setInstalled] = useState<InstalledAppRecord[]>([]);
  const [installing, setInstalling] = useState<Partial<Record<AppId, number>>>({});
  const [stack, setStack] = useState<OSRoute[]>([]);
  const [device, setDeviceState] = useState<DeviceSettings>(DEFAULT_DEVICE);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [shadeOpen, setShadeOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [recent, setRecent] = useState<AppId[]>([]);

  const timers = useRef<number[]>([]);
  const installedRef = useRef<InstalledAppRecord[]>([]);
  const stackRef = useRef<OSRoute[]>([]);
  const applyingFromUrlRef = useRef(false);
  const autoInstallingRef = useRef<Set<AppId>>(new Set());

  installedRef.current = installed;
  stackRef.current = stack;

  /* ----------------------------- toasts ---------------------------- */

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      // Release the handle so the array cannot grow without bound.
      timers.current = timers.current.filter((t) => t !== timer);
    }, 2800);
    timers.current.push(timer);
  }, []);

  /* --------------------------- navigation -------------------------- */

  const pushRecent = useCallback((appId: AppId) => {
    setRecent((prev) => {
      const next = [appId, ...prev.filter((id) => id !== appId)];
      return next.slice(0, 4);
    });
  }, []);

  const clearRecents = useCallback(() => setRecent([]), []);

  const launchApp = useCallback(
    (appId: AppId) => {
      setShadeOpen(false);
      pushRecent(appId);
      // Re-launching the app that is already in focus must not stack a second
      // instance, otherwise the back button appears to do nothing.
      setStack((prev) => {
        const top = prev[prev.length - 1];
        if (top && top.appId === appId && top.screen === 'main') return prev;
        return [...prev, { appId, screen: 'main', key: `${appId}-main-${uid()}` }];
      });
    },
    [pushRecent],
  );

  const openScreen = useCallback((appId: AppId, screen: ScreenId) => {
    setShadeOpen(false);
    setStack((prev) => {
      if (prev.length === 0) return [{ appId, screen, key: `${appId}-${screen}-${uid()}` }];
      const top = prev[prev.length - 1];
      if (top.appId === appId && top.screen === screen) return prev;
      return [...prev, { appId, screen, key: `${appId}-${screen}-${uid()}` }];
    });
  }, []);

  const goBack = useCallback(() => {
    setStack((prev) => prev.slice(0, -1));
  }, []);

  const goHome = useCallback(() => {
    setShadeOpen(false);
    setStack([]);
  }, []);

  /* ---------------------- deep-link resolution --------------------- */

  const ensureInstalledSilently = useCallback(
    async (
      appId: AppId,
      knownRecords: InstalledAppRecord[],
    ): Promise<{ records: InstalledAppRecord[]; autoInstalled: boolean }> => {
      if (CORE_APPS.includes(appId) || knownRecords.some((r) => r.appId === appId)) {
        return { records: knownRecords, autoInstalled: false };
      }
      const meta = getAppRouteMeta(appId);
      if (!meta) return { records: knownRecords, autoInstalled: false };

      if (autoInstallingRef.current.has(appId)) {
        return { records: knownRecords, autoInstalled: false };
      }
      autoInstallingRef.current.add(appId);
      try {
        const record = await appService.install({ id: appId, version: meta.version });
        const nextRecords = [...knownRecords.filter((r) => r.appId !== appId), record];
        installedRef.current = nextRecords;
        setInstalled(nextRecords);
        return { records: nextRecords, autoInstalled: true };
      } catch (error) {
        console.warn('[os] auto-install failed for deep link', appId, error);
        return { records: knownRecords, autoInstalled: false };
      } finally {
        autoInstallingRef.current.delete(appId);
      }
    },
    [],
  );

  const applyUrlHash = useCallback(
    async (rawHash: string, knownRecords?: InstalledAppRecord[]) => {
      const parsed = parseAppHash(rawHash);

      if (parsed.status === 'home') {
        if (stackRef.current.length > 0) {
          applyingFromUrlRef.current = true;
          setShadeOpen(false);
          setStack([]);
        }
        return;
      }

      if (parsed.status === 'unknown') {
        replaceLocationHash('');
        if (stackRef.current.length > 0) {
          applyingFromUrlRef.current = true;
          setShadeOpen(false);
          setStack([]);
        }
        notify({ title: 'App not found', description: parsed.raw, tone: 'warning' });
        return;
      }

      const { appId, screen, canonicalHash } = parsed;
      const meta = getAppRouteMeta(appId);
      const sourceRecords = knownRecords ?? installedRef.current;

      const { autoInstalled } = await ensureInstalledSilently(appId, sourceRecords);

      if (typeof window !== 'undefined' && window.location.hash !== canonicalHash) {
        replaceLocationHash(canonicalHash);
      }

      const top = stackRef.current[stackRef.current.length - 1];
      if (!top || top.appId !== appId || top.screen !== screen) {
        applyingFromUrlRef.current = true;
        setShadeOpen(false);
        pushRecent(appId);
        setStack(buildRouteStack(appId, screen));
      }

      if (autoInstalled && meta) {
        notify({
          title: `${meta.name} installed`,
          description: 'Ready to use',
          tone: 'success',
        });
      }
    },
    [ensureInstalledSilently, notify, pushRecent],
  );

  /* ----------------------------- boot ----------------------------- */

  const refresh = useCallback(async () => {
    try {
      const [records, deviceSettings] = await Promise.all([
        appService.list(),
        settingsService.device(),
      ]);
      installedRef.current = records;
      setInstalled(records);
      setDeviceState(deviceSettings);
    } catch (error) {
      console.warn('[os] refresh failed', error);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      try {
        await seedIfFirstRun();
        const [records, deviceSettings] = await Promise.all([
          appService.list(),
          settingsService.device(),
        ]);
        if (!active) return;
        installedRef.current = records;
        setInstalled(records);
        setDeviceState(deviceSettings);

        if (typeof window !== 'undefined' && window.location.hash) {
          await applyUrlHash(window.location.hash, records);
        }
      } catch (error) {
        console.warn('[os] boot failed', error);
      } finally {
        if (active) setBooted(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, applyUrlHash]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  /* -------------------- browser URL hash sync ---------------------- */

  useEffect(() => {
    if (!booted || typeof window === 'undefined') return;
    const onLocationChange = () => {
      void applyUrlHash(window.location.hash);
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
  }, [booted, applyUrlHash]);

  const currentRoute = stack[stack.length - 1] ?? null;

  useEffect(() => {
    if (!booted || typeof window === 'undefined') return;

    const meta = currentRoute ? getAppRouteMeta(currentRoute.appId) : undefined;
    document.title = meta ? `${meta.name} · Web OS` : DEFAULT_DOCUMENT_TITLE;

    if (applyingFromUrlRef.current) {
      applyingFromUrlRef.current = false;
      return;
    }

    const desiredHash = currentRoute
      ? formatAppHash(currentRoute.appId, currentRoute.screen)
      : '';

    if (window.location.hash !== desiredHash) {
      pushLocationHash(desiredHash);
    }
  }, [booted, currentRoute]);

  /* ---------------------------- installs --------------------------- */

  const install = useCallback(
    async (appId: AppId, version: string, durationMs = 1400) => {
      setInstalling((prev) => ({ ...prev, [appId]: 0 }));
      let cancelled = false;

      /** Animated progress. Always settles, so the spinner can never stick. */
      await new Promise<void>((resolve) => {
        const started = performance.now();
        const tick = () => {
          if (cancelled) return resolve();
          const pct = Math.min(100, ((performance.now() - started) / durationMs) * 100);
          setInstalling((prev) => ({ ...prev, [appId]: pct }));
          if (pct >= 100) return resolve();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      try {
        const record = await appService.install({ id: appId, version });
        if (!cancelled) {
          setInstalled((prev) => {
            const next = [...prev.filter((r) => r.appId !== appId), record];
            installedRef.current = next;
            return next;
          });
        }
      } catch (error) {
        console.error('[os] install failed', appId, error);
        notify({ title: 'Install failed', description: 'Storage may be unavailable.', tone: 'danger' });
      } finally {
        cancelled = true;
        // Always clear the spinner, even on failure.
        setInstalling((prev) => {
          const next = { ...prev };
          delete next[appId];
          return next;
        });
      }
    },
    [notify],
  );

  const uninstall = useCallback(async (appId: AppId) => {
    await appService.uninstall(appId);
    setInstalled((prev) => {
      const next = prev.filter((r) => r.appId !== appId);
      installedRef.current = next;
      return next;
    });
    // Navigation deliberately stays untouched. In particular, removing an
    // app from a Store detail/profile view must leave the user in that Store
    // section instead of ejecting them home. If an app happens to be running,
    // it remains usable until the user navigates away, matching native OSes.
    setRecent((prev) => prev.filter((id) => id !== appId));
  }, []);

  /* ---------------------------- device ----------------------------- */

  const setDevice = useCallback((patch: Partial<DeviceSettings>) => {
    setDeviceState((prev) => {
      const next = { ...prev, ...patch };
      void settingsService.set(SETTINGS_KEYS.device, next);
      return next;
    });
  }, []);

  /* --------------------------- shortcuts --------------------------- */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (shadeOpen) setShadeOpen(false);
        else if (stack.length) goBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stack.length, goBack, shadeOpen]);

  // Android-style back gesture: swipe right-to-left on the nav bar area.
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    const onStart = (e: PointerEvent) => {
      startX = e.clientX;
      startY = e.clientY;
    };
    const onEnd = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      const dy = Math.abs(e.clientY - startY);
      if (startX < 32 && dx > 90 && dy < 70 && stack.length) goBack();
    };
    window.addEventListener('pointerdown', onStart);
    window.addEventListener('pointerup', onEnd);
    return () => {
      window.removeEventListener('pointerdown', onStart);
      window.removeEventListener('pointerup', onEnd);
    };
  }, [stack.length, goBack]);

  const installedIds = useMemo(
    () => [...CORE_APPS, ...installed.map((r) => r.appId)],
    [installed],
  );

  const installedMap = useMemo(
    () =>
      installed.reduce<Record<AppId, InstalledAppRecord>>((acc, record) => {
        acc[record.appId] = record;
        return acc;
      }, {} as Record<AppId, InstalledAppRecord>),
    [installed],
  );

  const value = useMemo<OSContextValue>(
    () => ({
      ready,
      booted,
      persistent,
      installed: installedIds,
      installedMap,
      installing,
      route: currentRoute,
      stack,
      device,
      toasts,
      shadeOpen,
      immersive,
      recent,
      launchApp,
      openScreen,
      goBack,
      goHome,
      install,
      uninstall,
      setDevice,
      notify,
      dismissToast,
      setShadeOpen,
      setImmersive,
      pushRecent,
      clearRecents,
      refresh,
    }),
    [
      ready,
      booted,
      persistent,
      installedIds,
      installedMap,
      installing,
      currentRoute,
      stack,
      device,
      toasts,
      shadeOpen,
      immersive,
      recent,
      launchApp,
      openScreen,
      goBack,
      goHome,
      install,
      uninstall,
      setDevice,
      notify,
      dismissToast,
      setImmersive,
      pushRecent,
      clearRecents,
      refresh,
    ],
  );

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
}

export function useOS(): OSContextValue {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used inside <OSProvider>');
  return ctx;
}
