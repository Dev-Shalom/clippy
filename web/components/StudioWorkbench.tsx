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
  PREMIUM_VOICE_SURCHARGE,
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
import { draftVideoKey, loadDraftVideo, saveDraftVideo } from "@/lib/draftVideoStore";
import {
  isVideoRenderSupported,
  renderStoryboardVideo,
  type RenderedVideoResult,
} from "@/lib/videoRenderer";
import {
  buildVoiceSampleLine,
  createAmbientBed,
  isSpeechSupported,
  playServerVoicePreview,
  playVoiceFallbackTone,
  stopServerVoicePreview,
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

const claimBetaCreditsRef = makeFunctionReference<"mutation", Record<string, never>, { balance: number }>("users:claimBetaCredits");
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

interface LocalDraft { id:string; topic:string; lengthSeconds:number; status:string; creditCost:number; createdAt:number; storyboard:Storyboard; }
const LOCAL_DRAFTS_KEY="clipply-local-drafts-v1"; const LOCAL_SETTINGS_KEY="clipply-studio-settings-v1"; const LOCAL_BETA_CREDITS_KEY="clipply-beta-credits-v1";
function loadLocalBetaBalance():number|null{try{const v=localStorage.getItem(LOCAL_BETA_CREDITS_KEY);if(v===null)return null;const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):null}catch{return null}}
function saveLocalBetaBalance(n:number){try{localStorage.setItem(LOCAL_BETA_CREDITS_KEY,String(Math.max(0,Math.floor(n))));window.dispatchEvent(new Event("clipply-credits-changed"))}catch{}}
function loadLocalDrafts():LocalDraft[]{try{const raw=localStorage.getItem(LOCAL_DRAFTS_KEY);const rows=raw?JSON.parse(raw):[];return Array.isArray(rows)?rows:[]}catch{return[]}}
function saveLocalDraft(draft:LocalDraft){try{const rows=[draft,...loadLocalDrafts().filter(r=>!(r.topic.toLowerCase()===draft.topic.toLowerCase()&&r.lengthSeconds===draft.lengthSeconds&&Math.floor(r.createdAt/60000)===Math.floor(draft.createdAt/60000)))].slice(0,12);localStorage.setItem(LOCAL_DRAFTS_KEY,JSON.stringify(rows))}catch{}}
function DraftHistoryList({
  onPickTopic,
  onOpenLocal,
}: {
  onPickTopic: (topic: string) => void;
  onOpenLocal?: (draft: LocalDraft) => void;
}) {
  const serverVideos = useQuery(listMyVideosRef, {});
  const [localVideos,setLocalVideos]=useState<LocalDraft[]>([]);
  useEffect(()=>{setLocalVideos(loadLocalDrafts());const on=()=>setLocalVideos(loadLocalDrafts());window.addEventListener("clipply-drafts-changed",on);return()=>window.removeEventListener("clipply-drafts-changed",on)},[]);
  const videos = serverVideos===undefined?undefined:[...localVideos.map(v=>({id:v.id,topic:v.topic,lengthSeconds:v.lengthSeconds,status:v.status,creditCost:v.creditCost,createdAt:v.createdAt,updatedAt:v.createdAt,local:v})),...serverVideos.map(v=>({...v,local:undefined as LocalDraft|undefined}))].filter((v,i,a)=>a.findIndex(x=>x.topic.toLowerCase()===v.topic.toLowerCase()&&x.lengthSeconds===v.lengthSeconds&&x.status===v.status&&(x.status==="approved"||Math.floor(x.createdAt/60000)===Math.floor(v.createdAt/60000)))===i).slice(0,12);

  if (videos === undefined) {
    return <p className="cp-wb-muted">Loading saved drafts...</p>;
  }

  if (videos.length === 0) {
    return (
      <p className="cp-wb-muted">
        No drafts yet. Make your first video above and it will appear here.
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
              {item.creditCost} credits
            </span>
          </div>
          <div className="cp-wb-history-actions">
            <span className="cp-wb-status-tag" data-status={item.status}>
              {item.status}
            </span>
            {item.local && onOpenLocal ? (
              <button type="button" className="cp-wb-link-btn" onClick={() => onOpenLocal(item.local!)}>Open draft</button>
            ) : (
              <button type="button" className="cp-wb-link-btn" onClick={() => onPickTopic(item.topic)}>Remake this</button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

interface WorkbenchInnerProps {
  profile: StudioProfile;
  creditBalance?: number | null;
  canSyncConvex: boolean;
  onSaveDraftMeta?: (args: {
    topic: string;
    styleSlug: string;
    voiceSlug: string;
    lengthSeconds: number;
  }) => Promise<{ id: string }>;
  onApproveDraftMeta?: (videoId: string) => Promise<void>;
  onClaimBetaCredits?: () => Promise<number>;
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
  creditBalance,
  canSyncConvex,
  onSaveDraftMeta,
  onApproveDraftMeta,
  onClaimBetaCredits,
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

  const [providerStatus,setProviderStatus]=useState<StageProviderInfo[]>([]);
  useEffect(()=>{fetch("/api/pipeline/status").then(r=>r.ok?r.json():null).then(d=>{if(d?.providers)setProviderStatus(d.providers)}).catch(()=>{})},[]);
  const [storedBetaBalance,setStoredBetaBalance]=useState<number|null>(null);
  const [claimingCredits,setClaimingCredits]=useState(false);
  useEffect(()=>{setStoredBetaBalance(loadLocalBetaBalance())},[]);
  // Beta fallback: if the server ledger is empty/exhausted (or Convex is not
  // deployed yet), a device-local beta wallet keeps testers unblocked.
  const localCreditBalance = creditBalance===null ? null : Math.max(creditBalance??9, storedBetaBalance??0);
  async function handleClaimBetaCredits(){
    if(claimingCredits||localCreditBalance===null)return;
    setClaimingCredits(true);
    try{
      if(onClaimBetaCredits){const bal=await onClaimBetaCredits();saveLocalBetaBalance(bal);setStoredBetaBalance(bal);setSyncNotice("9 free beta credits added to your account.");return;}
      throw new Error("local");
    }catch{
      const next=(localCreditBalance??0)+9;saveLocalBetaBalance(next);setStoredBetaBalance(next);
      setSyncNotice("9 free beta test credits added on this device. You can make videos now.");
    }finally{setClaimingCredits(false)}
  }
  useEffect(()=>{
    try{const s=JSON.parse(localStorage.getItem(LOCAL_SETTINGS_KEY)||"null");if(s){if(s.topic)setTopic(s.topic);if(s.styleSlug)setStyleSlug(s.styleSlug);if(s.voiceSlug)setVoiceSlug(s.voiceSlug);if(s.lengthSeconds)setLengthSeconds(s.lengthSeconds);if(s.captionStyle)setCaptionStyle(s.captionStyle)}}catch{}
    const latest=loadLocalDrafts()[0]; if(latest?.storyboard){setStoryboard(latest.storyboard);setSrtContent(buildSrt(latest.storyboard.scenes));setSyncNotice("Your last draft was restored on this device. Download it again or make a new one.");void restoreDraftVideo(latest.topic,latest.lengthSeconds);}
  },[]);
  useEffect(()=>{try{localStorage.setItem(LOCAL_SETTINGS_KEY,JSON.stringify({topic,styleSlug,voiceSlug,lengthSeconds,captionStyle}))}catch{}},[topic,styleSlug,voiceSlug,lengthSeconds,captionStyle]);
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

  async function restoreDraftVideo(topicTitle:string,length:number){
    const stored=await loadDraftVideo(draftVideoKey(topicTitle,length));
    if(!stored) return false;
    if(videoUrlRef.current) URL.revokeObjectURL(videoUrlRef.current);
    const url=URL.createObjectURL(stored.blob); videoUrlRef.current=url;
    setRenderedVideo({blob:stored.blob,url,mimeType:stored.mimeType,extension:stored.extension,durationSec:stored.durationSec,hasAudioTrack:stored.hasAudioTrack,hasNarrationTrack:stored.hasNarrationTrack});
    setPreviewMode("video"); return true;
  }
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
    stopNarratedPlayback(); stopServerVoicePreview();
    if (voicePreviewing) {
      setVoicePreviewing(false);
      return;
    }
    setVoicePreviewing(true);
    void playServerVoicePreview(voiceSlug,()=>setVoicePreviewing(false)).then((played)=>{
      if(played){setSyncNotice("Playing the real voice sample.");return;}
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
      onUnavailable: () => {
        setVoicePreviewing(false);
        const played = playVoiceFallbackTone(voiceSlug);
        setSyncNotice(played ? "Your browser blocked the spoken preview, so we played a short tone instead. Allow sound for this site or try Chrome to hear the real voice." : "Voice preview is not available in this browser. Try Chrome, or allow sound for this site.");
      },
      });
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
    setRenderLabel("Writing your story");
    setPipelineIndex(0);

    try {
      let activeBoard = nextBoard;
      let narrationAudioUrl: string | undefined;
      let latestSteps: PipelineJobStep[] = [];

      // Prepare the story. If the online step is unavailable, finish on this device.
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
          narrationAudioUrl = data.narration?.audioUrl;
        } else {
          setSrtContent(buildSrt(activeBoard.scenes));
        }
      } catch {
        setSrtContent(buildSrt(activeBoard.scenes));
      }

      setPipelineIndex(1);
      setRenderProgress(0.2);
      setRenderLabel("Preparing voice and captions");
      await new Promise((r) => window.setTimeout(r, 180));

      setPipelineIndex(2);
      setRenderProgress(0.3);
      setRenderLabel("Arranging your scenes");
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
          setSyncNotice("Draft saved on this device. It will still be here when you come back.");
        }
      }

      saveLocalDraft({id:`local-${Date.now()}`,topic:activeBoard.title,lengthSeconds:activeBoard.totalDurationSec,status:"ready",creditCost:estimate.totalCredits,createdAt:Date.now(),storyboard:activeBoard});
      window.dispatchEvent(new Event("clipply-drafts-changed"));
      if(saveRecord&&localCreditBalance!==null){const next=Math.max(0,localCreditBalance-estimate.totalCredits);saveLocalBetaBalance(next);setStoredBetaBalance(next);}
      setPipelineIndex(3);
      if (isVideoRenderSupported()) {
        const result = await renderStoryboardVideo({
          title: activeBoard.title,
          scenes: activeBoard.scenes,
          styleSlug: activeBoard.styleSlug,
          voiceSlug: activeBoard.voiceSlug,
          captionStyle,
          includeAmbientBed: includeAmbient,
          narrationAudioUrl,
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
        void saveDraftVideo(draftVideoKey(activeBoard.title,activeBoard.totalDurationSec),{blob:result.blob,mimeType:result.mimeType,extension:result.extension,durationSec:result.durationSec,hasAudioTrack:result.hasAudioTrack,hasNarrationTrack:result.hasNarrationTrack,savedAt:Date.now()});
        if(result.hasNarrationTrack) setSyncNotice("Voice is inside the downloaded file.");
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
      setApproved(true); setSyncNotice("Approved on this device. Download your video when you are ready."); return;
    }
    setApproving(true);
    try {
      await onApproveDraftMeta(savedVideoId);
      setApproved(true);
    } catch {
      setError("Could not save approval right now. Your draft is still saved on this device.");
    } finally {
      setApproving(false);
    }
  }

  const activeScene =
    storyboard && narratingSceneIdx !== null
      ? storyboard.scenes[narratingSceneIdx]
      : storyboard?.scenes[0] ?? null;

  const currentStep = isGenerating ? 3 : storyboard ? 4 : 1;
  return (
    <div className="cp-wb cp-framer">
      <ol className="cp-wb-steps" aria-label="Make a video steps">
        {["Pick an idea","Choose look and voice","Make video","Download or approve"].map((label,i)=><li key={label} data-state={i+1<currentStep?"done":i+1===currentStep?"active":"idle"}><span>{i+1}</span>{label}</li>)}
      </ol>
      <p className="cp-wb-next-step">{isGenerating?"Please wait — we are making your video.":storyboard?"Next: play it, download it, or approve it.":"Next: pick an idea, check the credits, then tap Make my video."}</p>
      {providerStatus.length>0&&<div className="cp-framer-status" aria-label="What is ready">{providerStatus.filter(p=>["script","voice","images","render"].includes(p.stage)).map(p=>{const plain:Record<string,[string,string]>={script:["Story: AI ready","Story: ready, free"],voice:["Voice: ready","Voice: plays in Clipply"],images:["Pictures: ready","Pictures: free library"],render:["Video file: 720×1280","Video file: ready"]};const t=plain[p.stage]??[p.stage,p.stage];return <span key={p.stage} data-on={p.configured?"true":"false"}><i/>{p.configured?t[0]:t[1]}</span>})}</div>}
      <div className="cp-wb-grid">
        {/* Left: Idea generator & draft controls */}
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Step 1 and 2</span>
              <h2>Pick an idea and style</h2>
            </div>
            <button
              type="button"
              className="cp-wb-link-btn"
              onClick={handleRefreshIdeas}
              disabled={isGenerating}
            >
              More ideas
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
            <span>What is your video about?</span>
            <input
              type="text"
              maxLength={180}
              placeholder="Write any story idea or pick one above"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </label>

          <div className="cp-framer-controls">
            <div className="cp-framer-group"><span>Look</span><div className="cp-framer-styles">{LAUNCH_STYLES.map(st=><button key={st.slug} type="button" aria-pressed={styleSlug===st.slug} data-selected={styleSlug===st.slug} onClick={()=>setStyleSlug(st.slug)}><img src={st.previewImage} alt="" referrerPolicy="no-referrer"/><strong>{st.name}</strong><small>{st.creditMultiplier}x credits</small></button>)}</div></div>
            <div className="cp-framer-group"><span>Voice</span><div className="cp-framer-pills">{LAUNCH_VOICES.map(v=><button key={v.slug} type="button" data-selected={voiceSlug===v.slug} onClick={()=>setVoiceSlug(v.slug)}>{v.name}{v.premium?` · +${PREMIUM_VOICE_SURCHARGE} credits`:""}</button>)}</div></div>
            <div className="cp-framer-row">
              <div className="cp-framer-group"><span>Length</span><div className="cp-framer-pills">{ALLOWED_LENGTHS.map(len=><button key={len} type="button" data-selected={lengthSeconds===len} onClick={()=>setLengthSeconds(len)}>{formatLengthLabel(len)}</button>)}</div></div>
              <div className="cp-framer-group"><span>Captions</span><div className="cp-framer-pills">{CAPTION_STYLES.map(c=><button key={c.label} type="button" data-selected={captionStyle===c.label} onClick={()=>setCaptionStyle(c.label)}>{c.label}</button>)}</div></div>
            </div>
          </div>

          <div className="cp-wb-inline-row">
            <label className="cp-wb-toggle">
              <input
                type="checkbox"
                checked={includeAmbient}
                onChange={(e) => setIncludeAmbient(e.target.checked)}
              />
              <span>Add soft background sound</span>
            </label>

            <button
              type="button"
              className="cp-onb-preview-btn"
              onClick={handleTestVoice}
              >
              {voicePreviewing ? "Stop voice" : "Hear voice"}
            </button>
          </div>

          <div className="cp-wb-cost-bar">
            <div>
              <strong>{localCreditBalance===null?"Credits: unlimited for your account":`You have ${localCreditBalance} free beta credits`}</strong>
              <span className="cp-tabular">This video uses {estimate.totalCredits} {estimate.totalCredits===1?"credit":"credits"}{localCreditBalance!==null&&estimate.totalCredits>localCreditBalance?(lengthSeconds<=15?" — add free beta credits below to continue":" — add free beta credits, or choose a shorter video or simpler style"):""}</span>
              {localCreditBalance!==null&&estimate.totalCredits>localCreditBalance&&(
                <button type="button" className="cp-wb-link-btn" onClick={handleClaimBetaCredits} disabled={claimingCredits}>{claimingCredits?"Adding credits...":"Add 9 free beta credits"}</button>
              )}
            </div>
            <button
              type="button"
              className="cp-btn"
              onClick={handleGenerate}
              disabled={isGenerating || (localCreditBalance!==null && estimate.totalCredits>localCreditBalance)}
            >
              <span>{isGenerating ? "Making your video..." : "Make my video"}</span>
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
              <span className="cp-studio-label">Step 4</span>
              <h2>{storyboard ? "Your video" : "Your video will appear here"}</h2>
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
                  Video
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === "narrated"}
                  data-active={previewMode === "narrated" ? "true" : "false"}
                  onClick={() => setPreviewMode("narrated")}
                >
                  Play with voice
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
                preload="metadata"
                poster={storyboard?.scenes[0]?.imageSrc}
                onLoadedMetadata={(e)=>{const v=e.currentTarget;if(!Number.isFinite(v.duration)||v.duration===0){const fix=()=>{v.removeEventListener("seeked",fix);v.currentTime=0};v.addEventListener("seeked",fix);try{v.currentTime=1e7}catch{}}}}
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
                    Pick an idea on the left, then tap Make my video. Your vertical video will appear here.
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
                >
                {narratingSceneIdx !== null ? "Stop voice" : "Play with voice"}
              </button>

              {renderedVideo ? (
                <a
                  className="cp-btn-ghost"
                  href={renderedVideo.url}
                  download={`${slugifyFilename(storyboard.title)}.${renderedVideo.extension}`}
                >
                  Download video
                </a>
              ) : (
                <button type="button" className="cp-btn-ghost" disabled={isGenerating} onClick={async()=>{const ok=await restoreDraftVideo(storyboard.title,storyboard.totalDurationSec);if(!ok){setSyncNotice("Rebuilding your video file for download. This is free and uses no credits.");await handleRerender();}}}>
                  {isGenerating?"Preparing download...":"Download video"}
                </button>
              )}

              <button
                type="button"
                className="cp-btn-ghost"
                onClick={handleDownloadSrt}
              >
                Download captions
              </button>

              <button
                type="button"
                className="cp-btn"
                onClick={handleApprove}
                disabled={approved || approving}
              >
                <span>
                  {approved ? "Approved" : approving ? "Saving..." : "Approve video"}
                </span>
                <i aria-hidden="true" />
              </button>
            </div>
          )}

          <p className="cp-wb-note"><strong>Before you download:</strong> {renderedVideo?.hasNarrationTrack?"the file includes pictures, captions, background sound and the spoken voice.":"the file includes pictures, captions and soft background sound. The spoken voice plays here in Clipply; it is inside the file only when the free Kokoro voice worker is connected. Download captions too if you need the words."}</p>
        </section>
      </div>

      {/* Editable Scene Script */}
      {storyboard && (
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Edit words</span>
              <h2>{storyboard.title}</h2>
            </div>
            <button
              type="button"
              className="cp-btn-ghost"
              onClick={handleRerender}
              disabled={isGenerating || !renderSupported}
            >
              {isGenerating ? "Making..." : "Make video again"}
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

      {jobSteps.length > 0 && (
        <section className="cp-wb-panel"><div className="cp-wb-panel-head"><div><span className="cp-studio-label">Done</span><h2>What we made</h2></div></div>
        <p className="cp-wb-muted">Story, scenes, captions and video are ready. Credits used: {costBreakdown?.creditsCharged ?? estimate.totalCredits}. Next step: download the video or approve it above.</p></section>
      )}
      {/* Saved Draft History */}
      {canSyncConvex && (
        <section className="cp-wb-panel">
          <div className="cp-wb-panel-head">
            <div>
              <span className="cp-studio-label">Saved drafts</span>
              <h2>Your drafts</h2>
            </div>
          </div>
          <ConvexQueryBoundary>
            <DraftHistoryList onPickTopic={(picked) => {setTopic(picked);window.scrollTo({top:0,behavior:"smooth"});}} onOpenLocal={(draft)=>{setStoryboard(draft.storyboard);setSrtContent(buildSrt(draft.storyboard.scenes));setTopic(draft.topic);setLengthSeconds(draft.lengthSeconds);setSyncNotice("Draft opened. Download the video, play it with voice, or download captions.");void restoreDraftVideo(draft.topic,draft.lengthSeconds);window.scrollTo({top:0,behavior:"smooth"});}} />
          </ConvexQueryBoundary>
        </section>
      )}
    </div>
  );
}

function LiveStudioWorkbench({ profile, creditBalance }: { profile: StudioProfile; creditBalance?: number | null }) {
  const createFreeDraft = useMutation(createFreeDraftRef);
  const approveDraft = useMutation(approveDraftRef);
  const recordPipelineRun = useMutation(recordPipelineRunRef);
  const claimBetaCredits = useMutation(claimBetaCreditsRef);

  return (
    <WorkbenchInner
      profile={profile}
      creditBalance={creditBalance}
      canSyncConvex={true}
      onSaveDraftMeta={async (args) => {
        const res = await createFreeDraft(args);
        return { id: res.id };
      }}
      onClaimBetaCredits={async () => { const res = await claimBetaCredits({}); return res.balance; }}
      onApproveDraftMeta={async (videoId) => {
        await approveDraft({ videoId });
      }}
      onRecordJobSteps={async (videoId, steps) => {
        await recordPipelineRun({ videoId, steps });
      }}
    />
  );
}

export function StudioWorkbench({ profile, creditBalance }: { profile: StudioProfile; creditBalance?: number | null }) {
  const configured = useConvexConfigured();
  if (!configured) {
    return <WorkbenchInner profile={profile} creditBalance={creditBalance ?? 9} canSyncConvex={false} />;
  }
  return (
    <ConvexQueryBoundary>
      <LiveStudioWorkbench profile={profile} creditBalance={creditBalance} />
    </ConvexQueryBoundary>
  );
}
