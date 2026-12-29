import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export function CodePill({ className, ...props }: ComponentProps<"code">) {
  return (
    <code
      dir="ltr"
      className={cn(
        "ltr-code mx-1 inline-block rounded-lg border border-subtle-border bg-elevated px-2 py-0.5 font-mono text-[0.88em] font-medium text-primary-ink",
        className,
      )}
      {...props}
    />
  );
}
