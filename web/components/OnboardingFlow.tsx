"use client";

import { useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import { Mark } from "@/components/Logo";
import {
  ALLOWED_LENGTHS,
  AUDIENCE_SUGGESTIONS,
  DEFAULT_PROFILE,
  FREE_TRIAL_MAX_SECONDS,
  FREQUENCY_OPTIONS,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  NICHE_SUGGESTIONS,
  TONE_OPTIONS,
  computeCreditCost,
  formatLengthLabel,
  getStyleBySlug,
  getVoiceBySlug,
  type StudioProfile,
} from "@/lib/onboarding";

const getMyProfileRef = makeFunctionReference<"query", Record<string, never>, StudioProfile | null>(
  "users:getMyProfile"
);

const saveProfileRef = makeFunctionReference<
  "mutation",
  {
    niche: string;
    audience: string;
    tone: string;
    defaultLengthSeconds: number;
    frequency: string;
    defaultStyleSlug: string;
    defaultVoiceSlug: string;
  },
  string
>("users:saveProfile");

const STEPS = [
  { id: 0, label: "Brief" },
  { id: 1, label: "Rhythm" },
  { id: 2, label: "Style" },
  { id: 3, label: "Voice" },
] as const;

const PREVIEW_BARS = [32, 68, 92, 50, 82, 42];

function mapProfileError(err: unknown): string {
  const raw =
    err && typeof err === "object" && "data" in err && typeof (err as { data?: unknown }).data === "string"
      ? (err as { data: string }).data
      : err instanceof Error
        ? err.message
        : "";

  const lower = raw.toLowerCase();
  if (lower.includes("sign in")) return "Sign in to save your channel setup.";
  if (lower.includes("fill in")) return "Fill in every field before continuing.";
  if (lower.includes("supported video lengths")) return "Pick one of the listed video lengths.";
  if (lower.includes("supported launch styles")) return "Pick one of the four launch styles.";
  if (lower.includes("supported voices")) return "Pick one of the listed voices.";
  return "Could not save your setup right now. Check your connection and try again.";
}

interface OnboardingViewProps {
  configured: boolean;
  initialProfile?: StudioProfile | null;
  loadingInitial?: boolean;
  onSave?: (profile: StudioProfile) => Promise<void>;
}

function OnboardingFlowView({
  configured,
  initialProfile,
  loadingInitial = false,
  onSave,
}: OnboardingViewProps) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<StudioProfile>(DEFAULT_PROFILE);
  const [hydratedFromServer, setHydratedFromServer] = useState(false);
  const [previewVoice, setPreviewVoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (hydratedFromServer || !initialProfile) return;
    setProfile({
      niche: initialProfile.niche,
      audience: initialProfile.audience,
      tone: initialProfile.tone,
      defaultLengthSeconds: initialProfile.defaultLengthSeconds,
      frequency: initialProfile.frequency,
      defaultStyleSlug: initialProfile.defaultStyleSlug,
      defaultVoiceSlug: initialProfile.defaultVoiceSlug,
    });
    setHydratedFromServer(true);
  }, [initialProfile, hydratedFromServer]);

  useEffect(() => {
    if (!previewVoice) return;
    const id = window.setTimeout(() => setPreviewVoice(null), 3200);
    return () => window.clearTimeout(id);
  }, [previewVoice]);

  const selectedStyle = getStyleBySlug(profile.defaultStyleSlug);
  const selectedVoice = getVoiceBySlug(profile.defaultVoiceSlug);
  const estimate = computeCreditCost({
    lengthSeconds: profile.defaultLengthSeconds,
    creditMultiplier: selectedStyle.creditMultiplier,
    premiumVoice: selectedVoice.premium,
  });

  const progressRatio = (step + 1) / STEPS.length;
  const maxBar = Math.max(estimate.totalCredits, 1);

  function goToStep(next: number) {
    setError(null);
    setNotice(null);
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  }

  function handleNext() {
    setError(null);
    setNotice(null);

    if (step === 0) {
      if (!profile.niche.trim()) {
        setError("Enter a niche or pick one of the starters below.");
        return;
      }
      if (!profile.audience.trim()) {
        setError("Describe who watches your channel or pick a starter.");
        return;
      }
    }

    if (step < STEPS.length - 1) {
      setStep(step + 1);
    }
  }

  function handleBack() {
    setError(null);
    setNotice(null);
    if (step > 0) setStep(step - 1);
  }

  async function handleFinish() {
    setError(null);
    setNotice(null);

    if (!profile.niche.trim() || !profile.audience.trim()) {
      setStep(0);
      setError("Add your niche and audience before saving.");
      return;
    }

    if (!configured || !onSave) {
      setNotice(
        "Preview mode: connect Convex (NEXT_PUBLIC_CONVEX_URL) to save your channel setup to your account."
      );
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...profile,
        niche: profile.niche.trim(),
        audience: profile.audience.trim(),
      });
    } catch (err) {
      setError(mapProfileError(err));
      setSaving(false);
    }
  }

  return (
    <div className="cp-onb-shell">
      <header className="cp-onb-topbar">
        <div className="cp-wrap cp-onb-topbar-inner">
          <Link className="cp-brand" href="/app">
            <Mark size={25} rec />
            <span>clipply</span>
          </Link>

          <div className="cp-onb-progress-wrap" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            <span className="cp-onb-step-label cp-tabular">
              {step + 1} / {STEPS.length} · {STEPS[step].label}
            </span>
            <div className="cp-onb-progress-track">
              <span
                className="cp-onb-progress-fill"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>
          </div>

          <ThemeToggle />
        </div>
      </header>

      <main className="cp-wrap cp-onb-main">
        {!configured && (
          <div className="cp-auth-notice cp-onb-banner" role="status">
            Preview mode. Walk through every step below, then connect Convex in{" "}
            <code>.env.local</code> to save your profile live.
          </div>
        )}

        {notice && (
          <div className="cp-auth-notice cp-onb-banner" role="status">
            {notice}{" "}
            <Link href="/app" className="cp-onb-inline-link">
              Open studio preview
            </Link>
          </div>
        )}

        {error && (
          <div className="cp-auth-error cp-onb-banner" role="alert">
            {error}
          </div>
        )}

        {loadingInitial ? (
          <div className="cp-skeleton-frame cp-onb-skeleton" aria-busy="true">
            <div className="cp-skeleton-line cp-skeleton-short" />
            <div className="cp-skeleton-line cp-skeleton-title" />
            <div className="cp-skeleton-line cp-skeleton-body" />
            <div className="cp-skeleton-line cp-skeleton-body" />
          </div>
        ) : (
          <div className="cp-onb-stack">
            {/* Step 1: Channel brief */}
            <section
              className="cp-onb-pane"
              data-active={step === 0 ? "true" : "false"}
              data-position={step === 0 ? "center" : "left"}
              aria-hidden={step !== 0}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 1 · Channel brief</span>
                <h1>What does your channel make?</h1>
                <p>
                  Give Clipply the direction once so every draft matches your voice without prompts.
                </p>
              </div>

              <div className="cp-onb-section">
                <label className="cp-field">
                  <span>Niche or topic area</span>
                  <input
                    type="text"
                    placeholder="Short maritime mysteries"
                    maxLength={120}
                    tabIndex={step === 0 ? 0 : -1}
                    value={profile.niche}
                    onChange={(e) =>
                      setProfile((prev) => ({ ...prev, niche: e.target.value }))
                    }
                  />
                </label>
                <div className="cp-onb-chips">
                  {NICHE_SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="cp-onb-chip"
                      data-selected={profile.niche === item ? "true" : "false"}
                      tabIndex={step === 0 ? 0 : -1}
                      onClick={() =>
                        setProfile((prev) => ({ ...prev, niche: item }))
                      }
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cp-onb-section">
                <label className="cp-field">
                  <span>Who watches it</span>
                  <input
                    type="text"
                    placeholder="Curious late-night viewers"
                    maxLength={120}
                    tabIndex={step === 0 ? 0 : -1}
                    value={profile.audience}
                    onChange={(e) =>
                      setProfile((prev) => ({ ...prev, audience: e.target.value }))
                    }
                  />
                </label>
                <div className="cp-onb-chips">
                  {AUDIENCE_SUGGESTIONS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      className="cp-onb-chip"
                      data-selected={profile.audience === item ? "true" : "false"}
                      tabIndex={step === 0 ? 0 : -1}
                      onClick={() =>
                        setProfile((prev) => ({ ...prev, audience: item }))
                      }
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Default tone</span>
                <div className="cp-onb-tone-grid" role="radiogroup" aria-label="Default tone">
                  {TONE_OPTIONS.map((item) => {
                    const selected = profile.tone === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 0 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({ ...prev, tone: item.label }))
                        }
                      >
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step 2: Pacing & schedule */}
            <section
              className="cp-onb-pane"
              data-active={step === 1 ? "true" : "false"}
              data-position={step === 1 ? "center" : step < 1 ? "right" : "left"}
              aria-hidden={step !== 1}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 2 · Rhythm</span>
                <h1>Set your length and pace.</h1>
                <p>
                  You can always change these per video before rendering starts.
                </p>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Default video length</span>
                <div
                  className="cp-onb-length-grid"
                  role="radiogroup"
                  aria-label="Default video length"
                >
                  {ALLOWED_LENGTHS.map((len) => {
                    const selected = profile.defaultLengthSeconds === len;
                    const overTrial = len > FREE_TRIAL_MAX_SECONDS;
                    return (
                      <button
                        key={len}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-length-pill"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 1 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            defaultLengthSeconds: len,
                          }))
                        }
                      >
                        <strong className="cp-tabular">{formatLengthLabel(len)}</strong>
                        <span>{overTrial ? "Paid / dev" : "Free trial"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Draft schedule</span>
                <div
                  className="cp-onb-freq-list"
                  role="radiogroup"
                  aria-label="Draft schedule"
                >
                  {FREQUENCY_OPTIONS.map((item) => {
                    const selected = profile.frequency === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-freq-row"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 1 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({ ...prev, frequency: item.value }))
                        }
                      >
                        <div>
                          <strong>{item.value}</strong>
                          <span>{item.hint}</span>
                        </div>
                        <i className="cp-onb-radio-dot" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step 3: Visual style */}
            <section
              className="cp-onb-pane"
              data-active={step === 2 ? "true" : "false"}
              data-position={step === 2 ? "center" : step < 2 ? "right" : "left"}
              aria-hidden={step !== 2}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 3 · Visual style</span>
                <h1>Pick your launch look.</h1>
                <p>
                  Four distinct storytelling looks ready at launch. Switch per clip anytime.
                </p>
              </div>

              <div
                className="cp-onb-style-grid"
                role="radiogroup"
                aria-label="Visual style"
              >
                {LAUNCH_STYLES.map((style) => {
                  const selected = profile.defaultStyleSlug === style.slug;
                  return (
                    <button
                      key={style.slug}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className="cp-onb-style-card"
                      data-selected={selected ? "true" : "false"}
                      tabIndex={step === 2 ? 0 : -1}
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          defaultStyleSlug: style.slug,
                        }))
                      }
                    >
                      <div className="cp-onb-style-media">
                        <img
                          src={style.previewImage}
                          alt={style.name}
                          className={
                            style.slug === "comic"
                              ? "cp-onb-style-img cp-onb-style-img-bleed"
                              : "cp-onb-style-img"
                          }
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                        <span className="cp-onb-style-check" aria-hidden="true">
                          {selected && (
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                              <path
                                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                      </div>
                      <div className="cp-onb-style-meta">
                        <strong>{style.name}</strong>
                        <span className="cp-tabular">
                          {style.creditMultiplier.toFixed(1)}× credits
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 4: Voice & review */}
            <section
              className="cp-onb-pane"
              data-active={step === 3 ? "true" : "false"}
              data-position={step === 3 ? "center" : "right"}
              aria-hidden={step !== 3}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 4 · Voice & review</span>
                <h1>Choose a voice and save.</h1>
                <p>
                  Preview pacing now. Real audio samples connect in Phase 2.
                </p>
              </div>

              <div
                className="cp-onb-voice-grid"
                role="radiogroup"
                aria-label="Narration voice"
              >
                {LAUNCH_VOICES.map((voice) => {
                  const selected = profile.defaultVoiceSlug === voice.slug;
                  const playing = previewVoice === voice.slug;
                  return (
                    <div
                      key={voice.slug}
                      className="cp-onb-voice-card"
                      data-selected={selected ? "true" : "false"}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-voice-select"
                        tabIndex={step === 3 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            defaultVoiceSlug: voice.slug,
                          }))
                        }
                      >
                        <div className="cp-onb-voice-top">
                          <strong>{voice.name}</strong>
                          <span
                            className="cp-onb-voice-tier"
                            data-premium={voice.premium ? "true" : "false"}
                          >
                            {voice.premium ? "Premium +2" : "Standard"}
                          </span>
                        </div>
                        <span className="cp-onb-voice-tone">{voice.tone}</span>
                      </button>

                      <div className="cp-onb-voice-foot">
                        <div className="cp-onb-bars" data-playing={playing ? "true" : "false"} aria-hidden="true">
                          {PREVIEW_BARS.map((h, i) => (
                            <span
                              key={i}
                              style={{
                                height: `${h}%`,
                                animationDelay: `${i * -0.16}s`,
                              }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          className="cp-onb-preview-btn"
                          tabIndex={step === 3 ? 0 : -1}
                          onClick={() =>
                            setPreviewVoice(playing ? null : voice.slug)
                          }
                        >
                          {playing ? "Stop preview" : "Timing preview"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Clean itemized credit estimate */}
              <div className="cp-onb-receipt">
                <div className="cp-onb-receipt-head">
                  <div>
                    <span className="cp-onb-receipt-label">Estimated per clip</span>
                    <div className="cp-onb-receipt-total cp-tabular">
                      {estimate.totalCredits}{" "}
                      <span>{estimate.totalCredits === 1 ? "credit" : "credits"}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="cp-onb-edit-btn"
                    tabIndex={step === 3 ? 0 : -1}
                    onClick={() => goToStep(0)}
                  >
                    Edit brief
                  </button>
                </div>

                <div className="cp-onb-receipt-bar" aria-hidden="true">
                  <span
                    className="cp-onb-seg-base"
                    style={{ width: `${(estimate.blocks / maxBar) * 100}%` }}
                  />
                  {estimate.styleExtra > 0 && (
                    <span
                      className="cp-onb-seg-style"
                      style={{ width: `${(estimate.styleExtra / maxBar) * 100}%` }}
                    />
                  )}
                  {estimate.voiceSurcharge > 0 && (
                    <span
                      className="cp-onb-seg-voice"
                      style={{ width: `${(estimate.voiceSurcharge / maxBar) * 100}%` }}
                    />
                  )}
                </div>

                <div className="cp-onb-receipt-rows">
                  <div>
                    <span>
                      Base clip ({formatLengthLabel(profile.defaultLengthSeconds)})
                    </span>
                    <strong className="cp-tabular">{estimate.blocks}</strong>
                  </div>
                  <div>
                    <span>Style ({selectedStyle.name})</span>
                    <strong className="cp-tabular">+{estimate.styleExtra}</strong>
                  </div>
                  <div>
                    <span>Voice ({selectedVoice.name})</span>
                    <strong className="cp-tabular">+{estimate.voiceSurcharge}</strong>
                  </div>
                </div>

                <div className="cp-onb-summary-line">
                  <span>{profile.niche || "No niche yet"}</span>
                  <span>{profile.audience || "No audience yet"}</span>
                  <span>{profile.tone}</span>
                  <span>{profile.frequency}</span>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Clean anchored bottom navigation */}
      {!loadingInitial && (
        <footer className="cp-onb-footer">
          <div className="cp-wrap cp-onb-footer-inner">
            <button
              type="button"
              className="cp-btn-ghost"
              onClick={handleBack}
              disabled={step === 0 || saving}
              style={{ visibility: step === 0 ? "hidden" : "visible" }}
            >
              Back
            </button>

            <div className="cp-onb-dots" aria-hidden="true">
              {STEPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="cp-onb-dot"
                  data-active={step === item.id ? "true" : "false"}
                  data-done={item.id < step ? "true" : "false"}
                  onClick={() => {
                    if (item.id <= step) goToStep(item.id);
                  }}
                  tabIndex={-1}
                />
              ))}
            </div>

            {step < STEPS.length - 1 ? (
              <button type="button" className="cp-btn" onClick={handleNext}>
                <span>Continue</span>
                <i aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="cp-btn"
                onClick={handleFinish}
                disabled={saving}
              >
                <span>{saving ? "Saving..." : "Save studio"}</span>
                <i aria-hidden="true" />
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}

function LiveOnboardingFlow() {
  const router = useRouter();
  const savedProfile = useQuery(getMyProfileRef, {});
  const saveProfile = useMutation(saveProfileRef);

  return (
    <OnboardingFlowView
      configured={true}
      initialProfile={savedProfile}
      loadingInitial={savedProfile === undefined}
      onSave={async (profile) => {
        await saveProfile({
          niche: profile.niche,
          audience: profile.audience,
          tone: profile.tone,
          defaultLengthSeconds: profile.defaultLengthSeconds,
          frequency: profile.frequency,
          defaultStyleSlug: profile.defaultStyleSlug,
          defaultVoiceSlug: profile.defaultVoiceSlug,
        });
        router.push("/app");
      }}
    />
  );
}

export function OnboardingFlow() {
  const configured = useConvexConfigured();
  if (!configured) {
    return <OnboardingFlowView configured={false} />;
  }
  return (
    <ConvexQueryBoundary>
      <LiveOnboardingFlow />
    </ConvexQueryBoundary>
  );
}
