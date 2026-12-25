"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import { Mark } from "@/components/Logo";
import { StudioWorkbench } from "@/components/StudioWorkbench";
import {
  DEFAULT_PROFILE,
  formatLengthLabel,
  getStyleBySlug,
  getVoiceBySlug,
  mergeServerAndLocalProfile,
  normalizeProfile,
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
  const effectiveProfile = profile
    ? mergeServerAndLocalProfile(profile)
    : !configured
      ? normalizeProfile({
          ...DEFAULT_PROFILE,
          niche: "Short mysteries",
          audience: "Curious adults",
          subTopics: ["Missing ships", "Unexplained signals", "Strange maps"],
        })
      : null;

  const style = effectiveProfile ? getStyleBySlug(effectiveProfile.defaultStyleSlug) : null;
  const voice = effectiveProfile ? getVoiceBySlug(effectiveProfile.defaultVoiceSlug) : null;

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
              {user?.role === "admin" && (
                <Link className="cp-nav-signin" href="/admin">
                  Admin
                </Link>
              )}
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
        ) : !effectiveProfile ? (
          <div className="cp-status-card cp-studio-empty">
            <span className="cp-legal-kicker">Step 1 remaining</span>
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
                  {!configured
                    ? "Preview studio · Free browser tools"
                    : user?.tier === "dev"
                      ? "Dev studio · Free test mode"
                      : user?.creditBalance !== null && user?.creditBalance !== undefined
                        ? `${user.creditBalance} credits · Free test mode`
                        : "Studio configured"}
                </span>
                <h1>{effectiveProfile.niche}</h1>
                <p>
                  For {effectiveProfile.audience.toLowerCase()}. {effectiveProfile.hookStyle} opening,{" "}
                  {effectiveProfile.tone.toLowerCase()} tone,{" "}
                  {effectiveProfile.narrationPace.toLowerCase()} pace.
                </p>
              </div>
              <div className="cp-status-actions">
                <Link className="cp-btn-ghost" href="/onboarding">
                  Edit studio setup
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
                        {effectiveProfile.captionStyle}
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
                <span className="cp-studio-label">Default clip & schedule</span>
                <div className="cp-studio-card-body">
                  <strong className="cp-tabular">
                    {formatLengthLabel(effectiveProfile.defaultLengthSeconds)} · {effectiveProfile.frequency}
                  </strong>
                  <span>
                    {effectiveProfile.subTopics.length > 0
                      ? `Focus: ${effectiveProfile.subTopics.slice(0, 3).join(", ")}`
                      : effectiveProfile.contentGoal}
                  </span>
                </div>
              </article>
            </section>

            <StudioWorkbench profile={effectiveProfile} />
          </div>
        )}
      </main>
    </div>
  );
}

function LiveStudioHome() {
  const router = useRouter();
  const { signOut } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(currentUserRef, isAuthenticated ? {} : "skip");
  const shouldFetchProfile = Boolean(isAuthenticated && user && user.hasProfile);
  const profile = useQuery(getMyProfileRef, shouldFetchProfile ? {} : "skip");

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login");
    } else if (user && !user.hasProfile) {
      router.replace("/onboarding");
    }
  }, [isLoading, isAuthenticated, user, router]);

  const loading =
    isLoading ||
    !isAuthenticated ||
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
