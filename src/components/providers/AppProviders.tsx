"use client";

import { MotionConfig } from "framer-motion";
import { Suspense, type ReactNode } from "react";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import { PwaStatusBar } from "@/components/pwa/PwaStatusBar";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "@/lib/auth-store";
import { ProgressProvider } from "@/lib/progress-store";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <ProgressProvider>
            {children}
            <Suspense fallback={null}>
              <PwaRegistrar />
            </Suspense>
            <PwaStatusBar />
          </ProgressProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
