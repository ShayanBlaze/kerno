import type { CommandAttempt, ShellState } from "@/types/curriculum";

export type ShellExecutionResult = {
  output: string;
  exitCode: number;
  clear: boolean;
  attempt: CommandAttempt;
};

export interface ShellAdapter {
  execute(line: string): ShellExecutionResult;
  getState(): ShellState;
  complete(line: string, cursor: number): { line: string; cursor: number; candidates: string[] };
  interrupt(): void;
}
