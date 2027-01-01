import { STUDENT, VirtualFileSystem } from "@/lib/vfs/filesystem";
import { createBaseFileSystem } from "@/lib/vfs/snapshot";
import { parseLine, type Redirection, type SimpleCommandAst } from "@/lib/vfs/parser";
import { expandWords, wordHasGlob, type ExpandedWord } from "@/lib/vfs/expand";
import { globToRegex } from "@/lib/vfs/glob";
import { commandRegistry, externalCommandNames, unsupportedRealNames } from "@/lib/vfs/commands";
import type { CommandContext, ProcessInfo, VfsUser } from "@/lib/vfs/types";

export type ShellCoreOptions = {
  cwd: string;
  environment: Readonly<Record<string, string>>;
  now?: () => number;
};

export type ShellCoreState = {
  cwd: string;
  variables: Record<string, string>;
  exportedNames: Set<string>;
  history: string[];
  lastExit: number;
  xtrace: boolean;
  processes: ProcessInfo[];
};

type Sink = {
  write: (text: string) => void;
};

export type CoreExecutedCommand = {
  argv: string[];
  exitCode: number;
  stdout: string;
};

export type CoreExecuteResult = {
  output: string;
  exitCode: number;
  clear: boolean;
  executed: CoreExecutedCommand[];
};

function cloneState(state: ShellCoreState): ShellCoreState {
  return {
    cwd: state.cwd,
    variables: { ...state.variables },
    exportedNames: new Set(state.exportedNames),
    history: [...state.history],
    lastExit: state.lastExit,
    xtrace: state.xtrace,
    processes: state.processes,
  };
}

function parseAssignment(word: string): [string, string] | null {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(word);
  return match ? [match[1], match[2]] : null;
}

type GlobCandidate = {
  fsPath: string;
  display: string;
};

function joinFsPath(base: string, part: string): string {
  return `${base === "/" ? "" : base}/${part}`;
}

function expandWordGlob(word: ExpandedWord, fs: VirtualFileSystem, cwd: string, user: VfsUser): string[] {
  if (!wordHasGlob(word)) return [word.text];
  const absolute = word.text.startsWith("/");
  const parts = word.text.split("/");
  const trailingSlash = word.text.endsWith("/");

  let maskOffset = 0;
  let current: GlobCandidate[] = [{ fsPath: absolute ? "/" : cwd, display: "" }];

  parts.forEach((part, index) => {
    const start = maskOffset;
    const end = start + part.length;
    const mask = word.glob.slice(start, end);
    maskOffset = end + 1;
    const separator = index === 0 ? "" : "/";
    const isGlob = mask.some(Boolean);
    const next: GlobCandidate[] = [];
    for (const candidate of current) {
      if (part === "" || !isGlob) {
        const fsPath = part === "" ? candidate.fsPath : joinFsPath(candidate.fsPath, part);
        next.push({ fsPath, display: `${candidate.display}${separator}${part}` });
        continue;
      }
      let entries: Array<[string, unknown]> = [];
      try {
        entries = fs.list(candidate.fsPath, "/", user);
      } catch {
        entries = [];
      }
      const matcher = globToRegex(part, mask);
      const names = entries.map(([name]) => name)
        .filter((name) => (part.startsWith(".") || !name.startsWith(".")) && matcher.test(name))
        .sort();
      for (const name of names) {
        next.push({ fsPath: joinFsPath(candidate.fsPath, name), display: `${candidate.display}${separator}${name}` });
      }
    }
    current = next;
  });

  if (trailingSlash) {
    current = current.filter((candidate) => {
      try {
        return fs.resolve(candidate.fsPath, "/", user, true).inode.type === "directory";
      } catch {
        return false;
      }
    });
  }

  if (current.length === 0) return [word.text];
  return current.map((candidate) => candidate.display).sort();
}

function expandArguments(rawWords: string[], state: ShellCoreState, fs: VirtualFileSystem, user: VfsUser):
  | { ok: true; words: string[]; assignmentFlags: boolean[] }
  | { ok: false; message: string; exitCode: number } {
  const expanded = expandWords(rawWords, state.variables, state.lastExit);
  if (!expanded.ok) return expanded;
  const words: string[] = [];
  const assignmentFlags: boolean[] = [];
  expanded.words.forEach((word, index) => {
    const matches = expandWordGlob(word, fs, state.cwd, user);
    for (const match of matches) {
      words.push(match);
      assignmentFlags.push(expanded.assignmentFlags[index] ?? false);
    }
  });
  return { ok: true, words, assignmentFlags };
}

