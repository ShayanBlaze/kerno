import type { CommandImplementation } from "@/lib/vfs/types";
import { parseOptions } from "@/lib/vfs/commands/options";

function validName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name);
}

function assignmentOf(word: string): [string, string] | null {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/.exec(word);
  return match ? [match[1], match[2]] : null;
}

function interpretEchoEscapes(value: string): string {
  let output = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "\\" || index + 1 >= value.length) { output += value[index]; continue; }
    const next = value[index + 1];
    output += next === "n" ? "\n" : next === "t" ? "\t" : next === "r" ? "\r" : next === "\\" ? "\\" : `\\${next}`;
    index += 1;
  }
  return output;
}

export const echoCommand: CommandImplementation = (args, context) => {
  let newline = true;
  let escapes = false;
  let index = 0;
  while (index < args.length && /^-[neE]+$/.test(args[index])) {
    for (const flag of args[index].slice(1)) {
      if (flag === "n") newline = false;
      else if (flag === "e") escapes = true;
      else escapes = false;
    }
    index += 1;
  }
  let output = args.slice(index).join(" ");
  if (escapes) output = interpretEchoEscapes(output);
  context.out(output + (newline ? "\n" : ""));
  return { exitCode: 0 };
};

export const exportCommand: CommandImplementation = (args, context) => {
  if (args.length === 0 || args[0] === "-p") {
    for (const name of Array.from(context.exportedNames).sort()) {
      if (context.variables[name] !== undefined) context.out(`declare -x ${name}="${context.variables[name].replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"\n`);
    }
    return { exitCode: 0 };
  }
  if (args[0] === "-n") {
    if (args.length === 1) { context.err("bash: export: -n: option requires an argument\n"); return { exitCode: 1 }; }
    for (const name of args.slice(1)) context.exportedNames.delete(name);
    return { exitCode: 0 };
  }
  for (const arg of args) {
    const assignment = assignmentOf(arg);
    if (assignment) {
      context.variables[assignment[0]] = assignment[1];
      context.exportedNames.add(assignment[0]);
    } else if (validName(arg)) {
      context.exportedNames.add(arg);
    } else {
      context.err(`bash: export: '${arg}': not a valid identifier\n`);
      return { exitCode: 1 };
    }
  }
  return { exitCode: 0 };
};

export const unsetCommand: CommandImplementation = (args, context) => {
  const parsed = parseOptions("unset", args, { flags: "vf", values: "" });
  if (parsed.error) { context.err(`bash: unset: ${parsed.error.replace("unset: ", "")}`); return { exitCode: 1 }; }
  for (const name of parsed.operands) {
    if (!validName(name)) { context.err(`bash: unset: '${name}': not a valid identifier\n`); return { exitCode: 1 }; }
    delete context.variables[name];
    context.exportedNames.delete(name);
  }
  return { exitCode: 0 };
};

export const setCommand: CommandImplementation = (args, context) => {
  if (args.length === 0) {
    for (const name of Object.keys(context.variables).sort()) context.out(`${name}=${context.variables[name]}\n`);
    return { exitCode: 0 };
  }
  if (args.length === 1 && args[0] === "-o") {
    context.out(`xtrace        \t${context.xtrace ? "on" : "off"}\n`);
    return { exitCode: 0 };
  }
  if (args.length === 1 && (args[0] === "-x" || args[0] === "+x")) {
    context.xtrace = args[0] === "-x";
    return { exitCode: 0 };
  }
  context.err(`bash: set: ${args[0]}: invalid option\n`);
  return { exitCode: 1 };
};

export const historyCommand: CommandImplementation = (args, context) => {
  if (args[0] === "-c") {
    context.history.length = 0;
    return { exitCode: 0 };
  }
  if (args.length > 1 || (args.length === 1 && !/^\d+$/.test(args[0]))) {
    context.err("bash: history: usage: history [-c] [n]\n");
    return { exitCode: 1 };
  }
  const limit = args.length === 1 ? Number(args[0]) : context.history.length;
  const entries = limit === 0 ? [] : context.history.slice(-limit);
  const start = context.history.length - entries.length + 1;
  entries.forEach((line, index) => context.out(`${`${start + index}`.padStart(5, " ")}  ${line}\n`));
  return { exitCode: 0 };
};

export const trueCommand: CommandImplementation = () => ({ exitCode: 0 });
export const falseCommand: CommandImplementation = () => ({ exitCode: 1 });
