"use client";

import { ChevronDown } from "lucide-react";
import { useId, type ReactNode } from "react";
import { RichText } from "@/components/learning/RichText";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import type { InterviewQuestion } from "@/types/curriculum";

type QuestionAccordionProps = {
  question: InterviewQuestion;
  open: boolean;
  onToggle: () => void;
  header?: ReactNode;
};

const difficultyClasses: Record<InterviewQuestion["difficulty"], string> = {
  مقدماتی: "bg-xp-green-soft text-xp-green",
  متوسط: "bg-streak-amber-soft text-streak-amber",
  پیشرفته: "bg-danger-red/10 text-danger-red",
};

export function QuestionAccordion({ question, open, onToggle, header }: QuestionAccordionProps) {
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const buttonId = `${baseId}-button`;

  return (
    <section className="rounded-2xl border border-subtle-border">
      {header ? <div className="border-b border-subtle-border px-4 py-2.5">{header}</div> : null}
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-start justify-between gap-3 p-4 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold", difficultyClasses[question.difficulty])}>
              {question.difficulty}
            </span>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-bold text-secondary-ink">
              {question.type === "interview" ? "سوال مصاحبه" : "سناریوی خطا"}
            </span>
          </span>
          <span className="mt-2 block font-extrabold leading-8 text-primary-ink">
            <RichText text={question.question} />
          </span>
        </span>
        <ChevronDown aria-hidden="true" className={cn("mt-1 size-5 shrink-0 text-secondary-ink transition-transform", open && "rotate-180")} />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="border-t border-subtle-border px-4 py-4"
      >
        <ol className="space-y-3">
          {question.answer.map((step, index) => (
            <li key={step} className="flex gap-3 leading-8 text-secondary-ink">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-extrabold text-accent">
                {toPersianNumber(index + 1)}
              </span>
              <span>
                <RichText text={step} />
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-4 rounded-2xl border border-streak-amber/30 bg-streak-amber-soft p-4">
          <div className="text-xs font-extrabold text-streak-amber">نکته کلیدی</div>
          <div className="mt-1 font-bold leading-8 text-primary-ink">
            <RichText text={question.keyTakeaway} />
          </div>
        </div>
      </div>
    </section>
  );
}
