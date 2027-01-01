import { chapter1031 } from "@/content/chapters/103.1";
import { chapter1032 } from "@/content/chapters/103.2";
import { chapter1033 } from "@/content/chapters/103.3";
import type { ChapterContent } from "@/types/curriculum";

const chapterList: ChapterContent[] = [chapter1031, chapter1032, chapter1033];

const chapters: ReadonlyMap<string, ChapterContent> = new Map(
  chapterList.map((chapter) => [chapter.objectiveId, chapter]),
);

export function getAllChapters(): ChapterContent[] {
  return [...chapterList].sort((first, second) =>
    first.objectiveId.localeCompare(second.objectiveId, undefined, { numeric: true }),
  );
}

export function getChapterContent(objectiveId: string): ChapterContent | undefined {
  return chapters.get(objectiveId);
}

export function hasChapterContent(objectiveId: string): boolean {
  return chapters.has(objectiveId);
}
