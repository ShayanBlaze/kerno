"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/auth-store";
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
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const GUEST_STORAGE_KEY = "kerno-progress-v1";
export const OWNER_STORAGE_KEY = "kerno-progress-owner-v1";

export type SyncStatus = "guest" | "syncing" | "synced" | "error";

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

export function sanitizeProgress(value: unknown): ProgressState {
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

  const flashcardUpdatedAt: Record<string, string> = {};
  if (isRecord(value.flashcardUpdatedAt)) {
    for (const [cardId, timestamp] of Object.entries(value.flashcardUpdatedAt)) {
      if (typeof timestamp === "string") {
        flashcardUpdatedAt[cardId] = timestamp;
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
    flashcardUpdatedAt,
  };
}

function storageKeyFor(owner: string | null): string {
  return owner ? `${GUEST_STORAGE_KEY}:${owner}` : GUEST_STORAGE_KEY;
}

export function readStoredProgress(storageKey: string): ProgressState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return null;
    }
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeStoredProgress(storageKey: string, state: ProgressState) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {}
}

export function removeStoredProgress(storageKey: string) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(storageKey);
  } catch {}
}

let activeOwner: string | null = null;
let ownerInitialized = false;

function readPersistedOwner(): string | null {
  if (typeof window === "undefined" || !isSupabaseConfigured()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(OWNER_STORAGE_KEY);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

function persistOwner(owner: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (owner) {
      window.localStorage.setItem(OWNER_STORAGE_KEY, owner);
    } else {
      window.localStorage.removeItem(OWNER_STORAGE_KEY);
    }
  } catch {}
}

function loadProgress(): ProgressState {
  return readStoredProgress(storageKeyFor(activeOwner)) ?? DEFAULT_PROGRESS_STATE;
}

let clientSnapshot = DEFAULT_PROGRESS_STATE;
let syncStatus: SyncStatus = "guest";
let initialized = false;
let initializationScheduled = false;
const listeners = new Set<() => void>();

type ProgressEvent = "dirty" | "owner";
let progressEventListener: ((event: ProgressEvent) => void) | null = null;

export function setProgressEventListener(listener: ((event: ProgressEvent) => void) | null) {
  progressEventListener = listener;
}

function emitProgressEvent(event: ProgressEvent) {
  progressEventListener?.(event);
}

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
  if (!ownerInitialized) {
    ownerInitialized = true;
    activeOwner = readPersistedOwner();
  }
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
    if (event.key === OWNER_STORAGE_KEY) {
      const nextOwner = readPersistedOwner();
      if (nextOwner !== activeOwner) {
        activeOwner = nextOwner;
        clientSnapshot = loadProgress();
        initialized = true;
        notifyListeners();
        emitProgressEvent("owner");
      }
      return;
    }

    if (event.key !== storageKeyFor(activeOwner)) {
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

function getSyncStatusSnapshot() {
  return syncStatus;
}

function getServerSyncStatusSnapshot(): SyncStatus {
  return "guest";
}

export function getActiveOwner(): string | null {
  return activeOwner;
}

export function getClientSnapshot(): ProgressState {
  return clientSnapshot;
}

export function setOwner(userId: string | null) {
  if (userId === activeOwner && ownerInitialized) {
    return;
  }

  ownerInitialized = true;
  activeOwner = userId;
  persistOwner(userId);
  clientSnapshot = loadProgress();
  initialized = true;
  notifyListeners();
  emitProgressEvent("owner");
}

export function setSyncStatus(status: SyncStatus) {
  if (status === syncStatus) {
    return;
  }

  syncStatus = status;
  notifyListeners();
}

function commitProgress(nextState: ProgressState) {
  if (nextState === clientSnapshot) {
    return;
  }

  clientSnapshot = nextState;
  writeStoredProgress(storageKeyFor(activeOwner), nextState);
  notifyListeners();
}

export function commitSyncedProgress(nextState: ProgressState) {
  commitProgress(nextState);
}

function mutateProgress(mutate: (state: ProgressState) => ProgressState) {
  initializeSnapshot();
  const before = clientSnapshot;
  commitProgress(mutate(clientSnapshot));
  if (clientSnapshot !== before) {
    emitProgressEvent("dirty");
  }
}

type ProgressContextValue = {
  state: ProgressState;
  syncStatus: SyncStatus;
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
  const storeSyncStatus = useSyncExternalStore(subscribe, getSyncStatusSnapshot, getServerSyncStatusSnapshot);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) {
      return;
    }

    setOwner(user?.id ?? null);
  }, [loading, user]);

  useEffect(() => {
    let active = true;

    void import("@/lib/progress-sync").then((module) => {
      if (active) {
        module.initProgressSync();
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const effectiveSyncStatus: SyncStatus = user ? storeSyncStatus : "guest";
  const value = useMemo(
    () => ({ state, syncStatus: effectiveSyncStatus, ...progressActions }),
    [state, effectiveSyncStatus],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);

  if (!context) {
    throw new Error("useProgress must be used within ProgressProvider");
  }

  return context;
}
