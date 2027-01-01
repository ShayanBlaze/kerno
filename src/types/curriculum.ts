import type { VfsReader } from "@/lib/vfs/types";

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

export type CodeSample = {
  title?: string;
  code: string;
};

export type LessonSection = {
  id: string;
  title: string;
  paragraphs: string[];
  sample?: CodeSample;
};

export type CommandFlag = {
  flag: string;
  desc: string;
};

export type CommandGuide = {
  command: string;
  syntax: string;
  summary: string;
  flags: CommandFlag[];
  example: CodeSample;
};

export type ReferenceFile = {
  path: string;
  desc: string;
};

export type Lesson = {
  intro: string[];
  sections: LessonSection[];
  commands: CommandGuide[];
  configFiles: ReferenceFile[];
  examTips: string[];
  pitfalls: string[];
};

export type InitialFile = string | {
  content?: string;
  mode?: number;
  owner?: string;
  group?: string;
  directory?: true;
  symlinkTo?: string;
};

export type ShellState = {
  cwd: string;
  vfs: VfsReader;
  variables: Readonly<Record<string, string>>;
  exportedNames: readonly string[];
  history: readonly string[];
};

export type ExecutedCommand = {
  argv: readonly string[];
  exitCode: number;
  stdout: string;
};

export type CommandAttempt = {
  line: string;
  executed: readonly ExecutedCommand[];
  state: ShellState;
};

export type MissionValidator = (attempt: CommandAttempt) => boolean;

export type LabMission = {
  id: string;
  title: string;
  prompt: string;
  hint: string;
  xpReward: number;
  sampleSolution: string;
  validate: MissionValidator;
};

export type ChapterLab = {
  briefing: string;
  initialDirectory: string;
  environment: Readonly<Record<string, string>>;
  initialFiles?: Readonly<Record<string, InitialFile>>;
  missions: LabMission[];
};

export type Flashcard = {
  id: string;
  front: string;
  back: string;
  commandExample?: string;
  tag: string;
};

export type InterviewQuestion = {
  id: string;
  type: "interview" | "scenario";
  difficulty: "مقدماتی" | "متوسط" | "پیشرفته";
  question: string;
  answer: string[];
  keyTakeaway: string;
};

export type GoldenSummary = {
  keyCommands: { cmd: string; desc: string }[];
  examTraps: string[];
  quickRecap: string[];
};

export type ChapterContent = {
  objectiveId: string;
  estimatedMinutes: number;
  lesson: Lesson;
  lab: ChapterLab;
  flashcards: Flashcard[];
  interviewQuestions: InterviewQuestion[];
  goldenSummary: GoldenSummary;
};
