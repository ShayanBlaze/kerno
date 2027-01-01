"use client";

import { Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { QuestionAccordion } from "@/components/learning/QuestionAccordion";
import { CodePill } from "@/components/ui/CodePill";
import { GlassCard } from "@/components/ui/GlassCard";
import { getAllChapters } from "@/content/chapters";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import {
  collectQuestions,
  filterQuestions,
  type HubDifficultyFilter,
  type HubQuestionTypeFilter,
} from "@/lib/hubs";

const typeFilters: Array<{ id: HubQuestionTypeFilter; label: string }> = [
  { id: "all", label: "همه" },
  { id: "interview", label: "سوال مصاحبه" },
  { id: "scenario", label: "سناریوی خطا" },
];

const difficultyFilters: Array<{ id: HubDifficultyFilter; label: string }> = [
  { id: "all", label: "همه سطوح" },
  { id: "مقدماتی", label: "مقدماتی" },
  { id: "متوسط", label: "متوسط" },
  { id: "پیشرفته", label: "پیشرفته" },
];

const pillClass = (active: boolean) =>
  cn(
    "cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    active ? "bg-accent-soft text-primary-ink" : "bg-elevated text-secondary-ink",
  );

export function GlobalInterviewView() {
  const chapters = useMemo(() => getAllChapters(), []);
  const questions = useMemo(() => collectQuestions(chapters), [chapters]);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<HubQuestionTypeFilter>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<HubDifficultyFilter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const visibleQuestions = filterQuestions(questions, query, typeFilter, difficultyFilter);

  return (
    <div className="mx-auto max-w-3xl">
      <label className="liquid-glass flex items-center gap-3 rounded-full px-4 py-3 focus-within:ring-2 focus-within:ring-accent">
        <Search aria-hidden="true" className="size-5 shrink-0 text-secondary-ink" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="جستجو در پرسش‌ها، دستورات یا سناریوها…"
          aria-label="جستجو در پرسش‌ها، دستورات یا سناریوها"
          className="min-w-0 flex-1 bg-transparent text-sm font-bold text-primary-ink outline-none placeholder:text-secondary-ink"
        />
      </label>

      <div className="mt-4 space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر نوع پرسش">
          {typeFilters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={typeFilter === item.id}
              onClick={() => setTypeFilter(item.id)}
              className={pillClass(typeFilter === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر سطح پرسش">
          {difficultyFilters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={difficultyFilter === item.id}
              onClick={() => setDifficultyFilter(item.id)}
              className={pillClass(difficultyFilter === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 text-sm font-bold text-secondary-ink" role="status">
        {toPersianNumber(visibleQuestions.length)} نتیجه
      </div>

      {visibleQuestions.length === 0 ? (
        <GlassCard className="mt-4 p-8 text-center">
          <SearchX aria-hidden="true" className="mx-auto size-9 text-secondary-ink" />
          <h3 className="mt-4 text-lg font-extrabold text-primary-ink">چیزی پیدا نشد</h3>
          <p className="mt-3 leading-8 text-secondary-ink">
            عبارت کوتاه‌تری را امتحان کنید یا فیلترهای نوع و سطح را بازتر کنید.
          </p>
        </GlassCard>
      ) : (
        <div className="mt-4 space-y-4">
          {visibleQuestions.map((item) => (
            <QuestionAccordion
              key={item.question.id}
              question={item.question}
              open={openId === item.question.id}
              onToggle={() => setOpenId(openId === item.question.id ? null : item.question.id)}
              header={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CodePill unspaced>{item.objectiveId}</CodePill>
                  <Link
                    href={`/chapter/${item.objectiveId}?tab=interview`}
                    className="rounded-full text-xs font-bold text-accent transition-colors hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    رفتن به این فصل
                  </Link>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
