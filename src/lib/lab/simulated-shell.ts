import type { ExecutedCommand, ShellState } from "@/types/curriculum";
import type { ShellAdapter, ShellExecutionResult } from "@/lib/lab/types";

type MutableShellState = {
  cwd: string;
  variables: Record<string, string>;
  exportedNames: Set<string>;
  history: string[];
  lastExit: number;
};

type SimulatedShellOptions = {
  cwd: string;
  environment: Readonly<Record<string, string>>;
};

type LinePart =
  | { kind: "command"; text: string }
  | { kind: "operator"; operator: ";" | "&&" | "||" };

type ParseFailure = {
  message: string;
  exitCode: number;
};

const unsupportedFailure: ParseFailure = {
  message: "bash: syntax not supported in this simulator\n",
  exitCode: 2,
};

const builtinNames = new Set(["cd", "echo", "export", "history", "type", "help", "pwd", "set", "unset", "alias"]);
const unsupportedRealNames = new Set([
  "pwd",
  "cd",
  "set",
  "unset",
  "alias",
  "ls",
  "cat",
  "grep",
  "bash",
  "which",
  "whatis",
  "apropos",
  "date",
  "mkdir",
  "sudo",
  "printenv",
]);
const externalNames = new Set([
  "uname",
  "env",
  "man",
  "clear",
  "ls",
  "cat",
  "grep",
  "bash",
  "which",
  "whatis",
  "apropos",
  "date",
  "mkdir",
  "sudo",
  "printenv",
]);
const keywordNames = new Set(["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "select", "in", "time", "coproc"]);
const supportedNames = new Set(["uname", "type", "echo", "env", "export", "history", "man", "help", "clear"]);

function copyState(state: MutableShellState): ShellState {
  return {
    cwd: state.cwd,
    variables: { ...state.variables },
    exportedNames: Array.from(state.exportedNames),
    history: [...state.history],
  };
}

function isVariableStart(char: string) {
  return /[A-Za-z_]/.test(char);
}

function isVariableChar(char: string) {
  return /[A-Za-z0-9_]/.test(char);
}

function splitLine(line: string): LinePart[] | ParseFailure {
  const parts: LinePart[] = [];
  let current = "";
  let quote: "single" | "double" | null = null;
  let wordStart = true;

  const pushCommand = () => {
    if (current.trim().length > 0) {
      parts.push({ kind: "command", text: current });
    }
    current = "";
    wordStart = true;
  };

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (quote === "single") {
      current += char;
      if (char === "'") {
        quote = null;
      }
      continue;
    }

    if (quote === "double") {
      if (char === "\\" && next !== undefined && ["$", '"', "\\"].includes(next)) {
        current += char + next;
        index += 1;
        continue;
      }
      if (char === "`" || (char === "$" && next === "(") || char === "!") {
        return unsupportedFailure;
      }
      current += char;
      if (char === '"') {
        quote = null;
      }
      continue;
    }

    if (/\s/.test(char)) {
      current += char;
      wordStart = true;
      continue;
    }
    if (char === "#" && wordStart) {
      break;
    }
    if (char === "'") {
      quote = "single";
      current += char;
      wordStart = false;
      continue;
    }
    if (char === '"') {
      quote = "double";
      current += char;
      wordStart = false;
      continue;
    }
    if (char === "\\") {
      if (next === undefined) {
        return { message: "bash: unexpected end of line\n", exitCode: 2 };
      }
      current += char + next;
      index += 1;
      wordStart = false;
      continue;
    }
    if (
      char === "`" ||
      (char === "$" && next === "(") ||
      char === "!" ||
      char === ">" ||
      char === "<" ||
      char === "(" ||
      char === ")"
    ) {
      return unsupportedFailure;
    }
    if (char === "|") {
      if (next !== "|") {
        return unsupportedFailure;
      }
      pushCommand();
      parts.push({ kind: "operator", operator: "||" });
      index += 1;
      continue;
    }
    if (char === "&") {
      if (next !== "&") {
        return unsupportedFailure;
      }
      pushCommand();
      parts.push({ kind: "operator", operator: "&&" });
      index += 1;
      continue;
    }
    if (char === ";") {
      pushCommand();
      parts.push({ kind: "operator", operator: ";" });
      continue;
    }

    current += char;
    wordStart = false;
  }

  if (quote !== null) {
    return { message: "bash: unexpected EOF while looking for matching quote\n", exitCode: 2 };
  }

  pushCommand();
  return parts;
}

type WordPiece = {
  text: string;
  splittable: boolean;
};

type ParsedWord = {
  pieces: WordPiece[];
  startsAssignment: boolean;
};

type ExpansionResult = { value: string; nextIndex: number } | ParseFailure;

function readExpansion(
  source: string,
  start: number,
  variables: Record<string, string>,
  lastExit: number,
): ExpansionResult {
  const next = source[start + 1];

  if (next === "?") {
    return { value: `${lastExit}`, nextIndex: start + 2 };
  }

  if (next === "{") {
    const end = source.indexOf("}", start + 2);
    if (end === -1) {
      return unsupportedFailure;
    }
    const name = source.slice(start + 2, end);
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      return unsupportedFailure;
    }
    return { value: variables[name] ?? "", nextIndex: end + 1 };
  }

  if (next !== undefined && (/\d/.test(next) || "$@*#!-".includes(next))) {
    return unsupportedFailure;
  }

  if (next !== undefined && isVariableStart(next)) {
    let end = start + 1;
    while (end < source.length && isVariableChar(source[end])) {
      end += 1;
    }
    const name = source.slice(start + 1, end);
    return { value: variables[name] ?? "", nextIndex: end };
  }

  return { value: "$", nextIndex: start + 1 };
}

