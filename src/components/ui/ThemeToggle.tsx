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
      className="liquid-glass flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-primary-ink"
    >
      <Moon aria-hidden="true" className="size-4 dark:hidden" />
      <Sun aria-hidden="true" className="hidden size-4 dark:block" />
      <span className="dark:hidden">حالت شب</span>
      <span className="hidden dark:inline">حالت روز</span>
    </motion.button>
  );
}
