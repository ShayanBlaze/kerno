export function KernoLogo({ className = "size-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="none"
    >
      <path
        d="M20 3.8 32.3 10.9v14.2L20 32.2 7.7 25.1V10.9L20 3.8Z"
        fill="var(--accent-primary)"
        fillOpacity="0.18"
        stroke="var(--accent-primary)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="m14.5 15.5 5 4.5-5 4.5"
        stroke="var(--accent-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22.5 24.8h5"
        stroke="var(--accent-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
