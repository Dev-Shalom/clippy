"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type KeyboardEvent } from "react";
import { ThemeToggle } from "@/app/theme-toggle";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import { Mark } from "@/components/Logo";
import {
  ALLOWED_LENGTHS,
  AUDIENCE_SUGGESTIONS,
  AVOID_SUGGESTIONS,
  CAPTION_STYLES,
  CONTENT_GOALS,
  DEFAULT_PROFILE,
  ENDING_STYLES,
  FREE_TRIAL_MAX_SECONDS,
  FREQUENCY_OPTIONS,
  HOOK_STYLES,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  NARRATION_PACES,
  NICHE_SUGGESTIONS,
  TONE_OPTIONS,
  clearLocalStudioPreferences,
  computeCreditCost,
  formatLengthLabel,
  getStyleBySlug,
  getSubTopicSuggestions,
  getVoiceBySlug,
  mergeServerAndLocalProfile,
  saveLocalStudioPreferences,
  type StudioProfile,
} from "@/lib/onboarding";
import {
  buildVoiceSampleLine,
  isSpeechSupported,
  speakText,
  stopSpeaking,
  waitForVoices,
} from "@/lib/voiceEngine";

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
    subTopics: string[];
    contentGoal: string;
    hookStyle: string;
    endingStyle: string;
    avoidTopics: string[];
    inspirationNote: string;
    narrationPace: string;
    captionStyle: string;
    preferredDeviceVoice: string;
  },
  string
>("users:saveProfile");

const saveProfileBaseRef = makeFunctionReference<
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

function isExtraFieldValidatorError(err: unknown): boolean {
  const raw =
    err && typeof err === "object" && "data" in err && typeof (err as { data?: unknown }).data === "string"
      ? (err as { data: string }).data
      : err instanceof Error
        ? err.message
        : String(err ?? "");
  const lower = raw.toLowerCase();
  return (
    lower.includes("argumentvalidationerror") ||
    lower.includes("extra field") ||
    lower.includes("not in the validator")
  );
}

const STEPS = [
  { id: 0, label: "Brief" },
  { id: 1, label: "Hooks" },
  { id: 2, label: "Guardrails" },
  { id: 3, label: "Rhythm" },
  { id: 4, label: "Style" },
  { id: 5, label: "Voice" },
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
  if (lower.includes("could not find public function")) {
    return "Convex needs a quick sync for the new onboarding fields. Run npx convex dev inside web/ and try again.";
  }
  if (lower.includes("argumentvalidationerror") || lower.includes("extra field")) {
    return "Your live Convex backend is on the older profile schema. Run npx convex dev (or npx convex deploy) inside web/ to sync it.";
  }
  return "Could not save your setup right now. Check your connection and try again.";
}

interface OnboardingViewProps {
  configured: boolean;
  initialProfile?: StudioProfile | null;
  loadingInitial?: boolean;
  onSave?: (profile: StudioProfile) => Promise<void>;
}

function toggleTag(list: string[], value: string, maxItems = 12): string[] {
  const clean = value.trim();
  if (!clean) return list;
  const exists = list.some((item) => item.toLowerCase() === clean.toLowerCase());
  if (exists) {
    return list.filter((item) => item.toLowerCase() !== clean.toLowerCase());
  }
  if (list.length >= maxItems) return list;
  return [...list, clean];
}

