import { estimateVideoUnitCostUsd } from "@/lib/providers/costModel";
import {
  browserRenderProvider,
  browserVoiceProvider,
  geminiScriptProvider,
  kokoroVoiceProvider,
  libraryImageProvider,
  pixabayImageProvider,
  previewEmailProvider,
  resendEmailProvider,
  templateScriptProvider,
} from "@/lib/providers/freeProviders";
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

function providerSwitch(name: string, fallback: string): string {
  return (process.env[name] ?? fallback).trim().toLowerCase();
}

/**
 * Resolves the active provider adapter for every stage from env switches.
 * Defaults are free and need no keys:
 *   PROVIDER_SCRIPT=template|gemini|mock
 *   PROVIDER_VOICE=browser|kokoro|mock
 *   PROVIDER_IMAGES=library|pixabay|mock
 *   PROVIDER_RENDER=browser|mock
 *   PROVIDER_EMAIL=preview|resend|mock
 * Free adapters fall back to the local implementation when a key is
 * missing or a free quota is exhausted, and log that in the job step.
 * Paid ("live") adapters slot in here later without UI changes.
 */
export function resolveProviderBundle(): ProviderBundle {
  const script = providerSwitch("PROVIDER_SCRIPT", "template");
  const voice = providerSwitch("PROVIDER_VOICE", "browser");
  const images = providerSwitch("PROVIDER_IMAGES", "library");
  const render = providerSwitch("PROVIDER_RENDER", "browser");
  const email = providerSwitch("PROVIDER_EMAIL", "preview");
  return {
    script:
      script === "gemini"
        ? geminiScriptProvider
        : script === "mock"
          ? mockScriptProvider
          : templateScriptProvider,
    voice:
      voice === "kokoro"
        ? kokoroVoiceProvider
        : voice === "mock"
          ? mockVoiceProvider
          : browserVoiceProvider,
    images:
      images === "pixabay"
        ? pixabayImageProvider
        : images === "mock"
          ? mockImageProvider
          : libraryImageProvider,
    render: render === "mock" ? mockRenderProvider : browserRenderProvider,
    email:
      email === "resend"
        ? resendEmailProvider
        : email === "mock"
          ? mockEmailProvider
          : previewEmailProvider,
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
    quotaUnits: scriptRes.quotaUnits ?? 0,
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
    quotaUnits: voiceRes.quotaUnits ?? 0,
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
    quotaUnits: imageRes.quotaUnits ?? 0,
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
    quotaUnits: renderManifest.quotaUnits ?? 0,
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
    quotaUnits: {
      script: scriptRes.quotaUnits ?? 0,
      voice: voiceRes.quotaUnits ?? 0,
      images: imageRes.quotaUnits ?? 0,
      render: renderManifest.quotaUnits ?? 0,
      email: emailPreview.quotaUnits ?? 0,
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
    renderManifest: { ...renderManifest, narrationMuxed: Boolean(voiceRes.audioUrl) },
    narration: { audioUrl: voiceRes.audioUrl, note: voiceRes.note, muxedIntoExport: Boolean(voiceRes.audioUrl) },
    emailPreview,
    providers: getProviderStatusList(),
    jobSteps,
    costs,
    createdAt: Date.now(),
  };
}
