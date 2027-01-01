"use client";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { FlashcardStage } from "@/components/learning/FlashcardStage";
import { GlassButton } from "@/components/ui/GlassButton";
import { toPersianNumber } from "@/lib/format";
import { useProgress } from "@/lib/progress-store";
import type { Flashcard } from "@/types/curriculum";

type FlashcardDeckProps = {
  cards: Flashcard[];
  objectiveId: string;
};

export function FlashcardDeck({ cards, objectiveId }: FlashcardDeckProps) {
  const { state, rateFlashcard } = useProgress();
  const allCardIds = useMemo(() => cards.map((card) => card.id), [cards]);
  const [deckIds, setDeckIds] = useState(allCardIds);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const deckCards = cards.filter((card) => deckIds.includes(card.id));
  const card = deckCards[Math.min(index, deckCards.length - 1)];
  const allRated = cards.every(
    (item) => state.flashcards[item.id] === "review" || state.flashcards[item.id] === "mastered",
  );
  const masteredCount = cards.filter((item) => state.flashcards[item.id] === "mastered").length;
  const reviewCount = cards.filter((item) => state.flashcards[item.id] === "review").length;
  const showEnd = sessionFinished || (allRated && !replaying);

  const resetPosition = () => {
    setIndex(0);
    setFlipped(false);
    setSessionFinished(false);
  };

  const replayReviewCards = () => {
    const reviewIds = cards
      .filter((item) => state.flashcards[item.id] === "review")
      .map((item) => item.id);
    setDeckIds(reviewIds.length > 0 ? reviewIds : allCardIds);
    setReplaying(true);
    resetPosition();
  };

  const goTo = (nextIndex: number) => {
    setIndex(Math.min(Math.max(nextIndex, 0), deckCards.length - 1));
    setFlipped(false);
  };

  const rate = (rating: "review" | "mastered") => {
    if (!card) {
      return;
    }

    rateFlashcard(objectiveId, card.id, rating, allCardIds);

    const firstUnratedId = cards.find(
      (item) =>
        item.id !== card.id &&
        state.flashcards[item.id] !== "review" &&
        state.flashcards[item.id] !== "mastered",
    )?.id;

    if (index >= deckCards.length - 1) {
      const unratedIndex = firstUnratedId
        ? deckCards.findIndex((item) => item.id === firstUnratedId)
        : -1;
      if (unratedIndex >= 0) {
        goTo(unratedIndex);
        return;
      }
      setSessionFinished(true);
      setReplaying(false);
    } else {
      goTo(index + 1);
    }
  };

  if (cards.length === 0) {
    return <p className="text-secondary-ink">برای این فصل هنوز فلش‌کارتی ثبت نشده است.</p>;
  }

  if (showEnd) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-subtle-border bg-surface p-6 text-center">
        <h3 className="text-xl font-extrabold text-primary-ink">مرور این دسته تمام شد</h3>
        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-xp-green-soft p-4 text-xp-green">
            <div className="text-2xl font-extrabold">{toPersianNumber(masteredCount)}</div>
            <div className="mt-1 font-bold">بلد بودم</div>
          </div>
          <div className="rounded-2xl bg-streak-amber-soft p-4 text-streak-amber">
            <div className="text-2xl font-extrabold">{toPersianNumber(reviewCount)}</div>
            <div className="mt-1 font-bold">نیاز به مرور</div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {reviewCount > 0 ? (
            <GlassButton variant="primary" onClick={replayReviewCards}>
              <RotateCcw aria-hidden="true" className="size-4" />
              مرور کارت‌های نیازمند
            </GlassButton>
          ) : null}
          <GlassButton
            variant="ghost"
            onClick={() => {
              setDeckIds(allCardIds);
              setReplaying(true);
              resetPosition();
            }}
          >
            شروع دوباره همه کارت‌ها
          </GlassButton>
        </div>
      </div>
    );
  }

  if (!card) {
    return null;
  }

  return (
    <FlashcardStage
      card={card}
      index={Math.min(index, deckCards.length - 1)}
      total={deckCards.length}
      flipped={flipped}
      onFlip={() => setFlipped((current) => !current)}
      onRate={rate}
      onPrevious={() => goTo(index - 1)}
      onNext={() => goTo(index + 1)}
      header={<span>{card.tag}</span>}
    />
  );
}
