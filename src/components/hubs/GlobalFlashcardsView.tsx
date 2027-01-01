"use client";

import { useMemo, useState } from "react";
import { FlashcardStage } from "@/components/learning/FlashcardStage";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { getAllChapters } from "@/content/chapters";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import {
  collectCards,
  countByStatus,
  filterCards,
  type HubStatusFilter,
} from "@/lib/hubs";
import { useProgress } from "@/lib/progress-store";

const statusFilters: Array<{ id: HubStatusFilter; label: string }> = [
  { id: "all", label: "همه" },
  { id: "review", label: "نیاز به مرور" },
  { id: "unrated", label: "مرورنشده" },
  { id: "mastered", label: "بلدم" },
];

const pillClass = (active: boolean) =>
  cn(
    "cursor-pointer rounded-full px-3 py-1.5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    active ? "bg-accent-soft text-primary-ink" : "bg-elevated text-secondary-ink",
  );

export function GlobalFlashcardsView() {
  const { state, rateFlashcard } = useProgress();
  const chapters = useMemo(() => getAllChapters(), []);
  const allCards = useMemo(() => collectCards(chapters), [chapters]);
  const allCardIds = useMemo(() => allCards.map((item) => item.card.id), [allCards]);
  const [statusFilter, setStatusFilter] = useState<HubStatusFilter>("all");
  const [chapterFilter, setChapterFilter] = useState<string | null>(null);
  const [deckIds, setDeckIds] = useState(allCardIds);
  const [ratedThisSession, setRatedThisSession] = useState<ReadonlySet<string>>(new Set());
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const deckCards = allCards.filter((item) => deckIds.includes(item.card.id));
  const safeIndex = Math.min(index, Math.max(deckCards.length - 1, 0));
  const current = deckCards[safeIndex];
  const counts = countByStatus(allCards, state.flashcards);
  const deckCounts = countByStatus(deckCards, state.flashcards);

  const resetDeckPosition = () => {
    setIndex(0);
    setFlipped(false);
    setSessionFinished(false);
    setRatedThisSession(new Set());
  };

  const snapshotDeck = (nextStatus: HubStatusFilter, nextChapter: string | null) => {
    setDeckIds(filterCards(allCards, state.flashcards, nextStatus, nextChapter).map((item) => item.card.id));
    resetDeckPosition();
  };

  const selectFilters = (nextStatus: HubStatusFilter, nextChapter: string | null) => {
    setStatusFilter(nextStatus);
    setChapterFilter(nextChapter);
    snapshotDeck(nextStatus, nextChapter);
  };

  const restart = () => {
    setDeckIds(filterCards(allCards, state.flashcards, statusFilter, chapterFilter).map((item) => item.card.id));
    resetDeckPosition();
  };

  const goTo = (nextIndex: number) => {
    setIndex(Math.min(Math.max(nextIndex, 0), deckCards.length - 1));
    setFlipped(false);
  };

  const rate = (rating: "review" | "mastered") => {
    if (!current) {
      return;
    }

    rateFlashcard(current.objectiveId, current.card.id, rating, current.chapterCardIds);
    const rated = new Set(ratedThisSession);
    rated.add(current.card.id);
    setRatedThisSession(rated);

    if (safeIndex >= deckCards.length - 1) {
      const unratedIndex = deckCards.findIndex((item) => !rated.has(item.card.id));
      if (unratedIndex >= 0) {
        goTo(unratedIndex);
        return;
      }
      setSessionFinished(true);
      setFlipped(false);
    } else {
      goTo(safeIndex + 1);
    }
  };

  return (
    <div className="space-y-6">
      <GlassCard className="p-4 sm:p-5">
        <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
          <div className="rounded-2xl bg-xp-green-soft px-2 py-3 text-xp-green">
            <div className="text-xl font-extrabold sm:text-2xl">{toPersianNumber(counts.mastered)}</div>
            <div className="mt-1 text-xs font-bold sm:text-sm">بلدم</div>
          </div>
          <div className="rounded-2xl bg-streak-amber-soft px-2 py-3 text-streak-amber">
            <div className="text-xl font-extrabold sm:text-2xl">{toPersianNumber(counts.review)}</div>
            <div className="mt-1 text-xs font-bold sm:text-sm">نیاز به مرور</div>
          </div>
          <div className="rounded-2xl bg-accent-soft px-2 py-3 text-accent">
            <div className="text-xl font-extrabold sm:text-2xl">{toPersianNumber(counts.unrated)}</div>
            <div className="mt-1 text-xs font-bold sm:text-sm">مرورنشده</div>
          </div>
        </div>
      </GlassCard>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر وضعیت فلش‌کارت‌ها">
          {statusFilters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={statusFilter === item.id}
              onClick={() => selectFilters(item.id, chapterFilter)}
              className={pillClass(statusFilter === item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر فصل فلش‌کارت‌ها">
          <button
            type="button"
            aria-pressed={chapterFilter === null}
            onClick={() => selectFilters(statusFilter, null)}
            className={pillClass(chapterFilter === null)}
          >
            همه فصل‌ها
          </button>
          {chapters.map((chapter) => (
            <button
              key={chapter.objectiveId}
              type="button"
              aria-pressed={chapterFilter === chapter.objectiveId}
              onClick={() => selectFilters(statusFilter, chapter.objectiveId)}
              className={cn(pillClass(chapterFilter === chapter.objectiveId), "font-mono")}
              dir="ltr"
            >
              {chapter.objectiveId}
            </button>
          ))}
        </div>
      </div>

      {deckCards.length === 0 ? (
        <GlassCard className="mx-auto max-w-xl p-6 text-center">
          <h3 className="text-lg font-extrabold text-primary-ink">در این فیلتر کارتی نیست</h3>
          <p className="mt-3 leading-8 text-secondary-ink">
            هنوز کارتی با این وضعیت ثبت نشده است. می‌توانید همه‌ی کارت‌های همین فصل را ببینید یا فیلتر دیگری انتخاب کنید.
          </p>
          <GlassButton variant="primary" className="mt-5" onClick={() => selectFilters("all", chapterFilter)}>
            نمایش همه
          </GlassButton>
        </GlassCard>
      ) : sessionFinished ? (
        <GlassCard className="mx-auto max-w-xl p-6 text-center">
          <h3 className="text-xl font-extrabold text-primary-ink">مرور این دک تمام شد</h3>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-xp-green-soft p-4 text-xp-green">
              <div className="text-2xl font-extrabold">{toPersianNumber(deckCounts.mastered)}</div>
              <div className="mt-1 font-bold">بلدم</div>
            </div>
            <div className="rounded-2xl bg-streak-amber-soft p-4 text-streak-amber">
              <div className="text-2xl font-extrabold">{toPersianNumber(deckCounts.review)}</div>
              <div className="mt-1 font-bold">نیاز به مرور</div>
            </div>
          </div>
          <GlassButton variant="primary" className="mt-6" onClick={restart}>
            شروع دوباره
          </GlassButton>
        </GlassCard>
      ) : current ? (
        <FlashcardStage
          card={current.card}
          index={safeIndex}
          total={deckCards.length}
          flipped={flipped}
          onFlip={() => setFlipped((value) => !value)}
          onRate={rate}
          onPrevious={() => goTo(safeIndex - 1)}
          onNext={() => goTo(safeIndex + 1)}
          header={
            <>
              <CodePill unspaced>{current.objectiveId}</CodePill>
              <span>{current.card.tag}</span>
            </>
          }
        />
      ) : null}
    </div>
  );
}
