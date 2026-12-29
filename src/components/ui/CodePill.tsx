import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type CodePillProps = ComponentProps<"code"> & {
  unspaced?: boolean;
};

export function CodePill({ className, unspaced = false, ...props }: CodePillProps) {
  return (
    <code
      dir="ltr"
      className={cn(
        "ltr-code inline-block max-w-full rounded-lg border border-subtle-border bg-elevated px-2 py-0.5 font-mono text-[0.88em] font-medium text-primary-ink [overflow-wrap:anywhere]",
        !unspaced && "mx-1",
        className,
      )}
      {...props}
    />
  );
}
