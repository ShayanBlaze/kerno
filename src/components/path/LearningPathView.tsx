import type { AppTabId } from "@/components/layout/navigation";
import { ResumeHeroCard } from "@/components/path/ResumeHeroCard";
import { TopicGroup } from "@/components/path/TopicGroup";
import { flattenObjectives } from "@/lib/curriculum";
import { CURRENT_OBJECTIVE_ID } from "@/lib/progress";
import type { Syllabus } from "@/types/curriculum";

type LearningPathViewProps = {
  activeTab: AppTabId;
  syllabus: Syllabus;
};

export function LearningPathView({ activeTab, syllabus }: LearningPathViewProps) {
  const exams = syllabus.exams.filter((exam) => {
    if (activeTab === "exam101") {
      return exam.id === "101-500";
    }
    if (activeTab === "exam102") {
      return exam.id === "102-500";
    }
    return true;
  });
  const currentObjective = flattenObjectives(syllabus).find(
    (objective) => objective.id === CURRENT_OBJECTIVE_ID,
  );

  return (
    <div>
      {currentObjective ? <ResumeHeroCard objective={currentObjective} /> : null}

      <div className="mt-8 space-y-9">
        {exams.map((exam) => (
          <section key={exam.id}>
            {exams.length > 1 ? (
              <h3 className="text-xl font-extrabold text-primary-ink">{exam.titleFa}</h3>
            ) : null}
            <div className="mt-5 space-y-8">
              {exam.topics.map((topic) => (
                <TopicGroup key={topic.id} topic={topic} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
