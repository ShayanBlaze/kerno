import type { ObjectiveEntry, Syllabus } from "@/types/curriculum";

export function flattenObjectives(syllabus: Syllabus): ObjectiveEntry[] {
  return syllabus.exams.flatMap((exam) =>
    exam.topics.flatMap((topic) =>
      topic.objectives.map((objective) => ({
        ...objective,
        examId: exam.id,
        topicId: topic.id,
        topicTitleFa: topic.titleFa,
      })),
    ),
  );
}
