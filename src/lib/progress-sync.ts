import { mergeProgressStates, type MergeContext } from "@/lib/progress-merge";
import {
  DEFAULT_PROGRESS_STATE,
  EMPTY_OBJECTIVE_PROGRESS,
  XP_AWARDS,
  type ObjectiveProgress,
  type ProgressState,
} from "@/lib/progress";
import {
  GUEST_STORAGE_KEY,
  commitSyncedProgress,
  getActiveOwner,
  getClientSnapshot,
  readStoredProgress,
  removeStoredProgress,
  sanitizeProgress,
  setProgressEventListener,
  setSyncStatus,
  writeStoredProgress,
} from "@/lib/progress-store";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type ProfileRow = {
  id: string;
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  current_objective_id: string;
};

type ObjectiveRow = {
  objective_id: string;
  lesson_done: boolean;
  lab_done: boolean;
  flashcards_done: boolean;
  interview_done: boolean;
  completed_at: string | null;
  xp_earned: number;
  completed_mission_ids: string[];
};

type FlashcardRow = {
  card_id: string;
  status: string;
  updated_at: string | null;
};

type CardIndex = Record<string, string>;

function userStorageKey(userId: string): string {
  return `${GUEST_STORAGE_KEY}:${userId}`;
}

function toIso(timestamp: string): string {
  return new Date(timestamp).toISOString();
}

async function buildMergeContext(): Promise<{ context: MergeContext; cardIndex: CardIndex }> {
  const [syllabusModule, chaptersModule] = await Promise.all([import("@/lib/syllabus"), import("@/content/chapters")]);

  const objectives = syllabusModule.getAllObjectives();
  const chapters: MergeContext["chapters"] = {};
  const cardIndex: CardIndex = {};

  for (const objective of objectives) {
    const chapter = chaptersModule.getChapterContent(objective.id);
    if (!chapter) {
      continue;
    }

    chapters[objective.id] = {
      missions: chapter.lab.missions.map((mission) => ({ id: mission.id, xpReward: mission.xpReward })),
      cardIds: chapter.flashcards.map((card) => card.id),
    };

    for (const card of chapter.flashcards) {
      cardIndex[card.id] = objective.id;
    }
  }

  return {
    context: { orderedObjectiveIds: objectives.map((objective) => objective.id), chapters },
    cardIndex,
  };
}

function parseCloudState(
  profile: ProfileRow | null,
  objectiveRows: ObjectiveRow[],
  flashcardRows: FlashcardRow[],
): ProgressState {
  const objectives: ProgressState["objectives"] = {};

  for (const row of objectiveRows) {
    objectives[row.objective_id] = {
      lessonDone: row.lesson_done,
      labDone: row.lab_done,
      flashcardsDone: row.flashcards_done,
      interviewDone: row.interview_done,
      completedAt: row.completed_at ? toIso(row.completed_at) : null,
      xpEarned: row.xp_earned,
      completedMissionIds: row.completed_mission_ids ?? [],
    };
  }

  const flashcards: ProgressState["flashcards"] = {};
  const flashcardUpdatedAt: Record<string, string> = {};

  for (const row of flashcardRows) {
    if (row.status === "new" || row.status === "review" || row.status === "mastered") {
      flashcards[row.card_id] = row.status;
    }
    if (row.updated_at) {
      flashcardUpdatedAt[row.card_id] = toIso(row.updated_at);
    }
  }

  return sanitizeProgress({
    xp: profile?.xp ?? 0,
    streakDays: profile?.streak_days ?? 0,
    lastActiveDate: profile?.last_active_date ?? null,
    currentObjectiveId: profile?.current_objective_id ?? DEFAULT_PROGRESS_STATE.currentObjectiveId,
    objectives,
    flashcards,
    flashcardUpdatedAt,
  });
}

function sameMissions(a: string[], b: string[]): boolean {
  return a.length === b.length && new Set(a).size === new Set(b).size && a.every((id) => b.includes(id));
}

