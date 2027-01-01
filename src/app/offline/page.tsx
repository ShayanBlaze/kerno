import type { Metadata } from "next";
import Link from "next/link";
import { OfflineReloadButton } from "@/components/pwa/OfflineReloadButton";
import { KernoLogo } from "@/components/ui/KernoLogo";

export const metadata: Metadata = {
  title: "آفلاین | کرنو",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-16 text-primary-ink">
      <div className="liquid-glass w-full max-w-md rounded-3xl p-7 text-center">
        <KernoLogo className="mx-auto size-12" />
        <h1 className="mt-5 text-2xl font-extrabold text-primary-ink">اتصال اینترنت برقرار نیست</h1>
        <p className="mt-3 leading-8 text-secondary-ink">
          درس‌هایی که پیش‌تر باز کرده‌اید همچنان برای خواندن در دسترس‌اند.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <OfflineReloadButton />
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold text-secondary-ink transition-colors hover:bg-accent-soft hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            بازگشت به خانه
          </Link>
        </div>
      </div>
    </main>
  );
}
