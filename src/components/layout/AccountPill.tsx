"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-store";
import { useProgress } from "@/lib/progress-store";
import { cn } from "@/lib/cn";
import type { SyncStatus } from "@/lib/progress-store";

const syncLabels: Record<SyncStatus, string> = {
  guest: "مهمان",
  syncing: "در حال همگام‌سازی…",
  synced: "همگام‌سازی‌شده",
  error: "خطا در همگام‌سازی",
};

const dotClasses: Record<SyncStatus, string> = {
  guest: "bg-secondary-ink",
  syncing: "bg-accent animate-pulse",
  synced: "bg-xp-green",
  error: "bg-danger-red",
};

export function AccountPill() {
  const { user, displayName, loading, signOut } = useAuth();
  const { syncStatus } = useProgress();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      setOpen(false);
    };
  }, [open]);

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <Link
        href="/auth"
        className="liquid-glass flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold text-primary-ink transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <UserRound aria-hidden="true" className="size-4" />
        <span className="sr-only min-[380px]:not-sr-only">ورود</span>
      </Link>
    );
  }

  const initial = (displayName ?? user.email ?? "؟").trim().charAt(0) || "؟";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="حساب کاربری"
        onClick={() => setOpen((current) => !current)}
        className="liquid-glass relative flex size-10 cursor-pointer items-center justify-center rounded-full text-sm font-extrabold text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {initial}
        <span
          aria-hidden="true"
          className={cn("absolute -bottom-0.5 -left-0.5 size-2.5 rounded-full border-2 border-surface", dotClasses[syncStatus])}
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="جزئیات حساب"
          className="liquid-glass absolute end-0 top-12 z-50 w-56 rounded-2xl p-4"
        >
          <p className="truncate text-sm font-extrabold text-primary-ink">{displayName}</p>
          {user.email ? (
            <p dir="ltr" className="mt-0.5 truncate text-left font-mono text-[11px] text-secondary-ink">
              {user.email}
            </p>
          ) : null}

          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-bold text-secondary-ink">
            <span aria-hidden="true" className={cn("size-2 rounded-full", dotClasses[syncStatus])} />
            {syncLabels[syncStatus]}
          </p>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-secondary-ink transition-colors hover:bg-accent-soft hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <LogOut aria-hidden="true" className="size-3.5" />
            خروج از حساب
          </button>
        </div>
      ) : null}
    </div>
  );
}
