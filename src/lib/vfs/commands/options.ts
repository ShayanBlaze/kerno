export type OptionSpec = {
  flags: string;
  values: string;
  long?: readonly string[];
};

export type ParsedOptions = {
  flags: Set<string>;
  values: Map<string, string>;
  lists: Map<string, string[]>;
  operands: string[];
  error: string | null;
};

export function parseOptions(command: string, args: string[], spec: OptionSpec): ParsedOptions {
  const flags = new Set<string>();
  const values = new Map<string, string>();
  const lists = new Map<string, string[]>();
  const operands: string[] = [];
  const recordValue = (char: string, value: string) => {
    values.set(char, value);
    const entries = lists.get(char) ?? [];
    entries.push(value);
    lists.set(char, entries);
  };
  let end = false;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (end || arg === "-" || !arg.startsWith("-")) {
      operands.push(arg);
      continue;
    }
    if (arg === "--") {
      end = true;
      continue;
    }
    if (arg.startsWith("--")) {
      const name = arg.slice(2);
      if (spec.long?.includes(name)) {
        flags.add(name);
      } else {
        return { flags, values, lists, operands, error: `${command}: unrecognized option '--${name}'\n` };
      }
      continue;
    }

    for (let offset = 1; offset < arg.length; offset += 1) {
      const char = arg[offset];
      if (spec.values.includes(char)) {
        const attached = arg.slice(offset + 1);
        if (attached.length > 0) {
          recordValue(char, attached);
        } else if (index + 1 < args.length) {
          index += 1;
          recordValue(char, args[index]);
        } else {
          return { flags, values, lists, operands, error: `${command}: option requires an argument -- '${char}'\n` };
        }
        break;
      }
      if (!spec.flags.includes(char)) {
        return { flags, values, lists, operands, error: `${command}: invalid option -- '${char}'\n` };
      }
      flags.add(char);
    }
  }
  return { flags, values, lists, operands, error: null };
}

export function invalidOperand(command: string, operand: string): string {
  return `${command}: extra operand ‘${operand}’\n`;
}

export function errorText(error: unknown, command: string, target: string): string {
  if (error instanceof Error) {
    if (error.message.includes("Permission denied")) return `${command}: cannot access '${target}': Permission denied\n`;
    if (error.message.includes("No such file")) return `${command}: cannot access '${target}': No such file or directory\n`;
    return `${command}: ${target}: ${error.message}\n`;
  }
  return `${command}: ${target}: error\n`;
}
