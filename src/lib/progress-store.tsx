"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  completeChapterProgress,
  completeInterviewProgress,
  completeLessonProgress,
  completeMissionProgress,
  DEFAULT_PROGRESS_STATE,
  localDateString,
  rateFlashcardProgress,
  type FlashcardStatus,
  type ObjectiveProgress,
  type ProgressState,
} from "@/lib/progress";

const STORAGE_KEY = "kerno-progress-v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readObjectiveProgress(value: unknown): ObjectiveProgress | null {
  if (!isRecord(value)) {
    return null;
  }

  const completedMissionIds = Array.isArray(value.completedMissionIds)
    ? value.completedMissionIds.filter((item): item is string => typeof item === "string")
    : null;

  if (
    typeof value.lessonDone !== "boolean" ||
    typeof value.labDone !== "boolean" ||
    typeof value.flashcardsDone !== "boolean" ||
    typeof value.interviewDone !== "boolean" ||
    typeof value.xpEarned !== "number" ||
    !Number.isFinite(value.xpEarned) ||
    completedMissionIds === null ||
    (value.completedAt !== null && typeof value.completedAt !== "string")
  ) {
    return null;
  }

  return {
    lessonDone: value.lessonDone,
    labDone: value.labDone,
    flashcardsDone: value.flashcardsDone,
    interviewDone: value.interviewDone,
    completedAt: value.completedAt,
    xpEarned: Math.max(0, value.xpEarned),
    completedMissionIds: Array.from(new Set(completedMissionIds)),
  };
}

function sanitizeProgress(value: unknown): ProgressState {
  if (!isRecord(value)) {
    return DEFAULT_PROGRESS_STATE;
  }

  const objectives: ProgressState["objectives"] = {};
  if (isRecord(value.objectives)) {
    for (const [objectiveId, objectiveValue] of Object.entries(value.objectives)) {
      const objective = readObjectiveProgress(objectiveValue);
      if (objective) {
        objectives[objectiveId] = objective;
      }
    }
  }

  const flashcards: ProgressState["flashcards"] = {};
  if (isRecord(value.flashcards)) {
    for (const [cardId, status] of Object.entries(value.flashcards)) {
      if (status === "new" || status === "review" || status === "mastered") {
        flashcards[cardId] = status;
      }
    }
  }

  return {
    xp: typeof value.xp === "number" && Number.isFinite(value.xp) ? Math.max(0, value.xp) : 0,
    streakDays:
      typeof value.streakDays === "number" && Number.isFinite(value.streakDays)
        ? Math.max(0, Math.floor(value.streakDays))
        : 0,
    lastActiveDate:
      typeof value.lastActiveDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.lastActiveDate)
        ? value.lastActiveDate
        : null,
    currentObjectiveId:
      typeof value.currentObjectiveId === "string" && value.currentObjectiveId.length > 0
        ? value.currentObjectiveId
        : DEFAULT_PROGRESS_STATE.currentObjectiveId,
    objectives,
    flashcards,
  };
}

function loadProgress(): ProgressState {
  if (typeof window === "undefined") {
    return DEFAULT_PROGRESS_STATE;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_PROGRESS_STATE;
    }
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return DEFAULT_PROGRESS_STATE;
  }
}

function saveProgress(state: ProgressState) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

let clientSnapshot = DEFAULT_PROGRESS_STATE;
let initialized = false;
let initializationScheduled = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function initializeSnapshot() {
  if (initialized) {
    return;
  }

  initialized = true;
  clientSnapshot = loadProgress();
  notifyListeners();
}

function scheduleInitialize() {
  if (initialized || initializationScheduled) {
    return;
  }

  initializationScheduled = true;
  queueMicrotask(() => {
    initializationScheduled = false;
    initializeSnapshot();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  scheduleInitialize();

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) {
      return;
    }
    clientSnapshot = loadProgress();
    initialized = true;
    notifyListeners();
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot() {
  return clientSnapshot;
}

function getServerSnapshot() {
  return DEFAULT_PROGRESS_STATE;
}

function commitProgress(nextState: ProgressState) {
  if (nextState === clientSnapshot) {
    return;
  }

  clientSnapshot = nextState;
  saveProgress(nextState);
  notifyListeners();
}

function mutateProgress(mutate: (state: ProgressState) => ProgressState) {
  initializeSnapshot();
  commitProgress(mutate(clientSnapshot));
}

type ProgressContextValue = {
  state: ProgressState;
  completeLesson: (objectiveId: string) => void;
  completeMission: (objectiveId: string, missionId: string, xpReward: number, totalMissions: number) => void;
  rateFlashcard: (
    objectiveId: string,
    cardId: string,
    rating: Exclude<FlashcardStatus, "new">,
    cardIds: string[],
  ) => void;
  completeInterview: (objectiveId: string) => void;
  completeChapter: (objectiveId: string, orderedObjectiveIds: string[]) => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

const progressActions = {
  completeLesson(objectiveId: string) {
    mutateProgress((state) => completeLessonProgress(state, objectiveId, localDateString()));
  },
  completeMission(objectiveId: string, missionId: string, xpReward: number, totalMissions: number) {
    mutateProgress((state) =>
      completeMissionProgress(state, objectiveId, missionId, xpReward, totalMissions, localDateString()),
    );
  },
  rateFlashcard(
    objectiveId: string,
    cardId: string,
    rating: Exclude<FlashcardStatus, "new">,
    cardIds: string[],
  ) {
    mutateProgress((state) =>
      rateFlashcardProgress(state, objectiveId, cardId, rating, cardIds, localDateString()),
    );
  },
  completeInterview(objectiveId: string) {
    mutateProgress((state) => completeInterviewProgress(state, objectiveId, localDateString()));
  },
  completeChapter(objectiveId: string, orderedObjectiveIds: string[]) {
    mutateProgress((state) =>
      completeChapterProgress(state, objectiveId, orderedObjectiveIds, localDateString(), new Date().toISOString()),
    );
  },
};

export function ProgressProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo(() => ({ state, ...progressActions }), [state]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);

  if (!context) {
    throw new Error("useProgress must be used within ProgressProvider");
  }

  return context;
}
