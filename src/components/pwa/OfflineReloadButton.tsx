"use client";

import { GlassButton } from "@/components/ui/GlassButton";

export function OfflineReloadButton() {
  return (
    <GlassButton variant="primary" onClick={() => window.location.reload()}>
      تلاش مجدد
    </GlassButton>
  );
}
