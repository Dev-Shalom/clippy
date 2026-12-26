import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Privacy Policy · Clipply",
  description: "How Clipply collects, protects, and uses account and YouTube data.",
};

export default function PrivacyPage() {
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
          <span className="cp-legal-kicker">Effective: 26 December 2026 · Beta policy</span>
          <h1>Privacy Policy</h1>
          <p className="cp-legal-lead">
            This policy explains in plain language what information Clipply collects, why
            we store it, and how Google account and YouTube data are handled.
          </p>

          <div className="cp-legal-note">
            Clipply is in beta. A public support email will be published before public
            launch. Until then, use the <Link href="/support">support page</Link> for
            account and privacy questions. Never send passwords or one-time codes.
          </div>

          <section>
            <h2>1. Information we collect</h2>
            <p>
              When you create an account with email or Google Sign-In, we store your email
              address, optional display name, optional profile image URL, account role,
              and credit ledger history.
            </p>
            <p>
              During onboarding we store your channel niche, target audience, preferred
              tone, default video length, and posting rhythm so we can suggest topics and
              generate scripts that fit your channel.
            </p>
          </section>

          <section>
            <h2>2. Google Sign-In and YouTube permissions</h2>
            <p>
              If you connect a YouTube channel, Clipply requests upload permission through
              Google OAuth. Refresh tokens are encrypted at rest and used solely to upload
              videos that you explicitly approve.
            </p>
            <p>
              Clipply never posts silently, never reads private messages, and never sells
              or shares Google user data with third-party advertisers. You can revoke
              Clipply access at any time from your Google account security settings.
            </p>
          </section>

          <section>
            <h2>3. Cookies and sessions</h2>
            <p>
              We use HttpOnly, Secure session cookies to keep you signed in safely. We do
              not store session tokens in localStorage or sessionStorage, and we do not
              use third-party advertising trackers.
            </p>
          </section>

          <section>
            <h2>4. Duplicate account prevention</h2>
            <p>
              We normalize email addresses so that signing in with Google using a verified
              email linked to an existing password account connects to that same account
              rather than creating a duplicate profile or granting extra trial credits.
            </p>
          </section>

          <section>
            <h2>5. Providers that may process data</h2>
            <p>
              Default beta mode uses built-in templates, the built-in image library,
              your browser voice and browser rendering. When optional free adapters are
              configured, script text may be sent to Gemini, image searches to Pixabay,
              narration text to a Kokoro voice worker, and approval email details to
              Resend. Google and YouTube process data when you connect a channel.
              Hosting and database providers process account and project metadata needed
              to run Clipply. We do not sell personal data.
            </p>
          </section>

          <section>
            <h2>6. Data retention and deletion</h2>
            <p>
              Account, credit ledger and project metadata are kept while your account is
              active and as needed for security, abuse prevention and legal records.
              Beta export files are created in your browser, so keep your own copy.
              You can request export or deletion of your account and stored project
              metadata through support. Revoking Google access stops future YouTube
              uploads through Clipply.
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
