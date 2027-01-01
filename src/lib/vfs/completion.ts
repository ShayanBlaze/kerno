import { commandRegistry } from "@/lib/vfs/commands";
import type { ShellCore } from "@/lib/vfs/shell";
import { STUDENT } from "@/lib/vfs/filesystem";

export type CompletionResult = {
  line: string;
  cursor: number;
  candidates: string[];
};

function escapePath(value: string): string {
  const special = String.fromCharCode(32, 92, 39, 34, 96, 33, 38, 124, 59, 60, 62, 40, 41, 42, 63);
  return Array.from(value).map((char) => special.includes(char) ? `${String.fromCharCode(92)}${char}` : char).join("");
}

function unescapePrefix(value: string): string {
  let output = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === String.fromCharCode(92) && index + 1 < value.length) {
      output += value[index + 1];
      index += 1;
    } else {
      output += value[index];
    }
  }
  return output;
}

function commonPrefix(values: string[]): string {
  if (values.length === 0) return "";
  let prefix = values[0];
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix;
}

function isCommandPosition(beforeFragment: string): boolean {
  const trimmed = beforeFragment.trimEnd();
  if (trimmed === "") return true;
  const last = trimmed[trimmed.length - 1];
  if (last === ";" || last === "|" || last === "&") return true;
  const segmentStart = Math.max(trimmed.lastIndexOf(";"), trimmed.lastIndexOf("|"), trimmed.lastIndexOf("&")) + 1;
  const segment = trimmed.slice(segmentStart).trim();
  return segment === "sudo";
}

export function complete(shell: ShellCore, line: string, cursor: number): CompletionResult {
  const before = line.slice(0, cursor);
  const after = line.slice(cursor);
  const match = /([^\s;|&]*)$/.exec(before);
  const rawPrefix = match?.[1] ?? "";
  const start = cursor - rawPrefix.length;

  if (isCommandPosition(before.slice(0, start)) && !rawPrefix.includes("/")) {
    const matches = Array.from(commandRegistry.keys()).filter((name) => name.startsWith(rawPrefix)).sort();
    if (matches.length === 0) return { line, cursor, candidates: [] };
    const shared = commonPrefix(matches);
    if (matches.length === 1) {
      const inserted = `${matches[0]} `;
      return { line: `${line.slice(0, start)}${inserted}${after}`, cursor: start + inserted.length, candidates: [] };
    }
    if (shared.length > rawPrefix.length) {
      return { line: `${line.slice(0, start)}${shared}${after}`, cursor: start + shared.length, candidates: [] };
    }
    return { line, cursor, candidates: matches };
  }

  const prefix = unescapePrefix(rawPrefix);
  const home = shell.state.variables.HOME ?? "/home/student";
  const expanded = prefix === "~" ? `${home}/` : prefix.startsWith("~/") ? `${home}/${prefix.slice(2)}` : prefix;
  const slash = expanded.lastIndexOf("/");
  const directoryPart = slash === -1 ? "" : expanded.slice(0, slash + 1);
  const fragment = slash === -1 ? expanded : expanded.slice(slash + 1);
  const directoryInput = directoryPart === "" ? "." : directoryPart.replace(/\/+$/, "") || "/";
  let entries: string[] = [];
  try {
    entries = shell.fs.list(directoryInput, shell.state.cwd, STUDENT).map(([name]) => name);
  } catch {
    return { line, cursor, candidates: [] };
  }
  const matches = entries.filter((name) => name.startsWith(fragment) && (fragment.startsWith(".") || !name.startsWith("."))).sort();
  if (matches.length === 0) return { line, cursor, candidates: [] };

  const decorate = (name: string): string => {
    try {
      const full = `${directoryInput.replace(/\/+$/, "")}/${name}`;
      const stat = shell.fs.resolve(full, shell.state.cwd, STUDENT, false).inode;
      return stat.type === "directory" ? `${name}/` : name;
    } catch {
      return name;
    }
  };
  const decorated = matches.map(decorate);
  const shared = commonPrefix(decorated);
  const typedName = prefix.slice(0, Math.max(0, prefix.length - fragment.length));
  const build = (name: string) => `${typedName}${name}`;
  if (matches.length === 1) {
    const name = decorated[0];
    const completed = build(name);
    const display = prefix.startsWith("~") ? completed.replace(`${home}/`, "~/") : completed;
    const escaped = `${escapePath(display)}${name.endsWith("/") ? "" : " "}`;
    return { line: `${line.slice(0, start)}${escaped}${after}`, cursor: start + escaped.length, candidates: [] };
  }
  if (shared.length > fragment.length) {
    const completed = build(shared);
    const display = prefix.startsWith("~") ? completed.replace(`${home}/`, "~/") : completed;
    const escaped = escapePath(display);
    return { line: `${line.slice(0, start)}${escaped}${after}`, cursor: start + escaped.length, candidates: [] };
  }
  return { line, cursor, candidates: decorated.map((name) => `${directoryPart}${name}`) };
}