function makeCaptureSink(capture: { text: string }): Sink {
  return { write: (text) => { capture.text += text; } };
}

export class ShellCore {
  fs: VirtualFileSystem;
  state: ShellCoreState;
  now: () => number;

  constructor(options: ShellCoreOptions) {
    this.now = options.now ?? (() => Date.now());
    this.fs = createBaseFileSystem(externalCommandNames);
    this.state = {
      cwd: options.cwd,
      variables: { ...options.environment },
      exportedNames: new Set(Object.keys(options.environment)),
      history: [],
      lastExit: 0,
      xtrace: false,
      processes: [
        { pid: 1, user: "root", command: "/sbin/init", cpu: 0.1, mem: 0.2, tty: "?", stat: "Ss", start: "09:00", time: "00:00:01" },
        { pid: 217, user: "root", command: "/usr/sbin/sshd -D", cpu: 0.0, mem: 0.4, tty: "?", stat: "Ss", start: "09:00", time: "00:00:00" },
        { pid: 812, user: "student", command: "-bash", cpu: 0.2, mem: 0.3, tty: "pts/0", stat: "S", start: "09:12", time: "00:00:00" },
        { pid: 934, user: "root", command: "/usr/lib/systemd/systemd-logind", cpu: 0.0, mem: 0.2, tty: "?", stat: "Ss", start: "09:00", time: "00:00:00" },
      ],
    };
  }

  private contextFor(state: ShellCoreState, stdin: string, isTty: boolean, stdout: Sink, stderr: Sink, user: VfsUser): CommandContext {
    return {
      fs: this.fs,
      get cwd() { return state.cwd; },
      set cwd(value: string) { state.cwd = value; },
      variables: state.variables,
      exportedNames: state.exportedNames,
      user,
      stdin,
      isTty,
      now: this.now,
      out: (text) => stdout.write(text),
      err: (text) => stderr.write(text),
      execute: (argv, context, overrideUser) => {
        const nested = cloneState(state);
        nested.cwd = context.cwd;
        nested.variables = { ...context.variables };
        nested.exportedNames = new Set(context.exportedNames);
        nested.xtrace = context.xtrace;
        return this.invoke(argv, nested, context.stdin, stdout, stderr, overrideUser ?? context.user, isTty).exitCode;
      },
      history: state.history,
      get xtrace() { return state.xtrace; },
      set xtrace(value: boolean) { state.xtrace = value; },
      processes: state.processes,
    };
  }

  private fileSink(path: string, append: boolean, state: ShellCoreState, user: VfsUser): Sink {
    const inode = this.fs.openForWrite(path, state.cwd, user, append, this.now());
    return {
      write: (text) => {
        if (text.length > 0 && inode !== null) {
          inode.content += text;
          inode.mtime = this.now();
        }
      },
    };
  }

  private prepareRedirections(
    redirections: Redirection[],
    state: ShellCoreState,
    stdout: Sink,
    stderr: Sink,
    stdin: string,
    user: VfsUser,
  ): { ok: true; stdout: Sink; stderr: Sink; stdin: string } | { ok: false; message: string } {
    let currentStdout = stdout;
    let currentStderr = stderr;
    let currentStdin = stdin;
    for (const redirection of redirections) {
      if (redirection.op === "2>&1") {
        currentStderr = currentStdout;
        continue;
      }
      if (redirection.op === ">&2") {
        currentStdout = currentStderr;
        continue;
      }
      if (redirection.target === null) continue;
      const expanded = expandArguments([redirection.target], state, this.fs, user);
      if (!expanded.ok) return { ok: false, message: expanded.message };
      if (expanded.words.length !== 1) {
        return { ok: false, message: `bash: ${redirection.target}: ambiguous redirect\n` };
      }
      const target = expanded.words[0];
      try {
        if (redirection.op === "<") {
          currentStdin = this.fs.readFile(target, state.cwd, user);
        } else if (redirection.op === "&>") {
          const sink = this.fileSink(target, false, state, user);
          currentStdout = sink;
          currentStderr = sink;
        } else {
          const append = redirection.op === ">>" || redirection.op === "1>>" || redirection.op === "2>>";
          const sink = this.fileSink(target, append, state, user);
          if (redirection.op === "2>" || redirection.op === "2>>") currentStderr = sink;
          else currentStdout = sink;
        }
      } catch (error) {
        return { ok: false, message: `bash: ${target}: ${error instanceof Error ? error.message : "error"}\n` };
      }
    }
    return { ok: true, stdout: currentStdout, stderr: currentStderr, stdin: currentStdin };
  }

