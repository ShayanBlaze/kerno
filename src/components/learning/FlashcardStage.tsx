"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { RichText } from "@/components/learning/RichText";
import { GlassButton } from "@/components/ui/GlassButton";
import { toPersianNumber } from "@/lib/format";
import type { Flashcard } from "@/types/curriculum";

type FlashcardStageProps = {
  card: Flashcard;
  index: number;
  total: number;
  flipped: boolean;
  onFlip: () => void;
  onRate: (rating: "review" | "mastered") => void;
  onPrevious: () => void;
  onNext: () => void;
  header: ReactNode;
};

const flipSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

export function FlashcardStage({
  card,
  index,
  total,
  flipped,
  onFlip,
  onRate,
  onPrevious,
  onNext,
  header,
}: FlashcardStageProps) {
  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFlip();
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="flex items-center justify-between gap-3 text-sm font-bold text-secondary-ink">
        <div className="flex min-w-0 flex-wrap items-center gap-2">{header}</div>
        <span className="shrink-0">
          {toPersianNumber(index + 1)} از {toPersianNumber(total)}
        </span>
      </div>

      <div className="mt-3 [perspective:1200px]">
        <motion.div
          key={card.id}
          role="button"
          tabIndex={0}
          aria-label="چرخاندن فلش‌کارت"
          onClick={onFlip}
          onKeyDown={handleCardKeyDown}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={flipSpring}
          className="relative h-72 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-80"
          style={{ transformStyle: "preserve-3d" }}
        >
          <div
            aria-hidden={flipped}
            className="absolute inset-0 flex flex-col items-center justify-center overflow-y-auto rounded-3xl border border-subtle-border bg-surface p-6 text-center shadow-none"
            style={{ backfaceVisibility: "hidden" }}
          >
            <span className="text-xs font-bold text-secondary-ink">روی کارت</span>
            <div className="mt-4 text-lg font-extrabold leading-9 text-primary-ink">
              <RichText text={card.front} />
            </div>
          </div>
          <div
            aria-hidden={!flipped}
            className="absolute inset-0 overflow-y-auto rounded-3xl border border-accent/40 bg-accent-soft p-6 text-center"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            <span className="text-xs font-bold text-secondary-ink">پشت کارت</span>
            <div className="mt-4 text-base font-bold leading-8 text-primary-ink">
              <RichText text={card.back} />
            </div>
            {card.commandExample ? (
              <pre dir="ltr" className="ltr-code mt-5 overflow-x-auto rounded-xl bg-terminal-bg p-3 text-left font-mono text-sm text-terminal-text">
                {card.commandExample}
              </pre>
            ) : null}
          </div>
        </motion.div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <GlassButton variant="primary" onClick={() => onRate("mastered")}>بلدم</GlassButton>
        <GlassButton variant="glass" onClick={() => onRate("review")}>نیاز به مرور</GlassButton>
      </div>

      <div className="mt-4 flex items-center justify-center gap-3">
        <GlassButton variant="ghost" onClick={onPrevious} disabled={index === 0}>
          <ChevronRight aria-hidden="true" className="size-4" />
          قبلی
        </GlassButton>
        <GlassButton variant="ghost" onClick={onNext} disabled={index === total - 1}>
          بعدی
          <ChevronLeft aria-hidden="true" className="size-4" />
        </GlassButton>
      </div>
    </div>
  );
}
