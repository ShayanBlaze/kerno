import { AppShell } from "@/components/layout/AppShell";
import { getObjectiveCounts } from "@/lib/syllabus";

export default function Home() {
  const counts = getObjectiveCounts();

  return <AppShell counts={counts} />;
}
