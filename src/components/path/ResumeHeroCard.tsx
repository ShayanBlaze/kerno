import { ProgressRing } from "@/components/path/ProgressRing";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButtonLink } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import type { ObjectiveEntry } from "@/types/curriculum";

type ResumeHeroCardProps = {
  objective: ObjectiveEntry;
  exam101Readiness: number;
  exam102Readiness: number;
};

export function ResumeHeroCard({ objective, exam101Readiness, exam102Readiness }: ResumeHeroCardProps) {
  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold text-secondary-ink">ادامه از آخرین نقطه</p>
          <div className="mt-3 flex max-w-full flex-wrap items-center gap-2 rounded-2xl bg-accent-soft px-3 py-2">
            <CodePill unspaced>{objective.id}</CodePill>
            <span className="text-sm font-extrabold text-primary-ink">{objective.titleFa}</span>
          </div>
          <GlassButtonLink
            href={`/chapter/${objective.id}`}
            variant="primary"
            className="mt-4"
          >
            ادامه یادگیری
          </GlassButtonLink>
        </div>

        <div className="flex shrink-0 items-center gap-4">
          <ProgressRing label="آزمون ۱۰۱" value={exam101Readiness} />
          <ProgressRing label="آزمون ۱۰۲" value={exam102Readiness} />
        </div>
      </div>
    </GlassCard>
  );
}
