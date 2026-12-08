export function PolarfoxLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
      <path d="M3 4l5 3h8l5-3-2 9-7 7-7-7-2-9z" fill="currentColor" />
      <circle cx="9.5" cy="11" r="1.2" className="fill-background" />
      <circle cx="14.5" cy="11" r="1.2" className="fill-background" />
    </svg>
  );
}