function sameObjective(a: ObjectiveProgress, b: ObjectiveProgress): boolean {
  return (
    a.lessonDone === b.lessonDone &&
    a.labDone === b.labDone &&
    a.flashcardsDone === b.flashcardsDone &&
    a.interviewDone === b.interviewDone &&
    a.completedAt === b.completedAt &&
    a.xpEarned === b.xpEarned &&
    sameMissions(a.completedMissionIds, b.completedMissionIds)
  );
}

type XpLogInsert = { user_id: string; amount: number; source: string; objective_id: string };

function diffXpLogs(
  userId: string,
  merged: ProgressState,
  cloud: ProgressState,
  context: MergeContext,
): XpLogInsert[] {
  const rows: XpLogInsert[] = [];

  for (const [objectiveId, objective] of Object.entries(merged.objectives)) {
    const before = cloud.objectives[objectiveId] ?? EMPTY_OBJECTIVE_PROGRESS;

    const push = (amount: number, source: string) => {
      if (amount > 0) {
        rows.push({ user_id: userId, amount, source, objective_id: objectiveId });
      }
    };

    if (!before.lessonDone && objective.lessonDone) {
      push(XP_AWARDS.lesson, "lesson");
    }
    if (!before.flashcardsDone && objective.flashcardsDone) {
      push(XP_AWARDS.flashcards, "flashcards");
    }
    if (!before.interviewDone && objective.interviewDone) {
      push(XP_AWARDS.interview, "interview");
    }
    if (!before.completedAt && objective.completedAt) {
      push(XP_AWARDS.chapter, "chapter");
    }

    const missions = context.chapters[objectiveId]?.missions ?? [];
    for (const missionId of objective.completedMissionIds) {
      if (before.completedMissionIds.includes(missionId)) {
        continue;
      }
      const mission = missions.find((item) => item.id === missionId);
      push(mission?.xpReward ?? 0, `mission:${missionId}`);
    }
  }

  return rows;
}

let cycleInFlight = false;
let rerunQueued = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let wiringInitialized = false;

