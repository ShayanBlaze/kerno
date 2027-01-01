"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { RichText } from "@/components/learning/RichText";
import { InteractiveTerminal } from "@/components/terminal/InteractiveTerminal";
import { CodePill } from "@/components/ui/CodePill";
import { toPersianNumber } from "@/lib/format";
import { getObjectiveProgress } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import { cn } from "@/lib/cn";
import type { ChapterLab, CommandAttempt } from "@/types/curriculum";

type ChapterLabViewProps = {
  lab: ChapterLab;
  objectiveId: string;
};

export function ChapterLabView({ lab, objectiveId }: ChapterLabViewProps) {
  const { state, completeMission } = useProgress();
  const objective = getObjectiveProgress(state, objectiveId);
  const [openHints, setOpenHints] = useState<ReadonlySet<string>>(new Set());
  const [openSolutions, setOpenSolutions] = useState<ReadonlySet<string>>(new Set());
  const [lastCompletedMissionId, setLastCompletedMissionId] = useState<string | null>(null);

  const toggleInSet = (
    current: ReadonlySet<string>,
    id: string,
    setValue: (value: ReadonlySet<string>) => void,
  ) => {
    const next = new Set(current);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setValue(next);
  };

  const handleCommand = (attempt: CommandAttempt) => {
    const mission = lab.missions.find((item) => !objective.completedMissionIds.includes(item.id));

    if (!mission) {
      return;
    }

    if (mission.validate(attempt)) {
      completeMission(objectiveId, mission.id, mission.xpReward, lab.missions.length);
      setLastCompletedMissionId(mission.id);
    }
  };

  return (
    <div>
      <p className="max-w-3xl leading-8 text-secondary-ink">
        <RichText text={lab.briefing} />
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <InteractiveTerminal
          initialDirectory={lab.initialDirectory}
          environment={lab.environment}
          initialFiles={lab.initialFiles}
          onCommand={handleCommand}
        />

        <aside aria-label="مأموریت‌های آزمایشگاه" className="space-y-4">
          <h3 className="text-lg font-extrabold text-primary-ink">مأموریت‌ها</h3>
          {lab.missions.map((mission, index) => {
            const completed = objective.completedMissionIds.includes(mission.id);
            const hintOpen = openHints.has(mission.id);
            const solutionOpen = openSolutions.has(mission.id);
            const justCompleted = lastCompletedMissionId === mission.id;

            return (
              <section key={mission.id} className="rounded-2xl border border-subtle-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-secondary-ink">{toPersianNumber(index + 1)}</span>
                      <h4 className="font-extrabold text-primary-ink">{mission.title}</h4>
                    </div>
                    <p className="mt-2 text-sm leading-7 text-secondary-ink">
                      <RichText text={mission.prompt} />
                    </p>
                  </div>
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border",
                      completed ? "border-xp-green bg-xp-green-soft text-xp-green" : "border-strong-border text-secondary-ink",
                    )}
                    aria-label={completed ? "تکمیل‌شده" : "تکمیل‌نشده"}
                  >
                    {completed ? <Check aria-hidden="true" className="size-4" /> : null}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-xp-green-soft px-2 py-1 text-xp-green">
                    {toPersianNumber(mission.xpReward)} XP
                  </span>
                  {justCompleted ? (
                    <span className="rounded-full bg-xp-green-soft px-2 py-1 text-xp-green" role="status">
                      آفرین، مأموریت تکمیل شد
                    </span>
                  ) : null}
                </div>

                <button
                  type="button"
                  aria-expanded={hintOpen}
                  onClick={() => toggleInSet(openHints, mission.id, setOpenHints)}
                  className="mt-3 flex cursor-pointer items-center gap-1 text-sm font-bold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  راهنما
                  <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", hintOpen && "rotate-180")} />
                </button>
                {hintOpen ? (
                  <div className="mt-3 border-r-2 border-accent pr-3 text-sm leading-7 text-secondary-ink">
                    <RichText text={mission.hint} />
                    <button
                      type="button"
                      aria-expanded={solutionOpen}
                      onClick={() => toggleInSet(openSolutions, mission.id, setOpenSolutions)}
                      className="mt-2 block cursor-pointer text-sm font-bold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      نمایش راه‌حل
                    </button>
                    {solutionOpen ? (
                      <div className="mt-2">
                        <CodePill unspaced>{mission.sampleSolution}</CodePill>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
