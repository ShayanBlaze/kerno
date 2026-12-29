"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useState } from "react";
import { ExamSegmentedControl } from "@/components/layout/ExamSegmentedControl";
import { FloatingBubbleHeader } from "@/components/layout/FloatingBubbleHeader";
import { MobileGlassDock } from "@/components/layout/MobileGlassDock";
import { isLearningPathTab, navigationTabs, type AppTabId } from "@/components/layout/navigation";
import { TabPanelContent } from "@/components/layout/TabPanelContent";
import { TelegramFolderTabs } from "@/components/layout/TelegramFolderTabs";
import type { ObjectiveCounts, Syllabus } from "@/types/curriculum";

type AppShellProps = {
  counts: ObjectiveCounts;
  syllabus: Syllabus;
};

export function AppShell({ counts, syllabus }: AppShellProps) {
  const [activeTab, setActiveTab] = useState<AppTabId>("path");
  const activeNavigationTab =
    navigationTabs.find((tab) => tab.id === activeTab) ?? navigationTabs[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-canvas text-primary-ink">
        <FloatingBubbleHeader title={activeNavigationTab.label} />

        <main className="mx-auto w-full max-w-5xl px-4 pb-40 pt-9 sm:px-6 md:pb-16">
          <div className="hidden md:block">
            <TelegramFolderTabs activeTab={activeTab} counts={counts} onTabChange={setActiveTab} />
          </div>

          {isLearningPathTab(activeTab) ? (
            <ExamSegmentedControl activeTab={activeTab} counts={counts} onTabChange={setActiveTab} />
          ) : null}

          <div className="mt-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                <TabPanelContent activeTab={activeTab} syllabus={syllabus} />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        <MobileGlassDock activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
    </MotionConfig>
  );
}
