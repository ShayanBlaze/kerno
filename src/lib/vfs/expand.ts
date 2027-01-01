export type ExpandedWord = {
  text: string;
  glob: boolean[];
};

export type ExpansionResult =
  | { ok: true; words: ExpandedWord[]; assignment: boolean }
  | { ok: false; message: string; exitCode: number };

type CharPiece = {
  char: string;
  glob: boolean;
  split: boolean;
};

function unsupported(): ExpansionResult {
  return { ok: false, message: "bash: syntax not supported in this simulator\n", exitCode: 2 };
}

function isVariableStart(char: string): boolean {
  return /[A-Za-z_]/.test(char);
}

function isVariableChar(char: string): boolean {
  return /[A-Za-z0-9_]/.test(char);
}

function readExpansion(source: string, start: number, variables: Record<string, string>, lastExit: number): { value: string; nextIndex: number } | null {
  const next = source[start + 1];
  if (next === "?") return { value: `${lastExit}`, nextIndex: start + 2 };
  if (next === "{") {
    const end = source.indexOf("}", start + 2);
    if (end === -1) return null;
    const name = source.slice(start + 2, end);
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return null;
    return { value: variables[name] ?? "", nextIndex: end + 1 };
  }
  if (next !== undefined && (/\d/.test(next) || "$@*#!-".includes(next))) return null;
  if (next !== undefined && isVariableStart(next)) {
    let end = start + 1;
    while (end < source.length && isVariableChar(source[end])) end += 1;
    return { value: variables[source.slice(start + 1, end)] ?? "", nextIndex: end };
  }
  return { value: "$", nextIndex: start + 1 };
}

function appendText(output: CharPiece[], text: string, globUnquoted: boolean, splittable: boolean): void {
  for (const char of text) {
    output.push({ char, glob: globUnquoted && (char === "*" || char === "?"), split: splittable });
  }
}

export function expandRawWord(raw: string, variables: Record<string, string>, lastExit: number): ExpansionResult {
  const output: CharPiece[] = [];
  let quote: "single" | "double" | null = null;
  let hasFixed = false;
  let hasAny = false;
  let assignmentPrefix = "";
  let prefixOpen = true;
  let assignment = false;

  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    const next = raw[index + 1];

    if (quote === "single") {
      if (char === "'") quote = null;
      else {
        output.push({ char, glob: false, split: false });
        hasFixed = true;
      }
      hasAny = true;
      continue;
    }

    if (quote === "double") {
      if (char === '"') {
        quote = null;
        hasAny = true;
        continue;
      }
      if (char === "\\" && next !== undefined && ["$", '"', "\\", "`", "!"].includes(next)) {
        output.push({ char: next, glob: false, split: false });
        hasFixed = true;
        index += 1;
      } else if (char === "$") {
        const expansion = readExpansion(raw, index, variables, lastExit);
        if (!expansion) return unsupported();
        appendText(output, expansion.value, false, false);
        index = expansion.nextIndex - 1;
      } else {
        output.push({ char, glob: false, split: false });
        hasFixed = true;
      }
      hasAny = true;
      continue;
    }

    if (char === "'") {
      quote = "single";
      prefixOpen = false;
      hasAny = true;
      continue;
    }
    if (char === '"') {
      quote = "double";
      prefixOpen = false;
      hasAny = true;
      continue;
    }
    if (char === "\\") {
      if (next === undefined) return { ok: false, message: "bash: unexpected end of line\n", exitCode: 2 };
      output.push({ char: next, glob: false, split: false });
      hasFixed = true;
      hasAny = true;
      prefixOpen = false;
      index += 1;
      continue;
    }
    if (char === "$") {
      const expansion = readExpansion(raw, index, variables, lastExit);
      if (!expansion) return unsupported();
      appendText(output, expansion.value, true, true);
      hasAny = true;
      prefixOpen = false;
      index = expansion.nextIndex - 1;
      continue;
    }

    const atWordStart = output.length === 0;
    const currentText = output.map((piece) => piece.char).join("");
    const afterAssignmentEquals = /^[A-Za-z_][A-Za-z0-9_]*=$/.test(currentText);
    const expandableTilde = char === "~" && (next === undefined || next === "/") && (atWordStart || afterAssignmentEquals);
    const text = expandableTilde ? variables.HOME ?? "" : char;
    appendText(output, text, true, false);
    hasFixed = true;
    hasAny = true;

    if (prefixOpen) {
      if (char === "=") {
        assignment = /^[A-Za-z_][A-Za-z0-9_]*$/.test(assignmentPrefix);
        prefixOpen = false;
      } else {
        assignmentPrefix += char;
      }
    }
  }

  if (quote !== null) return { ok: false, message: "bash: unexpected EOF while looking for matching quote\n", exitCode: 2 };
  if (!hasAny) return { ok: true, words: [], assignment };

  const text = output.map((piece) => piece.char).join("");
  if (assignment) {
    return { ok: true, words: [{ text, glob: Array.from(text, () => false) }], assignment };
  }

  const words: ExpandedWord[] = [];
  let current: CharPiece[] = [];
  let present = false;
  const push = () => {
    if (!present) return;
    words.push({ text: current.map((piece) => piece.char).join(""), glob: current.map((piece) => piece.glob) });
    current = [];
    present = false;
  };

  for (const piece of output) {
    if (piece.split && /\s/.test(piece.char)) {
      push();
    } else {
      current.push(piece);
      present = true;
    }
  }
  push();
  if (words.length === 0 && hasFixed) words.push({ text: "", glob: [] });
  return { ok: true, words, assignment };
}

export function expandWords(rawWords: string[], variables: Record<string, string>, lastExit: number):
  | { ok: true; words: ExpandedWord[]; assignmentFlags: boolean[] }
  | { ok: false; message: string; exitCode: number } {
  const words: ExpandedWord[] = [];
  const assignmentFlags: boolean[] = [];
  for (const raw of rawWords) {
    const expanded = expandRawWord(raw, variables, lastExit);
    if (!expanded.ok) return expanded;
    for (const word of expanded.words) {
      words.push(word);
      assignmentFlags.push(expanded.assignment);
    }
  }
  return { ok: true, words, assignmentFlags };
}

export function wordHasGlob(word: ExpandedWord): boolean {
  return word.glob.some(Boolean);
}
