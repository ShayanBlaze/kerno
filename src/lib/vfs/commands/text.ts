import type { CommandContext, CommandImplementation } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";
import { byteLength } from "@/lib/vfs/filesystem";

export function splitLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

function writeLines(context: CommandContext, lines: string[]): void {
  if (lines.length > 0) context.out(`${lines.join("\n")}\n`);
}

function readInputs(command: string, operands: string[], context: CommandContext, binary = false): { data: Array<{ name: string; text: string }>; status: number } {
  const data: Array<{ name: string; text: string }> = [];
  let status = 0;
  const inputs = operands.length > 0 ? operands : ["-"];
  for (const name of inputs) {
    if (name === "-") {
      data.push({ name, text: context.stdin });
      continue;
    }
    try {
      data.push({ name, text: context.fs.readFile(name, context.cwd, context.user) });
    } catch (error) {
      context.err(`${command}: ${name}: ${error instanceof Error ? error.message : "error"}\n`);
      status = binary ? 2 : 1;
    }
  }
  return { data, status };
}

export const catCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("cat", args, { flags: "n", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const input = readInputs("cat", parsed.operands, context);
  let lineNumber = 1;
  for (const file of input.data) {
    if (!parsed.flags.has("n")) context.out(file.text);
    else {
      for (const line of splitLines(file.text)) {
        context.out(`${`${lineNumber}`.padStart(6, " ")}\t${line}\n`);
        lineNumber += 1;
      }
    }
  }
  return { exitCode: input.status };
};

function lineCount(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export const headCommand: CommandImplementation = (args, context) => {
  const adjusted = args.map((arg) => /^-\d+$/.test(arg) ? `-n${arg.slice(1)}` : arg);
  const parsed = parseOptions("head", adjusted, { flags: "", values: "n" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const count = lineCount(parsed.values.get("n"), 10);
  const input = readInputs("head", parsed.operands, context);
  for (const file of input.data) writeLines(context, splitLines(file.text).slice(0, count));
  return { exitCode: input.status };
};

export const tailCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("tail", args, { flags: "", values: "n" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const spec = parsed.values.get("n") ?? "10";
  const input = readInputs("tail", parsed.operands, context);
  for (const file of input.data) {
    const lines = splitLines(file.text);
    if (spec.startsWith("+")) writeLines(context, lines.slice(Math.max(0, Number(spec.slice(1)) - 1)));
    else writeLines(context, lines.slice(Math.max(0, lines.length - Number(spec))));
  }
  return { exitCode: input.status };
};

export const wcCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("wc", args, { flags: "lwc", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const input = readInputs("wc", parsed.operands, context);
  const all = !parsed.flags.has("l") && !parsed.flags.has("w") && !parsed.flags.has("c");
  let totals = [0, 0, 0];
  const multiple = input.data.length > 1;
  for (const file of input.data) {
    const lines = file.text.length === 0 ? 0 : file.text.split("\n").length - (file.text.endsWith("\n") ? 1 : 0);
    const words = file.text.split(/\s+/).filter(Boolean).length;
    const chars = byteLength(file.text);
    totals = [totals[0] + lines, totals[1] + words, totals[2] + chars];
    const selected = [all || parsed.flags.has("l") ? lines : null, all || parsed.flags.has("w") ? words : null, all || parsed.flags.has("c") ? chars : null].filter((value) => value !== null);
    const pad = selected.length > 1 || multiple;
    context.out(`${selected.map((value) => pad ? `${value}`.padStart(7, " ") : `${value}`).join(pad ? "" : " ")}${file.name === "-" ? "" : ` ${file.name}`}\n`);
  }
  if (multiple) context.out(`${totals.map((value) => `${value}`.padStart(7, " ")).join("")} total\n`);
  return { exitCode: input.status };
};

type SortKey = {
  start: number;
  end: number | null;
  numeric: boolean;
  reverse: boolean;
};

function numericSortValue(text: string): number {
  const value = Number.parseFloat(text);
  return Number.isNaN(value) ? 0 : value;
}

function compareSortValues(first: string, second: string, numeric: boolean): number {
  if (numeric) {
    const firstValue = numericSortValue(first);
    const secondValue = numericSortValue(second);
    return firstValue === secondValue ? 0 : firstValue < secondValue ? -1 : 1;
  }
  return first.localeCompare(second);
}

function parseSortKey(specification: string, globalNumeric: boolean, globalReverse: boolean): SortKey | null {
  const match = /^(\d+)([nr]*)(?:,(\d+)([nr]*))?$/.exec(specification);
  if (!match) return null;
  const start = Number(match[1]);
  const end = match[3] === undefined ? null : Number(match[3]);
  if (start === 0 || end === 0) return null;
  const ownModifiers = `${match[2]}${match[4] ?? ""}`;
  return {
    start,
    end,
    numeric: ownModifiers.length > 0 ? ownModifiers.includes("n") : globalNumeric,
    reverse: ownModifiers.length > 0 ? ownModifiers.includes("r") : globalReverse,
  };
}

function extractSortKey(line: string, key: SortKey, separator: string | null): string {
  if (separator !== null) {
    const fields = line.split(separator);
    return fields.slice(key.start - 1, key.end ?? fields.length).join(separator);
  }
  const fields = line.match(/\s*\S+/g) ?? [];
  return fields.slice(key.start - 1, key.end ?? fields.length).join("").trimStart();
}

export const sortCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("sort", args, { flags: "rnu", values: "kt" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }

  const separatorValue = parsed.values.get("t");
  let separator: string | null = null;
  if (separatorValue !== undefined) {
    const separatorLength = Array.from(separatorValue).length;
    if (separatorLength === 0) {
      context.err("sort: empty tab\n");
      return { exitCode: 2 };
    }
    if (separatorLength !== 1) {
      context.err(`sort: multi-character tab ‘${separatorValue}’\n`);
      return { exitCode: 2 };
    }
    separator = separatorValue;
  }

  const globalNumeric = parsed.flags.has("n");
  const globalReverse = parsed.flags.has("r");
  const keys: SortKey[] = [];
  for (const specification of parsed.lists.get("k") ?? []) {
    const key = parseSortKey(specification, globalNumeric, globalReverse);
    if (!key) {
      context.err(`sort: invalid key specification ‘${specification}’\n`);
      return { exitCode: 2 };
    }
    keys.push(key);
  }

  const input = readInputs("sort", parsed.operands, context);
  let lines = input.data.flatMap((file) => splitLines(file.text));
  const fallbackCompare = (first: string, second: string) => {
    const result = first.localeCompare(second);
    return globalReverse ? -result : result;
  };
  const keyCompare = (first: string, second: string, useFallback: boolean): number => {
    if (keys.length === 0) {
      const result = compareSortValues(first, second, globalNumeric);
      if (result !== 0) return globalReverse ? -result : result;
      return useFallback ? fallbackCompare(first, second) : 0;
    }
    for (const key of keys) {
      const result = compareSortValues(extractSortKey(first, key, separator), extractSortKey(second, key, separator), key.numeric);
      if (result !== 0) return key.reverse ? -result : result;
    }
    return useFallback ? fallbackCompare(first, second) : 0;
  };
  const equalKeys = (first: string, second: string): boolean => {
    if (keys.length === 0) return compareSortValues(first, second, globalNumeric) === 0;
    return keys.every((key) =>
      compareSortValues(extractSortKey(first, key, separator), extractSortKey(second, key, separator), key.numeric) === 0,
    );
  };

  const unique = parsed.flags.has("u");
  lines.sort((first, second) => keyCompare(first, second, !unique));
  if (unique) lines = lines.filter((line, index) => index === 0 || !equalKeys(line, lines[index - 1]));
  if (lines.length > 0) context.out(`${lines.join("\n")}\n`);
  return { exitCode: input.status };
};

export const nlCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("nl", args, { flags: "", values: "bs" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const style = parsed.values.get("b") ?? "t";
  if (style !== "t" && style !== "a" && style !== "n") {
    context.err(`nl: invalid body numbering style: ‘${style}’\n`);
    return { exitCode: 1 };
  }
  const separator = parsed.values.get("s") ?? "\t";
  const input = readInputs("nl", parsed.operands, context);
  let lineNumber = 1;
  for (const file of input.data) {
    for (const line of splitLines(file.text)) {
      const numbered = style === "a" || (style === "t" && line.length > 0);
      if (numbered) {
        context.out(`${`${lineNumber}`.padStart(6, " ")}${separator}${line}\n`);
        lineNumber += 1;
      } else {
        context.out(`${" ".repeat(6 + separator.length)}${line}\n`);
      }
    }
  }
  return { exitCode: input.status };
};

export const uniqCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("uniq", args, { flags: "c", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const input = readInputs("uniq", parsed.operands.slice(0, 1), context);
  for (const file of input.data) {
    const lines = splitLines(file.text);
    let previous: string | null = null;
    let count = 0;
    const flush = () => {
      if (previous !== null) context.out(parsed.flags.has("c") ? `${`${count}`.padStart(7, " ")} ${previous}\n` : `${previous}\n`);
    };
    for (const line of lines) {
      if (line === previous) count += 1;
      else {
        flush();
        previous = line;
        count = 1;
      }
    }
    flush();
  }
  return { exitCode: input.status };
};

function selectedIndexes(specification: string): Set<number> | null {
  const selected = new Set<number>();
  for (const part of specification.split(",")) {
    const range = /^(\d*)-(\d*)$/.exec(part);
    if (/^\d+$/.test(part)) {
      selected.add(Number(part));
    } else if (range && (range[1] !== "" || range[2] !== "")) {
      const start = range[1] === "" ? 1 : Number(range[1]);
      const end = range[2] === "" ? 255 : Number(range[2]);
      for (let index = start; index <= end; index += 1) selected.add(index);
    } else {
      return null;
    }
  }
  return selected;
}

export const cutCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("cut", args, { flags: "", values: "df" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const delimiter = parsed.values.get("d") ?? "\t";
  const fields = selectedIndexes(parsed.values.get("f") ?? "");
  if (!fields) { context.err("cut: you must specify a list of fields\n"); return { exitCode: 1 }; }
  const input = readInputs("cut", parsed.operands, context);
  for (const file of input.data) {
    for (const line of splitLines(file.text)) {
      if (!line.includes(delimiter)) {
        context.out(`${line}\n`);
        continue;
      }
      const pieces = line.split(delimiter);
      context.out(`${Array.from(fields).sort((a, b) => a - b).filter((index) => index <= pieces.length).map((index) => pieces[index - 1] ?? "").join(delimiter)}\n`);
    }
  }
  return { exitCode: input.status };
};

function decodeTrEscapes(set: string): string {
  let output = "";
  for (let index = 0; index < set.length; index += 1) {
    if (set[index] === "\\" && index + 1 < set.length) {
      const escaped = set[index + 1];
      if (escaped === "n") { output += "\n"; index += 1; continue; }
      if (escaped === "t") { output += "\t"; index += 1; continue; }
      if (escaped === "r") { output += "\r"; index += 1; continue; }
      if (escaped === "\\") { output += "\\"; index += 1; continue; }
    }
    output += set[index];
  }
  return output;
}

function expandSet(set: string): string {
  let output = "";
  for (let index = 0; index < set.length; index += 1) {
    if (set.startsWith("[:upper:]", index)) { output += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; index += 8; continue; }
    if (set.startsWith("[:lower:]", index)) { output += "abcdefghijklmnopqrstuvwxyz"; index += 8; continue; }
    if (set.startsWith("[:digit:]", index)) { output += "0123456789"; index += 8; continue; }
    if (set.startsWith("[:space:]", index)) { output += " \t\n"; index += 8; continue; }
    if (index + 2 < set.length && set[index + 1] === "-") {
      for (let code = set.charCodeAt(index); code <= set.charCodeAt(index + 2); code += 1) output += String.fromCharCode(code);
      index += 2;
      continue;
    }
    output += set[index];
  }
  return output;
}

export const trCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("tr", args, { flags: "ds", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length < 1) { context.err("tr: missing operand\n"); return { exitCode: 1 }; }
  const set1 = expandSet(decodeTrEscapes(parsed.operands[0]));
  const set2 = expandSet(decodeTrEscapes(parsed.operands[1] ?? ""));
  let text = context.stdin;
  if (parsed.flags.has("d")) {
    text = Array.from(text).filter((char) => !set1.includes(char)).join("");
  } else {
    text = Array.from(text).map((char) => {
      const index = set1.indexOf(char);
      return index === -1 ? char : set2[Math.min(index, set2.length - 1)] ?? char;
    }).join("");
  }
  if (parsed.flags.has("s")) {
    const squeezeSet = parsed.flags.has("d") || set2.length === 0 ? set1 : set2;
    let squeezed = "";
    for (const char of text) {
      if (!(squeezeSet.includes(char) && squeezed.endsWith(char))) squeezed += char;
    }
    text = squeezed;
  }
  context.out(text);
  return { exitCode: 0 };
};

export const teeCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("tee", args, { flags: "a", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    try { context.fs.writeFile(target, context.cwd, context.user, context.stdin, parsed.flags.has("a"), context.now()); }
    catch (error) { context.err(`tee: ${target}: ${error instanceof Error ? error.message : "error"}\n`); status = 1; }
  }
  context.out(context.stdin);
  return { exitCode: status };
};
