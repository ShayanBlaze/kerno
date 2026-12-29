"use client";

import { Check, CircleAlert, Lightbulb } from "lucide-react";
import { RichText } from "@/components/learning/RichText";
import { CodePill } from "@/components/ui/CodePill";
import { GlassButton } from "@/components/ui/GlassButton";
import { TerminalBlock } from "@/components/ui/TerminalBlock";
import type { Lesson } from "@/types/curriculum";

type LessonViewProps = {
  lesson: Lesson;
  completed: boolean;
  onComplete: () => void;
};

export function LessonView({ lesson, completed, onComplete }: LessonViewProps) {
  return (
    <article className="mx-auto max-w-[68ch] leading-[1.9] text-primary-ink">
      <div className="space-y-5 text-[15px] sm:text-base">
        {lesson.intro.map((paragraph) => (
          <p key={paragraph}>
            <RichText text={paragraph} />
          </p>
        ))}
      </div>

      <div className="mt-10 space-y-10">
        {lesson.sections.map((section) => (
          <section key={section.id}>
            <h3 className="text-xl font-extrabold text-primary-ink">{section.title}</h3>
            <div className="mt-4 space-y-4 text-[15px] sm:text-base">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  <RichText text={paragraph} />
                </p>
              ))}
            </div>
            {section.sample ? (
              <TerminalBlock className="mt-5" title={section.sample.title} code={section.sample.code} />
            ) : null}
          </section>
        ))}
      </div>

      <section className="mt-12">
        <h3 className="text-2xl font-extrabold text-primary-ink">راهنمای دستورها</h3>
        <div className="mt-6 space-y-8">
          {lesson.commands.map((guide) => (
            <section key={guide.command} className="border-t border-subtle-border pt-6">
              <div className="flex flex-wrap items-center gap-2">
                <CodePill unspaced>{guide.command}</CodePill>
                <code dir="ltr" className="ltr-code text-sm font-semibold text-secondary-ink">
                  {guide.syntax}
                </code>
              </div>
              <p className="mt-3 text-[15px] sm:text-base">
                <RichText text={guide.summary} />
              </p>
              <ul className="mt-4 space-y-3">
                {guide.flags.map((flag) => (
                  <li key={flag.flag} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
                    <CodePill unspaced className="shrink-0 self-start">
                      {flag.flag}
                    </CodePill>
                    <span className="text-sm leading-7 text-secondary-ink">
                      <RichText text={flag.desc} />
                    </span>
                  </li>
                ))}
              </ul>
              <TerminalBlock className="mt-4" code={guide.example.code} title={guide.example.title} />
            </section>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h3 className="text-2xl font-extrabold text-primary-ink">فایل‌ها و مسیرهای مرجع</h3>
        <ul className="mt-5 space-y-4">
          {lesson.configFiles.map((file) => (
            <li key={file.path} className="flex flex-col gap-1 border-b border-subtle-border pb-4 sm:flex-row sm:items-start sm:gap-3">
              <CodePill unspaced className="shrink-0 self-start">
                {file.path}
              </CodePill>
              <span className="text-sm leading-7 text-secondary-ink">
                <RichText text={file.desc} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 rounded-2xl border border-accent/30 bg-accent-soft p-5">
        <div className="flex items-center gap-2 text-accent">
          <Lightbulb aria-hidden="true" className="size-5" />
          <h3 className="font-extrabold">نکته‌های آزمون LPIC-1</h3>
        </div>
        <ul className="mt-4 list-disc space-y-2 pr-5 text-sm leading-8">
          {lesson.examTips.map((tip) => (
            <li key={tip}>
              <RichText text={tip} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-2xl border border-danger-red/25 bg-danger-red/8 p-5">
        <div className="flex items-center gap-2 text-danger-red">
          <CircleAlert aria-hidden="true" className="size-5" />
          <h3 className="font-extrabold">تله‌های رایج</h3>
        </div>
        <ul className="mt-4 list-disc space-y-2 pr-5 text-sm leading-8">
          {lesson.pitfalls.map((pitfall) => (
            <li key={pitfall}>
              <RichText text={pitfall} />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10 flex justify-center border-t border-subtle-border pt-8">
        <GlassButton variant={completed ? "glass" : "primary"} onClick={onComplete} disabled={completed}>
          {completed ? <Check aria-hidden="true" className="size-4 text-xp-green" /> : null}
          {completed ? "درسنامه تکمیل شد" : "تکمیل مطالعه (+۲۰ XP)"}
        </GlassButton>
      </div>
    </article>
  );
}
