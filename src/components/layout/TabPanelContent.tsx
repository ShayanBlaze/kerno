import {
  getPanelElementId,
  getTabElementId,
  navigationTabs,
  type AppTabId,
} from "@/components/layout/navigation";
import { PrimitiveShowcaseCard } from "@/components/layout/PrimitiveShowcaseCard";

const panelDescriptions: Record<AppTabId, string> = {
  path: "نقشه فصل‌ها، وضعیت پیشرفت و نقطه ادامه یادگیری اینجا نمایش داده می‌شود. ترتیب مسیر بر اساس سیلابس رسمی خواهد بود.",
  exam101: "فصل‌های موضوعات ۱۰۱ تا ۱۰۴ اینجا دسته‌بندی می‌شوند. برای هر فصل، درس، تمرین و میزان آمادگی در یک نگاه دیده می‌شود.",
  exam102: "فصل‌های موضوعات ۱۰۵ تا ۱۱۰ اینجا دسته‌بندی می‌شوند. پیشرفت هر موضوع به‌صورت جداگانه و در کنار مسیر کلی دنبال می‌شود.",
  flashcards: "دک مرور فلش‌کارت‌ها برای تثبیت دستورها، مسیرها و مفاهیم در این بخش قرار می‌گیرد. مرورها بر اساس وضعیت آشنایی شما تنظیم خواهند شد.",
  interview: "پرسش‌های مصاحبه و سناریوهای واقعی عیب‌یابی لینوکس اینجا گرد هم می‌آیند. هر پاسخ با دلیل تشخیص و نکته کلیدی همراه خواهد بود.",
  lab: "ترمینال تمرینی و مأموریت‌های عملی مرتبط با هر فصل در این بخش در دسترس خواهد بود. اجرای دستورها در محیطی امن و شبیه‌سازی‌شده انجام می‌شود.",
};

type TabPanelContentProps = {
  activeTab: AppTabId;
};

export function TabPanelContent({ activeTab }: TabPanelContentProps) {
  const tab = navigationTabs.find((item) => item.id === activeTab) ?? navigationTabs[0];

  return (
    <section
      role="tabpanel"
      id={getPanelElementId(tab.id)}
      aria-labelledby={getTabElementId(tab.id)}
      className="pt-2 outline-none"
    >
      <div className="max-w-2xl">
        <h2 className="text-2xl font-extrabold text-primary-ink sm:text-3xl">{tab.label}</h2>
        <p className="mt-3 leading-8 text-secondary-ink">{panelDescriptions[tab.id]}</p>
      </div>
      <PrimitiveShowcaseCard />
    </section>
  );
}
