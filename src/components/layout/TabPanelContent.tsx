import {
  getPanelElementId,
  getTabElementId,
  isLearningPathTab,
  navigationTabs,
  type AppTabId,
} from "@/components/layout/navigation";
import { PrimitiveShowcaseCard } from "@/components/layout/PrimitiveShowcaseCard";
import { LearningPathView } from "@/components/path/LearningPathView";
import type { Syllabus } from "@/types/curriculum";

const panelDescriptions: Record<"flashcards" | "interview" | "lab", string> = {
  flashcards: "دک مرور فلش‌کارت‌ها برای تثبیت دستورها، مسیرها و مفاهیم در این بخش قرار می‌گیرد. مرورها بر اساس وضعیت آشنایی شما تنظیم خواهند شد.",
  interview: "پرسش‌های مصاحبه و سناریوهای واقعی عیب‌یابی لینوکس اینجا گرد هم می‌آیند. هر پاسخ با دلیل تشخیص و نکته کلیدی همراه خواهد بود.",
  lab: "ترمینال تمرینی و مأموریت‌های عملی مرتبط با هر فصل در این بخش در دسترس خواهد بود. اجرای دستورها در محیطی امن و شبیه‌سازی‌شده انجام می‌شود.",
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
          <PrimitiveShowcaseCard />
        </>
      )}
    </section>
  );
}
