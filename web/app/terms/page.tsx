import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Terms of Service · Clipply",
  description: "Terms governing Clipply accounts, credits, video ownership, and YouTube uploads.",
};

export default function TermsPage() {
  return (
    <div className="cp-legal-shell">
      <header className="cp-header">
        <div className="cp-wrap">
          <nav className="cp-nav" aria-label="Main">
            <Link className="cp-brand" href="/">
              <Mark size={26} rec />
              <span>clipply</span>
            </Link>
            <div className="cp-nav-actions">
              <Link className="cp-nav-signin" href="/login">
                Sign in
              </Link>
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>

      <main className="cp-wrap cp-legal-main">
        <article className="cp-legal-article">
          <span className="cp-legal-kicker">Last updated: December 2026</span>
          <h1>Terms of Service</h1>
          <p className="cp-legal-lead">
            These terms cover your Clipply account, credit balance, generated videos, and
            approved uploads to YouTube.
          </p>

          <div className="cp-legal-note">
            Draft notice: Confirm video ownership wording and refund rules with legal
            counsel before public launch.
          </div>

          <section>
            <h2>1. Your account</h2>
            <p>
              You are responsible for keeping your sign-in credentials secure. One account
              is permitted per email address. Suspended accounts may not create new
              accounts to bypass restrictions or trial limits.
            </p>
          </section>

          <section>
            <h2>2. Credits and billing</h2>
            <p>
              Videos are billed in credits based on length, visual style, and voice tier.
              The server calculates and displays the exact credit cost before rendering
              starts. When your credit balance reaches zero, new renders pause until you
              renew or add credits.
            </p>
          </section>

          <section>
            <h2>3. Approval before publishing</h2>
            <p>
              Every finished render sends an email preview containing a single-use Approve
              link valid for 7 days. Clipply uploads a video to your connected YouTube
              channel only after you confirm that approval.
            </p>
          </section>

          <section>
            <h2>4. Content ownership and platform rules</h2>
            <p>
              You are responsible for reviewing every video before approval to ensure it
              follows YouTube Terms of Service, copyright rules, and community guidelines.
              Do not use Clipply to impersonate others or distribute harmful material.
            </p>
          </section>

          <section>
            <h2>5. Service availability</h2>
            <p>
              Clipply is currently in staged development. Features, pricing, and third-party
              video or voice providers may change before general availability.
            </p>
          </section>
        </article>
      </main>

      <div className="cp-wrap">
        <footer className="cp-footer">
          <Link className="cp-footer-brand" href="/">
            clipply
          </Link>
          <div className="cp-footer-links">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
