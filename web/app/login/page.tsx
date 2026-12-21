import Link from "next/link";
import { ThemeToggle } from "@/app/theme-toggle";
import { AuthCard } from "@/components/AuthCard";
import { Mark } from "@/components/Logo";

export const metadata = {
  title: "Sign in · Clipply",
  description: "Sign in to your Clipply studio with Google or email.",
};

export default function LoginPage() {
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
            src="/images/approval-clock-tower.jpg"
            alt=""
            className="cp-auth-showcase-img"
            referrerPolicy="no-referrer"
          />
          <div className="cp-auth-showcase-scrim" />
          <div className="cp-auth-showcase-top">
            <span className="cp-auth-pill">
              <i />
              <span>Your inbox is the gatekeeper</span>
            </span>
          </div>
          <div className="cp-auth-showcase-bottom">
            <p className="cp-auth-quote">
              Every rendered video waits in your approval queue until you tap Approve.
            </p>
            <div className="cp-auth-strip">
              <span>Sent</span>
              <span>Approved</span>
              <span>Published</span>
            </div>
          </div>
        </aside>

        <section className="cp-auth-panel" aria-label="Sign in">
          <AuthCard mode="signIn" />
        </section>
      </main>
    </div>
  );
}