function parseWords(
  source: string,
  variables: Record<string, string>,
  lastExit: number,
): ParsedWord[] | ParseFailure {
  const words: ParsedWord[] = [];
  let pieces: WordPiece[] = [];
  let fixed = "";
  let hasWord = false;
  let quote: "single" | "double" | null = null;
  let quoteHasContent = false;
  let wordPrefix = "";
  let prefixOpen = true;
  let startsAssignment = false;

  const flushFixed = () => {
    if (fixed.length > 0) {
      pieces.push({ text: fixed, splittable: false });
      fixed = "";
    }
  };

  const pushWord = () => {
    flushFixed();
    if (hasWord) {
      words.push({ pieces, startsAssignment });
    }
    pieces = [];
    fixed = "";
    hasWord = false;
    wordPrefix = "";
    prefixOpen = true;
    startsAssignment = false;
  };

  const closeWordPrefix = () => {
    prefixOpen = false;
  };

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (quote === "single") {
      if (char === "'") {
        if (!quoteHasContent) {
          flushFixed();
          pieces.push({ text: "", splittable: false });
        }
        quote = null;
      } else {
        fixed += char;
        quoteHasContent = true;
      }
      hasWord = true;
      continue;
    }

    if (quote === "double") {
      if (char === '"') {
        if (!quoteHasContent) {
          flushFixed();
          pieces.push({ text: "", splittable: false });
        }
        quote = null;
        hasWord = true;
        continue;
      }
      if (char === "\\" && next !== undefined && ["$", '"', "\\"].includes(next)) {
        fixed += next;
        index += 1;
      } else if (char === "$") {
        const expansion = readExpansion(source, index, variables, lastExit);
        if ("message" in expansion) {
          return expansion;
        }
        flushFixed();
        pieces.push({ text: expansion.value, splittable: false });
        index = expansion.nextIndex - 1;
      } else {
        fixed += char;
      }
      quoteHasContent = true;
      hasWord = true;
      continue;
    }

    if (/\s/.test(char)) {
      pushWord();
      continue;
    }
    if (char === "'") {
      flushFixed();
      quote = "single";
      quoteHasContent = false;
      closeWordPrefix();
      hasWord = true;
      continue;
    }
    if (char === '"') {
      flushFixed();
      quote = "double";
      quoteHasContent = false;
      closeWordPrefix();
      hasWord = true;
      continue;
    }
    if (char === "\\") {
      if (next === undefined) {
        return { message: "bash: unexpected end of line\n", exitCode: 2 };
      }
      fixed += next;
      index += 1;
      closeWordPrefix();
      hasWord = true;
      continue;
    }
    if (char === "$") {
      const expansion = readExpansion(source, index, variables, lastExit);
      if ("message" in expansion) {
        return expansion;
      }
      flushFixed();
      pieces.push({ text: expansion.value, splittable: true });
      index = expansion.nextIndex - 1;
      closeWordPrefix();
      hasWord = true;
      continue;
    }

    const atWordStart = fixed.length === 0 && pieces.length === 0;
    const afterAssignmentEquals = /^[A-Za-z_][A-Za-z0-9_]*=$/.test(fixed);
    const expandableTilde =
      char === "~" &&
      (next === undefined || next === "/") &&
      (atWordStart || afterAssignmentEquals);

    fixed += expandableTilde ? variables.HOME ?? "" : char;

    if (prefixOpen) {
      if (char === "=") {
        startsAssignment = /^[A-Za-z_][A-Za-z0-9_]*$/.test(wordPrefix);
        closeWordPrefix();
      } else {
        wordPrefix += char;
      }
    }
    hasWord = true;
  }

  if (quote !== null) {
    return { message: "bash: unexpected EOF while looking for matching quote\n", exitCode: 2 };
  }

  pushWord();
  return words;
}

