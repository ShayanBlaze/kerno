"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PwaRegistrar() {
  const pathname = usePathname();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then(async (registrations) => {
          await Promise.all(
            registrations
              .filter((registration) => new URL(registration.scope).origin === window.location.origin)
              .map((registration) => registration.unregister()),
          );

          if ("caches" in window) {
            const keys = await caches.keys();
            await Promise.all(keys.filter((key) => key.startsWith("kerno-")).map((key) => caches.delete(key)));
          }
        })
        .catch(() => undefined);
      return;
    }

    let cancelled = false;
    let timer: number | undefined;

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => undefined);

    void navigator.serviceWorker.ready
      .then((registration) => {
        if (cancelled || !navigator.onLine) {
          return;
        }

        timer = window.setTimeout(() => {
          if (!navigator.onLine) {
            return;
          }

          registration.active?.postMessage({
            type: "CACHE_PAGE",
            pathname,
            assets: performance.getEntriesByType("resource").map((entry) => entry.name),
          });
        }, 1500);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [pathname]);

  return null;
}
