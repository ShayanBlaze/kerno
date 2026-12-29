import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function Home() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas px-6 py-16 text-primary-ink">
      <div
        aria-hidden="true"
        className="absolute right-[12%] top-[18%] size-56 rounded-full bg-accent-soft sm:size-72"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[14%] left-[10%] size-40 rounded-full bg-accent-soft sm:size-52"
      />

      <section className="liquid-glass relative w-full max-w-2xl rounded-[2rem] p-7 sm:p-10">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-secondary-ink">آموزش تعاملی لینوکس</p>
            <h1 className="mt-2 text-5xl font-extrabold tracking-tight">کرنو</h1>
          </div>
          <ThemeToggle />
        </div>

        <p className="mt-9 max-w-[68ch] text-base leading-[1.9] text-secondary-ink sm:text-[17px]">
          در کرنو یاد می‌گیرید تنظیمات سوارکردن دیسک‌ها را در
          <code dir="ltr" className="ltr-code mx-1 rounded-lg border border-subtle-border bg-elevated px-2 py-1 font-mono text-sm font-medium text-primary-ink">
            /etc/fstab
          </code>
          بخوانید و سپس با دستوری مانند
          <code dir="ltr" className="ltr-code mx-1 rounded-lg border border-subtle-border bg-elevated px-2 py-1 font-mono text-sm font-medium text-primary-ink">
            chmod 644
          </code>
          مجوزهای فایل‌ها را در یک ترمینال امن و تمرینی تغییر دهید.
        </p>
      </section>
    </main>
  );
}
