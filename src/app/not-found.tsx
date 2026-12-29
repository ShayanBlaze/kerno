import Link from "next/link";
import { GlassCard } from "@/components/ui/GlassCard";
import { KernoLogo } from "@/components/ui/KernoLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-16 text-primary-ink">
      <GlassCard className="w-full max-w-md p-7 text-center">
        <KernoLogo className="mx-auto size-12" />
        <h1 className="mt-5 text-2xl font-extrabold text-primary-ink">این صفحه پیدا نشد</h1>
        <p className="mt-3 leading-8 text-secondary-ink">
          نشانی واردشده با هیچ فصل یا بخشی از کرنو هم‌خوانی ندارد.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          بازگشت به خانه
        </Link>
      </GlassCard>
    </main>
  );
}
