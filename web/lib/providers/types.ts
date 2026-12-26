import type { StudioProfile } from "@/lib/onboarding";
import type { Storyboard, StoryboardScene } from "@/lib/storyEngine";

export type ProviderStage = "script" | "voice" | "images" | "render" | "email";
export type ProviderMode = "mock" | "free" | "live";

export interface StageProviderInfo {
  stage: ProviderStage;
  providerId: string;
  mode: ProviderMode;
  label: string;
  quotaNote?: string;
  configured?: boolean;
}

export interface PipelineJobStep {
  step: "scripting" | "voicing" | "imaging" | "assembling" | "rendering";
  providerId: string;
  mode: ProviderMode;
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  estimatedCostUsd: number;
  quotaUnits?: number;
  log: string;
}

export interface PipelineInput {
  topic: string;
  profile: StudioProfile;
  styleSlug: string;
  voiceSlug: string;
  lengthSeconds: number;
  captionStyle: string;
  includeAmbientBed: boolean;
  existingScenes?: StoryboardScene[];
}

export interface ScriptOutput {
  storyboard: Storyboard;
  wordCount: number;
  estimatedCostUsd: number;
  quotaUnits?: number;
  note: string;
}

export interface VoiceOutput {
  voiceSlug: string;
  mode: ProviderMode;
  estimatedDurationSec: number;
  srt: string;
  vtt: string;
  estimatedCostUsd: number;
  quotaUnits?: number;
  audioUrl?: string;
  sceneTimings?: { sceneId: string; startSec: number; durationSec: number }[];
  note: string;
}

export interface ImageOutput {
  scenes: StoryboardScene[];
  assetCount: number;
  estimatedCostUsd: number;
  quotaUnits?: number;
  note: string;
}

export interface RenderManifest {
  width: number;
  height: number;
  fps: number;
  targetLengthSeconds: number;
  captionStyle: string;
  includeAmbientBed: boolean;
  sceneCount: number;
  format: "browser-webm" | "server-mp4";
  estimatedCostUsd: number;
  quotaUnits?: number;
  outputRef?: string;
  narrationMuxed: boolean;
  note: string;
}

export interface ApprovalEmailPreview {
  subject: string;
  summary: string;
  approveLabel: string;
  mode: ProviderMode;
  estimatedCostUsd: number;
  quotaUnits?: number;
  sent: boolean;
}

export interface PipelineCostBreakdown {
  scriptUsd: number;
  voiceUsd: number;
  imagesUsd: number;
  renderUsd: number;
  emailUsd: number;
  totalUsd: number;
  projectedLiveTotalUsd: number;
  creditsCharged: number;
  revenueHintPerCreditUsd: number;
  quotaUnits: Record<ProviderStage, number>;
}

export interface PipelineRunResult {
  jobId: string;
  status: "ready";
  storyboard: Storyboard;
  subtitles: {
    srt: string;
    vtt: string;
  };
  renderManifest: RenderManifest;
  narration?: { audioUrl?: string; note: string; muxedIntoExport: boolean };
  emailPreview: ApprovalEmailPreview;
  providers: StageProviderInfo[];
  jobSteps: PipelineJobStep[];
  costs: PipelineCostBreakdown;
  createdAt: number;
}

export interface ScriptProvider {
  info: StageProviderInfo;
  run: (input: PipelineInput) => Promise<ScriptOutput>;
}

export interface VoiceProvider {
  info: StageProviderInfo;
  run: (input: PipelineInput, storyboard: Storyboard) => Promise<VoiceOutput>;
}

export interface ImageProvider {
  info: StageProviderInfo;
  run: (input: PipelineInput, storyboard: Storyboard) => Promise<ImageOutput>;
}

export interface RenderProvider {
  info: StageProviderInfo;
  run: (input: PipelineInput, storyboard: Storyboard) => Promise<RenderManifest>;
}

export interface EmailProvider {
  info: StageProviderInfo;
  buildPreview: (input: PipelineInput, storyboard: Storyboard) => Promise<ApprovalEmailPreview>;
}