function concatenateWord(word: ParsedWord): string {
  return word.pieces.map((piece) => piece.text).join("");
}

function materializeWord(word: ParsedWord): string[] {
  const joined = concatenateWord(word);
  if (word.startsAssignment) {
    return [joined];
  }

  const output: string[] = [];
  let current = "";
  let hasCurrent = false;

  for (const piece of word.pieces) {
    if (!piece.splittable) {
      current += piece.text;
      hasCurrent = true;
      continue;
    }

    for (const token of piece.text.split(/(\s+)/)) {
      if (token.length === 0) {
        continue;
      }
      if (/\s/.test(token)) {
        if (hasCurrent) {
          output.push(current);
          current = "";
          hasCurrent = false;
        }
      } else {
        current += token;
        hasCurrent = true;
      }
    }
  }

  if (hasCurrent) {
    output.push(current);
  } else if (output.length === 0 && word.pieces.every((piece) => piece.splittable)) {
    return [];
  }

  return output;
}

function parseAssignment(word: string): [string, string] | null {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(word);
  return match ? [match[1], match[2]] : null;
}

function formatEnvValue(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
}

const unameValues = {
  s: "Linux",
  n: "kerno",
  r: "6.1.0-18-amd64",
  v: "#1 SMP PREEMPT_DYNAMIC Debian 6.1.76-1 (2024-02-01)",
  m: "x86_64",
  o: "GNU/Linux",
} as const;

function runUname(args: string[]): { stdout: string; exitCode: number } {
  const flags = new Set<string>();

  for (const arg of args) {
    if (!arg.startsWith("-") || arg === "-") {
      return { stdout: `uname: extra operand ‘${arg}’\n`, exitCode: 1 };
    }
    for (const flag of arg.slice(1)) {
      if (flag === "a") {
        for (const value of Object.keys(unameValues)) {
          flags.add(value);
        }
      } else if (flag in unameValues) {
        flags.add(flag);
      } else {
        return { stdout: `uname: invalid option -- '${flag}'\n`, exitCode: 1 };
      }
    }
  }

  if (flags.size === 0) {
    flags.add("s");
  }

  const output = (Object.keys(unameValues) as Array<keyof typeof unameValues>)
    .filter((flag) => flags.has(flag))
    .map((flag) => unameValues[flag])
    .join(" ");

  return { stdout: `${output}\n`, exitCode: 0 };
}

function typeOfName(name: string): "builtin" | "file" | "keyword" | null {
  if (builtinNames.has(name)) {
    return "builtin";
  }
  if (keywordNames.has(name)) {
    return "keyword";
  }
  if (externalNames.has(name)) {
    return "file";
  }
  return null;
}

