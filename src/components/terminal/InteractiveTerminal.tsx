"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useImperativeHandle, useRef, useState, type FormEvent, type KeyboardEvent, type Ref } from "react";
import { createSimulatedShell } from "@/lib/lab/simulated-shell";
import type { ShellAdapter } from "@/lib/lab/types";
import type { CommandAttempt, InitialFile } from "@/types/curriculum";

export type InteractiveTerminalHandle = {
  insert: (command: string) => void;
};

type InteractiveTerminalProps = {
  initialDirectory: string;
  environment: Readonly<Record<string, string>>;
  initialFiles?: Readonly<Record<string, InitialFile>>;
  onCommand: (attempt: CommandAttempt) => void;
  ref?: Ref<InteractiveTerminalHandle>;
};

type TranscriptEntry = {
  id: number;
  input: string | null;
  output: string;
  prompt: string;
};

function formatPrompt(cwd: string, home: string): string {
  const display = cwd === home ? "~" : cwd.startsWith(`${home}/`) ? `~/${cwd.slice(home.length + 1)}` : cwd;
  return `student@kerno:${display}$`;
}

export function InteractiveTerminal({ initialDirectory, environment, initialFiles, onCommand, ref }: InteractiveTerminalProps) {
  const [shell, setShell] = useState<ShellAdapter>(() => createSimulatedShell({ cwd: initialDirectory, environment, initialFiles }));
  const nextIdRef = useRef(1);
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState("");
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  const initialPrompt = formatPrompt(initialDirectory, environment.HOME ?? "/home/student");
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([
    { id: 0, input: null, output: "Kerno shell simulator. Type `help` for supported commands.\n", prompt: initialPrompt },
  ]);

  useEffect(() => {
    const output = outputRef.current;
    if (output) {
      output.scrollTop = output.scrollHeight;
    }
  }, [transcript]);

  useImperativeHandle(ref, () => ({
    insert(command: string) {
      setInput(command);
      setHistoryIndex(null);
      inputRef.current?.focus();
    },
  }), []);

  const shellState = shell.getState();
  const prompt = formatPrompt(shellState.cwd, shellState.variables.HOME ?? environment.HOME ?? "/home/student");

  const appendEntry = (entry: Omit<TranscriptEntry, "id">) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    setTranscript((current) => [...current, { ...entry, id }]);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const line = input;

    if (line.trim().length === 0) {
      return;
    }

    const result = shell.execute(line);
    const entry = { id: nextIdRef.current, input: line, output: result.output, prompt };
    nextIdRef.current += 1;
    setTranscript((current) => {
      if (result.clear) {
        return result.output.length > 0 ? [{ id: entry.id, input: null, output: result.output, prompt }] : [];
      }
      return [...current, entry];
    });
    setInput("");
    setHistoryIndex(null);
    onCommand(result.attempt);
  };

  const reset = () => {
    setShell(createSimulatedShell({ cwd: initialDirectory, environment, initialFiles }));
    nextIdRef.current = 1;
    setTranscript([{ id: 0, input: null, output: "Kerno shell simulator. Type `help` for supported commands.\n", prompt: initialPrompt }]);
    setInput("");
    setHistoryIndex(null);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Tab" && !event.shiftKey) {
      if (input.length === 0) {
        return;
      }
      event.preventDefault();
      const cursor = event.currentTarget.selectionStart ?? input.length;
      const result = shell.complete(input, cursor);
      setInput(result.line);
      window.requestAnimationFrame(() => inputRef.current?.setSelectionRange(result.cursor, result.cursor));
      if (result.candidates.length > 0) {
        appendEntry({ input: null, output: `${result.candidates.join("  ")}\n`, prompt });
      }
      return;
    }

    if (event.key.toLowerCase() === "l" && event.ctrlKey) {
      event.preventDefault();
      setTranscript([]);
      return;
    }

    if (event.key.toLowerCase() === "c" && event.ctrlKey) {
      const target = event.currentTarget;
      const hasInputSelection = (target.selectionEnd ?? 0) > (target.selectionStart ?? 0);
      const hasWindowSelection = (window.getSelection()?.toString().length ?? 0) > 0;
      if (hasInputSelection || hasWindowSelection) {
        return;
      }
      event.preventDefault();
      appendEntry({ input: `${input}^C`, output: "", prompt });
      setInput("");
      setHistoryIndex(null);
      shell.interrupt();
      return;
    }

    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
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
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-danger-red/80" />
          <span className="size-2.5 rounded-full bg-streak-amber/80" />
          <span className="size-2.5 rounded-full bg-xp-green/80" />
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold text-terminal-text/65 transition-colors hover:text-terminal-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <RotateCcw aria-hidden="true" className="size-3.5" />
          بازنشانی
        </button>
      </div>

      <div ref={outputRef} className="h-[330px] overflow-y-auto p-4 font-mono text-sm leading-6 sm:h-[430px]" aria-live="polite">
        {transcript.map((entry) => (
          <div key={entry.id} className="mb-3">
            {entry.input !== null ? (
              <div className="whitespace-pre-wrap break-words">
                <span className="text-xp-green">{entry.prompt}</span> <span>{entry.input}</span>
              </div>
            ) : null}
            {entry.output ? <pre className="whitespace-pre-wrap break-words text-terminal-text/90">{entry.output}</pre> : null}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-wrap items-center gap-2 border-t border-white/10 px-4 py-3 font-mono">
        <span className="break-all text-xs text-xp-green sm:text-sm" title={prompt}>{prompt}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="ورودی ترمینال شبیه‌ساز"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-[10rem] flex-1 bg-transparent text-base text-terminal-text caret-xp-green outline-none placeholder:text-terminal-text/40"
          placeholder="help"
        />
      </form>
    </div>
  );
}
