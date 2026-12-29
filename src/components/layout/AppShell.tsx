"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useState } from "react";
import { FloatingBubbleHeader } from "@/components/layout/FloatingBubbleHeader";
import { MobileGlassDock } from "@/components/layout/MobileGlassDock";
import { navigationTabs, type AppTabId } from "@/components/layout/navigation";
import { TabPanelContent } from "@/components/layout/TabPanelContent";
import { TelegramFolderTabs } from "@/components/layout/TelegramFolderTabs";
import type { ObjectiveCounts } from "@/lib/syllabus";

type AppShellProps = {
  counts: ObjectiveCounts;
};

export function AppShell({ counts }: AppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTabId>("path");
  const activeNavigationTab =
    navigationTabs.find((tab) => tab.id === activeTab) ?? navigationTabs[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas text-primary-ink">
        <FloatingBubbleHeader title={activeNavigationTab.label} />

        <main className="mx-auto w-full max-w-5xl px-4 pb-40 pt-9 sm:px-6 md:pb-16">
          <TelegramFolderTabs activeTab={activeTab} counts={counts} onTabChange={setActiveTab} />

          <div className="mt-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <TabPanelContent activeTab={activeTab} />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <MobileGlassDock activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </MotionConfig>
  );
}
