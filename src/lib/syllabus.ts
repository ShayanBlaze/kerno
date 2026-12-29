import syllabusJson from "../../docs/LPIC1_SYLLABUS.json";
import { flattenObjectives } from "@/lib/curriculum";
import type {
  ObjectiveCounts,
  ObjectiveEntry,
  Syllabus,
  SyllabusExam,
} from "@/types/curriculum";

const syllabus = syllabusJson as Syllabus;

export function getSyllabus(): Syllabus {
  return syllabus;
}

export function getExamById(id: string): SyllabusExam | undefined {
  return syllabus.exams.find((exam) => exam.id === id);
}

export function getAllObjectives(): ObjectiveEntry[] {
  return flattenObjectives(syllabus);
}

export function getObjectiveById(id: string): ObjectiveEntry | undefined {
  return getAllObjectives().find((objective) => objective.id === id);
}

function countExamObjectives(examId: string) {
  const exam = getExamById(examId);

  if (!exam) {
    throw new Error(`Exam not found in syllabus: ${examId}`);
  }

  return exam.topics.reduce((count, topic) => count + topic.objectives.length, 0);
}

export function getObjectiveCounts(): ObjectiveCounts {
  const exam101 = countExamObjectives("101-500");
  const exam102 = countExamObjectives("102-500");

  return {
    exam101,
    exam102,
    total: exam101 + exam102,
  };
}
