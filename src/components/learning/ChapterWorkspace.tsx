"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useLayoutEffect, useState } from "react";
import { ChapterCompleteModal } from "@/components/learning/ChapterCompleteModal";
import { ChapterLabView } from "@/components/learning/ChapterLabView";
import {
  ChapterLayerTabs,
  getChapterLayerPanelId,
  getChapterLayerTabId,
} from "@/components/learning/ChapterLayerTabs";
import { FlashcardDeck } from "@/components/learning/FlashcardDeck";
import { InterviewPanel } from "@/components/learning/InterviewPanel";
import { LessonView } from "@/components/learning/LessonView";
import { BackToHomeHeader } from "@/components/layout/BackToHomeHeader";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButtonLink } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { getChapterContent } from "@/content/chapters";
import { parseChapterLayer, type ChapterLayerId } from "@/lib/chapter-layers";
import { toPersianNumber } from "@/lib/format";
import { getObjectiveProgress } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import type { ObjectiveEntry } from "@/types/curriculum";

type ChapterWorkspaceProps = {
  objective: ObjectiveEntry;
  orderedObjectiveIds: string[];
};

type ChapterLayerDeepLinkProps = {
  onLayer: (layer: ChapterLayerId) => void;
};

function ChapterLayerDeepLink({ onLayer }: ChapterLayerDeepLinkProps) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  useLayoutEffect(() => {
    const layer = parseChapterLayer(tabParam);
    if (layer) {
      onLayer(layer);
    }
  }, [onLayer, tabParam]);

  return null;
}

export function ChapterWorkspace({ objective, orderedObjectiveIds }: ChapterWorkspaceProps) {
  const content = getChapterContent(objective.id);
  const { state, completeLesson } = useProgress();
  const objectiveProgress = getObjectiveProgress(state, objective.id);
  const [activeLayer, setActiveLayer] = useState<ChapterLayerId>("lesson");

  return (
    <div className="min-h-screen bg-canvas text-primary-ink">
      <BackToHomeHeader title={objective.titleFa} />

      <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-8 sm:px-6">
        <div className="max-w-3xl">
          <CodePill unspaced>{objective.id}</CodePill>
          <h2 className="mt-3 text-2xl font-extrabold leading-10 text-primary-ink sm:text-3xl">
            {objective.titleFa}
          </h2>
          <p dir="ltr" className="mt-2 text-right text-sm leading-7 text-secondary-ink">
            {objective.titleEn}
          </p>
        </div>

        {!content ? (
          <GlassCard className="mt-8 p-6 sm:p-8">
            <h3 className="text-xl font-extrabold text-primary-ink">محتوای کامل این فصل هنوز آماده نیست</h3>
            <p className="mt-3 leading-8 text-secondary-ink">
              این سرفصل در مسیر LPIC-1 قرار دارد، اما فضای کاری پنج‌لایه‌ی آن هنوز تولید نشده است. فعلاً می‌توانید نمونه‌ی آماده‌ی فصل
              <CodePill unspaced className="mx-1">103.1</CodePill>
              را تجربه کنید.
            </p>
            <dl className="mt-6 grid gap-4 border-t border-subtle-border pt-6 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-bold text-secondary-ink">موضوع</dt>
                <dd className="mt-1 text-sm font-extrabold text-primary-ink">{objective.topicTitleFa}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-secondary-ink">آزمون</dt>
                <dd className="mt-1 text-sm font-extrabold text-primary-ink">
                  {objective.examId === "101-500" ? "آزمون ۱۰۱" : "آزمون ۱۰۲"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold text-secondary-ink">ضریب</dt>
                <dd className="mt-1 text-sm font-extrabold text-primary-ink">{toPersianNumber(objective.weight)}</dd>
              </div>
            </dl>
            <GlassButtonLink href="/chapter/103.1" variant="primary" className="mt-7">
              رفتن به نمونه آماده
              <CodePill unspaced className="mx-1">103.1</CodePill>
            </GlassButtonLink>
          </GlassCard>
        ) : (
          <>
            <Suspense fallback={null}>
              <ChapterLayerDeepLink onLayer={setActiveLayer} />
            </Suspense>
            <div className="mt-7">
              <ChapterLayerTabs
                activeLayer={activeLayer}
                objectiveId={objective.id}
                completedLayers={{
                  lesson: objectiveProgress.lessonDone,
                  lab: objectiveProgress.labDone,
                  flashcards: objectiveProgress.flashcardsDone,
                  interview: objectiveProgress.interviewDone,
                }}
                onLayerChange={setActiveLayer}
              />
            </div>

            <div className="mt-8">
              <section
                role="tabpanel"
                id={getChapterLayerPanelId(objective.id, "lesson")}
                aria-labelledby={getChapterLayerTabId(objective.id, "lesson")}
                hidden={activeLayer !== "lesson"}
              >
                <LessonView
                  lesson={content.lesson}
                  completed={objectiveProgress.lessonDone}
                  onComplete={() => completeLesson(objective.id)}
                />
              </section>
              <section
                role="tabpanel"
                id={getChapterLayerPanelId(objective.id, "lab")}
                aria-labelledby={getChapterLayerTabId(objective.id, "lab")}
                hidden={activeLayer !== "lab"}
              >
                <ChapterLabView lab={content.lab} objectiveId={objective.id} />
              </section>
              <section
                role="tabpanel"
                id={getChapterLayerPanelId(objective.id, "flashcards")}
                aria-labelledby={getChapterLayerTabId(objective.id, "flashcards")}
                hidden={activeLayer !== "flashcards"}
              >
                <FlashcardDeck cards={content.flashcards} objectiveId={objective.id} />
              </section>
              <section
                role="tabpanel"
                id={getChapterLayerPanelId(objective.id, "interview")}
                aria-labelledby={getChapterLayerTabId(objective.id, "interview")}
                hidden={activeLayer !== "interview"}
              >
                <InterviewPanel questions={content.interviewQuestions} objectiveId={objective.id} />
              </section>
            </div>

            <ChapterCompleteModal
              objectiveId={objective.id}
              orderedObjectiveIds={orderedObjectiveIds}
              summary={content.goldenSummary}
            />
          </>
        )}
      </main>
    </div>
  );
}