function addCustomTag(list: string[], raw: string, maxItems = 12): string[] {
  const clean = raw.trim().slice(0, 60);
  if (!clean) return list;
  if (list.some((item) => item.toLowerCase() === clean.toLowerCase())) return list;
  if (list.length >= maxItems) return list;
  return [...list, clean];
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
  const [customSubTopic, setCustomSubTopic] = useState("");
  const [customAvoid, setCustomAvoid] = useState("");
  const [previewVoice, setPreviewVoice] = useState<string | null>(null);
  const [activeDeviceLabel, setActiveDeviceLabel] = useState<string | null>(null);
  const [deviceVoices, setDeviceVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speechReady, setSpeechReady] = useState(true);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (hydratedFromServer || !initialProfile) return;
    setProfile(mergeServerAndLocalProfile(initialProfile));
    setHydratedFromServer(true);
  }, [initialProfile, hydratedFromServer]);

  useEffect(() => {
    const supported = isSpeechSupported();
    setSpeechReady(supported);
    if (!supported) return;
    let active = true;
    void waitForVoices(1200).then((voices) => {
      if (!active) return;
      setDeviceVoices(voices);
    });
    return () => {
      active = false;
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (step !== 5 && previewVoice) {
      stopSpeaking();
      setPreviewVoice(null);
      setActiveDeviceLabel(null);
    }
  }, [step, previewVoice]);

  const subTopicSuggestions = getSubTopicSuggestions(profile.niche);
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
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
      goToStep(step + 1);
    }
  }

  function handleBack() {
    setError(null);
    setNotice(null);
    if (step > 0) goToStep(step - 1);
  }

  function handleVoicePreview(slug: string) {
    setVoiceNote(null);
    if (previewVoice === slug) {
      stopSpeaking();
      setPreviewVoice(null);
      setActiveDeviceLabel(null);
      return;
    }

    setPreviewVoice(slug);
    const line = buildVoiceSampleLine({
      voiceSlug: slug,
      niche: profile.niche,
      tone: profile.tone,
    });

    speakText({
      text: line,
      voiceSlug: slug,
      pace: profile.narrationPace,
      preferredDeviceVoice: profile.preferredDeviceVoice,
      onStart: (deviceName) => setActiveDeviceLabel(deviceName),
      onEnd: () => {
        setPreviewVoice(null);
        setActiveDeviceLabel(null);
      },
      onUnavailable: (reason) => {
        setPreviewVoice(null);
        setActiveDeviceLabel(null);
        setVoiceNote(reason);
      },
    });
  }

  function handleAddSubTopic() {
    const next = addCustomTag(profile.subTopics, customSubTopic, 12);
    setProfile((prev) => ({ ...prev, subTopics: next }));
    setCustomSubTopic("");
  }

  function handleAddAvoidTopic() {
    const next = addCustomTag(profile.avoidTopics, customAvoid, 12);
    setProfile((prev) => ({ ...prev, avoidTopics: next }));
    setCustomAvoid("");
  }

  function handleSubTopicKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddSubTopic();
    }
  }

  function handleAvoidKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddAvoidTopic();
    }
  }

  async function handleFinish() {
    setError(null);
    setNotice(null);
    stopSpeaking();
    setPreviewVoice(null);

    if (!profile.niche.trim() || !profile.audience.trim()) {
      goToStep(0);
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
        inspirationNote: profile.inspirationNote.trim(),
      });
    } catch (err) {
      setError(mapProfileError(err));
      setSaving(false);
    }
  }

  function getPanePosition(paneIndex: number): "left" | "center" | "right" {
    if (step === paneIndex) return "center";
    return paneIndex < step ? "left" : "right";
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
            {/* Step 1: Channel brief & sub-topics */}
            <section
              className="cp-onb-pane"
              data-active={step === 0 ? "true" : "false"}
              data-position={getPanePosition(0)}
              aria-hidden={step !== 0}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 1 · Channel brief</span>
                <h1>What does your channel make?</h1>
                <p>
                  Share your focus and favorite angles so Clipply suggests stories that actually fit your channel.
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
                <span className="cp-onb-group-label">
                  Sub-topics you want more of ({profile.subTopics.length} selected)
                </span>
                <div className="cp-onb-chips">
                  {subTopicSuggestions.map((item) => {
                    const selected = profile.subTopics.some(
                      (tag) => tag.toLowerCase() === item.toLowerCase()
                    );
                    return (
                      <button
                        key={item}
                        type="button"
                        className="cp-onb-chip"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 0 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            subTopics: toggleTag(prev.subTopics, item),
                          }))
                        }
                      >
                        {item}
                      </button>
                    );
                  })}
                  {profile.subTopics
                    .filter(
                      (tag) =>
                        !subTopicSuggestions.some(
                          (s) => s.toLowerCase() === tag.toLowerCase()
                        )
                    )
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        className="cp-onb-chip"
                        data-selected="true"
                        tabIndex={step === 0 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            subTopics: toggleTag(prev.subTopics, custom),
                          }))
                        }
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>
                <div className="cp-onb-tag-add">
                  <input
                    type="text"
                    placeholder="Add a custom angle, like lighthouses or cold cases"
                    maxLength={60}
                    tabIndex={step === 0 ? 0 : -1}
                    value={customSubTopic}
                    onChange={(e) => setCustomSubTopic(e.target.value)}
                    onKeyDown={handleSubTopicKeyDown}
                  />
                  <button
                    type="button"
                    className="cp-onb-add-btn"
                    tabIndex={step === 0 ? 0 : -1}
                    onClick={handleAddSubTopic}
                    disabled={!customSubTopic.trim()}
                  >
                    Add
                  </button>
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
            </section>

            {/* Step 2: Goal, tone, hooks & endings */}
            <section
              className="cp-onb-pane"
              data-active={step === 1 ? "true" : "false"}
              data-position={getPanePosition(1)}
              aria-hidden={step !== 1}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 2 · Storytelling</span>
                <h1>How should drafts open and land?</h1>
                <p>
                  These choices shape every generated topic idea, opening hook, and final sentence.
                </p>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Primary goal</span>
                <div className="cp-onb-tone-grid" role="radiogroup" aria-label="Primary goal">
                  {CONTENT_GOALS.map((item) => {
                    const selected = profile.contentGoal === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 1 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({ ...prev, contentGoal: item.label }))
                        }
                      >
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
                      </button>
                    );
                  })}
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
                        tabIndex={step === 1 ? 0 : -1}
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

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Opening hook style</span>
                <div className="cp-onb-tone-grid" role="radiogroup" aria-label="Opening hook style">
                  {HOOK_STYLES.map((item) => {
                    const selected = profile.hookStyle === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 1 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({ ...prev, hookStyle: item.label }))
                        }
                      >
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Preferred ending</span>
                <div className="cp-onb-tone-grid" role="radiogroup" aria-label="Preferred ending">
                  {ENDING_STYLES.map((item) => {
                    const selected = profile.endingStyle === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 1 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({ ...prev, endingStyle: item.label }))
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

            {/* Step 3: Guardrails & direction note */}
            <section
              className="cp-onb-pane"
              data-active={step === 2 ? "true" : "false"}
              data-position={getPanePosition(2)}
              aria-hidden={step !== 2}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 3 · Guardrails</span>
                <h1>What should Clipply skip?</h1>
                <p>
                  Keep drafts strictly inside your comfort zone. We filter out avoided topics when generating ideas.
                </p>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">
                  Topics or styles to avoid ({profile.avoidTopics.length} selected)
                </span>
                <div className="cp-onb-chips">
                  {AVOID_SUGGESTIONS.map((item) => {
                    const selected = profile.avoidTopics.some(
                      (tag) => tag.toLowerCase() === item.toLowerCase()
                    );
                    return (
                      <button
                        key={item}
                        type="button"
                        className="cp-onb-chip"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 2 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            avoidTopics: toggleTag(prev.avoidTopics, item),
                          }))
                        }
                      >
                        {item}
                      </button>
                    );
                  })}
                  {profile.avoidTopics
                    .filter(
                      (tag) =>
                        !AVOID_SUGGESTIONS.some(
                          (s) => s.toLowerCase() === tag.toLowerCase()
                        )
                    )
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        className="cp-onb-chip"
                        data-selected="true"
                        tabIndex={step === 2 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            avoidTopics: toggleTag(prev.avoidTopics, custom),
                          }))
                        }
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>

                <div className="cp-onb-tag-add">
                  <input
                    type="text"
                    placeholder="Add a topic to avoid"
                    maxLength={60}
                    tabIndex={step === 2 ? 0 : -1}
                    value={customAvoid}
                    onChange={(e) => setCustomAvoid(e.target.value)}
                    onKeyDown={handleAvoidKeyDown}
                  />
                  <button
                    type="button"
                    className="cp-onb-add-btn"
                    tabIndex={step === 2 ? 0 : -1}
                    onClick={handleAddAvoidTopic}
                    disabled={!customAvoid.trim()}
                  >
                    Add
                  </button>
                </div>
              </div>

              <div className="cp-onb-section">
                <label className="cp-field">
                  <span>Optional channel feel note</span>
                  <textarea
                    rows={4}
                    maxLength={320}
                    tabIndex={step === 2 ? 0 : -1}
                    placeholder="Example: Quiet late-night pacing, concrete dates and numbers, no loud intro lines."
                    value={profile.inspirationNote}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        inspirationNote: e.target.value,
                      }))
                    }
                  />
                </label>
                <span className="cp-onb-helper-text cp-tabular">
                  {profile.inspirationNote.length} / 320 characters
                </span>
              </div>
            </section>

            {/* Step 4: Pacing, schedule & caption style */}
            <section
              className="cp-onb-pane"
              data-active={step === 3 ? "true" : "false"}
              data-position={getPanePosition(3)}
              aria-hidden={step !== 3}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 4 · Rhythm</span>
                <h1>Set length, pace, and captions.</h1>
                <p>
                  You can adjust any of these per draft inside the studio before rendering.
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
                        tabIndex={step === 3 ? 0 : -1}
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
                <span className="cp-onb-group-label">Narration pace</span>
                <div className="cp-onb-pace-grid" role="radiogroup" aria-label="Narration pace">
                  {NARRATION_PACES.map((item) => {
                    const selected = profile.narrationPace === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 3 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            narrationPace: item.label,
                          }))
                        }
                      >
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="cp-onb-section">
                <span className="cp-onb-group-label">Caption style</span>
                <div className="cp-onb-pace-grid" role="radiogroup" aria-label="Caption style">
                  {CAPTION_STYLES.map((item) => {
                    const selected = profile.captionStyle === item.label;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className="cp-onb-option-card"
                        data-selected={selected ? "true" : "false"}
                        tabIndex={step === 3 ? 0 : -1}
                        onClick={() =>
                          setProfile((prev) => ({
                            ...prev,
                            captionStyle: item.label,
                          }))
                        }
                      >
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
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
                        tabIndex={step === 3 ? 0 : -1}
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

            {/* Step 5: Visual style */}
            <section
              className="cp-onb-pane"
              data-active={step === 4 ? "true" : "false"}
              data-position={getPanePosition(4)}
              aria-hidden={step !== 4}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 5 · Visual style</span>
                <h1>Pick your launch look.</h1>
                <p>
                  Four distinct storytelling looks ready right now. Switch per draft anytime.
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
                      tabIndex={step === 4 ? 0 : -1}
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

            {/* Step 6: Real playable voice preview & review */}
            <section
              className="cp-onb-pane"
              data-active={step === 5 ? "true" : "false"}
              data-position={getPanePosition(5)}
              aria-hidden={step !== 5}
            >
              <div className="cp-onb-head">
                <span className="cp-legal-kicker">Step 6 · Voice & review</span>
                <h1>Listen to your voices and save.</h1>
                <p>
                  Play each profile out loud using your browser&apos;s free built-in voice engine. Studio cloud voices drop in later alongside billing.
                </p>
              </div>

              {!speechReady && (
                <div className="cp-auth-notice" role="status">
                  This browser does not provide built-in speech playback. Pick a voice profile below and preview it later on a modern desktop or mobile browser.
                </div>
              )}

              {voiceNote && (
                <div className="cp-auth-notice" role="status">
                  {voiceNote}
                </div>
              )}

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
                        tabIndex={step === 5 ? 0 : -1}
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
                        <div
                          className="cp-onb-bars"
                          data-playing={playing ? "true" : "false"}
                          aria-hidden="true"
                        >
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
                          tabIndex={step === 5 ? 0 : -1}
                          onClick={() => handleVoicePreview(voice.slug)}
                          disabled={!speechReady}
                        >
                          {playing ? "Stop voice" : "Play voice"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeDeviceLabel && (
                <p className="cp-onb-helper-text">
                  Playing with device voice: {activeDeviceLabel} ({profile.narrationPace.toLowerCase()} pace).
                </p>
              )}

              {deviceVoices.length > 1 && (
                <div className="cp-onb-section">
                  <label className="cp-field">
                    <span>Optional device voice override (free test mode)</span>
                    <select
                      className="cp-onb-select"
                      tabIndex={step === 5 ? 0 : -1}
                      value={profile.preferredDeviceVoice}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          preferredDeviceVoice: e.target.value,
                        }))
                      }
                    >
                      <option value="">Automatic match for selected profile</option>
                      {deviceVoices.map((v) => (
                        <option key={`${v.name}-${v.lang}`} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {/* Clean itemized credit estimate & clickable jump summary */}
              <div className="cp-onb-receipt">
                <div className="cp-onb-receipt-head">
                  <div>
                    <span className="cp-onb-receipt-label">Future credit estimate per clip</span>
                    <div className="cp-onb-receipt-total cp-tabular">
                      {estimate.totalCredits}{" "}
                      <span>{estimate.totalCredits === 1 ? "credit" : "credits"}</span>
                    </div>
                  </div>
                  <span className="cp-onb-free-tag">Free test mode active</span>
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
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(0)}
                  >
                    {profile.niche || "Add niche"}
                  </button>
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(1)}
                  >
                    {profile.hookStyle}
                  </button>
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(1)}
                  >
                    {profile.tone}
                  </button>
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(2)}
                  >
                    {profile.avoidTopics.length > 0
                      ? `Avoids ${profile.avoidTopics.length}`
                      : "No guardrails"}
                  </button>
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(3)}
                  >
                    {profile.narrationPace}
                  </button>
                  <button
                    type="button"
                    className="cp-onb-jump-pill"
                    tabIndex={step === 5 ? 0 : -1}
                    onClick={() => goToStep(3)}
                  >
                    {profile.captionStyle}
                  </button>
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
                <span>{saving ? "Saving..." : "Save & open studio"}</span>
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
  const { isAuthenticated, isLoading } = useConvexAuth();
  const savedProfile = useQuery(getMyProfileRef, isAuthenticated ? {} : "skip");
  const saveProfile = useMutation(saveProfileRef);
  const saveProfileBase = useMutation(saveProfileBaseRef);

  if (!isLoading && !isAuthenticated) {
    return (
      <div className="cp-onb-shell">
        <header className="cp-onb-topbar">
          <div className="cp-wrap cp-onb-topbar-inner">
            <Link className="cp-brand" href="/">
              <Mark size={25} rec />
              <span>clipply</span>
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main className="cp-wrap cp-onb-main">
          <div className="cp-status-card cp-studio-empty">
            <span className="cp-legal-kicker">Session expired</span>
            <h1>Sign in to save your setup.</h1>
            <p>
              Your sign-in session is no longer active. Sign back in to finish setting up your studio.
            </p>
            <div className="cp-status-actions">
              <Link className="cp-btn" href="/login">
                <span>Sign in</span>
                <i aria-hidden="true" />
              </Link>
              <Link className="cp-btn-ghost" href="/signup">
                Create account
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <OnboardingFlowView
      configured={true}
      initialProfile={savedProfile}
      loadingInitial={isLoading || savedProfile === undefined}
      onSave={async (profile) => {
        try {
          await saveProfile({
            niche: profile.niche,
            audience: profile.audience,
            tone: profile.tone,
            defaultLengthSeconds: profile.defaultLengthSeconds,
            frequency: profile.frequency,
            defaultStyleSlug: profile.defaultStyleSlug,
            defaultVoiceSlug: profile.defaultVoiceSlug,
            subTopics: profile.subTopics,
            contentGoal: profile.contentGoal,
            hookStyle: profile.hookStyle,
            endingStyle: profile.endingStyle,
            avoidTopics: profile.avoidTopics,
            inspirationNote: profile.inspirationNote,
            narrationPace: profile.narrationPace,
            captionStyle: profile.captionStyle,
            preferredDeviceVoice: profile.preferredDeviceVoice,
          });
          clearLocalStudioPreferences();
        } catch (err) {
          if (!isExtraFieldValidatorError(err)) {
            throw err;
          }
          // Backwards-compatibility bridge while the live Convex deployment still
          // validates only the original 7 profile fields.
          await saveProfileBase({
            niche: profile.niche,
            audience: profile.audience,
            tone: profile.tone,
            defaultLengthSeconds: profile.defaultLengthSeconds,
            frequency: profile.frequency,
            defaultStyleSlug: profile.defaultStyleSlug,
            defaultVoiceSlug: profile.defaultVoiceSlug,
          });
          saveLocalStudioPreferences(profile);
        }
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
