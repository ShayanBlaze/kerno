import { byteLength, formatMode } from "@/lib/vfs/filesystem";
import type { CommandImplementation, VfsInode } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";

export const lnCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("ln", args, { flags: "sf", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length < 1 || parsed.operands.length > 2) { context.err("ln: missing operand\n"); return { exitCode: 1 }; }
  const target = parsed.operands[0];
  let linkInput = parsed.operands.length === 2 ? parsed.operands[1] : `.`;
  try {
    try {
      if (context.fs.resolve(linkInput, context.cwd, context.user, true).inode.type === "directory") {
        const base = target.replace(/\/+$/, "").split("/").pop() ?? target;
        linkInput = `${linkInput.replace(/\/+$/, "")}/${base}`;
      }
    } catch { /* link target does not exist yet */ }
    if (parsed.flags.has("s")) context.fs.symlink(target, linkInput, context.cwd, context.user, context.now(), parsed.flags.has("f"));
    else context.fs.link(target, linkInput, context.cwd, context.user, context.now());
    return { exitCode: 0 };
  } catch (error) {
    context.err(`ln: failed to create link '${linkInput}': ${error instanceof Error ? error.message : "error"}\n`);
    return { exitCode: 1 };
  }
};

export const statCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("stat", args, { flags: "L", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length === 0) { context.err("stat: missing operand\n"); return { exitCode: 1 }; }
  let status = 0;
  for (const target of parsed.operands) {
    try {
      const resolved = context.fs.resolve(target, context.cwd, context.user, parsed.flags.has("L"));
      const inode = resolved.inode;
      const size = inode.type === "file" ? byteLength(inode.content) : inode.type === "symlink" ? byteLength(inode.target) : 4096;
      context.out(`  File: ${target}${inode.type === "symlink" && !parsed.flags.has("L") ? ` -> ${inode.target}` : ""}\n`);
      context.out(`  Size: ${size}\t\tBlocks: ${Math.ceil(Math.max(size, 1) / 512)}\tIO Block: 4096   ${inode.type}\n`);
      context.out(`Device: 802h/2050d\tInode: ${inode.ino}\tLinks: ${inode.links}\n`);
      context.out(`Access: (${(inode.mode & 0o7777).toString(8).padStart(4, "0")}/${formatMode(inode.mode, inode.type)})  Uid: ( ${inode.owner})   Gid: ( ${inode.group})\n`);
      context.out(`Modify: ${new Date(inode.mtime).toISOString().replace("T", " ").slice(0, 19)} +0000\n\n`);
    } catch (error) {
      context.err(`stat: cannot stat '${target}': ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  }
  return { exitCode: status };
};

function applySymbolic(inode: VfsInode, specification: string): boolean {
  for (const clause of specification.split(",")) {
    const match = /^([ugoa]*)([+-=])([rwxXst]*)$/.exec(clause);
    if (!match) return false;
    const who = match[1] || "a";
    const operation = match[2];
    const perms = match[3];
    const shifts: number[] = [];
    if (who.includes("u") || who === "a") shifts.push(6);
    if (who.includes("g") || who === "a") shifts.push(3);
    if (who.includes("o") || who === "a") shifts.push(0);
    const anyExecute = (inode.mode & 0o111) !== 0;
    for (const shift of shifts) {
      let bits = 0;
      if (perms.includes("r")) bits |= 4;
      if (perms.includes("w")) bits |= 2;
      if (perms.includes("x") || (perms.includes("X") && (inode.type === "directory" || anyExecute))) bits |= 1;
      if (operation === "+") inode.mode |= bits << shift;
      else if (operation === "-") inode.mode &= ~(bits << shift);
      else {
        inode.mode &= ~(7 << shift);
        inode.mode |= bits << shift;
      }
    }
    if (perms.includes("s")) {
      if (shifts.includes(6)) {
        if (operation === "-") inode.mode &= ~0o4000;
        else inode.mode |= 0o4000;
      }
      if (shifts.includes(3)) {
        if (operation === "-") inode.mode &= ~0o2000;
        else inode.mode |= 0o2000;
      }
    }
    if (perms.includes("t")) {
      if (operation === "-") inode.mode &= ~0o1000;
      else inode.mode |= 0o1000;
    }
  }
  return true;
}

function eachTarget(command: string, paths: string[], recursive: boolean, context: Parameters<CommandImplementation>[1], visit: (path: string, inode: VfsInode) => void): number {
  let status = 0;
  const visitNode = (path: string, inode: VfsInode) => {
    const children = recursive && inode.type === "directory" && inode.entries
      ? Array.from(inode.entries)
      : [];
    try {
      visit(path, inode);
    } catch (error) {
      context.err(`${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
      return;
    }
    for (const [name, child] of children) {
      if (child.type === "symlink") continue;
      visitNode(`${path.replace(/\/+$/, "")}/${name}`, child);
    }
  };
  for (const path of paths) {
    try {
      const resolved = context.fs.resolve(path, context.cwd, context.user, true);
      visitNode(path, resolved.inode);
    } catch (error) {
      context.err(`${command}: cannot access '${path}': ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  }
  return status;
}

const symbolicMode = /^([ugoa]*[+-=][rwxXst]*)(,[ugoa]*[+-=][rwxXst]*)*$/;

export const chmodCommand: CommandImplementation = (args, context) => {
  const flags = new Set<string>();
  const operands: string[] = [];
  let endOfOptions = false;
  for (const arg of args) {
    if (!endOfOptions && arg === "--") {
      endOfOptions = true;
      continue;
    }
    if (!endOfOptions && arg.startsWith("-") && /^-[Rvf]+$/.test(arg)) {
      for (const flag of arg.slice(1)) flags.add(flag);
      continue;
    }
    if (!endOfOptions && /^[-+][0-7]{3,4}$/.test(arg)) {
      context.err(`chmod: invalid option -- '${arg[1]}'\n`);
      return { exitCode: 1 };
    }
    operands.push(arg);
  }
  if (operands.length < 2) { context.err("chmod: missing operand\n"); return { exitCode: 1 }; }
  const modeText = operands[0];
  const octalText = /^[0-7]{3,4}$/.test(modeText) ? modeText : /^[+][0-7]{3,4}$/.test(modeText) ? modeText.slice(1) : null;
  const octal = octalText !== null ? Number.parseInt(octalText, 8) : null;
  if (octal === null && !symbolicMode.test(modeText)) {
    context.err(`chmod: invalid mode: '${modeText}'\n`);
    return { exitCode: 1 };
  }
  return {
    exitCode: eachTarget("chmod", operands.slice(1), flags.has("R"), context, (path, inode) => {
      if (context.user.uid !== 0 && inode.owner !== context.user.name) throw new Error(`chmod: changing permissions of '${path}': Operation not permitted`);
      if (octal !== null) inode.mode = octal;
      else applySymbolic(inode, modeText);
    }),
  };
};

function knownUsers(context: Parameters<CommandImplementation>[1]): Set<string> {
  try {
    return new Set(context.fs.readFile("/etc/passwd", "/", context.user).split("\n").filter(Boolean).map((line) => line.split(":")[0]));
  } catch {
    return new Set(["root", "student"]);
  }
}

function knownGroups(context: Parameters<CommandImplementation>[1]): Set<string> {
  try {
    return new Set(context.fs.readFile("/etc/group", "/", context.user).split("\n").filter(Boolean).map((line) => line.split(":")[0]));
  } catch {
    return new Set(["root", "student"]);
  }
}

export const chownCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("chown", args, { flags: "R", values: "" });
  if (parsed.error) { context.err(parsed.error); return { exitCode: 1 }; }
  if (parsed.operands.length < 2) { context.err("chown: missing operand\n"); return { exitCode: 1 }; }
  const spec = parsed.operands[0];
  const colon = spec.indexOf(":");
  const owner = colon === -1 ? spec : spec.slice(0, colon);
  const group = colon === -1 ? null : spec.slice(colon + 1) || null;
  if (owner && !knownUsers(context).has(owner)) {
    context.err(`chown: invalid user: '${owner}'\n`);
    return { exitCode: 1 };
  }
  if (group && !knownGroups(context).has(group)) {
    context.err(`chown: invalid group: '${group}'\n`);
    return { exitCode: 1 };
  }
  return {
    exitCode: eachTarget("chown", parsed.operands.slice(1), parsed.flags.has("R"), context, (path, inode) => {
      if (owner && context.user.uid !== 0) throw new Error(`chown: changing ownership of '${path}': Operation not permitted`);
      if (group && context.user.uid !== 0 && !(inode.owner === context.user.name && context.user.groups.includes(group))) {
        throw new Error(`chown: changing group of '${path}': Operation not permitted`);
      }
      if (owner) inode.owner = owner;
      if (group) inode.group = group;
    }),
  };
};
