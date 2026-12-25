import { computeCreditCost, getStyleBySlug, getVoiceBySlug } from "@/lib/onboarding";
import type { PipelineCostBreakdown, ProviderMode } from "@/lib/providers/types";

// Baseline projected unit costs for future paid APIs (USD per clip).
// Used solely for Phase 2 cost calibration (R-003) before setting live prices.
const PROJECTED_LIVE_RATES = {
  scriptPer1kWordsUsd: 0.008,
  standardVoicePerMinUsd: 0.03,
  premiumVoicePerMinUsd: 0.14,
  imagePerSceneUsd: 0.025,
  renderPerMinUsd: 0.015,
  emailPerSendUsd: 0.001,
} as const;

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

export function estimateVideoUnitCostUsd(params: {
  lengthSeconds: number;
  sceneCount: number;
  wordCount: number;
  styleSlug: string;
  voiceSlug: string;
  modes?: Partial<Record<"script" | "voice" | "images" | "render" | "email", ProviderMode>>;
  quotaUnits?: Partial<Record<"script" | "voice" | "images" | "render" | "email", number>>;
}): PipelineCostBreakdown {
  const style = getStyleBySlug(params.styleSlug);
  const voice = getVoiceBySlug(params.voiceSlug);
  const minutes = Math.max(0.25, params.lengthSeconds / 60);

  const liveScript = round4(
    Math.max(0.002, (Math.max(1, params.wordCount) / 1000) * PROJECTED_LIVE_RATES.scriptPer1kWordsUsd)
  );
  const liveVoice = round4(
    minutes * (voice.premium ? PROJECTED_LIVE_RATES.premiumVoicePerMinUsd : PROJECTED_LIVE_RATES.standardVoicePerMinUsd)
  );
  const liveImages = round4(params.sceneCount * PROJECTED_LIVE_RATES.imagePerSceneUsd);
  const liveRender = round4(minutes * PROJECTED_LIVE_RATES.renderPerMinUsd);
  const liveEmail = round4(PROJECTED_LIVE_RATES.emailPerSendUsd);
  const projectedLiveTotalUsd = round4(
    liveScript + liveVoice + liveImages + liveRender + liveEmail
  );

  const mode = params.modes ?? {};
  const scriptUsd = mode.script === "live" ? liveScript : 0;
  const voiceUsd = mode.voice === "live" ? liveVoice : 0;
  const imagesUsd = mode.images === "live" ? liveImages : 0;
  const renderUsd = mode.render === "live" ? liveRender : 0;
  const emailUsd = mode.email === "live" ? liveEmail : 0;
  const totalUsd = round4(scriptUsd + voiceUsd + imagesUsd + renderUsd + emailUsd);

  const creditEstimate = computeCreditCost({
    lengthSeconds: params.lengthSeconds,
    creditMultiplier: style.creditMultiplier,
    premiumVoice: voice.premium,
  });

  return {
    scriptUsd,
    voiceUsd,
    imagesUsd,
    renderUsd,
    emailUsd,
    totalUsd,
    projectedLiveTotalUsd,
    creditsCharged: creditEstimate.totalCredits,
    revenueHintPerCreditUsd: round4(
      projectedLiveTotalUsd / Math.max(1, creditEstimate.totalCredits)
    ),
    quotaUnits: {
      script: params.quotaUnits?.script ?? 0,
      voice: params.quotaUnits?.voice ?? 0,
      images: params.quotaUnits?.images ?? 0,
      render: params.quotaUnits?.render ?? 0,
      email: params.quotaUnits?.email ?? 0,
    },
  };
}
