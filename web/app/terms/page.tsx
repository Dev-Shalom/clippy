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
          <span className="cp-legal-kicker">Effective: 26 December 2026 · Beta terms</span>
          <h1>Terms of Service</h1>
          <p className="cp-legal-lead">
            These terms cover your Clipply account, credit balance, generated videos, and
            approved uploads to YouTube.
          </p>

          <div className="cp-legal-note">
            Clipply is in beta. Paid plans are not open yet and no card is taken for
            the free beta. A public support email will be published before public
            launch. Until then, use the <Link href="/support">support page</Link>.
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
              Videos use credits based on length, visual style and voice, rounded up
              to whole credits and shown before rendering starts. New beta accounts
              receive 9 credits for short videos up to 30 seconds. Paid Creator and
              Studio plans are not open yet. Because no paid plan is sold in beta,
              there are no beta subscription refunds. If paid plans open, price,
              renewal, credit expiry and refund terms will be shown before purchase.
            </p>
          </section>

          <section>
            <h2>3. Approval before publishing</h2>
            <p>
              Clipply should upload to your connected YouTube channel only after your
              explicit approval. When email sending is enabled, approval links are
              single-use and valid for 7 days. After upload, you are responsible for
              checking visibility, title, description, made-for-kids status and any
              altered-content disclosure YouTube requires.
            </p>
          </section>

          <section>
            <h2>4. Content ownership and platform rules</h2>
            <p>
              You keep the videos generated for your channel, subject to the rights in
              any third-party images, voices or other material used. You are responsible
              for reviewing every video before approval for facts, copyright, YouTube
              Terms of Service and community guidelines. Do not use Clipply to
              impersonate others, mislead viewers or distribute harmful material.
            </p>
          </section>

          <section>
            <h2>5. Beta export and providers</h2>
            <p>
              Beta export is 720 x 1280 vertical video, WebM or MP4 where your browser
              supports it, with captions burned in, no Clipply watermark and an ambient
              bed in the file. Narration is not muxed into the beta export yet. Default
              beta providers are built-in templates, the built-in image library, browser
              voice preview and browser rendering. Optional adapters may use Gemini,
              Pixabay, a Kokoro voice worker or Resend when configured.
            </p>
          </section>

          <section>
            <h2>6. Service availability</h2>
            <p>
              Beta features, credit amounts and providers may change. We will not charge
              a paid plan that was not clearly shown and confirmed by you. Keep your own
              copy of important exports and project text.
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
