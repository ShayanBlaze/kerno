import { CodePill } from "@/components/ui/CodePill";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { TerminalBlock } from "@/components/ui/TerminalBlock";

const sampleTerminalCode = "ls -la /etc\nchmod 644 notes.txt";

export function PrimitiveShowcaseCard() {
  return (
    <GlassCard className="mt-6 space-y-5">
      <TerminalBlock title="~/kerno" code={sampleTerminalCode} />

      <p className="max-w-[68ch] leading-8 text-secondary-ink">
        در درس‌ها، مسیرهایی مانند
        <CodePill>/etc/fstab</CodePill>
        و دستورهایی مانند
        <CodePill>chmod 644</CodePill>
        همیشه با قالب خوانای چپ‌به‌راست نمایش داده می‌شوند.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <GlassButton variant="primary">شروع مسیر</GlassButton>
        <GlassButton variant="glass">نمایش فصل‌ها</GlassButton>
        <GlassButton variant="ghost">بعداً</GlassButton>
      </div>
    </GlassCard>
  );
}
