import {
  getPanelElementId,
  getTabElementId,
  isLearningPathTab,
  navigationTabs,
  type AppTabId,
} from "@/components/layout/navigation";
import { GlobalFlashcardsView } from "@/components/hubs/GlobalFlashcardsView";
import { GlobalInterviewView } from "@/components/hubs/GlobalInterviewView";
import { GlobalLabView } from "@/components/hubs/GlobalLabView";
import { LearningPathView } from "@/components/path/LearningPathView";
import type { Syllabus } from "@/types/curriculum";

const panelDescriptions: Record<"flashcards" | "interview" | "lab", string> = {
  flashcards: "همه‌ی فلش‌کارت‌های فصل‌های آماده در یک دک؛ بر اساس وضعیت آشنایی یا فصل فیلتر کنید.",
  interview: "پرسش‌های مصاحبه و سناریوهای عیب‌یابی همه‌ی فصل‌ها، با پاسخ گام‌به‌گام.",
  lab: "آزادانه تمرین کنید یا سراغ مأموریت‌های هر فصل بروید.",
};

const hubViews = {
  flashcards: <GlobalFlashcardsView />,
  interview: <GlobalInterviewView />,
  lab: <GlobalLabView />,
};

type TabPanelContentProps = {
  activeTab: AppTabId;
  syllabus: Syllabus;
};

export function TabPanelContent({ activeTab, syllabus }: TabPanelContentProps) {
  const tab = navigationTabs.find((item) => item.id === activeTab) ?? navigationTabs[0];

  return (
    <section
      role="tabpanel"
      id={getPanelElementId(tab.id)}
      aria-labelledby={getTabElementId(tab.id)}
      className="pt-2 outline-none"
    >
      {isLearningPathTab(activeTab) ? (
        <LearningPathView activeTab={activeTab} syllabus={syllabus} />
      ) : (
        <>
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-primary-ink sm:text-3xl">{tab.label}</h2>
            <p className="mt-3 leading-8 text-secondary-ink">
              {panelDescriptions[activeTab]}
            </p>
          </div>
          <div className="mt-7">
            {hubViews[activeTab]}
          </div>
        </>
      )}
    </section>
  );
}
