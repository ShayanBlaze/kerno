import type { CommandImplementation } from "@/lib/vfs/types";

type TarEntry = {
  name: string;
  type: "file" | "directory" | "symlink";
  mode: number;
  owner: string;
  group: string;
  content: string;
  target: string;
};

const magic = "KERNOTAR1\n";

function normalizeMember(path: string): string {
  return path.replace(/^\/+/, "").replace(/\/+$/, "") || ".";
}

export const tarCommand: CommandImplementation = (args, context) => {
  if (args.length === 0) { context.err("tar: You must specify one of the '-Acdtrux' options\n"); return { exitCode: 1 }; }
  return tarRun(args, context);
};

function tarRun(args: string[], context: Parameters<CommandImplementation>[1]): ReturnType<CommandImplementation> {
  let letters = "";
  let archive: string | null = null;
  let directory: string | null = null;
  const operands: string[] = [];

  let index = 0;
  const consumeLetters = (bundle: string) => {
    for (const char of bundle) {
      if (char === "f") {
        index += 1;
        archive = args[index] ?? null;
      } else if (char === "C") {
        index += 1;
        directory = args[index] ?? null;
      } else {
        letters += char;
      }
    }
  };

  if (args[index] !== undefined && !args[index].startsWith("-") && /^[A-Za-z]+$/.test(args[index]) && (args[index].includes("c") || args[index].includes("x") || args[index].includes("t"))) {
    consumeLetters(args[index]);
    index += 1;
  }

  while (index < args.length) {
    const arg = args[index];
    if (arg === "-f") {
      index += 1;
      archive = args[index] ?? null;
    } else if (arg === "-C") {
      index += 1;
      directory = args[index] ?? null;
    } else if (/^-[A-Za-z]+$/.test(arg)) {
      consumeLetters(arg.slice(1));
    } else {
      operands.push(arg);
    }
    index += 1;
  }

  for (const char of letters) {
    if (!"cxtzv".includes(char)) {
      context.err(`tar: invalid option -- '${char}'\n`);
      return { exitCode: 1 };
    }
  }

  const mode = letters.includes("c") ? "c" : letters.includes("x") ? "x" : letters.includes("t") ? "t" : null;
  if (!mode) { context.err("tar: You must specify one of the '-Acdtrux' options\n"); return { exitCode: 1 }; }
  if (!archive) { context.err("tar: no archive file specified\n"); return { exitCode: 1 }; }

  const joinBase = (base: string, name: string) => `${base.replace(/\/+$/, "")}/${name}`;
  const absolutize = (input: string) => input.startsWith("/") ? input : `${context.cwd.replace(/\/+$/, "")}/${input}`;
  const base = directory !== null ? absolutize(directory) : context.cwd;
  const verbose = letters.includes("v");

  if (mode === "c") {
    const entries: TarEntry[] = [];
    const add = (path: string, member: string) => {
      const resolved = context.fs.resolve(path, "/", context.user, false);
      const clean = normalizeMember(member);
      entries.push({
        name: clean,
        type: resolved.inode.type,
        mode: resolved.inode.mode,
        owner: resolved.inode.owner,
        group: resolved.inode.group,
        content: resolved.inode.type === "file" ? resolved.inode.content : "",
        target: resolved.inode.type === "symlink" ? resolved.inode.target : "",
      });
      if (verbose) context.out(`${clean}\n`);
      if (resolved.inode.type === "directory" && resolved.inode.entries) {
        for (const [name] of resolved.inode.entries) add(joinBase(path, name), `${clean === "." ? "" : `${clean}/`}${name}`);
      }
    };
    try {
      for (const operand of operands) {
        if (operand.startsWith("/")) context.err("tar: Removing leading `/' from member names\n");
        add(joinBase(base, operand), operand);
      }
      context.fs.writeFile(archive, context.cwd, context.user, magic + JSON.stringify(entries), false, context.now());
      return { exitCode: 0 };
    } catch (error) {
      context.err(`tar: ${error instanceof Error ? error.message : "error"}\n`);
      return { exitCode: 1 };
    }
  }

  let entries: TarEntry[];
  try {
    const content = context.fs.readFile(archive, context.cwd, context.user);
    if (!content.startsWith(magic)) throw new Error("This does not look like a tar archive");
    entries = JSON.parse(content.slice(magic.length)) as TarEntry[];
  } catch (error) {
    context.err(`tar: ${archive}: ${error instanceof Error ? error.message : "error"}\n`);
    return { exitCode: 1 };
  }

  if (mode === "t") {
    for (const entry of entries) context.out(`${verbose ? `${entry.owner}/${entry.group} ${entry.mode.toString(8)} ` : ""}${entry.name}\n`);
    return { exitCode: 0 };
  }

  let status = 0;
  for (const entry of entries) {
    if (entry.name.split("/").includes("..")) {
      context.err(`tar: skipping unsafe member '${entry.name}'\n`);
      status = 1;
      continue;
    }
    try {
      const target = joinBase(base, entry.name);
      if (entry.type === "directory") {
        try {
          const node = context.fs.mkdir(target, "/", context.user, entry.mode, context.now());
          node.owner = context.user.uid === 0 ? entry.owner : context.user.name;
          node.group = context.user.uid === 0 ? entry.group : context.user.groups[0];
        } catch { /* existing is fine */ }
      } else if (entry.type === "symlink") {
        const parent = target.slice(0, target.lastIndexOf("/")) || "/";
        ensureParents(context, parent);
        try { context.fs.remove(target, "/", context.user, context.now(), false); } catch { /* absent is fine */ }
        context.fs.symlink(entry.target, target, "/", context.user, context.now(), false);
      } else {
        const parent = target.slice(0, target.lastIndexOf("/")) || "/";
        ensureParents(context, parent);
        const node = (() => {
          try { return context.fs.writeFile(target, "/", context.user, entry.content, false, context.now()); }
          catch { return context.fs.createFile(target, "/", context.user, entry.content, entry.mode, context.now()); }
        })();
        node.mode = entry.mode;
        node.owner = context.user.uid === 0 ? entry.owner : context.user.name;
        node.group = context.user.uid === 0 ? entry.group : context.user.groups[0];
      }
      if (verbose) context.out(`${entry.name}\n`);
    } catch (error) {
      context.err(`tar: ${entry.name}: ${error instanceof Error ? error.message : "error"}\n`);
      status = 1;
    }
  }
  return { exitCode: status };
}

function ensureParents(context: Parameters<CommandImplementation>[1], parent: string): void {
  const parts = parent.split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current += `/${part}`;
    try { context.fs.resolve(current, "/", context.user, true); }
    catch { context.fs.mkdir(current, "/", context.user, 0o755, context.now()); }
  }
}
