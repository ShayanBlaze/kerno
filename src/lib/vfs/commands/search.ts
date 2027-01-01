import type { CommandImplementation } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";
import { globToRegex } from "@/lib/vfs/glob";

const classNames: Record<string, string> = {
  upper: "A-Z",
  lower: "a-z",
  digit: "0-9",
  space: "\\s",
  alpha: "A-Za-z",
  alnum: "A-Za-z0-9",
};

function translateClasses(pattern: string): string {
  let output = "";
  let bracket = false;
  let bracketStart = -1;
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (!bracket && char === "\\" && index + 1 < pattern.length) {
      output += char + pattern[index + 1];
      index += 1;
      continue;
    }
    if (!bracket && char === "[") {
      bracket = true;
      bracketStart = index;
      output += char;
      continue;
    }
    if (bracket && char === "]" && index > bracketStart + 1 && !(index === bracketStart + 2 && pattern[bracketStart + 1] === "^")) {
      bracket = false;
      output += char;
      continue;
    }
    if (bracket && char === "[" && pattern[index + 1] === ":") {
      const end = pattern.indexOf(":]", index + 2);
      if (end !== -1) {
        const name = pattern.slice(index + 2, end);
        if (classNames[name]) {
          output += classNames[name];
          index = end + 1;
          continue;
        }
      }
    }
    output += char;
  }
  return output;
}

function regexFrom(pattern: string, extended: boolean, ignoreCase: boolean): RegExp {
  let output = "";
  if (extended) {
    output = pattern;
  } else {
    for (let index = 0; index < pattern.length; index += 1) {
      const char = pattern[index];
      const next = pattern[index + 1];
      if (char === "\\" && next !== undefined) {
        if ("+?|(){}".includes(next)) output += next;
        else if (next === "<" || next === ">") output += "\\b";
        else if ("^$.*[]\\".includes(next)) output += `\\${next}`;
        else output += next;
        index += 1;
      } else if ("+?|(){}".includes(char)) {
        output += `\\${char}`;
      } else {
        output += char;
      }
    }
  }
  output = translateClasses(output);
  if (extended) output = output.replaceAll("\\<", "\\b").replaceAll("\\>", "\\b");
  return new RegExp(output, ignoreCase ? "i" : "");
}

export const grepCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("grep", args, { flags: "ivncEr", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 2 }; }
  if (parsed.operands.length === 0) { context.err("grep: missing pattern\n"); return { exitCode: 2 }; }
  const pattern = parsed.operands[0];
  const files = parsed.operands.slice(1);
  let regex: RegExp;
  try {
    regex = regexFrom(pattern, parsed.flags.has("E"), parsed.flags.has("i"));
  } catch {
    context.err(`grep: invalid regular expression\n`);
    return { exitCode: 2 };
  }

  const inputs: Array<{ display: string; text: string }> = [];
  let error = false;
  const addFile = (path: string, display: string) => {
    try {
      inputs.push({ display, text: context.fs.readFile(path, context.cwd, context.user) });
    } catch (readError) {
      context.err(`grep: ${path}: ${readError instanceof Error ? readError.message : "error"}\n`);
      error = true;
    }
  };
  const walk = (path: string, display: string) => {
    try {
      const resolved = context.fs.resolve(path, context.cwd, context.user, false);
      if (resolved.inode.type === "directory") {
        for (const [name] of context.fs.list(path, context.cwd, context.user)) {
          walk(`${path.replace(/\/+$/, "")}/${name}`, `${display.replace(/\/+$/, "")}/${name}`);
        }
      } else if (resolved.inode.type === "file") {
        addFile(path, display);
      }
    } catch (walkError) {
      context.err(`grep: ${path}: ${walkError instanceof Error ? walkError.message : "error"}\n`);
      error = true;
    }
  };

  if (files.length === 0) inputs.push({ display: "", text: context.stdin });
  else if (parsed.flags.has("r")) for (const file of files) walk(file, file);
  else for (const file of files) addFile(file, file);

  let matched = false;
  const showName = parsed.flags.has("r") || files.length > 1;
  for (const input of inputs) {
    const lines = input.text.split("\n");
    if (lines.at(-1) === "") lines.pop();
    let count = 0;
    lines.forEach((line, index) => {
      const matches = regex.test(line);
      regex.lastIndex = 0;
      const selected = parsed.flags.has("v") ? !matches : matches;
      if (!selected) return;
      matched = true;
      count += 1;
      if (parsed.flags.has("c")) return;
      const prefix = `${showName ? `${input.display}:` : ""}${parsed.flags.has("n") ? `${index + 1}:` : ""}`;
      context.out(`${prefix}${line}\n`);
    });
    if (parsed.flags.has("c")) context.out(`${showName ? `${input.display}:` : ""}${count}\n`);
  }
  if (error) return { exitCode: 2 };
  return { exitCode: matched ? 0 : 1 };
};

export const findCommand: CommandImplementation = (args, context) => {
  const operands: string[] = [];
  let namePattern: string | null = null;
  let typePattern: string | null = null;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "-name") {
      index += 1;
      namePattern = args[index] ?? null;
    } else if (args[index] === "-type") {
      index += 1;
      typePattern = args[index] ?? null;
    } else if (!args[index].startsWith("-")) {
      operands.push(args[index]);
    } else {
      context.err(`find: unknown predicate '${args[index]}'\n`);
      return { exitCode: 1 };
    }
  }
  const paths = operands.length > 0 ? operands : ["."];
  const matcher = namePattern === null ? null : globToRegex(namePattern);
  let status = 0;
  const display = (path: string) => path;
  const walk = (path: string) => {
    try {
      const resolved = context.fs.resolve(path, context.cwd, context.user, false);
      const name = path.replace(/\/+$/, "").split("/").pop() ?? path;
      const type = resolved.inode.type === "file" ? "f" : resolved.inode.type === "directory" ? "d" : "l";
      if ((matcher === null || matcher.test(name)) && (typePattern === null || typePattern === type)) {
        context.out(`${display(path)}\n`);
      }
      if (resolved.inode.type === "directory" && resolved.inode.entries) {
        for (const [child] of Array.from(resolved.inode.entries).sort(([a], [b]) => a.localeCompare(b))) {
          walk(`${path.replace(/\/+$/, "")}/${child}`);
        }
      }
    } catch (error) {
      context.err(`find: '${path}': ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  };
  for (const path of paths) walk(path);
  return { exitCode: status };
};
