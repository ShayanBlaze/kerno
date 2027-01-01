"use client";

import { Download, Share, WifiOff, X } from "lucide-react";
import { useSyncExternalStore } from "react";

const installDismissedKey = "kerno-install-dismissed-v1";

type BeforeInstallPromptEvent = Event & {
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
};

type NavigatorWithStandalone = Navigator & {
  standalone?: boolean;
};

type PwaStatusState = {
  browser: boolean;
  online: boolean;
  offlineDismissed: boolean;
  installPrompt: BeforeInstallPromptEvent | null;
  installDismissed: boolean;
  iosInstallable: boolean;
  standalone: boolean;
  installed: boolean;
};

const serverSnapshot: PwaStatusState = {
  browser: false,
  online: true,
  offlineDismissed: false,
  installPrompt: null,
  installDismissed: true,
  iosInstallable: false,
  standalone: false,
  installed: false,
};

function readInstallDismissed(): boolean {
  try {
    return window.localStorage.getItem(installDismissedKey) === "1";
  } catch {
    return true;
  }
}

function writeInstallDismissed() {
  try {
    window.localStorage.setItem(installDismissedKey, "1");
  } catch {
  }
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as NavigatorWithStandalone).standalone === true
  );
}

function isIosSafari(): boolean {
  const userAgent = navigator.userAgent;
  const isIosDevice =
    /iPhone|iPad|iPod/.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  return isIosDevice && !/CriOS|FxiOS|EdgiOS/.test(userAgent);
}

function getInitialState(): PwaStatusState {
  if (typeof window === "undefined") {
    return serverSnapshot;
  }

  return {
    browser: true,
    online: navigator.onLine,
    offlineDismissed: false,
    installPrompt: null,
    installDismissed: readInstallDismissed(),
    iosInstallable: isIosSafari(),
    standalone: isStandalone(),
    installed: false,
  };
}

let state = getInitialState();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function updateStore(patch: Partial<PwaStatusState>) {
  state = { ...state, ...patch };
  emit();
}

function refreshStandalone() {
  updateStore({ standalone: isStandalone() });
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    updateStore({ installPrompt: event as BeforeInstallPromptEvent });
  });

  window.addEventListener("online", () => {
    updateStore({ online: true, offlineDismissed: false });
  });

  window.addEventListener("offline", () => {
    updateStore({ online: false, offlineDismissed: false });
  });

  window.addEventListener("appinstalled", () => {
    updateStore({ installed: true, installPrompt: null });
  });

  const standaloneMedia = window.matchMedia("(display-mode: standalone)");
  standaloneMedia.addEventListener("change", refreshStandalone);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function getServerSnapshot() {
  return serverSnapshot;
}

function dismissOffline() {
  updateStore({ offlineDismissed: true });
}

function dismissInstall() {
  writeInstallDismissed();
  updateStore({ installDismissed: true, installPrompt: null });
}

function requestInstall() {
  const installPrompt = state.installPrompt;
  if (!installPrompt) {
    return;
  }

  void installPrompt.prompt().catch(() => undefined);
  void installPrompt.userChoice.then(dismissInstall, dismissInstall);
}

const closeButtonClasses =
  "flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary-ink transition-colors hover:bg-accent-soft hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export function PwaStatusBar() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!snapshot.browser) {
    return null;
  }

  const showOffline = !snapshot.online && !snapshot.offlineDismissed;
  const showInstall =
    !snapshot.installDismissed &&
    !snapshot.installed &&
    !snapshot.standalone &&
    (snapshot.installPrompt !== null || snapshot.iosInstallable);

  if (!showOffline && !showInstall) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))_+_4.75rem)] z-30 mx-auto flex w-full max-w-xs flex-col items-center gap-2 px-4 md:bottom-4">
      {showOffline ? (
        <div
          role="status"
          className="liquid-glass pointer-events-auto flex w-full items-center gap-2 rounded-full px-3 py-2 text-xs font-bold text-primary-ink"
        >
          <WifiOff aria-hidden="true" className="size-4 shrink-0 text-secondary-ink" />
          <span className="min-w-0 flex-1 leading-5">
            حالت آفلاین — تغییرات پس از اتصال همگام‌سازی می‌شوند
          </span>
          <button type="button" aria-label="بستن" onClick={dismissOffline} className={closeButtonClasses}>
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      ) : null}

      {showInstall ? (
        <div className="liquid-glass pointer-events-auto flex w-full items-center gap-2 rounded-full px-3 py-2 text-xs font-bold text-primary-ink">
          {snapshot.installPrompt ? (
            <>
              <Download aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span className="min-w-0 flex-1 truncate">نصب کرنو روی دستگاه</span>
              <button
                type="button"
                onClick={requestInstall}
                className="shrink-0 cursor-pointer rounded-full bg-accent px-3 py-1.5 text-[11px] font-extrabold text-white transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                نصب
              </button>
            </>
          ) : (
            <>
              <Share aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <p className="min-w-0 flex-1 text-[11px] leading-5">
                برای نصب، در <bdi dir="ltr">Safari</bdi> دکمه <bdi dir="ltr">Share</bdi> و سپس{" "}
                <bdi dir="ltr">Add to Home Screen</bdi> را بزنید
              </p>
            </>
          )}
          <button type="button" aria-label="بستن" onClick={dismissInstall} className={closeButtonClasses}>
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
