import type { ReactNode } from "react";

type TopicIconProps = {
  topicId: string;
  className?: string;
};

function topicShapes(topicId: string): ReactNode {
  switch (topicId) {
    case "101":
      return (
        <>
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <rect x="10" y="10" width="4" height="4" rx="1" />
          <path d="M9 2.8v3.2M15 2.8v3.2M9 18v3.2M15 18v3.2M2.8 9H6M2.8 15H6M18 9h3.2M18 15h3.2" />
        </>
      );
    case "102":
      return (
        <>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="M4 7.5 12 12l8-4.5M12 12v9" fill="none" />
        </>
      );
    case "103":
      return (
        <>
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
          <path d="m7 9 3 3-3 3M12.5 15H17" fill="none" />
        </>
      );
    case "104":
      return (
        <>
          <rect x="3" y="7" width="18" height="10" rx="2" />
          <circle cx="9" cy="12" r="2.2" />
          <path d="M15.5 12h3" fill="none" />
        </>
      );
    case "105":
      return (
        <>
          <path d="M7 3.5h7l3.5 3.5v13.5H7V3.5Z" />
          <path d="M14 3.5V7h3.5M9.5 11h5M9.5 14h5M9.5 17h3.5" fill="none" />
        </>
      );
    case "106":
      return (
        <>
          <rect x="4" y="5" width="16" height="11" rx="2" />
          <path d="M10 20h4M12 16v4" fill="none" />
        </>
      );
    case "107":
      return (
        <>
          <path d="M5 7h14M5 12h14M5 17h14" fill="none" />
          <circle cx="10" cy="7" r="2" />
          <circle cx="15" cy="12" r="2" />
          <circle cx="8" cy="17" r="2" />
        </>
      );
    case "108":
      return (
        <>
          <rect x="5" y="4" width="14" height="4.5" rx="1.5" />
          <rect x="5" y="10" width="14" height="4.5" rx="1.5" />
          <rect x="5" y="16" width="14" height="4.5" rx="1.5" />
          <path d="M8 6.2h.1M8 12.2h.1M8 18.2h.1" fill="none" />
        </>
      );
    case "109":
      return (
        <>
          <circle cx="6" cy="6" r="2.5" />
          <circle cx="18" cy="8" r="2.5" />
          <circle cx="9" cy="18" r="2.5" />
          <path d="m8.2 7 7.2.7M7 8.2l1.4 7.2M16.4 10.2l-5.4 6" fill="none" />
        </>
      );
    case "110":
      return (
        <>
          <path d="M12 3 19 6v5.5c0 4.2-2.8 7.5-7 9.5-4.2-2-7-5.3-7-9.5V6l7-3Z" />
          <rect x="9.5" y="11" width="5" height="4.5" rx="1" />
          <path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11" fill="none" />
        </>
      );
    default:
      return (
        <>
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="m8 10 3 2.5L8 15M13 15h4" fill="none" />
        </>
      );
  }
}

export function TopicIcon({ topicId, className = "size-6" }: TopicIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="none"
    >
      <g
        fill="var(--accent-primary)"
        fillOpacity="0.18"
        stroke="var(--accent-primary)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {topicShapes(topicId)}
      </g>
    </svg>
  );
}