function runType(args: string[]): { stdout: string; exitCode: number } {
  let terse = false;
  const names: string[] = [];

  for (const arg of args) {
    if (arg.startsWith("-") && names.length === 0) {
      for (const flag of arg.slice(1)) {
        if (flag === "t") {
          terse = true;
        } else if (flag !== "a") {
          return { stdout: `bash: type: -${flag}: invalid option\n`, exitCode: 1 };
        }
      }
    } else {
      names.push(arg);
    }
  }

  if (names.length === 0) {
    return { stdout: "bash: type: usage: type [-afptP] name [name ...]\n", exitCode: 1 };
  }

  const lines: string[] = [];
  let exitCode = 0;

  for (const name of names) {
    const type = typeOfName(name);
    if (!type) {
      lines.push(`bash: type: ${name}: not found`);
      exitCode = 1;
    } else if (terse) {
      lines.push(type);
    } else if (type === "builtin") {
      lines.push(`${name} is a shell builtin`);
    } else if (type === "keyword") {
      lines.push(`${name} is a shell keyword`);
    } else {
      lines.push(`${name} is /usr/bin/${name}`);
    }
  }

  return { stdout: `${lines.join("\n")}\n`, exitCode };
}

function interpretEchoEscapes(value: string) {
  let output = "";

  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    const next = value[index + 1];

    if (char !== "\\" || next === undefined) {
      output += char;
      continue;
    }

    if (next === "n") {
      output += "\n";
    } else if (next === "t") {
      output += "\t";
    } else if (next === "r") {
      output += "\r";
    } else if (next === "\\") {
      output += "\\";
    } else {
      output += char + next;
    }
    index += 1;
  }

  return output;
}

function runEcho(args: string[]): { stdout: string; exitCode: number } {
  let newline = true;
  let escapes = false;
  let index = 0;

  while (index < args.length && /^-[neE]+$/.test(args[index])) {
    for (const flag of args[index].slice(1)) {
      if (flag === "n") {
        newline = false;
      } else if (flag === "e") {
        escapes = true;
      } else if (flag === "E") {
        escapes = false;
      }
    }
    index += 1;
  }

  let output = args.slice(index).join(" ");
  if (escapes) {
    output = interpretEchoEscapes(output);
  }

  return { stdout: output + (newline ? "\n" : ""), exitCode: 0 };
}

function runHistory(args: string[], history: string[]): { stdout: string; exitCode: number; clearHistory?: boolean } {
  if (args[0] === "-c") {
    return { stdout: "", exitCode: 0, clearHistory: true };
  }

  if (args.length > 1 || (args.length === 1 && !/^\d+$/.test(args[0]))) {
    return { stdout: "bash: history: usage: history [-c] [n]\n", exitCode: 1 };
  }

  const limit = args.length === 1 ? Number(args[0]) : history.length;
  const entries = limit === 0 ? [] : history.slice(-limit);
  const start = history.length - entries.length + 1;
  const output = entries.map((line, index) => `${`${start + index}`.padStart(5, " ")}  ${line}`).join("\n");

  return { stdout: output ? `${output}\n` : "", exitCode: 0 };
}

const manualPages: Record<string, string> = {
  uname: "UNAME(1)\n\nNAME\n  uname - print system information\n\nSYNOPSIS\n  uname [options]\n\nOPTIONS\n  -s kernel name, -r kernel release, -m machine hardware, -a all information.\n",
  type: "TYPE(1)\n\nNAME\n  type - display how a command name is interpreted\n\nSYNOPSIS\n  type [-at] name...\n",
  echo: "ECHO(1)\n\nNAME\n  echo - display a line of text\n\nSYNOPSIS\n  echo [-neE] [string...]\n",
  env: "ENV(1)\n\nNAME\n  env - print the environment\n\nSYNOPSIS\n  env\n",
  export: "EXPORT(1)\n\nNAME\n  export - mark shell variables for export to child processes\n\nSYNOPSIS\n  export [-np] [NAME[=value]...]\n",
  history: "HISTORY(1)\n\nNAME\n  history - display or clear the command history list\n\nSYNOPSIS\n  history [-c] [n]\n",
  man: "MAN(1)\n\nNAME\n  man - display manual pages\n\nSYNOPSIS\n  man [section] name\n  man -k keyword\n",
  help: "HELP(1)\n\nNAME\n  help - display information about supported simulator commands\n",
  clear: "CLEAR(1)\n\nNAME\n  clear - clear the terminal screen\n",
  "5 passwd": "PASSWD(5)\n\nNAME\n  passwd - the password file\n\nDESCRIPTION\n  /etc/passwd contains one line per user account with colon-separated login, password placeholder, UID, GID, description, home, and shell fields.\n",
};

