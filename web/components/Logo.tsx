export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="square">
        <path d="M8 24V8H24" /><path d="M40 8H56V24" /><path d="M8 40V56H24" />
      </g>
      <path d="M25 24V30M39 24V30" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="51" cy="51" r="6" fill="var(--ember)" />
    </svg>
  );
}
