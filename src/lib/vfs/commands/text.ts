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

export const sortCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("sort", args, { flags: "rnu", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  const input = readInputs("sort", parsed.operands, context);
  let lines = input.data.flatMap((file) => splitLines(file.text));
  const numeric = (line: string): number => {
    const value = Number.parseFloat(line);
    return Number.isNaN(value) ? 0 : value;
  };
  lines.sort((a, b) => parsed.flags.has("n") ? numeric(a) - numeric(b) : a.localeCompare(b));
  if (parsed.flags.has("r")) lines.reverse();
  if (parsed.flags.has("u")) lines = lines.filter((line, index) => index === 0 || line !== lines[index - 1]);
  if (lines.length > 0) context.out(`${lines.join("\n")}\n`);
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
  const set1 = expandSet(parsed.operands[0]);
  const set2 = expandSet(parsed.operands[1] ?? "");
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