function runMan(args: string[]): { stdout: string; exitCode: number } {
  if (args[0] === "-k") {
    const word = args[1];
    if (!word) {
      return { stdout: "man: option requires an argument -- k\n", exitCode: 1 };
    }
    const matches = Object.keys(manualPages)
      .filter((key) => key.includes(word))
      .map((key) => `${key.replace(/^5 /, "")} - manual page`);
    return {
      stdout: matches.length > 0 ? `${matches.join("\n")}\n` : `${word}: nothing appropriate.\n`,
      exitCode: matches.length > 0 ? 0 : 1,
    };
  }

  const key = args.length === 2 && /^\d+$/.test(args[0]) ? `${args[0]} ${args[1]}` : args[0];
  if (!key || args.length > 2) {
    return { stdout: "What manual page do you want?\n", exitCode: 1 };
  }

  const page = manualPages[key];
  return page
    ? { stdout: page, exitCode: 0 }
    : { stdout: `No manual entry for ${key}\n`, exitCode: 1 };
}

function runHelp(args: string[]): { stdout: string; exitCode: number } {
  const supported = Array.from(supportedNames).sort();

  if (args.length === 0) {
    return {
      stdout: `Kerno simulator commands:\n${supported.join("  ")}\nUnsupported shell syntax is reported explicitly.\n`,
      exitCode: 0,
    };
  }

  const name = args[0];
  if (!supportedNames.has(name)) {
    return { stdout: `bash: help: no help topics match '${name}'\n`, exitCode: 1 };
  }

  return { stdout: `${name}: supported simulator command\n`, exitCode: 0 };
}

function executeCommand(
  argv: string[],
  state: MutableShellState,
  temporaryVariables: Record<string, string>,
): { stdout: string; exitCode: number; clearHistory?: boolean } {
  const [name, ...args] = argv;

  if (name === "uname") {
    return runUname(args);
  }
  if (name === "type") {
    return runType(args);
  }
  if (name === "echo") {
    return runEcho(args);
  }
  if (name === "env") {
    if (args.length > 0) {
      return { stdout: "env: arguments are not supported in this simulator\n", exitCode: 1 };
    }
    const values = { ...state.variables, ...temporaryVariables };
    const names = new Set([...state.exportedNames, ...Object.keys(temporaryVariables)]);
    const output = Array.from(names)
      .filter((variable) => values[variable] !== undefined)
      .map((variable) => `${variable}=${values[variable]}`)
      .join("\n");
    return { stdout: output ? `${output}\n` : "", exitCode: 0 };
  }
  if (name === "export") {
    if (args.length === 0 || args[0] === "-p") {
      const output = Array.from(state.exportedNames)
        .filter((variable) => state.variables[variable] !== undefined)
        .map((variable) => `declare -x ${variable}="${formatEnvValue(state.variables[variable])}"`)
        .join("\n");
      return { stdout: output ? `${output}\n` : "", exitCode: 0 };
    }
    if (args[0] === "-n") {
      const names = args.slice(1);
      if (names.length === 0) {
        return { stdout: "bash: export: -n: option requires an argument\n", exitCode: 1 };
      }
      for (const variable of names) {
        state.exportedNames.delete(variable);
      }
      return { stdout: "", exitCode: 0 };
    }

    for (const arg of args) {
      const assignment = parseAssignment(arg);
      if (assignment) {
        const [variable, value] = assignment;
        state.variables[variable] = value;
        state.exportedNames.add(variable);
      } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(arg)) {
        state.exportedNames.add(arg);
      } else {
        return { stdout: `bash: export: '${arg}': not a valid identifier\n`, exitCode: 1 };
      }
    }
    return { stdout: "", exitCode: 0 };
  }
  if (name === "history") {
    return runHistory(args, state.history);
  }
  if (name === "man") {
    return runMan(args);
  }
  if (name === "help") {
    return runHelp(args);
  }
  if (name === "clear") {
    return { stdout: "", exitCode: 0 };
  }
  if (unsupportedRealNames.has(name)) {
    return { stdout: `kerno: ${name}: not supported in this simulator\n`, exitCode: 127 };
  }

  return { stdout: `bash: ${name}: command not found\n`, exitCode: 127 };
}

