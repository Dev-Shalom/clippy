"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import Link from "next/link";
import { useState } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { AuthMotionStage } from "@/components/AuthMotionStage";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { Mark } from "@/components/Logo";

export type AuthMode = "signUp" | "signIn";

function mapAuthError(err: unknown): string {
  const raw =
    err && typeof err === "object" && "data" in err && typeof (err as { data?: unknown }).data === "string"
      ? (err as { data: string }).data
      : err instanceof Error
        ? err.message
        : "";

  const lower = raw.toLowerCase();

  if (lower.includes("google sign-in")) {
    return "An account with this email already uses Google sign-in. Choose Continue with Google.";
  }
  if (lower.includes("already exists")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (lower.includes("suspended")) {
    return "This account is suspended. Contact support if this seems wrong.";
  }
  if (lower.includes("10 characters")) {
    return "Use a password with at least 10 characters.";
  }
  if (lower.includes("valid email")) {
    return "Enter a valid email address.";
  }
  if (lower.includes("too many") || lower.includes("rate")) {
    return "Too many attempts. Wait a few minutes and try again.";
  }
  if (
    lower.includes("invalidaccountid") ||
    lower.includes("invalidsecret") ||
    lower.includes("invalid password")
  ) {
    return "That email or password does not match our records.";
  }
  return "Could not complete sign in right now. Double-check your details and try again.";
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.08.72-2.45 1.16-4.06 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.29a12 12 0 0 0 0 10.78l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.74c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61L5.28 9.7c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

interface AuthViewProps {
  initialMode: AuthMode;
  configured: boolean;
  onGoogle?: () => Promise<void>;
  onEmailSubmit?: (data: {
    flow: AuthMode;
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
}

function AuthExperienceView({
  initialMode,
  configured,
  onGoogle,
  onEmailSubmit,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignUp = mode === "signUp";
  const signUpPasswordReady = signUpPassword.length >= 10;

  function switchMode(next: AuthMode) {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setNotice(null);
    if (typeof window !== "undefined") {
      const targetPath = next === "signUp" ? "/signup" : "/login";
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, "", targetPath);
      }
      document.title =
        next === "signUp" ? "Create account · Clipply" : "Sign in · Clipply";
    }
  }

  async function handleGoogle() {
    setError(null);
    setNotice(null);
    if (!configured || !onGoogle) {
      return;
    }
    setBusy("google");
    try {
      await onGoogle();
    } catch (err) {
      setError(mapAuthError(err));
      setBusy(null);
    }
  }

  async function handleSubmit(
    flow: AuthMode,
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const password = flow === "signUp" ? signUpPassword : signInPassword;
    const trimmedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (flow === "signUp" && password.length < 10) {
      setError("Use a password with at least 10 characters.");
      return;
    }
    if (flow === "signIn" && password.length === 0) {
      setError("Enter your password.");
      return;
    }

    if (!configured || !onEmailSubmit) {
      return;
    }

    setBusy("email");
    try {
      await onEmailSubmit({
        flow,
        name: name.trim(),
        email: trimmedEmail,
        password,
      });
    } catch (err) {
      setError(mapAuthError(err));
      setBusy(null);
    }
  }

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
        <div className="cp-auth-stage" data-mode={mode}>
          {/* Animated Clipply studio pane (desktop only) */}
          <div className="cp-auth-stage-visual">
            <AuthMotionStage mode={mode} />
          </div>

          {/* Calm anchored form column */}
          <section
            className="cp-auth-stage-form"
            aria-label={isSignUp ? "Create account" : "Sign in"}
          >
            <div className="cp-auth-card">
              <div className="cp-auth-card-top">
                <div className="cp-auth-brand-row">
                  <Mark size={22} rec />
                  <span className="cp-auth-wordmark">clipply</span>
                </div>

                {/* Instant mode toggle with smooth gliding thumb */}
                <div
                  className="cp-segmented cp-auth-tabs"
                  role="tablist"
                  aria-label="Account mode"
                >
                  <div
                    className="cp-segmented-thumb"
                    style={{
                      width: "calc((100% - 8px) / 2)",
                      transform: `translateX(${isSignUp ? 0 : 100}%)`,
                    }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSignUp}
                    className="cp-segmented-btn cp-auth-tab-btn"
                    data-active={isSignUp ? "true" : "false"}
                    onClick={() => switchMode("signUp")}
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isSignUp}
                    className="cp-segmented-btn cp-auth-tab-btn"
                    data-active={!isSignUp ? "true" : "false"}
                    onClick={() => switchMode("signIn")}
                  >
                    Sign in
                  </button>
                </div>
              </div>

              {!configured && (
                <div className="cp-auth-notice" role="status">
                  Backend setup pending. Add your Convex and Google OAuth keys in{" "}
                  <code>.env.local</code> to activate live sign-in.
                </div>
              )}

              {notice && (
                <div className="cp-auth-notice" role="status">
                  {notice}
                </div>
              )}

              {error && (
                <div className="cp-auth-error" role="alert">
                  {error}
                </div>
              )}

              {/* Smooth horizontal glide stack: heading + form move together cleanly */}
              <div className="cp-auth-stack">
                {/* Pane 1: Create account */}
                <div
                  className="cp-auth-pane cp-auth-pane-signup"
                  aria-hidden={!isSignUp}
                  data-active={isSignUp ? "true" : "false"}
                >
                  <div className="cp-auth-head">
                    <h1>Create your studio.</h1>
                    <p>
                      Start with free trial credits for short stories. No prompts to write.
                    </p>
                  </div>

                  <form
                    className="cp-auth-form"
                    onSubmit={(e) => handleSubmit("signUp", e)}
                    noValidate
                  >
                    <label className="cp-field">
                      <span>Name (optional)</span>
                      <input
                        type="text"
                        name="name"
                        autoComplete="name"
                        placeholder="Your name"
                        maxLength={80}
                        tabIndex={isSignUp ? 0 : -1}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>

                    <label className="cp-field">
                      <span>Email</span>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        placeholder="you@example.com"
                        tabIndex={isSignUp ? 0 : -1}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>

                    <label className="cp-field">
                      <div className="cp-field-top">
                        <span>Password</span>
                        <span
                          className="cp-field-hint cp-tabular"
                          data-met={signUpPasswordReady ? "true" : "false"}
                        >
                          {signUpPasswordReady
                            ? "Length looks good"
                            : "10+ characters"}
                        </span>
                      </div>
                      <div className="cp-password-wrap">
                        <input
                          type={showSignUpPassword ? "text" : "password"}
                          name="new-password"
                          autoComplete="new-password"
                          required
                          minLength={10}
                          placeholder="At least 10 characters"
                          tabIndex={isSignUp ? 0 : -1}
                          value={signUpPassword}
                          onChange={(e) => setSignUpPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="cp-password-toggle"
                          tabIndex={isSignUp ? 0 : -1}
                          onClick={() =>
                            setShowSignUpPassword((prev) => !prev)
                          }
                          aria-label={
                            showSignUpPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showSignUpPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </label>

                    <button
                      type="submit"
                      className="cp-btn cp-auth-submit"
                      tabIndex={isSignUp ? 0 : -1}
                      disabled={busy !== null}
                    >
                      <span>
                        {busy === "email" && isSignUp
                          ? "Creating account..."
                          : "Create account"}
                      </span>
                      <i aria-hidden="true" />
                    </button>
                  </form>
                </div>

                {/* Pane 2: Sign in */}
                <div
                  className="cp-auth-pane cp-auth-pane-signin"
                  aria-hidden={isSignUp}
                  data-active={!isSignUp ? "true" : "false"}
                >
                  <div className="cp-auth-head">
                    <h1>Welcome back.</h1>
                    <p>
                      Pick up where you left off with your drafts and approval queue.
                    </p>
                  </div>

                  <form
                    className="cp-auth-form"
                    onSubmit={(e) => handleSubmit("signIn", e)}
                    noValidate
                  >
                    <label className="cp-field">
                      <span>Email</span>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        placeholder="you@example.com"
                        tabIndex={!isSignUp ? 0 : -1}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>

                    <label className="cp-field">
                      <span>Password</span>
                      <div className="cp-password-wrap">
                        <input
                          type={showSignInPassword ? "text" : "password"}
                          name="current-password"
                          autoComplete="current-password"
                          required
                          minLength={1}
                          placeholder="Enter your password"
                          tabIndex={!isSignUp ? 0 : -1}
                          value={signInPassword}
                          onChange={(e) => setSignInPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="cp-password-toggle"
                          tabIndex={!isSignUp ? 0 : -1}
                          onClick={() =>
                            setShowSignInPassword((prev) => !prev)
                          }
                          aria-label={
                            showSignInPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showSignInPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </label>

                    <p className="cp-auth-forgot">
                      <Link href="/forgot-password" tabIndex={!isSignUp ? 0 : -1}>
                        Forgot password?
                      </Link>
                    </p>
                    <button
                      type="submit"
                      className="cp-btn cp-auth-submit"
                      tabIndex={!isSignUp ? 0 : -1}
                      disabled={busy !== null}
                    >
                      <span>
                        {busy === "email" && !isSignUp
                          ? "Signing in..."
                          : "Sign in"}
                      </span>
                      <i aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </div>

              {/* Clean secondary Google option below email flow */}
              <div className="cp-auth-divider" aria-hidden="true">
                <span>or</span>
              </div>

              <button
                type="button"
                className="cp-google-btn"
                onClick={handleGoogle}
                disabled={busy !== null}
              >
                <GoogleIcon />
                <span>
                  {busy === "google"
                    ? "Redirecting to Google..."
                    : "Continue with Google"}
                </span>
              </button>

              <p className="cp-auth-legal">
                By continuing you agree to our <Link href="/terms">Terms</Link> and{" "}
                <Link href="/privacy">Privacy Policy</Link>. Using the same email with Google and
                password links to one account instead of creating a duplicate.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function LiveAuthExperience({ initialMode }: { initialMode: AuthMode }) {
  const { signIn } = useAuthActions();

  return (
    <AuthExperienceView
      initialMode={initialMode}
      configured={true}
      onGoogle={async () => {
        await signIn("google", { redirectTo: "/app" });
      }}
      onEmailSubmit={async ({ flow, name, email, password }) => {
        const formData = new FormData();
        formData.set("flow", flow);
        formData.set("email", email);
        formData.set("password", password);
        if (flow === "signUp" && name) {
          formData.set("name", name);
        }

        let result = await signIn("password", formData);

        // Ensure newly created accounts sign straight in without re-entering details.
        if (flow === "signUp" && (!result || result.signingIn === false)) {
          const retry = new FormData();
          retry.set("flow", "signIn");
          retry.set("email", email);
          retry.set("password", password);
          result = await signIn("password", retry);
        }

        if (!result || result.signingIn === false) {
          throw new Error(
            "Your account was created, but we could not start your session automatically. Please try signing in."
          );
        }

        // Full navigation ensures fresh HttpOnly session cookies hit middleware and SSR cleanly.
        const destination = flow === "signUp" ? "/onboarding" : "/app";
        window.location.assign(destination);
      }}
    />
  );
}

export function AuthExperience({ initialMode }: { initialMode: AuthMode }) {
  const configured = useConvexConfigured();
  if (!configured) {
    return <AuthExperienceView initialMode={initialMode} configured={false} />;
  }
  return <LiveAuthExperience initialMode={initialMode} />;
}

export { AuthExperience as AuthCard };
