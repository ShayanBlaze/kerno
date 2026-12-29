import { ObjectiveCard } from "@/components/path/ObjectiveCard";
import { TopicIcon } from "@/components/path/TopicIcon";
import { CodePill } from "@/components/ui/CodePill";
import { toPersianNumber } from "@/lib/format";
import { getObjectiveStatusFromProgress } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import type { SyllabusTopic } from "@/types/curriculum";

type TopicGroupProps = {
  topic: SyllabusTopic;
};

export function TopicGroup({ topic }: TopicGroupProps) {
  const { state } = useProgress();

  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        <TopicIcon topicId={topic.id} className="size-7 shrink-0" />
        <h4 className="text-lg font-extrabold text-primary-ink">{topic.titleFa}</h4>
        <CodePill unspaced>{topic.id}</CodePill>
        <span className="text-xs font-bold text-secondary-ink">
          {toPersianNumber(topic.objectives.length)} سرفصل
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {topic.objectives.map((objective) => (
          <ObjectiveCard
            key={objective.id}
            objective={objective}
            status={getObjectiveStatusFromProgress(state, objective.id)}
          />
        ))}
      </div>
    </section>
  );
}
