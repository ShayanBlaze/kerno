import type { ObjectiveEntry, ObjectiveStatus } from "@/types/curriculum";

export type FlashcardStatus = "new" | "review" | "mastered";

export type ObjectiveProgress = {
  lessonDone: boolean;
  labDone: boolean;
  flashcardsDone: boolean;
  interviewDone: boolean;
  completedAt: string | null;
  xpEarned: number;
  completedMissionIds: string[];
};

export type ProgressState = {
  xp: number;
  streakDays: number;
  lastActiveDate: string | null;
  currentObjectiveId: string;
  objectives: Record<string, ObjectiveProgress>;
  flashcards: Record<string, FlashcardStatus>;
  flashcardUpdatedAt?: Record<string, string>;
};

export const XP_AWARDS = { lesson: 20, flashcards: 15, interview: 15, chapter: 50 } as const;

export const DEFAULT_CURRENT_OBJECTIVE_ID = "103.1";

export const EMPTY_OBJECTIVE_PROGRESS: ObjectiveProgress = {
  lessonDone: false,
  labDone: false,
  flashcardsDone: false,
  interviewDone: false,
  completedAt: null,
  xpEarned: 0,
  completedMissionIds: [],
};

export const DEFAULT_PROGRESS_STATE: ProgressState = {
  xp: 0,
  streakDays: 0,
  lastActiveDate: null,
  currentObjectiveId: DEFAULT_CURRENT_OBJECTIVE_ID,
  objectives: {},
  flashcards: {},
};

export function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return localDateString(date);
}

function touchStreak(state: ProgressState, today: string): ProgressState {
  if (state.lastActiveDate === today) {
    return state;
  }

  const continues = state.lastActiveDate !== null && addDays(state.lastActiveDate, 1) === today;

  return {
    ...state,
    streakDays: continues ? state.streakDays + 1 : 1,
    lastActiveDate: today,
  };
}

export function getDisplayStreak(state: ProgressState, today?: string): number {
  if (!state.lastActiveDate) {
    return 0;
  }

  const currentDate = today ?? localDateString();

  if (state.lastActiveDate === currentDate || addDays(state.lastActiveDate, 1) === currentDate) {
    return state.streakDays;
  }

  return 0;
}

export function getObjectiveProgress(state: ProgressState, objectiveId: string): ObjectiveProgress {
  return state.objectives[objectiveId] ?? EMPTY_OBJECTIVE_PROGRESS;
}

function putObjective(
  state: ProgressState,
  objectiveId: string,
  objective: ObjectiveProgress,
): ProgressState {
  return {
    ...state,
    objectives: {
      ...state.objectives,
      [objectiveId]: objective,
    },
  };
}

export function completeLessonProgress(
  state: ProgressState,
  objectiveId: string,
  today = localDateString(),
): ProgressState {
  const objective = getObjectiveProgress(state, objectiveId);

  if (objective.lessonDone) {
    return state;
  }

  const active = touchStreak(state, today);

  return putObjective(
    { ...active, xp: active.xp + XP_AWARDS.lesson },
    objectiveId,
    { ...objective, lessonDone: true, xpEarned: objective.xpEarned + XP_AWARDS.lesson },
  );
}

export function completeMissionProgress(
  state: ProgressState,
  objectiveId: string,
  missionId: string,
  xpReward: number,
  totalMissions: number,
  today = localDateString(),
): ProgressState {
  const objective = getObjectiveProgress(state, objectiveId);

  if (objective.completedMissionIds.includes(missionId)) {
    return state;
  }

  const active = touchStreak(state, today);
  const completedMissionIds = [...objective.completedMissionIds, missionId];

  return putObjective(
    { ...active, xp: active.xp + xpReward },
    objectiveId,
    {
      ...objective,
      completedMissionIds,
      labDone: completedMissionIds.length === totalMissions,
      xpEarned: objective.xpEarned + xpReward,
    },
  );
}

