import type { AppTabId } from "@/components/layout/navigation";
import { ResumeHeroCard } from "@/components/path/ResumeHeroCard";
import { TopicGroup } from "@/components/path/TopicGroup";
import { flattenObjectives } from "@/lib/curriculum";
import { getExamReadiness } from "@/lib/progress";
import { useProgress } from "@/lib/progress-store";
import type { Syllabus } from "@/types/curriculum";

type LearningPathViewProps = {
  activeTab: AppTabId;
  syllabus: Syllabus;
};

export function LearningPathView({ activeTab, syllabus }: LearningPathViewProps) {
  const { state } = useProgress();
  const objectives = flattenObjectives(syllabus);
  const exams = syllabus.exams.filter((exam) => {
    if (activeTab === "exam101") {
      return exam.id === "101-500";
    }
    if (activeTab === "exam102") {
      return exam.id === "102-500";
    }
    return true;
  });
  const currentObjective = objectives.find((objective) => objective.id === state.currentObjectiveId);
  const exam101Readiness = getExamReadiness(state, objectives, "101-500");
  const exam102Readiness = getExamReadiness(state, objectives, "102-500");

  return (
    <div>
      {currentObjective ? (
        <ResumeHeroCard
          objective={currentObjective}
          exam101Readiness={exam101Readiness}
          exam102Readiness={exam102Readiness}
        />
      ) : null}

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
