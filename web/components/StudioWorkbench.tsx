"use client";

import { useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import { useEffect, useMemo, useRef, useState } from "react";
import { useConvexConfigured } from "@/components/ConvexClientProvider";
import { ConvexQueryBoundary } from "@/components/ConvexQueryBoundary";
import {
  ALLOWED_LENGTHS,
  CAPTION_STYLES,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  computeCreditCost,
  formatLengthLabel,
  getStyleBySlug,
  getVoiceBySlug,
  type StudioProfile,
} from "@/lib/onboarding";
import type {
  ApprovalEmailPreview,
  PipelineCostBreakdown,
  PipelineJobStep,
  PipelineRunResult,
  StageProviderInfo,
} from "@/lib/providers/types";
import {
  generateStoryboard,
  generateTopicIdeas,
  type Storyboard,
} from "@/lib/storyEngine";
import { buildSrt } from "@/lib/subtitles";
import {
  isVideoRenderSupported,
  renderStoryboardVideo,
  type RenderedVideoResult,
} from "@/lib/videoRenderer";
import {
  buildVoiceSampleLine,
  createAmbientBed,
  isSpeechSupported,
  speakText,
  stopSpeaking,
  type AmbientBedHandle,
} from "@/lib/voiceEngine";

interface VideoListItem {
  id: string;
  topic: string;
  lengthSeconds: number;
  status: string;
  creditCost: number;
  createdAt: number;
  updatedAt: number;
}

const listMyVideosRef = makeFunctionReference<
  "query",
  Record<string, never>,
  VideoListItem[]
>("videos:listMyVideos");

const createFreeDraftRef = makeFunctionReference<
  "mutation",
  {
    topic: string;
    styleSlug: string;
    voiceSlug: string;
    lengthSeconds: number;
  },
  { id: string; creditCost: number; status: string }
>("videos:createFreeDraft");

const approveDraftRef = makeFunctionReference<
  "mutation",
  { videoId: string },
  { ok: boolean }
>("videos:approveDraft");

const recordPipelineRunRef = makeFunctionReference<
  "mutation",
  {
    videoId: string;
    steps: {
      step: string;
      attempts: number;
      log: string;
      startedAt: number;
      finishedAt?: number;
    }[];
  },
  { ok: boolean; count: number }
>("videos:recordPipelineRun");

const PIPELINE_STAGES = [
  "Scripting",
  "Voicing",
  "Storyboard",
  "Rendering",
  "Ready",
] as const;

function slugifyFilename(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "clipply-draft"
  );
}

function formatDateShort(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Draft";
  }
}

