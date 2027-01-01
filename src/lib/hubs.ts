import type { FlashcardStatus } from "@/lib/progress";
import type { ChapterContent, Flashcard, InterviewQuestion } from "@/types/curriculum";

export type HubCard = {
  card: Flashcard;
  objectiveId: string;
  chapterCardIds: string[];
};

export type HubCardStatus = "review" | "mastered" | "unrated";
export type HubStatusFilter = "all" | HubCardStatus;

export type HubQuestion = {
  question: InterviewQuestion;
  objectiveId: string;
};

export type HubQuestionTypeFilter = "all" | InterviewQuestion["type"];
export type HubDifficultyFilter = "all" | InterviewQuestion["difficulty"];

export type HubStatusCounts = Record<HubCardStatus, number>;

export function collectCards(chapters: ChapterContent[]): HubCard[] {
  return chapters.flatMap((chapter) => {
    const chapterCardIds = chapter.flashcards.map((card) => card.id);
    return chapter.flashcards.map((card) => ({ card, objectiveId: chapter.objectiveId, chapterCardIds }));
  });
}

export function getHubCardStatus(
  card: HubCard,
  statuses: Readonly<Record<string, FlashcardStatus | undefined>>,
): HubCardStatus {
  const status = statuses[card.card.id];
  return status === "review" || status === "mastered" ? status : "unrated";
}

export function filterCards(
  cards: HubCard[],
  statuses: Readonly<Record<string, FlashcardStatus | undefined>>,
  statusFilter: HubStatusFilter,
  chapterId: string | null,
): HubCard[] {
  return cards.filter((item) => {
    if (chapterId !== null && item.objectiveId !== chapterId) {
      return false;
    }
    return statusFilter === "all" || getHubCardStatus(item, statuses) === statusFilter;
  });
}

export function countByStatus(
  cards: HubCard[],
  statuses: Readonly<Record<string, FlashcardStatus | undefined>>,
): HubStatusCounts {
  const counts: HubStatusCounts = { mastered: 0, review: 0, unrated: 0 };
  for (const card of cards) {
    counts[getHubCardStatus(card, statuses)] += 1;
  }
  return counts;
}

export function collectQuestions(chapters: ChapterContent[]): HubQuestion[] {
  return chapters.flatMap((chapter) =>
    chapter.interviewQuestions.map((question) => ({ question, objectiveId: chapter.objectiveId })),
  );
}

const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicIndicDigits = "٠١٢٣٤٥٦٧٨٩";

export function normalizeSearch(text: string): string {
  const normalized = text.toLowerCase();
  let digits = "";

  for (const char of normalized) {
    const persianIndex = persianDigits.indexOf(char);
    if (persianIndex >= 0) {
      digits += String(persianIndex);
      continue;
    }
    const arabicIndex = arabicIndicDigits.indexOf(char);
    digits += arabicIndex >= 0 ? String(arabicIndex) : char;
  }

  return digits
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, "")
    .replace(/[ً-ٟ]/g, "")
    .replace(/`/g, "");
}

export function filterQuestions(
  items: HubQuestion[],
  query: string,
  type: HubQuestionTypeFilter,
  difficulty: HubDifficultyFilter,
): HubQuestion[] {
  const terms = normalizeSearch(query).split(/\s+/).filter((term) => term.length > 0);

  return items.filter((item) => {
    if (type !== "all" && item.question.type !== type) {
      return false;
    }
    if (difficulty !== "all" && item.question.difficulty !== difficulty) {
      return false;
    }
    if (terms.length === 0) {
      return true;
    }
    const haystack = normalizeSearch([
      item.objectiveId,
      item.question.question,
      ...item.question.answer,
      item.question.keyTakeaway,
    ].join(" "));
    return terms.every((term) => haystack.includes(term));
  });
}