  private findCommand(name: string, state: ShellCoreState, user: VfsUser): { specName: string | null; path: string | null; status: number; message: string | null; script: boolean } {
    const spec = commandRegistry.get(name);
    if (spec?.kind === "builtin") return { specName: name, path: null, status: 0, message: null, script: false };

    const executable = (path: string): { exists: boolean; executable: boolean; resolvedPath: string } => {
      try {
        const resolved = this.fs.resolve(path, state.cwd, user, true);
        return {
          exists: resolved.inode.type === "file",
          executable: resolved.inode.type === "file" && this.fs.can(resolved.inode, user, "x"),
          resolvedPath: resolved.path,
        };
      } catch {
        return { exists: false, executable: false, resolvedPath: path };
      }
    };

    const dispatch = (base: string, path: string, resolvedPath: string): { specName: string | null; path: string; status: number; message: string | null; script: boolean } => {
      if (commandRegistry.has(base) && (resolvedPath === `/usr/bin/${base}` || resolvedPath.startsWith("/usr/bin/"))) {
        return { specName: base, path, status: 0, message: null, script: false };
      }
      return { specName: null, path, status: 126, message: `kerno: script execution is not supported in this simulator\n`, script: true };
    };

    if (name.includes("/")) {
      const file = executable(name);
      if (!file.exists) return { specName: null, path: null, status: 127, message: `bash: ${name}: No such file or directory\n`, script: false };
      if (!file.executable) return { specName: null, path: name, status: 126, message: `bash: ${name}: Permission denied\n`, script: false };
      const base = name.split("/").pop() ?? name;
      return dispatch(base, name, file.resolvedPath);
    }

    for (const directory of (state.variables.PATH ?? "").split(":").filter(Boolean)) {
      const path = `${directory.replace(/\/+$/, "")}/${name}`;
      const file = executable(path);
      if (!file.exists) continue;
      if (!file.executable) return { specName: null, path, status: 126, message: `bash: ${name}: Permission denied\n`, script: false };
      return dispatch(name, path, file.resolvedPath);
    }

    if (unsupportedRealNames.has(name)) {
      return { specName: null, path: null, status: 127, message: `kerno: ${name}: not supported in this simulator\n`, script: false };
    }
    return { specName: null, path: null, status: 127, message: `bash: ${name}: command not found\n`, script: false };
  }

  private invoke(
    argv: string[],
    state: ShellCoreState,
    stdin: string,
    stdout: Sink,
    stderr: Sink,
    user: VfsUser,
    isTty: boolean,
  ): { exitCode: number; stdout: string } {
    const capture = { text: "" };
    const recordingStdout: Sink = {
      write: (text) => {
        capture.text += text;
        stdout.write(text);
      },
    };
    const context = this.contextFor(state, stdin, isTty, recordingStdout, stderr, user);
    if (state.xtrace) stderr.write(`+ ${argv.join(" ")}\n`);
    if (argv.length === 0) return { exitCode: 0, stdout: "" };
    const found = this.findCommand(argv[0], state, user);
    if (!found.specName) {
      stderr.write(found.message ?? `bash: ${argv[0]}: command not found\n`);
      return { exitCode: found.status, stdout: "" };
    }
    const spec = commandRegistry.get(found.specName);
    if (!spec) return { exitCode: 127, stdout: "" };
    try {
      const result = spec.run(argv.slice(1), context);
      return { exitCode: result.exitCode, stdout: capture.text };
    } catch (error) {
      stderr.write(`kerno: internal error in ${argv[0]}: ${error instanceof Error ? error.message : "unknown error"}\n`);
      return { exitCode: 1, stdout: capture.text };
    }
  }

