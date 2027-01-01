"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, type KeyboardEvent } from "react";
import {
  getPanelElementId,
  getTabElementId,
  navigationTabs,
  type AppTabId,
} from "@/components/layout/navigation";
import { getAllChapters } from "@/content/chapters";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import type { ObjectiveCounts } from "@/types/curriculum";

type TelegramFolderTabsProps = {
  activeTab: AppTabId;
  counts: ObjectiveCounts;
  onTabChange: (tab: AppTabId) => void;
};

const activePillSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

const readyChapters = getAllChapters();
const hubBadgeCounts = {
  flashcards: readyChapters.reduce((total, chapter) => total + chapter.flashcards.length, 0),
  interview: readyChapters.reduce((total, chapter) => total + chapter.interviewQuestions.length, 0),
} as const;

export function TelegramFolderTabs({ activeTab, counts, onTabChange }: TelegramFolderTabsProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = navigationTabs.findIndex((tab) => tab.id === activeTab);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const strip = stripRef.current;
      const tab = tabRefs.current[activeIndex];

      if (!strip || !tab) {
        return;
      }

      const stripRect = strip.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      const stripCenter = stripRect.left + stripRect.width / 2;
      const tabCenter = tabRect.left + tabRect.width / 2;
      const delta = tabCenter - stripCenter;

      if (Math.abs(delta) > 1) {
        strip.scrollBy({ left: delta, behavior: "smooth" });
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [activeIndex]);

  const moveToTab = (index: number) => {
    const tab = navigationTabs[index];

    if (!tab) {
      return;
    }

    onTabChange(tab.id);
    tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowLeft") {
      nextIndex = (index + 1) % navigationTabs.length;
    } else if (event.key === "ArrowRight") {
      nextIndex = (index - 1 + navigationTabs.length) % navigationTabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = navigationTabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      moveToTab(nextIndex);
    }
  };

  const badgeCounts: Partial<Record<AppTabId, number>> = {
    path: counts.total,
    exam101: counts.exam101,
    exam102: counts.exam102,
    flashcards: hubBadgeCounts.flashcards,
    interview: hubBadgeCounts.interview,
  };

  return (
    <div className="liquid-glass max-w-full rounded-full p-1">
      <div
        ref={stripRef}
        role="tablist"
        aria-label="بخش‌های کرنو"
        className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {navigationTabs.map((tab, index) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;
          const badgeCount = badgeCounts[tab.id];

          return (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={getTabElementId(tab.id)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={getPanelElementId(tab.id)}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="relative shrink-0 cursor-pointer rounded-full px-2.5 py-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:px-3 lg:text-sm"
            >
              {isActive ? (
                <motion.span
                  layoutId="activeFolderTab"
                  transition={activePillSpring}
                  className="absolute inset-0 rounded-full bg-accent-soft"
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex items-center gap-1.5",
                  isActive ? "text-primary-ink" : "text-secondary-ink",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("hidden size-4 lg:block", isActive ? "text-accent" : "text-secondary-ink")}
                />
                <span>{tab.label}</span>
                {badgeCount !== undefined ? (
                  <span className="rounded-full bg-elevated px-1.5 py-0.5 text-[10px] font-bold text-secondary-ink">
                    {toPersianNumber(badgeCount)}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
