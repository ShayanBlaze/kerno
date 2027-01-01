import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAllChapters } from "@/content/chapters";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";
import { flattenObjectives } from "@/lib/curriculum";
import type { ChapterContent, LabMission, Syllabus } from "@/types/curriculum";

const chapters = getAllChapters();

function freshShell({ lab }: ChapterContent) {
  return createSimulatedShell({ cwd: lab.initialDirectory, environment: lab.environment, initialFiles: lab.initialFiles });
}

function assertUnique(values: string[], label: string) {
  assert.deepEqual(values.filter((value, index) => values.indexOf(value) !== index), [], `duplicate ${label}`);
}

function assertSolves(shell: ReturnType<typeof freshShell>, mission: LabMission) {
  const result = shell.execute(mission.sampleSolution);
  assert.equal(result.exitCode, 0, `${mission.id}: ${result.output}`);
  assert.ok(mission.validate(result.attempt), `${mission.id} rejected its sample solution: ${result.output}`);
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(collectStrings);
}

test("every chapter maps to exactly one syllabus objective", () => {
  const syllabus = JSON.parse(readFileSync("docs/LPIC1_SYLLABUS.json", "utf8")) as Syllabus;
  const objectiveIds = new Set(flattenObjectives(syllabus).map((objective) => objective.id));
  for (const chapter of chapters) {
    assert.ok(objectiveIds.has(chapter.objectiveId), `${chapter.objectiveId} is not in the syllabus`);
  }
  assertUnique(chapters.map((chapter) => chapter.objectiveId), "chapter");
});

test("every chapter has all five layers filled in", () => {
  for (const chapter of chapters) {
    const { lesson, lab, flashcards, interviewQuestions, goldenSummary, objectiveId } = chapter;
    for (const [name, items, minimum] of [
      ["lesson.intro", lesson.intro, 1],
      ["lesson.sections", lesson.sections, 1],
      ["lesson.commands", lesson.commands, 1],
      ["lab.missions", lab.missions, 3],
      ["flashcards", flashcards, 8],
      ["interviewQuestions", interviewQuestions, 4],
      ["goldenSummary.keyCommands", goldenSummary.keyCommands, 1],
      ["goldenSummary.examTraps", goldenSummary.examTraps, 1],
      ["goldenSummary.quickRecap", goldenSummary.quickRecap, 1],
    ] as const) {
      assert.ok(items.length >= minimum, `${objectiveId}: ${name} needs at least ${minimum}`);
    }
  }
});

test("mission, flashcard, and interview ids are globally unique", () => {
  assertUnique(chapters.flatMap((chapter) => chapter.lab.missions.map((mission) => mission.id)), "mission id");
  assertUnique(chapters.flatMap((chapter) => chapter.flashcards.map((card) => card.id)), "flashcard id");
  assertUnique(chapters.flatMap((chapter) => chapter.interviewQuestions.map((question) => question.id)), "interview id");
});

test("chapter text is renderable: balanced backticks, no markdown bold, unique list keys", () => {
  for (const chapter of chapters) {
    const id = chapter.objectiveId;
    const { lesson } = chapter;
    for (const text of collectStrings({ ...chapter, lab: { ...chapter.lab, initialFiles: {} } })) {
      assert.equal(text.split("`").length % 2, 1, `${id}: unbalanced backtick in ${text}`);
    }
    for (const text of collectStrings([lesson.intro, lesson.sections.map((section) => section.paragraphs)])) {
      assert.ok(!text.includes("**"), `${id}: markdown bold is not rendered: ${text}`);
    }
    assertUnique(lesson.sections.map((section) => section.id), `${id} section id`);
    assertUnique(lesson.commands.map((guide) => guide.command), `${id} command`);
    for (const guide of lesson.commands) assertUnique(guide.flags.map((flag) => flag.flag), `${id} ${guide.command} flag`);
    assertUnique(lesson.configFiles.map((file) => file.path), `${id} path`);
    assertUnique(chapter.goldenSummary.keyCommands.map((item) => item.cmd), `${id} summary command`);
    for (const question of chapter.interviewQuestions) assertUnique(question.answer, `${question.id} answer step`);
  }
});

test("no mission passes on an untouched lab", () => {
  for (const chapter of chapters) {
    const { attempt } = freshShell(chapter).execute("true");
    for (const mission of chapter.lab.missions) {
      assert.equal(mission.validate(attempt), false, `${mission.id} passes without any work`);
    }
  }
});

test("sample solutions pass when run in order", () => {
  for (const chapter of chapters) {
    const shell = freshShell(chapter);
    for (const mission of chapter.lab.missions) assertSolves(shell, mission);
  }
});

test("each sample solution also works alone, as after a page reload", () => {
  for (const chapter of chapters) {
    for (const mission of chapter.lab.missions) assertSolves(freshShell(chapter), mission);
  }
});

test("near-miss answers are rejected", () => {
  const nearMisses: Record<string, string[]> = {
    "103.2-m1": ["cut -d' ' -f1 logs/access.log | uniq -c | sort -nr", "cut -d' ' -f1 logs/access.log | sort | uniq -c"],
    "103.2-m2": [
      "sort -t: -k3,3r data/employees.csv | head -n 3 | cut -d: -f1 > reports/top3.txt",
      "sort -t: -k3,3nr data/employees.csv | head -n 3 > reports/top3.txt",
    ],
    "103.2-m3": ["cut -d: -f2 data/employees.csv | tr 'a-z' 'A-Z' | nl", "cut -d: -f2 data/employees.csv | sort -u | nl"],
    "103.3-m1": ["mkdir -p workspace/project/config workspace/project/logs && cp workspace/inbox/app.conf workspace/project/config && cp workspace/inbox/*.log workspace/project/logs"],
    "103.3-m2": ["find workspace/src -name '*.py' > workspace/py-files.txt"],
    "103.3-m3": [
      "tar -cf workspace/backup/src.tar.gz -C workspace src && mkdir -p workspace/restore && tar -xf workspace/backup/src.tar.gz -C workspace/restore",
      "tar -czf workspace/backup/src.tar.gz -C workspace/src . && mkdir -p workspace/restore && tar -xzf workspace/backup/src.tar.gz -C workspace/restore",
    ],
  };
  for (const chapter of chapters) {
    for (const mission of chapter.lab.missions) {
      for (const line of nearMisses[mission.id] ?? []) {
        assert.equal(mission.validate(freshShell(chapter).execute(line).attempt), false, `${mission.id} accepted: ${line}`);
      }
    }
  }
});
