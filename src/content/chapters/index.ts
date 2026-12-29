import { chapter1031 } from "@/content/chapters/103.1";
import type { ChapterContent } from "@/types/curriculum";

const chapters: ReadonlyMap<string, ChapterContent> = new Map(
  [chapter1031].map((chapter) => [chapter.objectiveId, chapter]),
);

export function getChapterContent(objectiveId: string): ChapterContent | undefined {
  return chapters.get(objectiveId);
}

export function hasChapterContent(objectiveId: string): boolean {
  return chapters.has(objectiveId);
}
