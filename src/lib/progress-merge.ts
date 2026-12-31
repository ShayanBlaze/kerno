import {
  EMPTY_OBJECTIVE_PROGRESS,
  XP_AWARDS,
  type FlashcardStatus,
  type ObjectiveProgress,
  type ProgressState,
} from "./progress";

export type MergeContext = {
  orderedObjectiveIds: string[];
  chapters: Record<string, { missions: { id: string; xpReward: number }[]; cardIds: string[] }>;
};

type Streak = Pick<ProgressState, "streakDays" | "lastActiveDate">;

const STATUS_RANK: Record<FlashcardStatus, number> = { new: 0, review: 1, mastered: 2 };

function dayNumber(dateString: string): number {
  const [year, month, day] = dateString.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

// Each streak is a run of days ending on lastActiveDate; overlapping or adjacent runs join.
function mergeStreaks(a: Streak, b: Streak): Streak {
  if (!a.lastActiveDate || !b.lastActiveDate) {
    const { streakDays, lastActiveDate } = a.lastActiveDate ? a : b;
    return { streakDays, lastActiveDate };
  }

  const [later, earlier] = a.lastActiveDate >= b.lastActiveDate ? [a, b] : [b, a];
  const end = dayNumber(later.lastActiveDate as string);
  const start = end - later.streakDays + 1;
  const earlierEnd = dayNumber(earlier.lastActiveDate as string);
  const joinedStart = Math.min(start, earlierEnd - earlier.streakDays + 1);

  return {
    streakDays: earlierEnd >= start - 1 ? end - joinedStart + 1 : later.streakDays,
    lastActiveDate: later.lastActiveDate,
  };
}

function mergeFlashcards(a: ProgressState, b: ProgressState) {
  const flashcards = { ...a.flashcards };
  const flashcardUpdatedAt = { ...a.flashcardUpdatedAt };

  for (const [cardId, status] of Object.entries(b.flashcards)) {
    const current = flashcards[cardId];
    const currentTime = flashcardUpdatedAt[cardId] ?? "";
    const time = b.flashcardUpdatedAt?.[cardId] ?? "";

    if (
      current === undefined ||
      time > currentTime ||
      (time === currentTime && STATUS_RANK[status] > STATUS_RANK[current])
    ) {
      flashcards[cardId] = status;
      if (time) {
        flashcardUpdatedAt[cardId] = time;
      }
    }
  }

  return { flashcards, flashcardUpdatedAt };
}

function mergeObjective(
  a: ObjectiveProgress,
  b: ObjectiveProgress,
  chapter: MergeContext["chapters"][string] | undefined,
  flashcards: ProgressState["flashcards"],
): ObjectiveProgress {
  const completedMissionIds = Array.from(new Set([...a.completedMissionIds, ...b.completedMissionIds]));
  const missions = chapter?.missions ?? [];
  const cardIds = chapter?.cardIds ?? [];
  const merged = {
    lessonDone: a.lessonDone || b.lessonDone,
    labDone:
      a.labDone ||
      b.labDone ||
      (missions.length > 0 && missions.every((mission) => completedMissionIds.includes(mission.id))),
    flashcardsDone:
      a.flashcardsDone ||
      b.flashcardsDone ||
      (cardIds.length > 0 && cardIds.every((id) => flashcards[id] === "review" || flashcards[id] === "mastered")),
    interviewDone: a.interviewDone || b.interviewDone,
    completedAt: [a.completedAt, b.completedAt].filter((date): date is string => date !== null).sort()[0] ?? null,
    completedMissionIds,
  };

  // XP is re-derived from the unioned completions so shared work is never counted twice.
  const derivedXp =
    (merged.lessonDone ? XP_AWARDS.lesson : 0) +
    (merged.flashcardsDone ? XP_AWARDS.flashcards : 0) +
    (merged.interviewDone ? XP_AWARDS.interview : 0) +
    (merged.completedAt ? XP_AWARDS.chapter : 0) +
    missions.reduce((sum, mission) => sum + (completedMissionIds.includes(mission.id) ? mission.xpReward : 0), 0);

  return { ...merged, xpEarned: Math.max(a.xpEarned, b.xpEarned, derivedXp) };
}

function sumEarned(objectives: ProgressState["objectives"]): number {
  return Object.values(objectives).reduce((sum, objective) => sum + objective.xpEarned, 0);
}

function mergeCurrentObjective(
  a: ProgressState,
  b: ProgressState,
  objectives: ProgressState["objectives"],
  orderedIds: string[],
): string {
  const index = Math.max(orderedIds.indexOf(a.currentObjectiveId), orderedIds.indexOf(b.currentObjectiveId));

  if (index < 0) {
    return a.currentObjectiveId;
  }

  return orderedIds.slice(index).find((id) => !objectives[id]?.completedAt) ?? orderedIds[index];
}

export function mergeProgressStates(local: ProgressState, cloud: ProgressState, context: MergeContext): ProgressState {
  const { flashcards, flashcardUpdatedAt } = mergeFlashcards(local, cloud);
  const objectives: ProgressState["objectives"] = {};

  for (const id of new Set([...Object.keys(local.objectives), ...Object.keys(cloud.objectives)])) {
    objectives[id] = mergeObjective(
      local.objectives[id] ?? EMPTY_OBJECTIVE_PROGRESS,
      cloud.objectives[id] ?? EMPTY_OBJECTIVE_PROGRESS,
      context.chapters[id],
      flashcards,
    );
  }

  return {
    // Never add leftovers to the sum: a half-finished push leaves the cloud total ahead of its rows.
    xp: Math.max(sumEarned(objectives), local.xp, cloud.xp),
    ...mergeStreaks(local, cloud),
    currentObjectiveId: mergeCurrentObjective(local, cloud, objectives, context.orderedObjectiveIds),
    objectives,
    flashcards,
    flashcardUpdatedAt,
  };
}
