import { estimateVideoUnitCostUsd } from "@/lib/providers/costModel";
import {
  mockEmailProvider,
  mockImageProvider,
  mockRenderProvider,
  mockScriptProvider,
  mockVoiceProvider,
} from "@/lib/providers/mockProviders";
import type {
  EmailProvider,
  ImageProvider,
  PipelineInput,
  PipelineJobStep,
  PipelineRunResult,
  RenderProvider,
  ScriptProvider,
  StageProviderInfo,
  VoiceProvider,
} from "@/lib/providers/types";

export interface ProviderBundle {
  script: ScriptProvider;
  voice: VoiceProvider;
  images: ImageProvider;
  render: RenderProvider;
  email: EmailProvider;
}

/**
 * Resolves the active provider adapter for every Phase 2 stage.
 * Always defaults safely to free mock implementations until paid provider
 * env vars are explicitly enabled.
 */
export function resolveProviderBundle(): ProviderBundle {
  return {
    script: mockScriptProvider,
    voice: mockVoiceProvider,
    images: mockImageProvider,
    render: mockRenderProvider,
    email: mockEmailProvider,
  };
}

export function getProviderStatusList(): StageProviderInfo[] {
  const bundle = resolveProviderBundle();
  return [
    bundle.script.info,
    bundle.voice.info,
    bundle.images.info,
    bundle.render.info,
    bundle.email.info,
  ];
}

export async function runVideoPipeline(
  input: PipelineInput
): Promise<PipelineRunResult> {
  const bundle = resolveProviderBundle();
  const jobSteps: PipelineJobStep[] = [];
  const jobId = `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  // 1. Scripting
  const t0 = Date.now();
  const scriptRes = await bundle.script.run(input);
  const t1 = Date.now();
  jobSteps.push({
    step: "scripting",
    providerId: bundle.script.info.providerId,
    mode: bundle.script.info.mode,
    startedAt: t0,
    finishedAt: t1,
    durationMs: Math.max(1, t1 - t0),
    estimatedCostUsd: scriptRes.estimatedCostUsd,
    log: scriptRes.note,
  });

  // 2. Voicing + timed subtitles
  const t2 = Date.now();
  const voiceRes = await bundle.voice.run(input, scriptRes.storyboard);
  const t3 = Date.now();
  jobSteps.push({
    step: "voicing",
    providerId: bundle.voice.info.providerId,
    mode: bundle.voice.info.mode,
    startedAt: t2,
    finishedAt: t3,
    durationMs: Math.max(1, t3 - t2),
    estimatedCostUsd: voiceRes.estimatedCostUsd,
    log: voiceRes.note,
  });

  // 3. Imaging / artwork mapping
  const t4 = Date.now();
  const imageRes = await bundle.images.run(input, scriptRes.storyboard);
  const t5 = Date.now();
  jobSteps.push({
    step: "imaging",
    providerId: bundle.images.info.providerId,
    mode: bundle.images.info.mode,
    startedAt: t4,
    finishedAt: t5,
    durationMs: Math.max(1, t5 - t4),
    estimatedCostUsd: imageRes.estimatedCostUsd,
    log: imageRes.note,
  });

  // 4. Assembling render manifest + email preview
  const t6 = Date.now();
  const [renderManifest, emailPreview] = await Promise.all([
    bundle.render.run(input, { ...scriptRes.storyboard, scenes: imageRes.scenes }),
    bundle.email.buildPreview(input, scriptRes.storyboard),
  ]);
  const t7 = Date.now();
  jobSteps.push({
    step: "assembling",
    providerId: bundle.render.info.providerId,
    mode: bundle.render.info.mode,
    startedAt: t6,
    finishedAt: t7,
    durationMs: Math.max(1, t7 - t6),
    estimatedCostUsd: renderManifest.estimatedCostUsd,
    log: renderManifest.note,
  });

  // 5. Render handoff stage
  const t8 = Date.now();
  jobSteps.push({
    step: "rendering",
    providerId: bundle.render.info.providerId,
    mode: bundle.render.info.mode,
    startedAt: t8,
    finishedAt: t8,
    durationMs: 1,
    estimatedCostUsd: 0,
    log: `Ready for ${renderManifest.width}x${renderManifest.height} output (${renderManifest.format}).`,
  });

  const costs = estimateVideoUnitCostUsd({
    lengthSeconds: input.lengthSeconds,
    sceneCount: imageRes.scenes.length,
    wordCount: scriptRes.wordCount,
    styleSlug: input.styleSlug,
    voiceSlug: input.voiceSlug,
    modes: {
      script: bundle.script.info.mode,
      voice: bundle.voice.info.mode,
      images: bundle.images.info.mode,
      render: bundle.render.info.mode,
      email: bundle.email.info.mode,
    },
  });

  return {
    jobId,
    status: "ready",
    storyboard: {
      ...scriptRes.storyboard,
      scenes: imageRes.scenes,
    },
    subtitles: {
      srt: voiceRes.srt,
      vtt: voiceRes.vtt,
    },
    renderManifest,
    emailPreview,
    providers: getProviderStatusList(),
    jobSteps,
    costs,
    createdAt: Date.now(),
  };
}
