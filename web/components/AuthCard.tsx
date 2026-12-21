"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mark } from "@/components/Logo";
import { useConvexConfigured } from "@/components/ConvexClientProvider";

type AuthMode = "signUp" | "signIn";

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
  if (lower.includes("invalidaccountid") || lower.includes("invalidsecret") || lower.includes("invalid password")) {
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

interface AuthFormProps {
  mode: AuthMode;
  configured: boolean;
  onGoogle?: () => Promise<void>;
  onEmailSubmit?: (data: {
    name: string;
    email: string;
    password: string;
  }) => Promise<void>;
}

function AuthFormView({ mode, configured, onGoogle, onEmailSubmit }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignUp = mode === "signUp";
  const passwordReady = password.length >= 10;

  async function handleGoogle() {
    setError(null);
    setNotice(null);
    if (!configured || !onGoogle) {
      setNotice(
        "Connect your Convex deployment (NEXT_PUBLIC_CONVEX_URL) and Google OAuth keys to enable live sign-in."
      );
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

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (isSignUp && password.length < 10) {
      setError("Use a password with at least 10 characters.");
      return;
    }
    if (!isSignUp && password.length === 0) {
      setError("Enter your password.");
      return;
    }

    if (!configured || !onEmailSubmit) {
      setNotice(
        "Connect your Convex deployment (NEXT_PUBLIC_CONVEX_URL) to enable live accounts."
      );
      return;
    }

    setBusy("email");
    try {
      await onEmailSubmit({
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
    <div className="cp-auth-card">
      <div className="cp-auth-brand-row">
        <Mark size={26} rec />
        <span className="cp-auth-wordmark">clipply</span>
      </div>

      <div className="cp-segmented cp-auth-tabs" role="tablist" aria-label="Account mode">
        <div
          className="cp-segmented-thumb"
          style={{
            width: "calc((100% - 8px) / 2)",
            transform: `translateX(${isSignUp ? 0 : 100}%)`,
          }}
          aria-hidden="true"
        />
        <Link
          href="/signup"
          role="tab"
          aria-selected={isSignUp}
          className="cp-segmented-btn cp-auth-tab-link"
          data-active={isSignUp ? "true" : "false"}
        >
          Create account
        </Link>
        <Link
          href="/login"
          role="tab"
          aria-selected={!isSignUp}
          className="cp-segmented-btn cp-auth-tab-link"
          data-active={!isSignUp ? "true" : "false"}
        >
          Sign in
        </Link>
      </div>

      <div className="cp-auth-head">
        <h1>{isSignUp ? "Create your studio." : "Welcome back."}</h1>
        <p>
          {isSignUp
            ? "Start with free trial credits for short stories. No prompts to write."
            : "Pick up where you left off with your drafts and approval queue."}
        </p>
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

      <button
        type="button"
        className="cp-google-btn"
        onClick={handleGoogle}
        disabled={busy !== null}
      >
        <GoogleIcon />
        <span>
          {busy === "google" ? "Redirecting to Google..." : "Continue with Google"}
        </span>
      </button>

      <div className="cp-auth-divider" aria-hidden="true">
        <span>or use email</span>
      </div>

      <form className="cp-auth-form" onSubmit={handleSubmit} noValidate>
        {isSignUp && (
          <label className="cp-field">
            <span>Name (optional)</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Shalom"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}

        <label className="cp-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="cp-field">
          <div className="cp-field-top">
            <span>Password</span>
            {isSignUp && (
              <span
                className="cp-field-hint cp-tabular"
                data-met={passwordReady ? "true" : "false"}
              >
                {passwordReady ? "Length looks good" : "10+ characters"}
              </span>
            )}
          </div>
          <div className="cp-password-wrap">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              required
              minLength={isSignUp ? 10 : 1}
              placeholder={isSignUp ? "At least 10 characters" : "Enter your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="cp-password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        <button
          type="submit"
          className="cp-btn cp-auth-submit"
          disabled={busy !== null}
        >
          <span>
            {busy === "email"
              ? isSignUp
                ? "Creating account..."
                : "Signing in..."
              : isSignUp
                ? "Create account"
                : "Sign in"}
          </span>
          <i aria-hidden="true" />
        </button>
      </form>

      <p className="cp-auth-legal">
        By continuing you agree to our <Link href="/terms">Terms</Link> and{" "}
        <Link href="/privacy">Privacy Policy</Link>. Using the same email with Google and
        password links to one account instead of creating a duplicate.
      </p>
    </div>
  );
}

function LiveAuthCard({ mode }: { mode: AuthMode }) {
  const { signIn } = useAuthActions();
  const router = useRouter();

  return (
    <AuthFormView
      mode={mode}
      configured={true}
      onGoogle={async () => {
        await signIn("google", { redirectTo: "/app" });
      }}
      onEmailSubmit={async ({ name, email, password }) => {
        const formData = new FormData();
        formData.set("flow", mode);
        formData.set("email", email);
        formData.set("password", password);
        if (mode === "signUp" && name) {
          formData.set("name", name);
        }
        await signIn("password", formData);
        router.push("/app");
      }}
    />
  );
}

export function AuthCard({ mode }: { mode: AuthMode }) {
  const configured = useConvexConfigured();
  if (!configured) {
    return <AuthFormView mode={mode} configured={false} />;
  }
  return <LiveAuthCard mode={mode} />;
}
