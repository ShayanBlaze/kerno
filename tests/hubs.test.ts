import assert from "node:assert/strict";
import test from "node:test";
import { getAllChapters } from "@/content/chapters";
import { parseChapterLayer } from "@/lib/chapter-layers";
import {
  collectCards,
  collectQuestions,
  countByStatus,
  filterCards,
  filterQuestions,
  normalizeSearch,
} from "@/lib/hubs";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";
import { sandboxCommands, sandboxDirectory, sandboxEnvironment } from "@/lib/lab/sandbox";
import type { FlashcardStatus } from "@/lib/progress";

test("getAllChapters is sorted numerically by objective id", () => {
  const chapters = getAllChapters();
  assert.ok(chapters.length > 0);
  const sorted = [...chapters].sort((first, second) =>
    first.objectiveId.localeCompare(second.objectiveId, undefined, { numeric: true }),
  );
  assert.deepEqual(chapters.map((chapter) => chapter.objectiveId), sorted.map((chapter) => chapter.objectiveId));
});

test("flashcard and interview question ids are unique across chapters", () => {
  const chapters = getAllChapters();
  const cardIds = collectCards(chapters).map((item) => item.card.id);
  const questionIds = collectQuestions(chapters).map((item) => item.question.id);
  assert.equal(new Set(cardIds).size, cardIds.length);
  assert.equal(new Set(questionIds).size, questionIds.length);
});

test("filterCards and countByStatus treat missing and new cards as unrated", () => {
  const cards = collectCards(getAllChapters());
  assert.ok(cards.length >= 3);
  const statuses: Record<string, FlashcardStatus> = {
    [cards[0].card.id]: "mastered",
    [cards[1].card.id]: "review",
    [cards[2].card.id]: "new",
  };
  const counts = countByStatus(cards, statuses);
  assert.equal(counts.mastered, 1);
  assert.equal(counts.review, 1);
  assert.equal(counts.unrated, cards.length - 2);
  assert.deepEqual(filterCards(cards, statuses, "mastered", null).map((item) => item.card.id), [cards[0].card.id]);
  assert.deepEqual(filterCards(cards, statuses, "review", null).map((item) => item.card.id), [cards[1].card.id]);
  assert.ok(filterCards(cards, statuses, "unrated", null).some((item) => item.card.id === cards[2].card.id));
  assert.equal(filterCards(cards, statuses, "all", cards[0].objectiveId).every((item) => item.objectiveId === cards[0].objectiveId), true);
  assert.equal(filterCards(cards, statuses, "all", "missing").length, 0);
});

test("normalizeSearch unifies Arabic letters, ZWNJ, digits, diacritics, and backticks", () => {
  assert.equal(normalizeSearch("يك دو"), "یک دو");
  assert.equal(normalizeSearch("می‌خواهم"), "میخواهم");
  assert.equal(normalizeSearch("۱۰۳ و ١٠٣"), "103 و 103");
  assert.equal(normalizeSearch("`PATH`"), "PATH".toLowerCase());
  assert.equal(normalizeSearch("سَلَام"), "سلام");
});

test("Persian digits in search can find objective 103.1", () => {
  const questions = collectQuestions(getAllChapters());
  const results = filterQuestions(questions, "۱۰۳.۱", "all", "all");
  assert.ok(results.length > 0);
  assert.ok(results.every((item) => item.objectiveId === "103.1"));
});

test("filterQuestions applies type, difficulty, and ANDed multi-term search", () => {
  const questions = collectQuestions(getAllChapters());
  const scenarios = filterQuestions(questions, "", "scenario", "all");
  assert.ok(scenarios.length > 0);
  assert.ok(scenarios.every((item) => item.question.type === "scenario"));
  const advanced = filterQuestions(questions, "", "all", "پیشرفته");
  assert.ok(advanced.length > 0);
  assert.ok(advanced.every((item) => item.question.difficulty === "پیشرفته"));
  const multiTerm = filterQuestions(questions, "PATH export", "scenario", "متوسط");
  assert.ok(multiTerm.length > 0);
  assert.equal(filterQuestions(questions, "PATH definitely-not-present", "all", "all").length, 0);
});

test("parseChapterLayer accepts known layers and rejects missing or unknown values", () => {
  assert.equal(parseChapterLayer("lesson"), "lesson");
  assert.equal(parseChapterLayer("lab"), "lab");
  assert.equal(parseChapterLayer("flashcards"), "flashcards");
  assert.equal(parseChapterLayer("interview"), "interview");
  assert.equal(parseChapterLayer("summary"), null);
  assert.equal(parseChapterLayer(""), null);
  assert.equal(parseChapterLayer(null), null);
});

test("sandbox sample commands exit successfully with useful output on a fresh shell", () => {
  for (const command of sandboxCommands) {
    const shell = createSimulatedShell({ cwd: sandboxDirectory, environment: sandboxEnvironment });
    const result = shell.execute(command);
    assert.equal(result.exitCode, 0, `${command}: ${result.output}`);
    assert.ok(result.output.trim().length > 0, `${command} produced no output`);
  }
});
