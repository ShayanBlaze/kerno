import { byteLength, formatMode, VfsError } from "@/lib/vfs/filesystem";
import type { CommandContext, CommandImplementation, VfsInode } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";

function normalizeLogical(input: string, cwd: string): string {
  const source = input.startsWith("/") ? input : `${cwd}/${input}`;
  const parts: string[] = [];
  for (const part of source.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return `/${parts.join("/")}`;
}

function commandError(error: unknown, command: string, target: string): string {
  if (error instanceof VfsError) {
    return `${command}: ${target}: ${error.message}\n`;
  }
  return `${command}: ${target}: error\n`;
}

export const pwdCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("pwd", args, { flags: "LP", values: "" });
  if (parsed.error) {
    context.err(parsed.error.replace("pwd:", "pwd:"));
    return { exitCode: 1 };
  }
  let output = context.cwd;
  if (parsed.flags.has("P")) {
    try {
      output = context.fs.resolve(context.cwd, "/", context.user, true).path;
    } catch {
      output = context.cwd;
    }
  }
  context.out(`${output}\n`);
  return { exitCode: 0 };
};

export const cdCommand: CommandImplementation = (args, context) => {
  if (args.length > 1) {
    context.err("bash: cd: too many arguments\n");
    return { exitCode: 1 };
  }
  let target = args[0] ?? context.variables.HOME ?? "/";
  let print = false;
  if (target === "-") {
    target = context.variables.OLDPWD ?? "";
    if (!target) {
      context.err("bash: cd: OLDPWD not set\n");
      return { exitCode: 1 };
    }
    print = true;
  }
  if (target === "~") target = context.variables.HOME ?? target;
  else if (target.startsWith("~/")) target = `${context.variables.HOME ?? "/"}${target.slice(1)}`;
  try {
    const resolved = context.fs.resolve(target, context.cwd, context.user, true);
    if (resolved.inode.type !== "directory") {
      context.err(`bash: cd: ${args[0] ?? target}: Not a directory\n`);
      return { exitCode: 1 };
    }
    if (!context.fs.can(resolved.inode, context.user, "x")) {
      context.err(`bash: cd: ${args[0] ?? target}: Permission denied\n`);
      return { exitCode: 1 };
    }
    const logical = normalizeLogical(target, context.cwd);
    context.variables.OLDPWD = context.cwd;
    context.exportedNames.add("OLDPWD");
    context.cwd = logical;
    context.variables.PWD = logical;
    context.exportedNames.add("PWD");
    if (print) context.out(`${logical}\n`);
    return { exitCode: 0 };
  } catch (error) {
    context.err(`bash: cd: ${args[0] ?? target}: ${error instanceof Error ? error.message : "error"}\n`);
    return { exitCode: 1 };
  }
};

type LsEntry = {
  name: string;
  inode: VfsInode;
  displayName: string;
};

function formatDate(mtime: number): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const date = new Date(mtime);
  return `${months[date.getUTCMonth()]} ${`${date.getUTCDate()}`.padStart(2, " ")} ${`${date.getUTCHours()}`.padStart(2, "0")}:${`${date.getUTCMinutes()}`.padStart(2, "0")}`;
}

function sizeText(size: number, human: boolean): string {
  if (!human) return `${size}`;
  if (size >= 1024 * 1024) return `${Math.ceil(size / (1024 * 1024))}M`;
  if (size >= 1024) return `${Math.ceil(size / 1024)}K`;
  return `${size}`;
}

function longLine(entry: LsEntry, human: boolean, inode: boolean): string {
  const stat = {
    type: entry.inode.type,
    mode: entry.inode.mode,
    owner: entry.inode.owner,
    group: entry.inode.group,
    size: entry.inode.type === "file" ? byteLength(entry.inode.content) : entry.inode.type === "symlink" ? byteLength(entry.inode.target) : 4096,
    links: entry.inode.links,
  };
  const suffix = entry.inode.type === "symlink" ? ` -> ${entry.inode.target}` : "";
  const number = inode ? `${entry.inode.ino} ` : "";
  return `${number}${formatMode(stat.mode, stat.type)} ${stat.links} ${stat.owner} ${stat.group} ${sizeText(stat.size, human).padStart(5, " ")} ${formatDate(entry.inode.mtime)} ${entry.displayName}${suffix}`;
}

