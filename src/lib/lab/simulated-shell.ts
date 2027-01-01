import type { ExecutedCommand, InitialFile, ShellState } from "@/types/curriculum";
import type { ShellAdapter, ShellExecutionResult } from "@/lib/lab/types";
import { ROOT } from "@/lib/vfs/filesystem";
import { BASE_MTIME } from "@/lib/vfs/snapshot";
import { ShellCore } from "@/lib/vfs/shell";
import { complete as completeLine } from "@/lib/vfs/completion";

type SimulatedShellOptions = {
  cwd: string;
  environment: Readonly<Record<string, string>>;
  initialFiles?: Readonly<Record<string, InitialFile>>;
  now?: () => number;
};

function applyInitialFiles(shell: ShellCore, initialFiles: Readonly<Record<string, InitialFile>> | undefined): void {
  if (!initialFiles) return;
  const stamp = BASE_MTIME;
  const ensureParents = (path: string, owner: string, group: string) => {
    const parts = path.split("/").filter(Boolean).slice(0, -1);
    let current = "";
    for (const part of parts) {
      current += `/${part}`;
      try {
        shell.fs.resolve(current, "/", ROOT, true);
      } catch {
        const node = shell.fs.mkdir(current, "/", ROOT, 0o755, stamp);
        node.owner = owner;
        node.group = group;
      }
    }
  };

  for (const [path, value] of Object.entries(initialFiles)) {
    const absolute = path.startsWith("/") ? path : `${shell.state.cwd.replace(/\/+$/, "")}/${path}`;
    const inHome = absolute === "/home/student" || absolute.startsWith("/home/student/");
    const defaultOwner = inHome ? "student" : "root";
    const defaultGroup = inHome ? "student" : "root";
    const object = typeof value === "string" ? { content: value } : value;
    const owner = object.owner ?? defaultOwner;
    const group = object.group ?? defaultGroup;
    ensureParents(absolute, defaultOwner, defaultGroup);
    try {
      shell.fs.remove(absolute, "/", ROOT, stamp, true);
    } catch {
      // A missing path is expected for most entries.
    }
    if (object.directory) {
      const node = shell.fs.mkdir(absolute, "/", ROOT, object.mode ?? 0o755, stamp);
      node.owner = owner;
      node.group = group;
    } else if (object.symlinkTo !== undefined) {
      shell.fs.symlink(object.symlinkTo, absolute, "/", ROOT, stamp, false);
      const node = shell.fs.resolve(absolute, "/", ROOT, false).inode;
      node.owner = owner;
      node.group = group;
      if (object.mode !== undefined) node.mode = object.mode;
    } else {
      const node = shell.fs.createFile(absolute, "/", ROOT, object.content ?? "", object.mode ?? 0o644, stamp);
      node.owner = owner;
      node.group = group;
    }
  }
}

function copyState(shell: ShellCore): ShellState {
  const state = shell.snapshotState();
  return {
    cwd: state.cwd,
    variables: { ...state.variables },
    exportedNames: Array.from(state.exportedNames),
    history: [...state.history],
    vfs: shell.fs.reader(state.cwd, state.variables),
  };
}

export function createSimulatedShell(options: SimulatedShellOptions): ShellAdapter {
  const shell = new ShellCore({ cwd: options.cwd, environment: options.environment, now: options.now });
  applyInitialFiles(shell, options.initialFiles);

  return {
    execute(line: string): ShellExecutionResult {
      const result = shell.execute(line);
      const executed: ExecutedCommand[] = result.executed.map((command) => ({
        argv: [...command.argv],
        exitCode: command.exitCode,
        stdout: command.stdout,
      }));
      return {
        output: result.output,
        exitCode: result.exitCode,
        clear: result.clear,
        attempt: {
          line,
          executed,
          state: copyState(shell),
        },
      };
    },

    getState(): ShellState {
      return copyState(shell);
    },

    complete(line: string, cursor: number) {
      return completeLine(shell, line, cursor);
    },

    interrupt(): void {
      shell.interrupt();
    },
  };
}
