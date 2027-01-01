import type { CommandAttempt, ExecutedCommand } from "@/types/curriculum";

export function succeeded(attempt: CommandAttempt, name: string): ExecutedCommand[] {
  return attempt.executed.filter((command) => command.argv[0] === name && command.exitCode === 0);
}

export function outputLines(text: string): string[] {
  return text.split("\n").filter((line) => line.trim().length > 0);
}
