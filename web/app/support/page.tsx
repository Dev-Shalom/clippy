import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Support · Clipply",
  description: "Clipply beta support, account help and export questions.",
};

export default function SupportPage() {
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
          <span className="cp-legal-kicker">Beta support</span>
          <h1>Support</h1>
          <p className="cp-legal-lead">
            Clipply is in beta. A public support email has not been published yet,
            so this page is the honest starting point until that address is confirmed.
          </p>

          <div className="cp-legal-note">
            Support email: to be confirmed before public launch. We will not ask you
            to send passwords, one-time codes or payment details by email.
          </div>

          <section>
            <h2>Locked out?</h2>
            <p>
              If you created your account with Google, use Continue with Google on the
              sign-in page. Password reset email is not enabled in this beta yet. See{" "}
              <Link href="/forgot-password">forgot password</Link> for the current options.
            </p>
          </section>

          <section>
            <h2>Export questions</h2>
            <p>
              Beta exports are 720 x 1280 vertical files, WebM or MP4 where your browser
              supports it, with captions burned in and no Clipply watermark. Narration
              is not muxed into the export file yet. The ambient bed is included.
            </p>
          </section>

          <section>
            <h2>Before you approve an upload</h2>
            <p>
              Check the title, description, visibility, made-for-kids setting and any
              altered-content disclosure YouTube requires. Clipply should only upload
              after your explicit approval.
            </p>
          </section>

          <section>
            <h2>More answers</h2>
            <p>
              Read the <Link href="/#faq">questions section</Link>,{" "}
              <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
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
            <Link href="/#about">About</Link>
            <Link href="/support">Support</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
