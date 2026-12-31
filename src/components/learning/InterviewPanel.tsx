"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { RichText } from "@/components/learning/RichText";
import { GlassButton } from "@/components/ui/GlassButton";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import { getObjectiveProgress } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import type { InterviewQuestion } from "@/types/curriculum";

type InterviewPanelProps = {
  questions: InterviewQuestion[];
  objectiveId: string;
};

type FilterId = "all" | "interview" | "scenario";

const filters: Array<{ id: FilterId; label: string }> = [
  { id: "all", label: "همه" },
  { id: "interview", label: "سوال مصاحبه" },
  { id: "scenario", label: "سناریوی خطا" },
];

const difficultyClasses: Record<InterviewQuestion["difficulty"], string> = {
  مقدماتی: "bg-xp-green-soft text-xp-green",
  متوسط: "bg-streak-amber-soft text-streak-amber",
  پیشرفته: "bg-danger-red/10 text-danger-red",
};

export function InterviewPanel({ questions, objectiveId }: InterviewPanelProps) {
  const { state, completeInterview } = useProgress();
  const objective = getObjectiveProgress(state, objectiveId);
  const [filter, setFilter] = useState<FilterId>("all");
  const [openId, setOpenId] = useState<string | null>(questions[0]?.id ?? null);
  const visibleQuestions = questions.filter((question) => filter === "all" || question.type === filter);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر پرسش‌ها">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
              filter === item.id ? "bg-accent-soft text-primary-ink" : "bg-elevated text-secondary-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {visibleQuestions.map((question) => {
          const open = openId === question.id;
          const panelId = `interview-panel-${question.id}`;
          const buttonId = `interview-button-${question.id}`;

          return (
            <section key={question.id} className="rounded-2xl border border-subtle-border">
              <button
                id={buttonId}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenId(open ? null : question.id)}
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
        })}
      </div>

      <div className="mt-8 flex justify-center border-t border-subtle-border pt-7">
        <GlassButton variant={objective.interviewDone ? "glass" : "primary"} onClick={() => completeInterview(objectiveId)} disabled={objective.interviewDone}>
          {objective.interviewDone ? <Check aria-hidden="true" className="size-4 text-xp-green" /> : null}
          {objective.interviewDone ? "این بخش تثبیت شد" : "تثبیت این بخش (+۱۵ XP)"}
        </GlassButton>
      </div>
    </div>
  );
}
