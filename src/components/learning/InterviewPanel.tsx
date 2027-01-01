"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { QuestionAccordion } from "@/components/learning/QuestionAccordion";
import { GlassButton } from "@/components/ui/GlassButton";
import { cn } from "@/lib/cn";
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
        {visibleQuestions.map((question) => (
          <QuestionAccordion
            key={question.id}
            question={question}
            open={openId === question.id}
            onToggle={() => setOpenId(openId === question.id ? null : question.id)}
          />
        ))}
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
