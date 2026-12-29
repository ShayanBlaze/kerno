import type { ObjectiveStatus } from "@/types/curriculum";

export const CURRENT_OBJECTIVE_ID = "103.1";
export const COMPLETED_OBJECTIVE_IDS = new Set<string>();

export function getObjectiveStatus(id: string): ObjectiveStatus {
  if (COMPLETED_OBJECTIVE_IDS.has(id)) {
    return "completed";
  }

  if (id === CURRENT_OBJECTIVE_ID) {
    return "current";
  }

  return "upcoming";
}
