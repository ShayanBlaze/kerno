"use client";

import { motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";

export function ThemeToggle() {
  const { toggleTheme } = useTheme();

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="liquid-glass flex size-10 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold text-primary-ink sm:size-auto sm:px-4 sm:py-2"
    >
      <Moon aria-hidden="true" className="size-4 dark:hidden" />
      <Sun aria-hidden="true" className="hidden size-4 dark:block" />
      <span className="sr-only sm:not-sr-only">
        <span className="dark:hidden">حالت شب</span>
        <span className="hidden dark:inline">حالت روز</span>
      </span>
    </motion.button>
  );
}
