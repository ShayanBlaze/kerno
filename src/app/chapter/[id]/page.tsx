import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChapterWorkspace } from "@/components/learning/ChapterWorkspace";
import { getAllObjectives, getObjectiveById } from "@/lib/syllabus";

export function generateStaticParams() {
  return getAllObjectives().map((objective) => ({ id: objective.id }));
}

export async function generateMetadata({ params }: PageProps<"/chapter/[id]">): Promise<Metadata> {
  const { id } = await params;
  const objective = getObjectiveById(id);

  return {
    title: objective ? `فصل ${objective.id} | کرنو` : "فصل یافت نشد | کرنو",
  };
}

export default async function ChapterPage({ params }: PageProps<"/chapter/[id]">) {
  const { id } = await params;
  const objective = getObjectiveById(id);

  if (!objective) {
    notFound();
  }

  return (
    <ChapterWorkspace
      key={objective.id}
      objective={objective}
      orderedObjectiveIds={getAllObjectives().map((item) => item.id)}
    />
  );
}
