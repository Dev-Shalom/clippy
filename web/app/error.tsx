"use client";

import Link from "next/link";
import { Mark } from "@/components/Logo";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="cp-status-page">
      <div className="cp-status-card">
        <Mark size={32} rec />
        <h1>Something went off frame.</h1>
        <p>
          A temporary issue interrupted this view. Try loading it again, or return to the
          home page.
        </p>
        <div className="cp-status-actions">
          <button type="button" className="cp-btn" onClick={() => reset()}>
            <span>Try again</span>
            <i aria-hidden="true" />
          </button>
          <Link className="cp-btn-ghost" href="/">
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