export function createSimulatedShell(options: SimulatedShellOptions): ShellAdapter {
  const state: MutableShellState = {
    cwd: options.cwd,
    variables: { ...options.environment },
    exportedNames: new Set(Object.keys(options.environment)),
    history: [],
    lastExit: 0,
  };

  return {
    execute(line: string): ShellExecutionResult {
      if (line.trim().length > 0) {
        state.history.push(line);
      }

      const parts = splitLine(line);
      const finish = (output: string, exitCode: number, executed: ExecutedCommand[], clear = false): ShellExecutionResult => {
        state.lastExit = exitCode;
        return {
          output,
          exitCode,
          clear,
          attempt: {
            line,
            executed,
            state: copyState(state),
          },
        };
      };

      if (!Array.isArray(parts)) {
        return finish(parts.message, parts.exitCode, []);
      }

      if (parts.length === 0) {
        return finish("", 0, []);
      }

      if (parts[0].kind !== "command" || parts[parts.length - 1].kind !== "command") {
        return finish("bash: syntax error near unexpected operator\n", 2, []);
      }

      const commands: string[] = [];
      const operators: Array<";" | "&&" | "||"> = [];
      for (const part of parts) {
        if (part.kind === "command") {
          if (commands.length !== operators.length) {
            return finish("bash: syntax error near unexpected operator\n", 2, []);
          }
          commands.push(part.text);
        } else {
          if (commands.length !== operators.length + 1) {
            return finish("bash: syntax error near unexpected operator\n", 2, []);
          }
          operators.push(part.operator);
        }
      }

      const executed: ExecutedCommand[] = [];
      const outputs: string[] = [];
      let status = 0;
      let clear = false;

      for (let index = 0; index < commands.length; index += 1) {
        const operator = index === 0 ? null : operators[index - 1];
        const shouldRun =
          index === 0 ||
          operator === ";" ||
          (operator === "&&" && status === 0) ||
          (operator === "||" && status !== 0);

        if (!shouldRun) {
          continue;
        }

        const parsedWords = parseWords(commands[index], state.variables, state.lastExit);
        if (!Array.isArray(parsedWords)) {
          status = parsedWords.exitCode;
          state.lastExit = status;
          outputs.push(parsedWords.message);
          continue;
        }

        const expandedWords = parsedWords.flatMap((word) => materializeWord(word));
        const temporaryVariables: Record<string, string> = {};
        let commandIndex = 0;
        while (commandIndex < expandedWords.length) {
          const assignment = parseAssignment(expandedWords[commandIndex]);
          if (!assignment) {
            break;
          }
          temporaryVariables[assignment[0]] = assignment[1];
          commandIndex += 1;
        }

        if (commandIndex === expandedWords.length) {
          for (const [name, value] of Object.entries(temporaryVariables)) {
            state.variables[name] = value;
          }
          status = 0;
          state.lastExit = status;
          continue;
        }

        const argv = expandedWords.slice(commandIndex);
        const result = executeCommand(argv, state, temporaryVariables);
        status = result.exitCode;
        state.lastExit = status;
        executed.push({ argv, exitCode: result.exitCode, stdout: result.stdout });
        outputs.push(result.stdout);

        if (result.clearHistory) {
          state.history = [];
        }
        if (argv[0] === "clear") {
          clear = true;
        }
      }

      return finish(outputs.join(""), status, executed, clear);
    },

    getState(): ShellState {
      return copyState(state);
    },
  };
}