export function rateFlashcardProgress(
  state: ProgressState,
  objectiveId: string,
  cardId: string,
  rating: Exclude<FlashcardStatus, "new">,
  cardIds: string[],
  today = localDateString(),
  ratedAt = new Date().toISOString(),
): ProgressState {
  const flashcardUpdatedAt = { ...state.flashcardUpdatedAt, [cardId]: ratedAt };

  if (state.flashcards[cardId] === rating) {
    return { ...touchStreak(state, today), flashcardUpdatedAt };
  }

  const active = touchStreak(state, today);
  const flashcards = { ...active.flashcards, [cardId]: rating };
  const objective = getObjectiveProgress(active, objectiveId);
  const allRated = cardIds.every((id) => flashcards[id] === "review" || flashcards[id] === "mastered");
  const shouldAwardDeck = allRated && !objective.flashcardsDone;
  const xpAward = shouldAwardDeck ? XP_AWARDS.flashcards : 0;

  const withFlashcards = {
    ...active,
    xp: active.xp + xpAward,
    flashcards,
    flashcardUpdatedAt,
  };

  return putObjective(
    withFlashcards,
    objectiveId,
    {
      ...objective,
      flashcardsDone: objective.flashcardsDone || allRated,
      xpEarned: objective.xpEarned + xpAward,
    },
  );
}

export function completeInterviewProgress(
  state: ProgressState,
  objectiveId: string,
  today = localDateString(),
): ProgressState {
  const objective = getObjectiveProgress(state, objectiveId);

  if (objective.interviewDone) {
    return state;
  }

  const active = touchStreak(state, today);

  return putObjective(
    { ...active, xp: active.xp + XP_AWARDS.interview },
    objectiveId,
    { ...objective, interviewDone: true, xpEarned: objective.xpEarned + XP_AWARDS.interview },
  );
}

export function canCompleteChapter(objective: ObjectiveProgress): boolean {
  return objective.lessonDone && objective.labDone && objective.flashcardsDone && objective.interviewDone;
}

export function completeChapterProgress(
  state: ProgressState,
  objectiveId: string,
  orderedObjectiveIds: string[],
  today = localDateString(),
  completedAt = new Date().toISOString(),
): ProgressState {
  const objective = getObjectiveProgress(state, objectiveId);

  if (objective.completedAt !== null || !canCompleteChapter(objective)) {
    return state;
  }

  const active = touchStreak(state, today);
  let currentObjectiveId = active.currentObjectiveId;

  if (active.currentObjectiveId === objectiveId) {
    const startIndex = orderedObjectiveIds.indexOf(objectiveId);
    const nextObjective = orderedObjectiveIds
      .slice(startIndex + 1)
      .find((id) => getObjectiveProgress(active, id).completedAt === null);
    currentObjectiveId = nextObjective ?? objectiveId;
  }

  return putObjective(
    { ...active, xp: active.xp + XP_AWARDS.chapter, currentObjectiveId },
    objectiveId,
    { ...objective, completedAt, xpEarned: objective.xpEarned + XP_AWARDS.chapter },
  );
}

export function getObjectiveStatusFromProgress(state: ProgressState, objectiveId: string): ObjectiveStatus {
  const objective = getObjectiveProgress(state, objectiveId);

  if (objective.completedAt !== null) {
    return "completed";
  }

  if (state.currentObjectiveId === objectiveId) {
    return "current";
  }

  return "upcoming";
}

export function getCompletedLayerCount(objective: ObjectiveProgress): number {
  return [objective.lessonDone, objective.labDone, objective.flashcardsDone, objective.interviewDone].filter(Boolean).length;
}

export function getExamReadiness(
  state: ProgressState,
  objectives: ObjectiveEntry[],
  examId: string,
): number {
  const examObjectives = objectives.filter((objective) => objective.examId === examId);

  if (examObjectives.length === 0) {
    return 0;
  }

  const completed = examObjectives.filter(
    (objective) => getObjectiveProgress(state, objective.id).completedAt !== null,
  ).length;

  return Math.round((completed / examObjectives.length) * 100);
}
