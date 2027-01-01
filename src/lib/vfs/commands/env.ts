import type { CommandImplementation } from "@/lib/vfs/types";
import { commandRegistry } from "@/lib/vfs/commands";

const keywords = new Set(["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "select", "in", "time", "coproc"]);

export function lookupExecutables(name: string, context: Parameters<CommandImplementation>[1]): string[] {
  if (name.includes("/")) {
    try {
      const resolved = context.fs.resolve(name, context.cwd, context.user, true);
      return resolved.inode.type === "file" && context.fs.can(resolved.inode, context.user, "x") ? [name] : [];
    } catch {
      return [];
    }
  }
  const matches: string[] = [];
  for (const directory of (context.variables.PATH ?? "").split(":").filter(Boolean)) {
    const path = `${directory.replace(/\/+$/, "")}/${name}`;
    try {
      const resolved = context.fs.resolve(path, "/", context.user, true);
      if (resolved.inode.type === "file" && context.fs.can(resolved.inode, context.user, "x") && !matches.includes(resolved.path)) matches.push(resolved.path);
    } catch { /* keep searching */ }
  }
  return matches;
}

export function lookupExecutable(name: string, context: Parameters<CommandImplementation>[1]): string | null {
  return lookupExecutables(name, context)[0] ?? null;
}

export const envCommand: CommandImplementation = (args, context) => {
  let index = 0;
  const temporary: Record<string, string> = {};
  while (index < args.length) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(args[index]);
    if (!match) break;
    temporary[match[1]] = match[2];
    index += 1;
  }
  if (index === args.length) {
    const names = new Set([...context.exportedNames, ...Object.keys(temporary)]);
    for (const name of Array.from(names).sort()) {
      const value = temporary[name] ?? context.variables[name];
      if (value !== undefined) context.out(`${name}=${value}\n`);
    }
    return { exitCode: 0 };
  }
  const childVariables = { ...context.variables, ...temporary };
  const childExported = new Set(context.exportedNames);
  for (const name of Object.keys(temporary)) childExported.add(name);
  const childContext = { ...context, variables: childVariables, exportedNames: childExported };
  return { exitCode: context.execute(args.slice(index), childContext) };
};

export const printenvCommand: CommandImplementation = (args, context) => {
  if (args.length === 0) {
    for (const name of Array.from(context.exportedNames).sort()) {
      if (context.variables[name] !== undefined) context.out(`${name}=${context.variables[name]}\n`);
    }
    return { exitCode: 0 };
  }
  let status = 0;
  for (const name of args) {
    if (context.exportedNames.has(name) && context.variables[name] !== undefined) context.out(`${context.variables[name]}\n`);
    else status = 1;
  }
  return { exitCode: status };
};

export const typeCommand: CommandImplementation = (args, context) => {
  let terse = false;
  let all = false;
  const names: string[] = [];
  for (const arg of args) {
    if (arg.startsWith("-") && names.length === 0) {
      for (const flag of arg.slice(1)) {
        if (flag === "t") terse = true;
        else if (flag === "a") all = true;
        else { context.err(`bash: type: -${flag}: invalid option\n`); return { exitCode: 1 }; }
      }
    } else names.push(arg);
  }
  if (names.length === 0) { context.err("bash: type: usage: type [-afptP] name [name ...]\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const name of names) {
    const kinds: Array<{ kind: "builtin" | "keyword" | "file"; path: string | null }> = [];
    const spec = commandRegistry.get(name);
    if (spec?.kind === "builtin") kinds.push({ kind: "builtin", path: null });
    if (keywords.has(name)) kinds.push({ kind: "keyword", path: null });
    const paths = lookupExecutables(name, context);
    for (const path of paths) kinds.push({ kind: "file", path });
    const selected = all ? kinds : kinds.slice(0, 1);
    if (selected.length === 0) {
      context.err(`bash: type: ${name}: not found\n`);
      status = 1;
      continue;
    }
    for (const entry of selected) {
      if (terse) context.out(`${entry.kind}\n`);
      else if (entry.kind === "builtin") context.out(`${name} is a shell builtin\n`);
      else if (entry.kind === "keyword") context.out(`${name} is a shell keyword\n`);
      else context.out(`${name} is ${entry.path ?? ""}\n`);
    }
  }
  return { exitCode: status };
};

export const whichCommand: CommandImplementation = (args, context) => {
  let all = false;
  const names: string[] = [];
  for (const arg of args) {
    if (arg === "-a" && names.length === 0) all = true;
    else if (arg.startsWith("-") && names.length === 0) {
      context.err(`which: invalid option -- '${arg.slice(1)}'\n`);
      return { exitCode: 1 };
    } else names.push(arg);
  }
  if (names.length === 0) { context.err("which: missing operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const name of names) {
    const matches: string[] = [];
    for (const directory of (context.variables.PATH ?? "").split(":").filter(Boolean)) {
      const path = `${directory.replace(/\/+$/, "")}/${name}`;
      try {
        const resolved = context.fs.resolve(path, "/", context.user, true);
        if (resolved.inode.type === "file" && context.fs.can(resolved.inode, context.user, "x")) matches.push(path);
      } catch { /* keep searching */ }
    }
    const selected = all ? matches : matches.slice(0, 1);
    if (selected.length === 0) status = 1;
    else context.out(`${selected.join("\n")}\n`);
  }
  return { exitCode: status };
};
