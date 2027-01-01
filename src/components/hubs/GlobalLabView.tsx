"use client";

import { Check } from "lucide-react";
import { useMemo, useRef } from "react";
import { InteractiveTerminal, type InteractiveTerminalHandle } from "@/components/terminal/InteractiveTerminal";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButtonLink } from "@/components/ui/GlassButton";
import { getAllChapters } from "@/content/chapters";
import { cn } from "@/lib/cn";
import { toPersianNumber } from "@/lib/format";
import { sandboxCommands, sandboxDirectory, sandboxEnvironment } from "@/lib/lab/sandbox";
import { getObjectiveProgress } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import { getObjectiveById } from "@/lib/syllabus";

function ignoreCommand() {}

export function GlobalLabView() {
  const { state } = useProgress();
  const terminalRef = useRef<InteractiveTerminalHandle>(null);
  const chapters = useMemo(() => getAllChapters().filter((chapter) => chapter.lab.missions.length > 0), []);

  return (
    <div className="space-y-10">
      <section aria-labelledby="sandbox-heading">
        <h3 id="sandbox-heading" className="text-xl font-extrabold text-primary-ink">
          آزمایشگاه آزاد لینوکس (Sandbox)
        </h3>
        <p className="mt-2 leading-8 text-secondary-ink">
          یک نشست تمرینی در <CodePill unspaced>/home/student</CodePill>؛ دستورها امن و شبیه‌سازی‌شده اجرا می‌شوند.
        </p>

        <div className="mt-4 flex flex-wrap gap-2" dir="ltr">
          {sandboxCommands.map((command) => (
            <button
              key={command}
              type="button"
              onClick={() => terminalRef.current?.insert(command)}
              className="cursor-pointer rounded-full border border-subtle-border bg-elevated px-3 py-1.5 text-left font-mono text-xs font-semibold text-primary-ink transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            >
              {command}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <InteractiveTerminal
            ref={terminalRef}
            initialDirectory={sandboxDirectory}
            environment={sandboxEnvironment}
            onCommand={ignoreCommand}
          />
        </div>
      </section>

      <section aria-labelledby="chapter-labs-heading">
        <h3 id="chapter-labs-heading" className="text-xl font-extrabold text-primary-ink">
          مأموریت‌های آزمایشگاهی فصل‌ها
        </h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {chapters.map((chapter) => {
            const objective = getObjectiveById(chapter.objectiveId);
            const progress = getObjectiveProgress(state, chapter.objectiveId);
            const total = chapter.lab.missions.length;
            const completed = chapter.lab.missions.filter((mission) => progress.completedMissionIds.includes(mission.id)).length;
            const allDone = completed === total;

            return (
              <article key={chapter.objectiveId} className="rounded-3xl border border-subtle-border bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CodePill unspaced>{chapter.objectiveId}</CodePill>
                    <h4 className="mt-3 font-extrabold leading-8 text-primary-ink">
                      {objective?.titleFa ?? chapter.objectiveId}
                    </h4>
                  </div>
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border",
                      allDone ? "border-xp-green bg-xp-green-soft text-xp-green" : "border-strong-border text-secondary-ink",
                    )}
                    aria-label={allDone ? "همه مأموریت‌ها تکمیل شده" : "مأموریت‌ها تکمیل نشده"}
                  >
                    {allDone ? <Check aria-hidden="true" className="size-4" /> : null}
                  </span>
                </div>
                <div className={cn("mt-4 text-sm font-bold", allDone ? "text-xp-green" : "text-secondary-ink")}>
                  {toPersianNumber(completed)} از {toPersianNumber(total)} مأموریت
                </div>
                <GlassButtonLink href={`/chapter/${chapter.objectiveId}?tab=lab`} variant="primary" className="mt-5">
                  رفتن به آزمایشگاه فصل
                </GlassButtonLink>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
