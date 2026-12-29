import { toPersianNumber } from "@/lib/format";

type ProgressRingProps = {
  label: string;
  value: number;
};

const radius = 19;
const circumference = 2 * Math.PI * radius;

export function ProgressRing({ label, value }: ProgressRingProps) {
  const boundedValue = Math.min(100, Math.max(0, value));

  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-label={`پیشرفت ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={boundedValue}
        className="relative size-12 shrink-0"
      >
        <svg viewBox="0 0 48 48" className="size-12" aria-hidden="true">
          <circle
            cx="24"
            cy="24"
            r={radius}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="4"
          />
          {boundedValue > 0 ? (
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - boundedValue / 100)}
              transform="rotate(-90 24 24)"
            />
          ) : null}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[10px] font-extrabold text-primary-ink">
          {toPersianNumber(boundedValue)}٪
        </span>
      </div>
      <span className="text-xs font-bold text-secondary-ink">{label}</span>
    </div>
  );
}
