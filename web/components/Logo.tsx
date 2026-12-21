export function Mark({
  size = 28,
  rec = false,
  intro = false,
}: {
  size?: number;
  rec?: boolean;
  intro?: boolean;
}) {
  const cls = [
    "cp-mark",
    intro ? "cp-mark-intro" : "",
    rec ? "cp-mark-rec" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={cls}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
    >
      <path
        className="cp-mark-b cp-mark-b1"
        d="M8 24V8H24"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
      />
      <path
        className="cp-mark-b cp-mark-b2"
        d="M40 8H56V24"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
      />
      <path
        className="cp-mark-b cp-mark-b3"
        d="M8 40V56H24"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
      />
      <path
        className="cp-mark-eyes"
        d="M25 24V30M39 24V30"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle
        className="cp-mark-dot"
        cx="51"
        cy="51"
        r="6"
        fill="var(--ember)"
      />
    </svg>
  );
}
