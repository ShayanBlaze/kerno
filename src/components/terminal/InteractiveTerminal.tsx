"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";
import type { ShellAdapter } from "@/lib/lab/types";
import type { CommandAttempt } from "@/types/curriculum";

type InteractiveTerminalProps = {
  initialDirectory: string;
  environment: Readonly<Record<string, string>>;
  onCommand: (attempt: CommandAttempt) => void;
};

type TranscriptEntry = {
  id: number;
  input: string | null;
  output: string;
};

export function InteractiveTerminal({ initialDirectory, environment, onCommand }: InteractiveTerminalProps) {
  const shellRef = useRef<ShellAdapter | null>(null);
  const nextIdRef = useRef(1);
  const outputRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([
    { id: 0, input: null, output: "Kerno shell simulator. Type `help` for supported commands.\n" },
  ]);

  if (shellRef.current == null) {
    shellRef.current = createSimulatedShell({ cwd: initialDirectory, environment });
  }

  useEffect(() => {
    const output = outputRef.current;
    if (output) {
      output.scrollTop = output.scrollHeight;
    }
  }, [transcript]);

  const prompt = `student@kerno:${initialDirectory === "/home/student" ? "~" : initialDirectory}$`;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const shell = shellRef.current;
    const line = input;

    if (!shell || line.trim().length === 0) {
      return;
    }

    const result = shell.execute(line);
    const entry = { id: nextIdRef.current, input: line, output: result.output };
    nextIdRef.current += 1;
    setTranscript((current) => (result.clear ? [] : [...current, entry]));
    setInput("");
    setHistoryIndex(null);
    onCommand(result.attempt);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const shell = shellRef.current;
    if (!shell || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) {
      return;
    }

    const history = shell.getState().history;
    if (history.length === 0) {
      return;
    }

    event.preventDefault();

    if (event.key === "ArrowUp") {
      const nextIndex = historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInput(history[nextIndex]);
      return;
    }

    if (historyIndex === null) {
      return;
    }

    const nextIndex = historyIndex + 1;
    if (nextIndex >= history.length) {
      setHistoryIndex(null);
      setInput("");
    } else {
      setHistoryIndex(nextIndex);
      setInput(history[nextIndex]);
    }
  };

  return (
    <div dir="ltr" className="overflow-hidden rounded-2xl border border-white/10 bg-terminal-bg text-terminal-text">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5" aria-hidden="true">
        <span className="size-2.5 rounded-full bg-danger-red/80" />
        <span className="size-2.5 rounded-full bg-streak-amber/80" />
        <span className="size-2.5 rounded-full bg-xp-green/80" />
      </div>

      <div ref={outputRef} className="h-[330px] overflow-y-auto p-4 font-mono text-sm leading-6 sm:h-[430px]" aria-live="polite">
        {transcript.map((entry) => (
          <div key={entry.id} className="mb-3">
            {entry.input !== null ? (
              <div className="flex gap-2 whitespace-pre-wrap break-words">
                <span className="shrink-0 text-xp-green">{prompt}</span>
                <span>{entry.input}</span>
              </div>
            ) : null}
            {entry.output ? <pre className="whitespace-pre-wrap break-words text-terminal-text/90">{entry.output}</pre> : null}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-white/10 px-4 py-3 font-mono">
        <span className="shrink-0 text-xs text-xp-green sm:text-sm">{prompt}</span>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="ورودی ترمینال شبیه‌ساز"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base text-terminal-text caret-xp-green outline-none placeholder:text-terminal-text/40"
          placeholder="help"
        />
      </form>
    </div>
  );
}
