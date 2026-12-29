"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/cn";

type GlassButtonVariant = "primary" | "glass" | "ghost";

export type GlassButtonProps = HTMLMotionProps<"button"> & {
  variant?: GlassButtonVariant;
};

const pressSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

const variantClasses: Record<GlassButtonVariant, string> = {
  primary:
    "bg-accent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] hover:bg-accent-hover",
  glass: "liquid-glass text-primary-ink",
  ghost: "text-secondary-ink hover:bg-accent-soft hover:text-primary-ink",
};

export function GlassButton({
  variant = "glass",
  type = "button",
  className,
  whileTap = { scale: 0.97 },
  transition = pressSpring,
  ...props
}: GlassButtonProps) {
  return (
    <motion.button
      type={type}
      whileTap={whileTap}
      transition={transition}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
