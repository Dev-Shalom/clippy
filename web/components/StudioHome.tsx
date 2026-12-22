"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import { Mark } from "@/components/Logo";
import {
  formatLengthLabel,
  getStyleBySlug,
  getVoiceBySlug,
  type StudioProfile,
} from "@/lib/onboarding";

interface CurrentUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: "user" | "admin";
  tier: "free" | "paid" | "dev";
  authProvider: "google" | "password" | "linked";
  creditBalance: number | null;
  hasProfile: boolean;
}

const currentUserRef = makeFunctionReference<"query", Record<string, never>, CurrentUser | null>(
  "users:currentUser"
);
const getMyProfileRef = makeFunctionReference<"query", Record<string, never>, StudioProfile | null>(
  "users:getMyProfile"
);

function StudioHomeView({
  configured,
  user,
  profile,
  loading = false,
  onSignOut,
}: {
  configured: boolean;
  user?: CurrentUser | null;
  profile?: StudioProfile | null;
  loading?: boolean;
  onSignOut?: () => Promise<void>;
}) {
  const style = profile ? getStyleBySlug(profile.defaultStyleSlug) : null;
  const voice = profile ? getVoiceBySlug(profile.defaultVoiceSlug) : null;

  return (
    <div className="cp-legal-shell cp-freckles">
      <header className="cp-header">
        <div className="cp-wrap">
          <nav className="cp-nav" aria-label="Studio">
            <Link className="cp-brand" href="/">
              <Mark size={26} rec />
              <span>clipply</span>
            </Link>
            <div className="cp-nav-actions">
              <Link className="cp-nav-signin" href="/onboarding">
                {profile ? "Edit setup" : "Onboarding"}
              </Link>
              {onSignOut && user && (
                <button
                  type="button"
                  className="cp-nav-signin cp-studio-signout"
                  onClick={() => {
                    void onSignOut();
                  }}
                >
                  Sign out
                </button>
              )}
              <ThemeToggle />
            </div>
          </nav>
        </div>
      </header>

      <main className="cp-wrap cp-studio-main">
        {loading ? (
          <div className="cp-skeleton-frame" aria-busy="true">
            <div className="cp-skeleton-line cp-skeleton-short" />
            <div className="cp-skeleton-line cp-skeleton-title" />
            <div className="cp-skeleton-line cp-skeleton-body" />
          </div>
        ) : !profile ? (
          <div className="cp-status-card cp-studio-empty">
            <span className="cp-legal-kicker">
              {configured ? "Step 1 remaining" : "Preview mode"}
            </span>
            <h1>
              {user?.name
                ? `Welcome, ${user.name.split(" ")[0]}.`
                : "Finish setting up your studio."}
            </h1>
            <p>
              Pick your channel niche, pacing, visual style, and voice so Clipply knows what
              kind of stories to prepare.
            </p>
            <div className="cp-status-actions">
              <Link className="cp-btn" href="/onboarding">
                <span>Start onboarding</span>
                <i aria-hidden="true" />
              </Link>
              <Link className="cp-btn-ghost" href="/">
                Back to landing
              </Link>
            </div>
          </div>
        ) : (
          <div className="cp-studio-grid">
            <section className="cp-studio-hero">
              <div>
                <span className="cp-legal-kicker">
                  {user?.tier === "dev"
                    ? "Dev studio"
                    : user?.creditBalance !== null && user?.creditBalance !== undefined
                      ? `${user.creditBalance} credits available`
                      : "Studio configured"}
                </span>
                <h1>{profile.niche}</h1>
                <p>
                  For {profile.audience.toLowerCase()}. Written in a{" "}
                  {profile.tone.toLowerCase()} tone on a{" "}
                  {profile.frequency.toLowerCase()} cadence.
                </p>
              </div>
              <div className="cp-status-actions">
                <Link className="cp-btn" href="/onboarding">
                  <span>Edit studio setup</span>
                  <i aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section className="cp-studio-cards">
              <article className="cp-studio-card">
                <span className="cp-studio-label">Default look</span>
                {style && (
                  <div className="cp-studio-style-row">
                    <img
                      src={style.previewImage}
                      alt={style.name}
                      className={
                        style.slug === "comic"
                          ? "cp-studio-thumb cp-onb-style-img-bleed"
                          : "cp-studio-thumb"
                      }
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <strong>{style.name}</strong>
                      <span className="cp-tabular">
                        {style.creditMultiplier.toFixed(1)}× credits
                      </span>
                    </div>
                  </div>
                )}
              </article>

              <article className="cp-studio-card">
                <span className="cp-studio-label">Narration voice</span>
                {voice && (
                  <div className="cp-studio-card-body">
                    <strong>{voice.name}</strong>
                    <span>{voice.tone}</span>
                  </div>
                )}
              </article>

              <article className="cp-studio-card">
                <span className="cp-studio-label">Default clip length</span>
                <div className="cp-studio-card-body">
                  <strong className="cp-tabular">
                    {formatLengthLabel(profile.defaultLengthSeconds)}
                  </strong>
                  <span>Drafts wait for your approval before posting.</span>
                </div>
              </article>
            </section>

            <div className="cp-auth-notice">
              Video generation queue, topic drafts, and real voice audio arrive next in Phase 2.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function LiveStudioHome() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const user = useQuery(currentUserRef, {});
  const shouldFetchProfile = Boolean(user && user.hasProfile);
  const profile = useQuery(getMyProfileRef, shouldFetchProfile ? {} : "skip");

  useEffect(() => {
    if (user && !user.hasProfile) {
      router.replace("/onboarding");
    }
  }, [user, router]);

  const loading =
    user === undefined ||
    (shouldFetchProfile && profile === undefined) ||
    Boolean(user && !user.hasProfile);

  return (
    <StudioHomeView
      configured={true}
      user={user}
      profile={shouldFetchProfile ? profile : null}
      loading={loading}
      onSignOut={async () => {
        await signOut();
        window.location.assign("/login");
      }}
    />
  );
}

export function StudioHome() {
  const configured = useConvexConfigured();
  if (!configured) {
    return <StudioHomeView configured={false} />;
  }
  return (
    <ConvexQueryBoundary>
      <LiveStudioHome />
    </ConvexQueryBoundary>
  );
}
