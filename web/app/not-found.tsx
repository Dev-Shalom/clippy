import Link from "next/link";
import { Mark } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="cp-status-page">
      <section className="cp-status-card">
        <Link className="cp-brand" href="/">
          <Mark size={26} rec />
          <span>clipply</span>
        </Link>
        <span className="cp-legal-kicker">404</span>
        <h1>This scene is missing.</h1>
        <p className="cp-legal-lead">
          The page you asked for does not exist, or it moved while Clipply is in beta.
        </p>
        <div className="cp-hero-actions">
          <Link className="cp-btn" href="/">
            Back to Clipply
            <i aria-hidden="true" />
          </Link>
          <Link className="cp-btn cp-btn-ghost" href="/#sample">
            Watch the sample
          </Link>
        </div>
      </section>
    </main>
  );
}
