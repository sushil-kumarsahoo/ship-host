export function DeployLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="4 2 16 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Rocket body */}
      <path d="M12 2.5C9.4 5.5 8 9.2 8 13.5c0 1.4.3 2.7.8 3.8h6.4c.5-1.1.8-2.4.8-3.8 0-4.3-1.4-8-4-11Z" />
      {/* Center window */}
      <circle cx="12" cy="10.2" r="1.5" />
      {/* Left fin */}
      <path d="M8 12.8 5.3 15.2a1 1 0 0 0-.2 1.2l.8 1.5a.9.9 0 0 0 1.2.4l1.7-1" />
      {/* Right fin */}
      <path d="M16 12.8 18.7 15.2a1 1 0 0 1 .2 1.2l-.8 1.5a.9.9 0 0 1-1.2.4l-1.7-1" />
      {/* Exhaust flame */}
      <path d="M10.3 19.4 12 21.8l1.7-2.4" />
    </svg>
  );
}
