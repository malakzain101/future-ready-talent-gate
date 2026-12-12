export function KodarLogo({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Kodar logo">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <path d="M22 16v32M22 32l16-16M26 30l14 18" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" className="text-primary-foreground" />
      <circle cx="46" cy="20" r="4" className="fill-primary-foreground" />
    </svg>
  );
}
