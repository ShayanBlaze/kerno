export type ChapterLayerId = "lesson" | "lab" | "flashcards" | "interview";

export const chapterLayerIds: readonly ChapterLayerId[] = ["lesson", "lab", "flashcards", "interview"];

export function parseChapterLayer(value: string | null): ChapterLayerId | null {
  return chapterLayerIds.find((layer) => layer === value) ?? null;
}