  private executeSimple(
    ast: SimpleCommandAst,
    originalState: ShellCoreState,
    stdin: string,
    stdout: Sink,
    stderr: Sink,
    user: VfsUser,
    isTty: boolean,
  ): { exitCode: number; executed: CoreExecutedCommand[]; clear: boolean } {
    const expanded = expandArguments(ast.words, originalState, this.fs, user);
    if (!expanded.ok) {
      stderr.write(expanded.message);
      return { exitCode: expanded.exitCode, executed: [], clear: false };
    }

    const words = expanded.words;
    const assignments: Array<[string, string]> = [];
    let commandIndex = 0;
    while (commandIndex < words.length && (expanded.assignmentFlags[commandIndex] || parseAssignment(words[commandIndex]))) {
      const assignment = parseAssignment(words[commandIndex]);
      if (!assignment) break;
      assignments.push(assignment);
      commandIndex += 1;
    }

    const prepared = this.prepareRedirections(ast.redirections, originalState, stdout, stderr, stdin, user);
    if (!prepared.ok) {
      stderr.write(prepared.message);
      return { exitCode: 1, executed: [], clear: false };
    }

    if (commandIndex === words.length) {
      for (const [name, value] of assignments) {
        originalState.variables[name] = value;
      }
      return { exitCode: 0, executed: [], clear: false };
    }

    const argv = words.slice(commandIndex);
    const saved: Record<string, string | undefined> = {};
    const savedExported = new Set(originalState.exportedNames);
    for (const [name, value] of assignments) {
      saved[name] = originalState.variables[name];
      originalState.variables[name] = value;
      originalState.exportedNames.add(name);
    }
    const stdoutIsTty = isTty && prepared.stdout === stdout;
    const result = this.invoke(argv, originalState, prepared.stdin, prepared.stdout, prepared.stderr, user, stdoutIsTty);
    if (assignments.length > 0) {
      for (const [name] of assignments) {
        if (saved[name] === undefined) delete originalState.variables[name];
        else originalState.variables[name] = saved[name];
      }
      originalState.exportedNames.clear();
      for (const name of savedExported) originalState.exportedNames.add(name);
    }

    return {
      exitCode: result.exitCode,
      executed: [{ argv, exitCode: result.exitCode, stdout: result.stdout }],
      clear: argv[0] === "clear",
    };
  }

  private executePipeline(
    commands: SimpleCommandAst[],
    state: ShellCoreState,
    terminalOut: Sink,
    terminalErr: Sink,
    isTty: boolean,
  ): { exitCode: number; executed: CoreExecutedCommand[]; clear: boolean } {
    let input = "";
    let status = 0;
    const executed: CoreExecutedCommand[] = [];
    let clear = false;
    const isolated = commands.length > 1;

    commands.forEach((ast, index) => {
      const last = index === commands.length - 1;
      const pipeCapture = { text: "" };
      const stdout = last ? terminalOut : makeCaptureSink(pipeCapture);
      const stageState = isolated ? cloneState(state) : state;
      const result = this.executeSimple(ast, stageState, input, stdout, terminalErr, STUDENT, last && isTty);
      status = result.exitCode;
      executed.push(...result.executed);
      clear = clear || (result.clear && commands.length === 1);
      input = pipeCapture.text;
    });

    return { exitCode: status, executed, clear };
  }

  execute(line: string): CoreExecuteResult {
    try {
      return this.executeInternal(line);
    } catch (error) {
      const message = `kerno: internal shell error: ${error instanceof Error ? error.message : "unknown error"}
`;
      this.state.lastExit = 1;
      return { output: message, exitCode: 1, clear: false, executed: [] };
    }
  }

  private executeInternal(line: string): CoreExecuteResult {
    if (line.trim().length > 0) this.state.history.push(line);
    const parsed = parseLine(line);
    if (!parsed.ok) {
      this.state.lastExit = parsed.exitCode;
      return { output: parsed.message, exitCode: parsed.exitCode, clear: false, executed: [] };
    }
    if (parsed.sequence.length === 0) {
      this.state.lastExit = 0;
      return { output: "", exitCode: 0, clear: false, executed: [] };
    }

    const outputCapture = { text: "" };
    const terminalOut = makeCaptureSink(outputCapture);
    const terminalErr = makeCaptureSink(outputCapture);
    const executed: CoreExecutedCommand[] = [];
    let status = 0;
    let clear = false;
    let connector: ";" | "&&" | "||" | null = null;

    for (const item of parsed.sequence) {
      const shouldRun = connector === null || connector === ";" || (connector === "&&" && status === 0) || (connector === "||" && status !== 0);
      if (shouldRun) {
        const result = this.executePipeline(item.pipeline.commands, this.state, terminalOut, terminalErr, true);
        status = result.exitCode;
        this.state.lastExit = status;
        executed.push(...result.executed);
        if (result.clear) outputCapture.text = "";
        clear = clear || result.clear;
      }
      connector = item.connector;
    }

    this.state.lastExit = status;
    return { output: outputCapture.text, exitCode: status, clear, executed };
  }

  interrupt(): void {
    this.state.lastExit = 130;
  }

  snapshotState(): ShellCoreState {
    return cloneState(this.state);
  }
}
