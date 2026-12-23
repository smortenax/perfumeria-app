import { useSyncExternalStore } from "react";

/** How often an app left open asks whether there is a new version; it also asks each time you come back to it. */
export const CHECK_EVERY_MS = 30 * 60 * 1000;

/**
 * Whether a newer version of the app is already in this browser while the page still runs the one it opened with
 * (V3-146). The service worker fetches it by itself and takes over (vite.config.ts); the page never reloads by
 * itself, so the change of worker is what says it. The first visit has no worker before, so it says nothing.
 */
export function watchNewVersion(
  sw: Pick<ServiceWorkerContainer, "controller" | "ready" | "addEventListener">,
  page: Pick<Document, "visibilityState" | "addEventListener">,
  every: (ask: () => void, ms: number) => void = setInterval,
) {
  let had = sw.controller !== null;
  let ready = false;
  const listeners = new Set<() => void>();
  sw.addEventListener("controllerchange", () => {
    if (had) {
      ready = true;
      for (const l of listeners) l();
    }
    had = true;
  });
  // Without network it cannot ask: it asks again the next time.
  const ask = () => void sw.ready.then((r) => r.update()).catch(() => undefined);
  page.addEventListener("visibilitychange", () => {
    if (page.visibilityState === "visible") ask();
  });
  every(ask, CHECK_EVERY_MS);
  return {
    isReady: () => ready,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  };
}

// Watched from the start, before any screen: the new worker may take over while the copy still opens. The
// development server has no worker.
const watch = import.meta.env.PROD && "serviceWorker" in navigator ? watchNewVersion(navigator.serviceWorker, document) : null;
const never = () => () => undefined;

export const useNewVersion = (): boolean => useSyncExternalStore(watch?.subscribe ?? never, () => watch?.isReady() ?? false);
