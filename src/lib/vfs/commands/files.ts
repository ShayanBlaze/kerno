import { VfsError } from "@/lib/vfs/filesystem";
import type { CommandImplementation } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";

function message(command: string, target: string, error: unknown): string {
  const detail = error instanceof VfsError ? error.message : "error";
  return `${command}: cannot access '${target}': ${detail}\n`;
}

export const mkdirCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("mkdir", args, { flags: "p", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length === 0) { context.err("mkdir: missing operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    try {
      if (parsed.flags.has("p")) {
        const absolute = target.startsWith("/") ? target : `${context.cwd}/${target}`;
        let current = "";
        for (const part of absolute.split("/").filter(Boolean)) {
          current += `/${part}`;
          try {
            const existing = context.fs.resolve(current, "/", context.user, true);
            if (existing.inode.type !== "directory") throw new VfsError("ENOTDIR", "Not a directory", current);
          } catch (error) {
            if (error instanceof VfsError && error.code === "ENOENT") context.fs.mkdir(current, "/", context.user, 0o755, context.now());
            else throw error;
          }
        }
      } else {
        context.fs.mkdir(target, context.cwd, context.user, 0o755, context.now());
      }
    } catch (error) {
      context.err(`mkdir: cannot create directory '${target}': ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  }
  return { exitCode: status };
};

export const rmdirCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("rmdir", args, { flags: "", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length === 0) { context.err("rmdir: missing operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    try { context.fs.rmdir(target, context.cwd, context.user, context.now()); }
    catch (error) { context.err(`rmdir: failed to remove '${target}': ${error instanceof Error ? error.message : "error"}\n`); status = 1; }
  }
  return { exitCode: status };
};

export const touchCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("touch", args, { flags: "", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length === 0) { context.err("touch: missing file operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    try {
      const existing = context.fs.resolve(target, context.cwd, context.user, true);
      if (!context.fs.can(existing.inode, context.user, "w")) throw new VfsError("EACCES", "Permission denied", target);
      existing.inode.mtime = context.now();
    } catch (error) {
      if (error instanceof VfsError && error.code === "ENOENT") {
        try { context.fs.createFile(target, context.cwd, context.user, "", 0o644, context.now()); }
        catch (createError) { context.err(message("touch", target, createError)); status = 1; }
      } else {
        context.err(message("touch", target, error));
        status = 1;
      }
    }
  }
  return { exitCode: status };
};

function targetIsDirectory(target: string, context: Parameters<CommandImplementation>[1]): boolean {
  try {
    return context.fs.resolve(target, context.cwd, context.user, true).inode.type === "directory";
  } catch {
    return false;
  }
}

export const cpCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("cp", args, { flags: "rR", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length < 2) { context.err("cp: missing file operand\n"); return { exitCode: 1 }; }
  const target = parsed.operands[parsed.operands.length - 1];
  const sources = parsed.operands.slice(0, -1);
  if (sources.length > 1 && !targetIsDirectory(target, context)) {
    context.err(`cp: target '${target}': Not a directory\n`);
    return { exitCode: 1 };
  }
  let status = 0;
  for (const source of sources) {
    try { context.fs.copy(source, target, context.cwd, context.user, context.now(), parsed.flags.has("r") || parsed.flags.has("R")); }
    catch (error) { context.err(`cp: cannot copy '${source}': ${error instanceof Error ? error.message : "error"}\n`); status = 1; }
  }
  return { exitCode: status };
};

export const mvCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("mv", args, { flags: "", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length < 2) { context.err("mv: missing file operand\n"); return { exitCode: 1 }; }
  const target = parsed.operands[parsed.operands.length - 1];
  const sources = parsed.operands.slice(0, -1);
  if (sources.length > 1 && !targetIsDirectory(target, context)) {
    context.err(`mv: target '${target}': Not a directory\n`);
    return { exitCode: 1 };
  }
  let status = 0;
  for (const source of sources) {
    try {
      let destination = target;
      try {
        if (context.fs.resolve(target, context.cwd, context.user, false).inode.type === "directory") {
          destination = `${target.replace(/\/+$/, "")}/${source.replace(/\/+$/, "").split("/").pop() ?? source}`;
        }
      } catch { /* destination may not exist */ }
      context.fs.rename(source, destination, context.cwd, context.user, context.now());
    } catch (error) {
      context.err(`mv: cannot move '${source}': ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  }
  return { exitCode: status };
};

export const rmCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("rm", args, { flags: "rRf", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length === 0) { context.err("rm: missing operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    if (target === "/" || target === "//") {
      context.err("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");
      status = 1;
      continue;
    }
    const stripped = target.replace(/\/+$/, "");
    if (stripped === "." || stripped === ".." || stripped.endsWith("/.") || stripped.endsWith("/..")) {
      context.err(`rm: refusing to remove '.' or '..' directory: skipping '${target}'\n`);
      status = 1;
      continue;
    }
    try { context.fs.remove(target, context.cwd, context.user, context.now(), parsed.flags.has("r") || parsed.flags.has("R")); }
    catch (error) {
      if (!(parsed.flags.has("f") && error instanceof VfsError && error.code === "ENOENT")) {
        context.err(`rm: cannot remove '${target}': ${error instanceof Error ? error.message : "error"}\n`);
        status = 1;
      }
    }
  }
  return { exitCode: status };
};