function DraftHistoryList({
  onPickTopic,
}: {
  onPickTopic: (topic: string) => void;
}) {
  const videos = useQuery(listMyVideosRef, {});

  if (videos === undefined) {
    return <p className="cp-wb-muted">Loading saved drafts...</p>;
  }

  if (videos.length === 0) {
    return (
      <p className="cp-wb-muted">
        No saved drafts yet. Generate your first free draft above to keep a record here.
      </p>
    );
  }

  return (
    <div className="cp-wb-history-list">
      {videos.map((item) => (
        <article key={item.id} className="cp-wb-history-row">
          <div className="cp-wb-history-main">
            <strong>{item.topic}</strong>
            <span className="cp-tabular">
              {formatLengthLabel(item.lengthSeconds)} · {formatDateShort(item.createdAt)} ·{" "}
              {item.creditCost} est. credits
            </span>
          </div>
          <div className="cp-wb-history-actions">
            <span className="cp-wb-status-tag" data-status={item.status}>
              {item.status}
            </span>
            <button
              type="button"
              className="cp-wb-link-btn"
              onClick={() => onPickTopic(item.topic)}
            >
              Use topic
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

interface WorkbenchInnerProps {
  profile: StudioProfile;
  canSyncConvex: boolean;
  onSaveDraftMeta?: (args: {
    topic: string;
    styleSlug: string;
    voiceSlug: string;
    lengthSeconds: number;
  }) => Promise<{ id: string }>;
  onApproveDraftMeta?: (videoId: string) => Promise<void>;
  onRecordJobSteps?: (
    videoId: string,
    steps: {
      step: string;
      attempts: number;
      log: string;
      startedAt: number;
      finishedAt?: number;
    }[]
  ) => Promise<void>;
}

function WorkbenchInner({
  profile,
  canSyncConvex,
  onSaveDraftMeta,
  onApproveDraftMeta,
  onRecordJobSteps,
}: WorkbenchInnerProps) {
  const initialIdeas = useMemo(() => generateTopicIdeas(profile, 4), [profile]);
  const [ideas, setIdeas] = useState<string[]>(initialIdeas);
  const [seenIdeas, setSeenIdeas] = useState<string[]>(initialIdeas);
  const [topic, setTopic] = useState(initialIdeas[0] ?? "");
  const [styleSlug, setStyleSlug] = useState(profile.defaultStyleSlug);
  const [voiceSlug, setVoiceSlug] = useState(profile.defaultVoiceSlug);
  const [lengthSeconds, setLengthSeconds] = useState(profile.defaultLengthSeconds);
  const [captionStyle, setCaptionStyle] = useState(profile.captionStyle);
  const [includeAmbient, setIncludeAmbient] = useState(true);

  const [pipelineIndex, setPipelineIndex] = useState(-1);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderLabel, setRenderLabel] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [storyboard, setStoryboard] = useState<Storyboard | null>(null);
  const [renderedVideo, setRenderedVideo] = useState<RenderedVideoResult | null>(null);
  const [srtContent, setSrtContent] = useState<string | null>(null);
  const [jobSteps, setJobSteps] = useState<PipelineJobStep[]>([]);
  const [providerList, setProviderList] = useState<StageProviderInfo[]>([]);
  const [costBreakdown, setCostBreakdown] = useState<PipelineCostBreakdown | null>(null);
  const [emailPreview, setEmailPreview] = useState<ApprovalEmailPreview | null>(null);
  const [savedVideoId, setSavedVideoId] = useState<string | null>(null);
  const [approved, setApproved] = useState(false);
  const [approving, setApproving] = useState(false);

  const [previewMode, setPreviewMode] = useState<"video" | "narrated">("video");
  const [narratingSceneIdx, setNarratingSceneIdx] = useState<number | null>(null);
  const [voicePreviewing, setVoicePreviewing] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [renderSupported, setRenderSupported] = useState(true);

  const abortRef = useRef<AbortController | null>(null);
  const videoUrlRef = useRef<string | null>(null);
  const ambientCtxRef = useRef<AudioContext | null>(null);
  const ambientHandleRef = useRef<AmbientBedHandle | null>(null);
  const narratingRef = useRef(false);

  useEffect(() => {
    setSpeechSupported(isSpeechSupported());
    setRenderSupported(isVideoRenderSupported());
    return () => {
      abortRef.current?.abort();
      stopSpeaking();
      stopAmbientPreview();
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
      }
    };
  }, []);

  function stopAmbientPreview() {
    ambientHandleRef.current?.stop();
    ambientHandleRef.current = null;
    if (ambientCtxRef.current && ambientCtxRef.current.state !== "closed") {
      void ambientCtxRef.current.close().catch(() => undefined);
    }
    ambientCtxRef.current = null;
  }

  function startAmbientPreview(activeVoiceSlug: string) {
    stopAmbientPreview();
    if (!includeAmbient) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = new AudioCtx();
      ambientCtxRef.current = ctx;
      ambientHandleRef.current = createAmbientBed(ctx, {
        voiceSlug: activeVoiceSlug,
        gainLevel: 0.032,
        connectToSpeakers: true,
      });
    } catch {
      ambientCtxRef.current = null;
      ambientHandleRef.current = null;
    }
  }

  function stopNarratedPlayback() {
    narratingRef.current = false;
    stopSpeaking();
    stopAmbientPreview();
    setNarratingSceneIdx(null);
  }

  const selectedStyle = getStyleBySlug(styleSlug);
  const selectedVoice = getVoiceBySlug(voiceSlug);
  const estimate = computeCreditCost({
    lengthSeconds,
    creditMultiplier: selectedStyle.creditMultiplier,
    premiumVoice: selectedVoice.premium,
  });

  function handleRefreshIdeas() {
    const next = generateTopicIdeas(profile, 4, seenIdeas);
    if (next.length > 0) {
      setIdeas(next);
      setSeenIdeas((prev) => [...prev, ...next]);
    } else {
      const reset = generateTopicIdeas(profile, 4);
      setIdeas(reset);
      setSeenIdeas(reset);
    }
  }

  function handleTestVoice() {
    stopNarratedPlayback();
    if (voicePreviewing) {
      setVoicePreviewing(false);
      return;
    }
    setVoicePreviewing(true);
    speakText({
      text: buildVoiceSampleLine({
        voiceSlug,
        niche: profile.niche,
        tone: profile.tone,
      }),
      voiceSlug,
      pace: profile.narrationPace,
      preferredDeviceVoice: profile.preferredDeviceVoice,
      onEnd: () => setVoicePreviewing(false),
      onUnavailable: (reason) => {
        setVoicePreviewing(false);
        setError(reason);
      },
    });
  }

  async function runRender(nextBoard: Storyboard, saveRecord: boolean) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    stopNarratedPlayback();
    setVoicePreviewing(false);
    setError(null);
    setSyncNotice(null);
    setIsGenerating(true);
    setApproved(false);
    setRenderProgress(0.08);
    setRenderLabel("Running server pipeline");
    setPipelineIndex(0);

    try {
      let activeBoard = nextBoard;
      let latestSteps: PipelineJobStep[] = [];

      // Run Phase 2 server pipeline (falls back locally if offline/unauthenticated).
      try {
        const res = await fetch("/api/pipeline/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: nextBoard.title,
            profile,
            styleSlug: nextBoard.styleSlug,
            voiceSlug: nextBoard.voiceSlug,
            lengthSeconds: nextBoard.totalDurationSec,
            captionStyle,
            includeAmbientBed: includeAmbient,
            existingScenes: saveRecord ? undefined : nextBoard.scenes,
          }),
          signal: controller.signal,
        });

        if (res.ok) {
          const data = (await res.json()) as PipelineRunResult;
          activeBoard = data.storyboard;
          latestSteps = data.jobSteps;
          setSrtContent(data.subtitles.srt);
          setJobSteps(data.jobSteps);
          setProviderList(data.providers);
          setCostBreakdown(data.costs);
          setEmailPreview(data.emailPreview);
        } else {
          setSrtContent(buildSrt(activeBoard.scenes));
        }
      } catch {
        setSrtContent(buildSrt(activeBoard.scenes));
      }

      setPipelineIndex(1);
      setRenderProgress(0.2);
      setRenderLabel("Preparing narration cues and subtitles");
      await new Promise((r) => window.setTimeout(r, 180));

      setPipelineIndex(2);
      setRenderProgress(0.3);
      setRenderLabel("Arranging storyboard frames");
      setStoryboard(activeBoard);

      if (saveRecord && canSyncConvex && onSaveDraftMeta) {
        try {
          const saved = await onSaveDraftMeta({
            topic: activeBoard.title,
            styleSlug: activeBoard.styleSlug,
            voiceSlug: activeBoard.voiceSlug,
            lengthSeconds: activeBoard.totalDurationSec,
          });
          setSavedVideoId(saved.id);
          if (onRecordJobSteps && latestSteps.length > 0) {
            try {
              await onRecordJobSteps(
                saved.id,
                latestSteps.map((s) => ({
                  step: s.step,
                  attempts: 1,
                  log: `[${s.mode}:${s.providerId}] ${s.log}`,
                  startedAt: s.startedAt,
                  finishedAt: s.finishedAt,
                }))
              );
            } catch {
              // Ignore if Convex deployment has not yet pushed recordPipelineRun.
            }
          }
        } catch {
          setSavedVideoId(null);
          setSyncNotice(
            "Draft rendered locally. Run npx convex dev inside web/ to save draft history to your account."
          );
        }
      }

      setPipelineIndex(3);
      if (isVideoRenderSupported()) {
        const result = await renderStoryboardVideo({
          title: activeBoard.title,
          scenes: activeBoard.scenes,
          styleSlug: activeBoard.styleSlug,
          voiceSlug: activeBoard.voiceSlug,
          captionStyle,
          includeAmbientBed: includeAmbient,
          signal: controller.signal,
          onProgress: (ratio, stage) => {
            setRenderProgress(0.34 + ratio * 0.64);
            setRenderLabel(stage);
          },
        });

        if (videoUrlRef.current) {
          URL.revokeObjectURL(videoUrlRef.current);
        }
        videoUrlRef.current = result.url;
        setRenderedVideo(result);
        setPreviewMode("video");
      } else {
        setRenderedVideo(null);
        setPreviewMode("narrated");
        setSyncNotice(
          "This browser cannot encode canvas video files. Use narrated preview below to watch and hear every scene."
        );
      }

      setPipelineIndex(4);
      setRenderProgress(1);
      setRenderLabel("Draft ready");
    } catch (err) {
      if (err instanceof Error && err.message === "Render cancelled.") return;
      setError(
        err instanceof Error
          ? err.message
          : "Could not render this draft right now. Try again."
      );
      setPipelineIndex(-1);
    } finally {
      setIsGenerating(false);
    }
  }

  function handleDownloadSrt() {
    if (!storyboard) return;
    const text = srtContent ?? buildSrt(storyboard.scenes);
    const blob = new Blob([text], { type: "application/x-subrip;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${slugifyFilename(storyboard.title)}.srt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  async function handleGenerate() {
    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      setError("Pick a suggested topic or type your own first.");
      return;
    }

    const nextBoard = generateStoryboard(cleanTopic, profile, {
      styleSlug,
      voiceSlug,
      lengthSeconds,
    });
    await runRender(nextBoard, true);
  }

  async function handleRerender() {
    if (!storyboard) return;
    const updated: Storyboard = {
      ...storyboard,
      styleSlug,
      voiceSlug,
      fullScript: storyboard.scenes.map((s) => s.narration).join(" "),
    };
    await runRender(updated, false);
  }

  function handleSceneNarrationChange(sceneId: string, value: string) {
    setStoryboard((prev) => {
      if (!prev) return prev;
      const scenes = prev.scenes.map((scene) =>
        scene.id === sceneId ? { ...scene, narration: value } : scene
      );
      return {
        ...prev,
        scenes,
        fullScript: scenes.map((s) => s.narration).join(" "),
      };
    });
  }

  function handlePlayNarrated() {
    if (!storyboard) return;
    if (narratingSceneIdx !== null) {
      stopNarratedPlayback();
      return;
    }
    if (!speechSupported) {
      setError("This browser does not provide built-in speech narration.");
      return;
    }

    setPreviewMode("narrated");
    setVoicePreviewing(false);
    narratingRef.current = true;
    startAmbientPreview(storyboard.voiceSlug);

    const playFrom = (index: number) => {
      if (!narratingRef.current) return;
      if (index >= storyboard.scenes.length) {
        stopNarratedPlayback();
        return;
      }
      setNarratingSceneIdx(index);
      speakText({
        text: storyboard.scenes[index].narration,
        voiceSlug: storyboard.voiceSlug,
        pace: profile.narrationPace,
        preferredDeviceVoice: profile.preferredDeviceVoice,
        onEnd: () => {
          if (!narratingRef.current) return;
          window.setTimeout(() => playFrom(index + 1), 240);
        },
        onUnavailable: (reason) => {
          stopNarratedPlayback();
          setError(reason);
        },
      });
    };

    playFrom(0);
  }

  async function handleApprove() {
    if (approved) return;
    if (!savedVideoId || !onApproveDraftMeta) {
      setApproved(true);
      return;
    }
    setApproving(true);
    try {
      await onApproveDraftMeta(savedVideoId);
      setApproved(true);
    } catch {
      setError("Could not update approval in Convex right now.");
    } finally {
      setApproving(false);
    }
  }

  const activeScene =
    storyboard && narratingSceneIdx !== null
      ? storyboard.scenes[narratingSceneIdx]
      : storyboard?.scenes[0] ?? null;

  return (
    <div className="cp-wb">
      <div className="cp-wb-grid">
        {/* Left: Idea generator & draft controls */}
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Free draft generator</span>
              <h2>Create a working clip</h2>
            </div>
            <button
              type="button"
              className="cp-wb-link-btn"
              onClick={handleRefreshIdeas}
              disabled={isGenerating}
            >
              Refresh ideas
            </button>
          </div>

          <div className="cp-wb-ideas">
            {ideas.map((idea) => (
              <button
                key={idea}
                type="button"
                className="cp-wb-idea-btn"
                data-selected={topic === idea ? "true" : "false"}
                onClick={() => setTopic(idea)}
              >
                {idea}
              </button>
            ))}
          </div>

          <label className="cp-field">
            <span>Story topic</span>
            <input
              type="text"
              maxLength={180}
              placeholder="Write any story idea or pick one above"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </label>

          <div className="cp-wb-controls-grid">
            <label className="cp-field">
              <span>Visual style</span>
              <select
                className="cp-onb-select"
                value={styleSlug}
                onChange={(e) => setStyleSlug(e.target.value)}
              >
                {LAUNCH_STYLES.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name} ({s.creditMultiplier.toFixed(1)}×)
                  </option>
                ))}
              </select>
            </label>

            <label className="cp-field">
              <span>Voice profile</span>
              <select
                className="cp-onb-select"
                value={voiceSlug}
                onChange={(e) => setVoiceSlug(e.target.value)}
              >
                {LAUNCH_VOICES.map((v) => (
                  <option key={v.slug} value={v.slug}>
                    {v.name} {v.premium ? "(Premium)" : "(Standard)"}
                  </option>
                ))}
              </select>
            </label>

            <label className="cp-field">
              <span>Target length</span>
              <select
                className="cp-onb-select"
                value={lengthSeconds}
                onChange={(e) => setLengthSeconds(Number(e.target.value))}
              >
                {ALLOWED_LENGTHS.map((len) => (
                  <option key={len} value={len}>
                    {formatLengthLabel(len)}
                  </option>
                ))}
              </select>
            </label>

            <label className="cp-field">
              <span>Caption style</span>
              <select
                className="cp-onb-select"
                value={captionStyle}
                onChange={(e) => setCaptionStyle(e.target.value)}
              >
                {CAPTION_STYLES.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="cp-wb-inline-row">
            <label className="cp-wb-toggle">
              <input
                type="checkbox"
                checked={includeAmbient}
                onChange={(e) => setIncludeAmbient(e.target.checked)}
              />
              <span>Include soft ambient audio bed</span>
            </label>

            <button
              type="button"
              className="cp-onb-preview-btn"
              onClick={handleTestVoice}
              disabled={!speechSupported}
            >
              {voicePreviewing ? "Stop voice" : "Hear voice"}
            </button>
          </div>

          <div className="cp-wb-cost-bar">
            <div>
              <strong>Free browser test mode</strong>
              <span className="cp-tabular">
                Future cost: {estimate.totalCredits}{" "}
                {estimate.totalCredits === 1 ? "credit" : "credits"}
              </span>
            </div>
            <button
              type="button"
              className="cp-btn"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              <span>{isGenerating ? "Generating..." : "Generate draft"}</span>
              <i aria-hidden="true" />
            </button>
          </div>

          {error && (
            <div className="cp-auth-error" role="alert">
              {error}
            </div>
          )}

          {syncNotice && (
            <div className="cp-auth-notice" role="status">
              {syncNotice}
            </div>
          )}

          {pipelineIndex >= 0 && (
            <div className="cp-wb-pipeline" aria-live="polite">
              <div className="cp-wb-pipeline-steps">
                {PIPELINE_STAGES.map((stage, idx) => (
                  <span
                    key={stage}
                    className="cp-wb-stage"
                    data-state={
                      idx < pipelineIndex
                        ? "done"
                        : idx === pipelineIndex
                          ? "active"
                          : "idle"
                    }
                  >
                    {stage}
                  </span>
                ))}
              </div>
              <div className="cp-onb-progress-track">
                <span
                  className="cp-onb-progress-fill"
                  style={{ transform: `scaleX(${renderProgress})` }}
                />
              </div>
              <p className="cp-wb-muted">{renderLabel}</p>
            </div>
          )}
        </section>

        {/* Right: 9:16 Preview & narrated voice playback */}
        <section className="cp-wb-panel cp-wb-preview-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Preview monitor</span>
              <h2>{storyboard ? "Vertical draft (9:16)" : "Waiting for a draft"}</h2>
            </div>
            {storyboard && (
              <div className="cp-wb-mode-switch" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === "video"}
                  data-active={previewMode === "video" ? "true" : "false"}
                  onClick={() => {
                    stopNarratedPlayback();
                    setPreviewMode("video");
                  }}
                  disabled={!renderedVideo}
                >
                  Video file
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === "narrated"}
                  data-active={previewMode === "narrated" ? "true" : "false"}
                  onClick={() => setPreviewMode("narrated")}
                >
                  Voice play
                </button>
              </div>
            )}
          </div>

          <div className="cp-wb-stage-frame">
            {previewMode === "video" && renderedVideo ? (
              <video
                key={renderedVideo.url}
                src={renderedVideo.url}
                controls
                playsInline
                className="cp-wb-video"
              />
            ) : activeScene ? (
              <div className="cp-wb-live-card">
                <img
                  src={activeScene.imageSrc}
                  alt={activeScene.label}
                  className={
                    activeScene.bleedCrop
                      ? "cp-wb-live-img cp-onb-style-img-bleed"
                      : "cp-wb-live-img"
                  }
                  referrerPolicy="no-referrer"
                />
                <div className="cp-wb-live-scrim" aria-hidden="true" />
                <div className="cp-wb-live-top">
                  <span>clipply · {activeScene.label}</span>
                  <span className="cp-tabular">
                    {narratingSceneIdx !== null
                      ? `${narratingSceneIdx + 1} / ${storyboard?.scenes.length ?? 1}`
                      : selectedStyle.name}
                  </span>
                </div>
                <p className="cp-wb-live-caption">{activeScene.narration}</p>
              </div>
            ) : (
              <div className="cp-wb-placeholder">
                <img
                  src={selectedStyle.previewImage}
                  alt={selectedStyle.name}
                  className={
                    selectedStyle.slug === "comic"
                      ? "cp-wb-live-img cp-onb-style-img-bleed"
                      : "cp-wb-live-img"
                  }
                  referrerPolicy="no-referrer"
                />
                <div className="cp-wb-live-scrim" aria-hidden="true" />
                <div className="cp-wb-placeholder-copy">
                  <strong>{selectedStyle.name}</strong>
                  <span>
                    Generate a draft to render a downloadable vertical clip and play it out loud with {selectedVoice.name.toLowerCase()}.
                  </span>
                </div>
              </div>
            )}
          </div>

          {storyboard && (
            <div className="cp-wb-preview-actions">
              <button
                type="button"
                className="cp-btn-ghost"
                onClick={handlePlayNarrated}
                disabled={!speechSupported}
              >
                {narratingSceneIdx !== null ? "Stop narration" : "Play with voice"}
              </button>

              {renderedVideo && (
                <a
                  className="cp-btn-ghost"
                  href={renderedVideo.url}
                  download={`${slugifyFilename(storyboard.title)}.${renderedVideo.extension}`}
                >
                  Download .{renderedVideo.extension}
                </a>
              )}

              <button
                type="button"
                className="cp-btn-ghost"
                onClick={handleDownloadSrt}
              >
                Download .srt
              </button>

              <button
                type="button"
                className="cp-btn"
                onClick={handleApprove}
                disabled={approved || approving}
              >
                <span>
                  {approved ? "Approved" : approving ? "Saving..." : "Approve draft"}
                </span>
                <i aria-hidden="true" />
              </button>
            </div>
          )}

          <p className="cp-wb-note">
            Free test mode renders a real vertical clip with Ken Burns motion, styled captions, and an ambient audio bed right in your browser. Spoken narration plays live via your device voice engine. Server-side cloud voices and muxed MP4 exports plug in next.
          </p>
        </section>
      </div>

      {/* Editable Scene Script */}
      {storyboard && (
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Editable script & scenes</span>
              <h2>{storyboard.title}</h2>
            </div>
            <button
              type="button"
              className="cp-btn-ghost"
              onClick={handleRerender}
              disabled={isGenerating || !renderSupported}
            >
              {isGenerating ? "Rendering..." : "Re-render video"}
            </button>
          </div>

          <div className="cp-wb-scenes-grid">
            {storyboard.scenes.map((scene, idx) => (
              <article
                key={scene.id}
                className="cp-wb-scene-card"
                data-active={narratingSceneIdx === idx ? "true" : "false"}
              >
                <div className="cp-wb-scene-head">
                  <img
                    src={scene.imageSrc}
                    alt={scene.label}
                    className={
                      scene.bleedCrop
                        ? "cp-wb-scene-thumb cp-onb-style-img-bleed"
                        : "cp-wb-scene-thumb"
                    }
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <strong>{scene.label}</strong>
                    <span className="cp-tabular">
                      {scene.cameraMotion} · {Math.round(scene.durationSec)}s target
                    </span>
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={scene.narration}
                  onChange={(e) => handleSceneNarrationChange(scene.id, e.target.value)}
                  aria-label={`${scene.label} narration`}
                />
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Phase 2: Provider Run Log, Cost Measurement & Email Preview */}
      {jobSteps.length > 0 && costBreakdown && (
        <section className="cp-wb-phase2-grid">
          <article className="cp-wb-panel">
            <div className="cp-wb-panel-head">
              <div>
                <span className="cp-studio-label">Phase 2 · Pipeline run log</span>
                <h2>Providers & steps</h2>
              </div>
              <span className="cp-wb-status-tag" data-status="approved">
                {providerList.every((p) => p.mode !== "live") ? "Free-first mode" : "Hybrid mode"}
              </span>
            </div>
            <div className="cp-wb-job-list">
              {jobSteps.map((entry) => (
                <div key={entry.step} className="cp-wb-job-row">
                  <div>
                    <strong>{entry.step}</strong>
                    <span>{entry.log}</span>
                  </div>
                  <span className="cp-tabular cp-wb-job-meta">
                    {entry.mode} · {entry.durationMs}ms
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="cp-wb-panel">
            <div className="cp-wb-panel-head">
              <div>
                <span className="cp-studio-label">Cost calibration</span>
                <h2>Unit economics</h2>
              </div>
            </div>
            <div className="cp-wb-cost-rows">
              <div>
                <span>Actual cost (this free run)</span>
                <strong className="cp-tabular">${costBreakdown.totalUsd.toFixed(4)}</strong>
              </div>
              <div>
                <span>Projected live API cost</span>
                <strong className="cp-tabular">${costBreakdown.projectedLiveTotalUsd.toFixed(4)}</strong>
              </div>
              <div>
                <span>Credits allocated</span>
                <strong className="cp-tabular">{costBreakdown.creditsCharged}</strong>
              </div>
              <div>
                <span>Est. live cost per credit</span>
                <strong className="cp-tabular">${costBreakdown.revenueHintPerCreditUsd.toFixed(4)}</strong>
              </div>
            </div>

            {emailPreview && (
              <div className="cp-wb-email-preview">
                <span className="cp-studio-label">Phase 3 approval email preview (not sent)</span>
                <strong>{emailPreview.subject}</strong>
                <p>{emailPreview.summary}</p>
              </div>
            )}
          </article>
        </section>
      )}

      {/* Saved Draft History */}
      {canSyncConvex && (
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Saved drafts</span>
              <h2>Recent studio history</h2>
            </div>
          </div>
          <ConvexQueryBoundary>
            <DraftHistoryList onPickTopic={(picked) => setTopic(picked)} />
          </ConvexQueryBoundary>
        </section>
      )}
    </div>
  );
}

function LiveStudioWorkbench({ profile }: { profile: StudioProfile }) {
  const createFreeDraft = useMutation(createFreeDraftRef);
  const approveDraft = useMutation(approveDraftRef);
  const recordPipelineRun = useMutation(recordPipelineRunRef);

  return (
    <WorkbenchInner
      profile={profile}
      canSyncConvex={true}
      onSaveDraftMeta={async (args) => {
        const res = await createFreeDraft(args);
        return { id: res.id };
      }}
      onApproveDraftMeta={async (videoId) => {
        await approveDraft({ videoId });
      }}
      onRecordJobSteps={async (videoId, steps) => {
        await recordPipelineRun({ videoId, steps });
      }}
    />
  );
}

export function StudioWorkbench({ profile }: { profile: StudioProfile }) {
  const configured = useConvexConfigured();
  if (!configured) {
    return <WorkbenchInner profile={profile} canSyncConvex={false} />;
  }
  return (
    <ConvexQueryBoundary>
      <LiveStudioWorkbench profile={profile} />
    </ConvexQueryBoundary>
  );
}
