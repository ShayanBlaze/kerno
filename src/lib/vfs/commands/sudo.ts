import { ROOT } from "@/lib/vfs/filesystem";
import type { CommandImplementation } from "@/lib/vfs/types";
import { commandRegistry } from "@/lib/vfs/commands";

export const sudoCommand: CommandImplementation = (args, context) => {
  if (args.length === 0) {
    context.err("usage: sudo command [argument ...]\n");
    return { exitCode: 1 };
  }
  return { exitCode: context.execute(args, context, ROOT) };
};

export const helpCommand: CommandImplementation = (args, context) => {
  const names = Array.from(commandRegistry.keys()).sort();
  if (args.length === 0) {
    context.out(`Kerno simulator commands:\n${names.join("  ")}\nUnsupported shell syntax is reported explicitly.\n`);
    return { exitCode: 0 };
  }
  const spec = commandRegistry.get(args[0]);
  if (!spec) {
    context.err(`bash: help: no help topics match '${args[0]}'\n`);
    return { exitCode: 1 };
  }
  const options = spec.options.length > 0 ? `\nOptions:\n${spec.options.map((option) => `  ${option}`).join("\n")}` : "";
  context.out(`${spec.name} - ${spec.summary}\nSynopsis: ${spec.synopsis}${options}\n`);
  return { exitCode: 0 };
};

export const clearCommand: CommandImplementation = () => ({ exitCode: 0 });
