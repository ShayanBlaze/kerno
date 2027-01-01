"use client";

import { ArrowRight, Flame, Zap } from "lucide-react";
import { AccountPill } from "@/components/layout/AccountPill";
import { KernoLogo } from "@/components/ui/KernoLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { toPersianNumber } from "@/lib/format";
import { getDisplayStreak } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";

type FloatingBubbleHeaderProps = {
  title: string;
  onBack?: () => void;
};

export function FloatingBubbleHeader({ title, onBack }: FloatingBubbleHeaderProps) {
  const { state } = useProgress();
  const displayedStreak = getDisplayStreak(state);

  return (
    <header className="pointer-events-none sticky top-3.5 z-40 w-full px-2 sm:px-5">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        <div className="liquid-glass pointer-events-auto flex min-w-0 items-center gap-2 rounded-full px-2 py-1.5">
          {onBack ? (
            <button
              type="button"
              aria-label="بازگشت"
              onClick={onBack}
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary-ink transition-colors hover:bg-accent-soft hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          ) : null}
          <KernoLogo className="size-6 shrink-0 max-[395px]:hidden" />
          <h1 className="min-w-0 truncate text-[13px] font-extrabold text-primary-ink sm:text-base">
            {title}
          </h1>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <div className="liquid-glass flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[11px] font-bold sm:gap-3 sm:px-3 sm:py-2 sm:text-xs">
            <span className="flex items-center gap-1 whitespace-nowrap text-primary-ink">
              <Flame aria-hidden="true" className="size-3.5 text-streak-amber" />
              <span>
                {toPersianNumber(displayedStreak)} <span className="hidden min-[380px]:inline">روز</span>
              </span>
            </span>
            <span className="h-3 w-px bg-strong-border" aria-hidden="true" />
            <span className="flex items-center gap-1 whitespace-nowrap text-primary-ink">
              <Zap aria-hidden="true" className="size-3.5 text-xp-green" />
              <span>
                {toPersianNumber(state.xp)} <span dir="ltr">XP</span>
              </span>
            </span>
          </div>
          <AccountPill />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
