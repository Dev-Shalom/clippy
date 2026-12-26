"use client";

import Link from "next/link";
import { useState } from "react";
import { Mark } from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setNotice("Enter a valid email address first.");
      return;
    }
    setNotice(
      "Password reset email is not enabled in this beta yet, so no email was sent. If this account uses Google, sign in with Google. Otherwise contact support once the public support email is published."
    );
  }

  return (
    <main className="cp-status-page">
      <section className="cp-status-card">
        <Link className="cp-brand" href="/">
          <Mark size={26} rec />
          <span>clipply</span>
        </Link>
        <span className="cp-legal-kicker">Account help</span>
        <h1>Forgot your password?</h1>
        <p className="cp-legal-lead">
          Password reset email is not enabled in this beta yet. We would rather say
          that plainly than pretend a reset email is on its way.
        </p>

        <form className="cp-auth-form" onSubmit={handleSubmit} noValidate>
          <label className="cp-field">
            <span>Email</span>
            <input
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <button type="submit" className="cp-btn cp-auth-submit">
            <span>Check reset options</span>
            <i aria-hidden="true" />
          </button>
        </form>

        {notice && (
          <p className="cp-auth-notice" role="status">
            {notice}
          </p>
        )}

        <p className="cp-auth-legal">
          Created your account with Google? <Link href="/login">Continue with Google</Link>.
          Need more help? <Link href="/support">Read support</Link>.
        </p>
      </section>
    </main>
  );
}
