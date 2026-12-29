import {
  BookOpenCheck,
  ClipboardList,
  Layers,
  MessagesSquare,
  Route,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export type AppTabId = "path" | "exam101" | "exam102" | "flashcards" | "interview" | "lab";

export function isLearningPathTab(tab: AppTabId): tab is "path" | "exam101" | "exam102" {
  return tab === "path" || tab === "exam101" || tab === "exam102";
}

export type NavigationTab = {
  id: AppTabId;
  label: string;
  icon: LucideIcon;
  mobileLabel?: string;
};

export const navigationTabs: readonly NavigationTab[] = [
  { id: "path", label: "مسیر یادگیری", icon: Route, mobileLabel: "مسیر" },
  { id: "exam101", label: "آزمون ۱۰۱", icon: ClipboardList },
  { id: "exam102", label: "آزمون ۱۰۲", icon: BookOpenCheck },
  { id: "flashcards", label: "فلش‌کارت", icon: Layers, mobileLabel: "فلش‌کارت" },
  { id: "interview", label: "مصاحبه و سناریو", icon: MessagesSquare, mobileLabel: "مصاحبه" },
  { id: "lab", label: "آزمایشگاه", icon: Terminal, mobileLabel: "آزمایشگاه" },
];

export function getTabElementId(id: AppTabId) {
  return `tab-${id}`;
}

export function getPanelElementId(id: AppTabId) {
  return `panel-${id}`;
}
