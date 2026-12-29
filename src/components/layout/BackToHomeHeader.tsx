"use client";

import { useRouter } from "next/navigation";
import { FloatingBubbleHeader } from "@/components/layout/FloatingBubbleHeader";

export function BackToHomeHeader({ title }: { title: string }) {
  const router = useRouter();

  return <FloatingBubbleHeader title={title} onBack={() => router.push("/")} />;
}
