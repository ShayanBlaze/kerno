"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type TerminalBlockProps = {
  code: string;
  title?: string;
  className?: string;
};

type CopyState = "idle" | "copied" | "failed";

const copyLabels: Record<CopyState, string> = {
  idle: "کپی",
  copied: "کپی شد",
  failed: "کپی نشد",
};

export function TerminalBlock({ code, title, className }: TerminalBlockProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const copyCode = async () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }

    timeoutRef.current = setTimeout(() => {
      setCopyState("idle");
      timeoutRef.current = null;
    }, 2000);
  };

  return (
    <div
      dir="ltr"
      className={cn(
        "overflow-hidden rounded-2xl border border-white/10 bg-terminal-bg text-terminal-text",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-danger-red/80" />
          <span className="size-2.5 rounded-full bg-streak-amber/80" />
          <span className="size-2.5 rounded-full bg-xp-green/80" />
        </div>
        {title ? (
          <span dir="auto" className="min-w-0 flex-1 truncate text-xs text-terminal-text/70">
            {title}
          </span>
        ) : (
          <span className="flex-1" />
        )}
        <button
          type="button"
          onClick={copyCode}
          className="rounded-full px-2.5 py-1 text-xs font-semibold text-terminal-text/85 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <span aria-live="polite">{copyLabels[copyState]}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-7">
        <code>{code}</code>
      </pre>
    </div>
  );
}
