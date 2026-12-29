"use client";

import { motion } from "framer-motion";
import { BookOpen, Check, FlaskConical, Layers, MessagesSquare, type LucideIcon } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";

export type ChapterLayerId = "lesson" | "lab" | "flashcards" | "interview";

type ChapterLayerTabsProps = {
  activeLayer: ChapterLayerId;
  completedLayers: Record<ChapterLayerId, boolean>;
  objectiveId: string;
  onLayerChange: (layer: ChapterLayerId) => void;
};

const spring = { type: "spring", stiffness: 380, damping: 30 } as const;

const layers: Array<{ id: ChapterLayerId; label: string; icon: LucideIcon }> = [
  { id: "lesson", label: "درسنامه", icon: BookOpen },
  { id: "lab", label: "آزمایشگاه", icon: FlaskConical },
  { id: "flashcards", label: "فلش‌کارت", icon: Layers },
  { id: "interview", label: "مصاحبه و سناریو", icon: MessagesSquare },
];

export function getChapterLayerTabId(objectiveId: string, layer: ChapterLayerId) {
  return `chapter-${objectiveId}-tab-${layer}`;
}

export function getChapterLayerPanelId(objectiveId: string, layer: ChapterLayerId) {
  return `chapter-${objectiveId}-panel-${layer}`;
}

export function ChapterLayerTabs({ activeLayer, completedLayers, objectiveId, onLayerChange }: ChapterLayerTabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const moveToTab = (index: number) => {
    const layer = layers[index];
    if (!layer) {
      return;
    }
    onLayerChange(layer.id);
    tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    if (event.key === "ArrowLeft") {
      nextIndex = (index + 1) % layers.length;
    } else if (event.key === "ArrowRight") {
      nextIndex = (index - 1 + layers.length) % layers.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = layers.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      moveToTab(nextIndex);
    }
  };

  return (
    <div className="liquid-glass rounded-3xl p-1">
      <div role="tablist" aria-label="بخش‌های فصل" className="grid grid-cols-4 gap-1">
        {layers.map((layer, index) => {
          const Icon = layer.icon;
          const isActive = layer.id === activeLayer;
          const isComplete = completedLayers[layer.id];

          return (
            <button
              key={layer.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={getChapterLayerTabId(objectiveId, layer.id)}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={getChapterLayerPanelId(objectiveId, layer.id)}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onLayerChange(layer.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="relative min-w-0 cursor-pointer rounded-2xl px-1 py-2.5 text-[11px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-2 sm:text-sm"
            >
              {isActive ? (
                <motion.span
                  layoutId={`activeChapterLayer-${objectiveId}`}
                  transition={spring}
                  className="absolute inset-0 rounded-2xl bg-accent-soft"
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex flex-col items-center justify-center gap-1.5 text-center leading-4 sm:flex-row sm:gap-2",
                  isActive ? "text-primary-ink" : "text-secondary-ink",
                )}
              >
                <span className="relative block size-6 shrink-0">
                  <Icon aria-hidden="true" className={cn("absolute bottom-0.5 left-0.5 size-4", isActive && "text-accent")} />
                  {isComplete ? (
                    <span className="absolute right-0 top-0 flex size-3 items-center justify-center rounded-full bg-xp-green text-white">
                      <Check aria-hidden="true" className="size-2" />
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full">{layer.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
