"use client";

import { navigationTabs, type AppTabId } from "@/components/layout/navigation";
import { cn } from "@/lib/cn";

type MobileGlassDockProps = {
  activeTab: AppTabId;
  onTabChange: (tab: AppTabId) => void;
};

export function MobileGlassDock({ activeTab, onTabChange }: MobileGlassDockProps) {
  const activeDockTab =
    activeTab === "exam101" || activeTab === "exam102" ? "path" : activeTab;
  const dockTabs = navigationTabs.filter((tab) => tab.mobileLabel !== undefined);

  return (
    <nav
      aria-label="ناوبری اصلی"
      className="fixed inset-x-0 z-40 mx-auto w-fit md:hidden"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="liquid-glass flex items-center gap-1 rounded-full p-1.5">
        {dockTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeDockTab;

          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex min-w-16 cursor-pointer flex-col items-center gap-1 rounded-full px-3 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isActive ? "bg-accent-soft text-primary-ink" : "text-secondary-ink",
              )}
            >
              <Icon aria-hidden="true" className={cn("size-4", isActive && "text-accent")} />
              <span>{tab.mobileLabel}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
