"use client";

import { motion, useReducedMotion } from "framer-motion";
import { PartyPopper, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { RichText } from "@/components/learning/RichText";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButton } from "@/components/ui/GlassButton";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import {
  canCompleteChapter,
  getCompletedLayerCount,
  getDisplayStreak,
  getObjectiveProgress,
} from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import type { GoldenSummary } from "@/types/curriculum";

type ChapterCompleteModalProps = {
  objectiveId: string;
  orderedObjectiveIds: string[];
  summary: GoldenSummary;
};

const particleColors = ["var(--accent-primary)", "var(--xp-green)", "var(--streak-amber)"];
const layerLabels = [
  ["lessonDone", "درسنامه"],
  ["labDone", "آزمایشگاه"],
  ["flashcardsDone", "فلش‌کارت"],
  ["interviewDone", "مصاحبه و سناریو"],
] as const;

export function ChapterCompleteModal({ objectiveId, orderedObjectiveIds, summary }: ChapterCompleteModalProps) {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { state, completeChapter } = useProgress();
  const objective = getObjectiveProgress(state, objectiveId);
  const allDone = canCompleteChapter(objective);
  const completed = objective.completedAt !== null;
  const [openVersion, setOpenVersion] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [displayXp, setDisplayXp] = useState(0);
  const layerPercent = Math.round((getCompletedLayerCount(objective) / 4) * 100);
  const xpTarget = completed ? objective.xpEarned : 0;
  const shownXp = reducedMotion ? xpTarget : displayXp;
  const remainingLayers = layerLabels.filter(([key]) => !objective[key]).map(([, label]) => label);
  const currentIndex = orderedObjectiveIds.indexOf(objectiveId);
  const nextObjectiveId = currentIndex >= 0 ? orderedObjectiveIds[currentIndex + 1] : undefined;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (openVersion === 0) {
      return;
    }

    const target = xpTarget;
    if (reducedMotion || target === 0) {
      return;
    }

    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);
      setDisplayXp(Math.round(target * progress));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [openVersion, xpTarget, reducedMotion]);

  const openDialog = () => {
    if (!reducedMotion) {
      setDisplayXp(0);
    }
    if (allDone) {
      completeChapter(objectiveId, orderedObjectiveIds);
    }
    setOpenVersion((version) => version + 1);
    dialogRef.current?.showModal();
    setIsOpen(true);
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    setIsOpen(false);
  };

  const goNext = () => {
    if (!nextObjectiveId) {
      return;
    }
    closeDialog();
    router.push(`/chapter/${nextObjectiveId}`);
  };

  return (
    <div className="mt-8">
      <button
        type="button"
        onClick={openDialog}
        className={cn(
          "flex w-full cursor-pointer items-center justify-center rounded-3xl border px-5 py-4 text-center font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          allDone || completed
            ? "border-accent bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-accent-hover"
            : "border-subtle-border bg-surface text-primary-ink hover:border-strong-border",
        )}
      >
        پایان فصل و مشاهده خلاصه طلایی
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setIsOpen(false)}
        aria-labelledby={`chapter-complete-title-${objectiveId}`}
        className="fixed inset-x-0 top-1/2 mx-auto w-[min(calc(100vw-2rem),42rem)] max-w-[calc(100vw-2rem)] -translate-y-1/2 rounded-3xl border border-subtle-border bg-surface p-0 text-primary-ink backdrop:bg-black/40"
      >
        <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={`chapter-complete-title-${objectiveId}`} className="text-2xl font-extrabold text-primary-ink">
                {completed ? "فصل تکمیل شد" : "خلاصه طلایی فصل"}
              </h2>
              <p className="mt-2 text-sm leading-7 text-secondary-ink">
                {completed ? "آفرین؛ مسیر یادگیری شما یک قدم جلوتر رفت." : "پیش از پایان فصل، تصویر کامل مسیر و خلاصه را ببینید."}
              </p>
            </div>
            <button
              type="button"
              aria-label="بستن"
              onClick={closeDialog}
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-secondary-ink transition-colors hover:bg-accent-soft hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>

          {completed ? (
            <div className="relative mt-6 overflow-hidden rounded-3xl bg-accent-soft p-5 text-center">
              {isOpen && !reducedMotion ? (
                <div key={openVersion} className="pointer-events-none absolute inset-0" aria-hidden="true">
                  {Array.from({ length: 18 }, (_, index) => (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                      animate={{
                        opacity: [0, 1, 0],
                        x: (index % 2 === 0 ? 1 : -1) * (30 + (index % 5) * 18),
                        y: -20 - (index % 6) * 15,
                        scale: 1,
                      }}
                      transition={{ duration: 1.2, delay: index * 0.025, ease: "easeOut" }}
                      className="absolute left-1/2 top-1/2 size-2 rounded-full"
                      style={{ backgroundColor: particleColors[index % particleColors.length] }}
                    />
                  ))}
                </div>
              ) : null}
              <PartyPopper aria-hidden="true" className="mx-auto size-9 text-streak-amber" />
              <div className="mt-2 text-sm font-bold text-secondary-ink">امتیاز این فصل</div>
              <div className="mt-1 text-4xl font-extrabold text-primary-ink">
                {toPersianNumber(shownXp)} <span dir="ltr">XP</span>
              </div>
            </div>
          ) : null}

          {!completed ? (
            <div className="mt-6 rounded-2xl border border-streak-amber/30 bg-streak-amber-soft p-4">
              <h3 className="font-extrabold text-primary-ink">برای تکمیل فصل این بخش‌ها باقی مانده‌اند</h3>
              <ul className="mt-2 list-disc pr-5 text-sm leading-8 text-secondary-ink">
                {remainingLayers.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-elevated p-3">
              <div className="text-lg font-extrabold text-primary-ink">{toPersianNumber(objective.xpEarned)}</div>
              <div className="mt-1 text-xs font-bold text-secondary-ink">XP فصل</div>
            </div>
            <div className="rounded-2xl bg-elevated p-3">
              <div className="text-lg font-extrabold text-primary-ink">{toPersianNumber(layerPercent)}٪</div>
              <div className="mt-1 text-xs font-bold text-secondary-ink">بخش‌های تکمیل‌شده</div>
            </div>
            <div className="rounded-2xl bg-elevated p-3">
              <div className="text-lg font-extrabold text-primary-ink">{toPersianNumber(getDisplayStreak(state))}</div>
              <div className="mt-1 text-xs font-bold text-secondary-ink">روز تداوم</div>
            </div>
          </div>

          <section className="mt-8">
            <h3 className="text-xl font-extrabold text-primary-ink">خلاصه طلایی</h3>
            <div className="mt-4 space-y-3">
              {summary.keyCommands.map((item) => (
                <div key={item.cmd} className="flex flex-col gap-1 border-b border-subtle-border pb-3 sm:flex-row sm:items-start sm:gap-3">
                  <CodePill unspaced className="shrink-0 self-start">{item.cmd}</CodePill>
                  <span className="text-sm leading-7 text-secondary-ink">
                    <RichText text={item.desc} />
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-7">
            <h3 className="font-extrabold text-primary-ink">تله‌های آزمون</h3>
            <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-8 text-secondary-ink">
              {summary.examTraps.map((trap) => (
                <li key={trap}>
                  <RichText text={trap} />
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-7">
            <h3 className="font-extrabold text-primary-ink">مرور یک‌دقیقه‌ای</h3>
            <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-8 text-secondary-ink">
              {summary.quickRecap.map((item) => (
                <li key={item}>
                  <RichText text={item} />
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-subtle-border pt-5">
            <GlassButton variant="ghost" onClick={closeDialog}>بستن</GlassButton>
            {nextObjectiveId ? (
              <GlassButton variant="primary" onClick={goNext}>فصل بعدی</GlassButton>
            ) : null}
          </div>
        </div>
      </dialog>
    </div>
  );
}
