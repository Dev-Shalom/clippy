import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Studio · Clipply",
  description: "Your Clipply studio workspace.",
};

export default function AppHomePage() {
  return (
    <div className="cp-legal-shell cp-freckles">
      <header className="cp-header">
        <div className="cp-wrap">
          <nav className="cp-nav" aria-label="Main">
            <Link className="cp-brand" href="/">
              <Mark size={26} rec />
              <span>clipply</span>
            </Link>
            <div className="cp-nav-actions">
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>

      <main className="cp-status-page">
        <div className="cp-status-card">
          <span className="cp-legal-kicker">Phase 1 · Slice 3 next</span>
          <h1>Your studio is ready.</h1>
          <p>
            Onboarding questions, style selection, voice previews, and topic ideas land
            here in the next slice.
          </p>
          <div className="cp-status-actions">
            <Link className="cp-btn" href="/">
              <span>Back to landing</span>
              <i aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
