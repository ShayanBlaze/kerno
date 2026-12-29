import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToHomeHeader } from "@/components/layout/BackToHomeHeader";
import { CodePill } from "@/components/ui/CodePill";
import { GlassCard } from "@/components/ui/GlassCard";
import { toPersianNumber } from "@/lib/format";
import { getAllObjectives, getExamById, getObjectiveById } from "@/lib/syllabus";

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

  const exam = getExamById(objective.examId);

  return (
    <div className="min-h-screen bg-canvas text-primary-ink">
      <BackToHomeHeader title={`فصل ${objective.id}`} />

      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:px-6">
        <GlassCard className="p-6 sm:p-8">
          <CodePill unspaced>{objective.id}</CodePill>
          <h2 className="mt-4 text-2xl font-extrabold text-primary-ink sm:text-3xl">
            {objective.titleFa}
          </h2>
          <p dir="ltr" className="mt-3 text-right text-sm leading-7 text-secondary-ink">
            {objective.titleEn}
          </p>

          <dl className="mt-6 grid gap-4 border-t border-subtle-border pt-6 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-bold text-secondary-ink">آزمون</dt>
              <dd className="mt-1 text-sm font-extrabold text-primary-ink">{exam?.titleFa}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-secondary-ink">موضوع</dt>
              <dd className="mt-1 text-sm font-extrabold text-primary-ink">{objective.topicTitleFa}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold text-secondary-ink">ضریب</dt>
              <dd className="mt-1 text-sm font-extrabold text-primary-ink">
                {toPersianNumber(objective.weight)}
              </dd>
            </div>
          </dl>

          <p className="mt-6 leading-8 text-secondary-ink">
            فضای کاری کامل این فصل با درس، تمرین، فلش‌کارت و خلاصه پایانی به‌زودی در اینجا باز می‌شود.
          </p>
        </GlassCard>
      </main>
    </div>
  );
}
