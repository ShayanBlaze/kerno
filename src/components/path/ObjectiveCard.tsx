"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import Link from "next/link";
import { CodePill } from "@/components/ui/CodePill";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import type { ObjectiveStatus, SyllabusObjective } from "@/types/curriculum";

type ObjectiveCardProps = {
  objective: SyllabusObjective;
  status: ObjectiveStatus;
};

const MotionLink = motion.create(Link);
const cardSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

export function ObjectiveCard({ objective, status }: ObjectiveCardProps) {
  return (
    <MotionLink
      href={`/chapter/${objective.id}`}
      aria-current={status === "current" ? "step" : undefined}
      whileTap={{ scale: 0.97 }}
      transition={cardSpring}
      className={cn(
        "block rounded-2xl border bg-surface p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        status === "current"
          ? "border-accent bg-accent-soft/35"
          : status === "upcoming"
            ? "border-subtle-border hover:border-strong-border"
            : "border-subtle-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <CodePill unspaced>{objective.id}</CodePill>
        {status === "current" ? (
          <span className="rounded-full bg-accent-soft px-2 py-1 text-[11px] font-extrabold text-primary-ink">
            نقطه فعلی
          </span>
        ) : null}
        {status === "completed" ? (
          <span className="flex items-center gap-1 text-xs font-bold text-xp-green">
            <Check aria-hidden="true" className="size-4" />
            <span>تکمیل‌شده</span>
          </span>
        ) : null}
      </div>

      <h4 className="mt-3 text-base font-extrabold leading-7 text-primary-ink [overflow-wrap:anywhere]">
        {objective.titleFa}
      </h4>
      <p dir="ltr" className="mt-2 text-right text-xs leading-5 text-secondary-ink [overflow-wrap:anywhere]">
        {objective.titleEn}
      </p>
      <p className="mt-3 text-xs font-bold text-secondary-ink">
        ضریب {toPersianNumber(objective.weight)}
      </p>
    </MotionLink>
  );
}
