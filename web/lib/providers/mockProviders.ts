import { getStyleBySlug, getVoiceBySlug } from "@/lib/onboarding";
import { generateStoryboard } from "@/lib/storyEngine";
import { buildSrt, buildVtt } from "@/lib/subtitles";
import type {
  EmailProvider,
  ImageProvider,
  RenderProvider,
  ScriptProvider,
  VoiceProvider,
} from "@/lib/providers/types";

export const mockScriptProvider: ScriptProvider = {
  info: {
    stage: "script",
    providerId: "mock-story-engine",
    mode: "mock",
    label: "Local story template engine",
  },
  async run(input) {
    const base = generateStoryboard(input.topic, input.profile, {
      styleSlug: input.styleSlug,
      voiceSlug: input.voiceSlug,
      lengthSeconds: input.lengthSeconds,
    });

    const scenes =
      input.existingScenes && input.existingScenes.length > 0
        ? base.scenes.map((scene, idx) => {
            const override = input.existingScenes?.[idx];
            if (!override?.narration?.trim()) return scene;
            const nextNarration = override.narration.trim();
            const words = nextNarration.split(/\s+/);
            const nextCaption =
              words.length <= 12 ? nextNarration : `${words.slice(0, 12).join(" ")}...`;
            return {
              ...scene,
              narration: nextNarration,
              caption: nextCaption,
            };
          })
        : base.scenes;

    const fullScript = scenes.map((s) => s.narration).join(" ");
    const wordCount = fullScript.split(/\s+/).filter(Boolean).length;

    return {
      storyboard: {
        ...base,
        scenes,
        fullScript,
      },
      wordCount,
      estimatedCostUsd: 0,
      note: `Built ${scenes.length} timed scenes (${wordCount} words) from channel preferences.`,
    };
  },
};

export const mockVoiceProvider: VoiceProvider = {
  info: {
    stage: "voice",
    providerId: "mock-browser-speech",
    mode: "mock",
    label: "Browser speech preview + SRT",
  },
  async run(input, storyboard) {
    const voice = getVoiceBySlug(input.voiceSlug);
    const srt = buildSrt(storyboard.scenes);
    const vtt = buildVtt(storyboard.scenes);

    return {
      voiceSlug: voice.slug,
      mode: "mock",
      estimatedDurationSec: storyboard.totalDurationSec,
      srt,
      vtt,
      estimatedCostUsd: 0,
      note: `Prepared ${voice.name} cues and timed SRT/VTT subtitles.`,
    };
  },
};

export const mockImageProvider: ImageProvider = {
  info: {
    stage: "images",
    providerId: "mock-style-library",
    mode: "mock",
    label: "Local launch artwork library",
  },
  async run(input, storyboard) {
    const style = getStyleBySlug(input.styleSlug);
    return {
      scenes: storyboard.scenes,
      assetCount: storyboard.scenes.length,
      estimatedCostUsd: 0,
      note: `Assigned ${storyboard.scenes.length} vertical frames using ${style.name} styling.`,
    };
  },
};

export const mockRenderProvider: RenderProvider = {
  info: {
    stage: "render",
    providerId: "mock-canvas-recorder",
    mode: "mock",
    label: "Browser Canvas + ambient bed",
  },
  async run(input, storyboard) {
    return {
      width: 720,
      height: 1280,
      fps: 24,
      targetLengthSeconds: storyboard.totalDurationSec,
      captionStyle: input.captionStyle,
      includeAmbientBed: input.includeAmbientBed,
      sceneCount: storyboard.scenes.length,
      format: "browser-webm",
      estimatedCostUsd: 0,
      narrationMuxed: false,
      note: "Manifest ready for in-browser 720x1280 MediaRecorder export (WebM, or MP4 where the browser supports it). Export length matches the storyboard; narration is not muxed into the file yet, ambient bed only.",
    };
  },
};

export const mockEmailProvider: EmailProvider = {
  info: {
    stage: "email",
    providerId: "mock-email-preview",
    mode: "mock",
    label: "Draft email preview (no send)",
  },
  async buildPreview(input, storyboard) {
    const style = getStyleBySlug(input.styleSlug);
    const voice = getVoiceBySlug(input.voiceSlug);
    return {
      subject: `Ready for review: ${storyboard.title}`,
      summary: `${storyboard.scenes.length} scenes in ${style.name} with ${voice.name} narration (${storyboard.totalDurationSec}s target). Nothing posts to YouTube until you approve.`,
      approveLabel: "Approve & queue upload",
      mode: "mock",
      estimatedCostUsd: 0,
      sent: false,
    };
  },
};
