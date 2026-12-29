import { AppShell } from "@/components/layout/AppShell";
import { getObjectiveCounts, getSyllabus } from "@/lib/syllabus";

export default function Home() {
  const counts = getObjectiveCounts();
  const syllabus = getSyllabus();

  return <AppShell counts={counts} syllabus={syllabus} />;
}
