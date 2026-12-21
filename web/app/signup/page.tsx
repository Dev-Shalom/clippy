import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { AuthCard } from "@/components/AuthCard";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Create account · Clipply",
  description: "Create your Clipply studio account with Google or email.",
};

export default function SignUpPage() {
  return (
    <div className="cp-auth-shell cp-freckles">
      <header className="cp-auth-topbar">
        <div className="cp-wrap cp-auth-topbar-inner">
          <Link className="cp-brand" href="/">
            <Mark size={26} rec />
            <span>clipply</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="cp-wrap cp-auth-main">
        <aside className="cp-auth-showcase" aria-hidden="true">
          <img
            src="/images/hero-pier-lantern.jpg"
            alt=""
            className="cp-auth-showcase-img"
            referrerPolicy="no-referrer"
          />
          <div className="cp-auth-showcase-scrim" />
          <div className="cp-auth-showcase-top">
            <span className="cp-auth-pill">
              <i />
              <span>Ready to publish</span>
            </span>
          </div>
          <div className="cp-auth-showcase-bottom">
            <p className="cp-auth-quote">
              Pick a topic and a style. Clipply drafts, voices, edits, and waits for your
              tap before posting.
            </p>
            <div className="cp-auth-strip">
              <span>00:00 Topic</span>
              <span>00:14 Frames</span>
              <span>00:28 Approve</span>
            </div>
          </div>
        </aside>

        <section className="cp-auth-panel" aria-label="Create account">
          <AuthCard mode="signUp" />
        </section>
      </main>
    </div>
  );
}
