"use client";

import { motion } from "framer-motion";
import type { AppTabId } from "@/components/layout/navigation";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import type { ObjectiveCounts } from "@/types/curriculum";

type ExamSegmentedControlProps = {
  activeTab: AppTabId;
  counts: ObjectiveCounts;
  onTabChange: (tab: AppTabId) => void;
};

type ExamSegment = {
  id: "path" | "exam101" | "exam102";
  label: string;
  count: number;
};

const segmentSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

export function ExamSegmentedControl({ activeTab, counts, onTabChange }: ExamSegmentedControlProps) {
  const segments: ExamSegment[] = [
    { id: "path", label: "همه", count: counts.total },
    { id: "exam101", label: "آزمون ۱۰۱", count: counts.exam101 },
    { id: "exam102", label: "آزمون ۱۰۲", count: counts.exam102 },
  ];

  return (
    <div
      role="group"
      aria-label="انتخاب آزمون"
      className="liquid-glass mt-4 grid grid-cols-3 rounded-full p-1 md:hidden"
    >
      {segments.map((segment) => {
        const isActive = activeTab === segment.id;

        return (
          <button
            key={segment.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onTabChange(segment.id)}
            className="relative min-w-0 cursor-pointer rounded-full px-1 py-2 text-center text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {isActive ? (
              <motion.span
                layoutId="activeExamSegment"
                transition={segmentSpring}
                className="absolute inset-0 rounded-full bg-accent-soft"
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex items-center justify-center gap-1 whitespace-nowrap",
                isActive ? "text-primary-ink" : "text-secondary-ink",
              )}
            >
              <span>{segment.label}</span>
              <span className="rounded-full bg-elevated px-1.5 py-0.5 text-[10px] font-bold text-secondary-ink">
                {toPersianNumber(segment.count)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