function listOne(path: string, options: Set<string>, context: CommandContext): { text: string; code: number; entries: LsEntry[] } {
  try {
    const resolved = context.fs.resolve(path, context.cwd, context.user, false);
    if (resolved.inode.type !== "directory" || options.has("d")) {
      return { text: "", code: 0, entries: [{ name: path, inode: resolved.inode, displayName: path }] };
    }
    const entries = context.fs.list(path, context.cwd, context.user)
      .filter(([name]) => options.has("a") || !name.startsWith("."))
      .map(([name, inode]) => ({ name, inode, displayName: name }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return { text: "", code: 0, entries };
  } catch (error) {
    return { text: commandError(error, "ls", path), code: 1, entries: [] };
  }
}

export const lsCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("ls", args, { flags: "lahiRd1", values: "" });
  if (parsed.error) {
    context.err(parsed.error);
    return { exitCode: 1 };
  }
  const targets = parsed.operands.length > 0 ? parsed.operands : ["."];
  let status = 0;
  let firstOutput = true;

  const emitEntries = (entries: LsEntry[], directoryPath: string | null) => {
    const long = parsed.flags.has("l");
    const one = parsed.flags.has("1") || !context.isTty || long;
    if (long && directoryPath !== null) {
      const total = entries.reduce((sum, entry) => sum + Math.max(1, Math.ceil((entry.inode.content.length || 4096) / 1024)), 0);
      context.out(`total ${total}\n`);
    }
    if (long) {
      for (const entry of entries) context.out(`${longLine(entry, parsed.flags.has("h"), parsed.flags.has("i"))}\n`);
    } else if (one) {
      for (const entry of entries) {
        const suffix = entry.inode.type === "symlink" && parsed.flags.has("l") ? ` -> ${entry.inode.target}` : "";
        context.out(`${parsed.flags.has("i") ? `${entry.inode.ino} ` : ""}${entry.displayName}${suffix}\n`);
      }
    } else if (entries.length > 0) {
      context.out(`${entries.map((entry) => `${parsed.flags.has("i") ? `${entry.inode.ino} ` : ""}${entry.displayName}`).join("  ")}\n`);
    }
  };

  const walk = (path: string, header: boolean): void => {
    const result = listOne(path, parsed.flags, context);
    if (result.code !== 0) {
      context.err(result.text);
      status = 1;
      return;
    }
    const resolved = (() => {
      try { return context.fs.resolve(path, context.cwd, context.user, false); } catch { return null; }
    })();
    const isDirectory = resolved?.inode.type === "directory" && !parsed.flags.has("d");
    if (!firstOutput) context.out("\n");
    firstOutput = false;
    if (header && isDirectory) context.out(`${path}:\n`);
    emitEntries(result.entries, isDirectory ? path : null);
    if (parsed.flags.has("R") && isDirectory) {
      for (const entry of result.entries) {
        if (entry.inode.type === "directory") {
          const child = `${path.replace(/\/+$/, "")}/${entry.name}`;
          walk(child, true);
        }
      }
    }
  };

  const isFileTarget = (path: string): boolean => {
    try {
      const { inode } = context.fs.resolve(path, context.cwd, context.user, false);
      return parsed.flags.has("d") || inode.type !== "directory";
    } catch {
      return false;
    }
  };
  const files = targets.filter(isFileTarget).flatMap((target) => listOne(target, parsed.flags, context).entries);
  if (files.length > 0) {
    emitEntries(files, null);
    firstOutput = false;
  }
  for (const target of targets.filter((item) => !isFileTarget(item))) walk(target, targets.length > 1 || parsed.flags.has("R"));
  return { exitCode: status };
};