async function runSyncCycle() {
  const owner = getActiveOwner();
  const supabase = getSupabaseBrowserClient();

  if (!owner) {
    setSyncStatus("guest");
    return;
  }

  if (!supabase) {
    return;
  }

  const ownerUnchanged = () => getActiveOwner() === owner;
  setSyncStatus("syncing");

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!ownerUnchanged()) {
      return;
    }
    if (sessionData.session?.user.id !== owner) {
      setSyncStatus("error");
      return;
    }

    const { context, cardIndex } = await buildMergeContext();
    if (!ownerUnchanged()) {
      return;
    }

    const guestState = readStoredProgress(GUEST_STORAGE_KEY);
    if (guestState) {
      const userKey = userStorageKey(owner);
      const userCache = readStoredProgress(userKey) ?? DEFAULT_PROGRESS_STATE;
      const adopted = mergeProgressStates(userCache, guestState, context);
      writeStoredProgress(userKey, adopted);
      removeStoredProgress(GUEST_STORAGE_KEY);
      commitSyncedProgress(adopted);
    }

    const [profileResult, objectivesResult, flashcardsResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", owner).maybeSingle(),
      supabase.from("objective_progress").select("*").eq("user_id", owner),
      supabase.from("flashcard_state").select("*").eq("user_id", owner),
    ]);

    if (profileResult.error) {
      throw profileResult.error;
    }
    if (objectivesResult.error) {
      throw objectivesResult.error;
    }
    if (flashcardsResult.error) {
      throw flashcardsResult.error;
    }
    if (!ownerUnchanged()) {
      return;
    }

    const profile = (profileResult.data ?? null) as ProfileRow | null;
    const objectiveRows = (objectivesResult.data ?? []) as ObjectiveRow[];
    const flashcardRows = (flashcardsResult.data ?? []) as FlashcardRow[];

    const cloud = parseCloudState(profile, objectiveRows, flashcardRows);
    const localSnapshot = getClientSnapshot();
    const merged = mergeProgressStates(localSnapshot, cloud, context);
    commitSyncedProgress(merged);

    const nowIso = new Date().toISOString();

    const profileDiffers =
      !profile ||
      profile.xp !== merged.xp ||
      profile.streak_days !== merged.streakDays ||
      (profile.last_active_date ?? null) !== merged.lastActiveDate ||
      profile.current_objective_id !== merged.currentObjectiveId;

    if (profileDiffers) {
      const { error } = await supabase.from("profiles").upsert({
        id: owner,
        xp: merged.xp,
        streak_days: merged.streakDays,
        last_active_date: merged.lastActiveDate,
        current_objective_id: merged.currentObjectiveId,
        updated_at: nowIso,
      });
      if (error) {
        throw error;
      }
    }
    if (!ownerUnchanged()) {
      return;
    }

    const objectiveUpserts = [];
    for (const [objectiveId, objective] of Object.entries(merged.objectives)) {
      const cloudObjective = cloud.objectives[objectiveId];
      if (cloudObjective && sameObjective(objective, cloudObjective)) {
        continue;
      }

      objectiveUpserts.push({
        user_id: owner,
        objective_id: objectiveId,
        lesson_done: objective.lessonDone,
        lab_done: objective.labDone,
        flashcards_done: objective.flashcardsDone,
        interview_done: objective.interviewDone,
        completed_at: objective.completedAt,
        xp_earned: objective.xpEarned,
        completed_mission_ids: objective.completedMissionIds,
        updated_at: nowIso,
      });
    }

    if (objectiveUpserts.length > 0) {
      const { error } = await supabase
        .from("objective_progress")
        .upsert(objectiveUpserts, { onConflict: "user_id,objective_id" });
      if (error) {
        throw error;
      }
    }
    if (!ownerUnchanged()) {
      return;
    }

    const xpLogRows = diffXpLogs(owner, merged, cloud, context);
    if (xpLogRows.length > 0) {
      const { error } = await supabase.from("xp_logs").insert(xpLogRows);
      if (error) {
        throw error;
      }
    }
    if (!ownerUnchanged()) {
      return;
    }

    const flashcardUpserts = [];
    for (const [cardId, status] of Object.entries(merged.flashcards)) {
      const objectiveId = cardIndex[cardId];
      if (!objectiveId) {
        continue;
      }

      if (cloud.flashcards[cardId] === status) {
        const cloudTime = cloud.flashcardUpdatedAt?.[cardId] ?? "";
        const localTime = merged.flashcardUpdatedAt?.[cardId] ?? "";
        if (cloudTime >= localTime) {
          continue;
        }
      }

      flashcardUpserts.push({
        user_id: owner,
        card_id: cardId,
        objective_id: objectiveId,
        status,
        next_review_at: null,
        updated_at: merged.flashcardUpdatedAt?.[cardId] ?? nowIso,
      });
    }

    if (flashcardUpserts.length > 0) {
      const { error } = await supabase
        .from("flashcard_state")
        .upsert(flashcardUpserts, { onConflict: "user_id,card_id" });
      if (error) {
        throw error;
      }
    }

    if (!ownerUnchanged()) {
      return;
    }

    setSyncStatus("synced");
  } catch {
    if (ownerUnchanged()) {
      setSyncStatus("error");
    }
  }
}

async function triggerSync() {
  if (cycleInFlight) {
    rerunQueued = true;
    return;
  }

  cycleInFlight = true;
  try {
    do {
      rerunQueued = false;
      await runSyncCycle();
    } while (rerunQueued);
  } finally {
    cycleInFlight = false;
  }
}

function scheduleDebouncedSync() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void triggerSync();
  }, 800);
}

export function initProgressSync() {
  if (wiringInitialized || typeof window === "undefined") {
    return;
  }

  wiringInitialized = true;

  setProgressEventListener((event) => {
    if (event === "owner") {
      void triggerSync();
    } else {
      scheduleDebouncedSync();
    }
  });

  window.addEventListener("online", () => void triggerSync());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void triggerSync();
    }
  });

  void triggerSync();
}
