import syllabusJson from "../../docs/LPIC1_SYLLABUS.json";

type SyllabusObjective = {
  id: string;
  titleFa: string;
  titleEn: string;
  weight: number;
};

type SyllabusTopic = {
  id: string;
  titleFa: string;
  titleEn: string;
  objectives: SyllabusObjective[];
};

type SyllabusExam = {
  id: string;
  titleFa: string;
  titleEn: string;
  topics: SyllabusTopic[];
};

type Syllabus = {
  certification: string;
  version: string;
  exams: SyllabusExam[];
};

export type ObjectiveCounts = {
  exam101: number;
  exam102: number;
  total: number;
};

const syllabus = syllabusJson as Syllabus;

function countExamObjectives(examId: string) {
  const exam = syllabus.exams.find((item) => item.id === examId);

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
