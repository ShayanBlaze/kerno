export type ExamId = "101-500" | "102-500";

export type SyllabusObjective = {
  id: string;
  titleFa: string;
  titleEn: string;
  weight: number;
};

export type SyllabusTopic = {
  id: string;
  titleFa: string;
  titleEn: string;
  objectives: SyllabusObjective[];
};

export type SyllabusExam = {
  id: ExamId;
  titleFa: string;
  titleEn: string;
  topics: SyllabusTopic[];
};

export type Syllabus = {
  certification: string;
  version: string;
  exams: SyllabusExam[];
};

export type ObjectiveStatus = "completed" | "current" | "upcoming";

export type ObjectiveEntry = SyllabusObjective & {
  examId: ExamId;
  topicId: string;
  topicTitleFa: string;
};

export type ObjectiveCounts = {
  exam101: number;
  exam102: number;
  total: number;
};
