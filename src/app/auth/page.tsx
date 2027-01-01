"use client";

import { motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { KernoLogo } from "@/components/ui/KernoLogo";
import { useAuth, type AuthErrorCode } from "@/lib/auth-store";
import { cn } from "@/lib/cn";

type Mode = "signin" | "signup";

const segmentSpring = { type: "spring", stiffness: 380, damping: 30 } as const;

const errorMessages: Record<AuthErrorCode, string> = {
  invalid_credentials: "ایمیل یا رمز عبور اشتباه است.",
  already_registered: "این ایمیل قبلاً ثبت شده است؛ وارد شوید.",
  weak_password: "رمز عبور ضعیف است؛ حداقل ۶ نویسه وارد کنید.",
  email_not_confirmed: "ایمیل شما هنوز تأیید نشده است؛ صندوق ورودی‌تان را بررسی کنید.",
  rate_limited: "تعداد تلاش‌ها زیاد بوده است؛ چند دقیقه بعد دوباره امتحان کنید.",
  invalid_email: "نشانی ایمیل معتبر نیست.",
  signup_disabled: "ثبت‌نام با ایمیل در تنظیمات سرور غیرفعال است.",
  network: "اتصال برقرار نشد؛ اینترنت خود را بررسی کنید و دوباره تلاش کنید.",
  unknown: "خطایی رخ داد؛ لطفاً دوباره تلاش کنید.",
};

const inputClasses =
  "w-full rounded-2xl border border-subtle-border bg-surface px-4 py-2.5 text-sm text-primary-ink placeholder:text-secondary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export default function AuthPage() {
  const router = useRouter();
  const { signIn, signUp, isConfigured } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setShowPassword(false);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isConfigured || submitting) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      if (mode === "signin") {
        const result = await signIn(email.trim(), password);
        if (result.error) {
          setError(errorMessages[result.error]);
          return;
        }
      } else {
        const result = await signUp(email.trim(), password, displayName.trim());
        if (result.error) {
          setError(errorMessages[result.error]);
          return;
        }
        if (result.needsConfirmation) {
          setShowPassword(false);
          setNotice("حساب ساخته شد؛ برای فعال‌سازی، ایمیل تأیید را بررسی کنید.");
          return;
        }
      }

      setPassword("");
      setShowPassword(false);
      router.push("/");
    } finally {
      setSubmitting(false);
    }
  };

  const segments: Array<{ id: Mode; label: string }> = [
    { id: "signin", label: "ورود" },
    { id: "signup", label: "ساخت حساب" },
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="liquid-glass w-full max-w-sm rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-center gap-3">
          <Link href="/" aria-label="بازگشت به صفحه اصلی" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full">
            <KernoLogo className="size-10" />
          </Link>
          <h1 className="text-lg font-extrabold text-primary-ink">
            {mode === "signin" ? "ورود به کرنو" : "ساخت حساب کرنو"}
          </h1>
        </div>

        <div role="group" aria-label="انتخاب ورود یا ساخت حساب" className="liquid-glass mt-5 grid grid-cols-2 rounded-full p-1">
          {segments.map((segment) => {
            const isActive = mode === segment.id;

            return (
              <button
                key={segment.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => switchMode(segment.id)}
                className="relative min-w-0 cursor-pointer rounded-full px-1 py-2 text-center text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {isActive ? (
                  <motion.span
                    layoutId="activeAuthSegment"
                    transition={segmentSpring}
                    className="absolute inset-0 rounded-full bg-accent-soft"
                  />
                ) : null}
                <span className={cn("relative z-10", isActive ? "text-primary-ink" : "text-secondary-ink")}>
                  {segment.label}
                </span>
              </button>
            );
          })}
        </div>

        {!isConfigured ? (
          <p className="mt-5 rounded-2xl border border-subtle-border bg-elevated px-4 py-3 text-center text-xs leading-6 text-secondary-ink">
            حساب کاربری فعلاً در این نصب فعال نیست؛ می‌توانید بدون حساب و به‌صورت مهمان ادامه دهید.
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "signup" ? (
            <div className="space-y-1.5">
              <label htmlFor="auth-display-name" className="block text-xs font-bold text-secondary-ink">
                نام نمایشی
              </label>
              <input
                id="auth-display-name"
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="nickname"
                required
                className={inputClasses}
              />
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-bold text-secondary-ink">
              ایمیل
            </label>
            <input
              id="auth-email"
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              className={cn(inputClasses, "text-left font-mono")}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-bold text-secondary-ink">
              رمز عبور
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                minLength={6}
                required
                className={cn(inputClasses, "pr-11 text-left font-mono")}
              />
              <button
                type="button"
                aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((current) => !current)}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-secondary-ink transition-colors hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p role="alert" className="rounded-2xl border border-danger-red/30 bg-danger-red/10 px-4 py-2.5 text-xs font-bold leading-6 text-danger-red">
              {error}
            </p>
          ) : null}

          {notice ? (
            <p role="status" className="rounded-2xl border border-xp-green/30 bg-xp-green-soft px-4 py-2.5 text-xs font-bold leading-6 text-xp-green">
              {notice}
            </p>
          ) : null}

          <GlassButton type="submit" variant="primary" disabled={!isConfigured || submitting} className="w-full">
            {submitting ? "در حال پردازش…" : mode === "signin" ? "ورود" : "ساخت حساب"}
          </GlassButton>
        </form>

        <p className="mt-4 text-center text-[11px] leading-5 text-secondary-ink">
          با ورود به حساب، پیشرفت شما میان دستگاه‌ها همگام‌سازی می‌شود.
        </p>

        <div className="mt-4 text-center">
          <Link
            href="/"
            className="text-xs font-bold text-secondary-ink transition-colors hover:text-primary-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            ادامه به‌صورت مهمان
          </Link>
        </div>
      </div>
    </main>
  );
}
