export const BASE_BLOCK_SECONDS = 10;

export const ALLOWED_LENGTHS = [15, 30, 60, 120, 180] as const;

export const PREMIUM_VOICE_SURCHARGE = 2;

export const FREE_TRIAL_CREDITS = 9;
export const FREE_TRIAL_MAX_SECONDS = 30;

export const APPROVAL_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const PASSWORD_MIN_LENGTH = 10;

export const LAUNCH_STYLES = [
  {
    slug: "cartoon",
    name: "2D cartoon",
    previewImage: "/images/style-2d-cartoon.jpg",
    imagePromptTemplate:
      "Flat color 2D cartoon illustration, bold clean ink outlines, friendly readable shapes, vertical 9:16 composition, no text.",
    palette: ["#1e293b", "#f59e0b", "#e8501f", "#f8fafc"],
    subtitleStyle: "clean-bold",
    creditMultiplier: 1.0,
    active: true,
  },
  {
    slug: "blocky",
    name: "Roblox-style story",
    previewImage: "/images/style-roblox-blocky.jpg",
    imagePromptTemplate:
      "Stylized blocky 3D diorama world, toy-like simple geometry, soft morning shadows, vertical 9:16 composition, no text.",
    palette: ["#334155", "#60a5fa", "#fbbf24", "#f8fafc"],
    subtitleStyle: "panel-box",
    creditMultiplier: 1.2,
    active: true,
  },
  {
    slug: "dark",
    name: "Dark illustrated",
    previewImage: "/images/style-dark-illustrated.jpg",
    imagePromptTemplate:
      "Moody graphic-novel ink illustration, deep charcoal mist, subtle warm amber rim light, vertical 9:16 composition, no text.",
    palette: ["#09090b", "#3f3f46", "#d97706", "#f5f5f7"],
    subtitleStyle: "minimal",
    creditMultiplier: 1.3,
    active: true,
  },
  {
    slug: "comic",
    name: "Clean comic",
    previewImage: "/images/style-clean-comic.jpg",
    imagePromptTemplate:
      "Clean modern comic book illustration, sharp ink contours, subtle halftone dot texture, twilight contrast, vertical 9:16, no text.",
    palette: ["#111827", "#3b82f6", "#f97316", "#f9fafb"],
    subtitleStyle: "panel-box",
    creditMultiplier: 1.1,
    active: true,
  },
] as const;

export const LAUNCH_VOICES = [
  {
    slug: "calm",
    name: "Calm narrator",
    tone: "Measured, low register",
    provider: "mock",
    providerVoiceId: "mock-calm",
    previewUrl: "",
    premium: false,
    active: true,
  },
  {
    slug: "mystery",
    name: "Late-night storyteller",
    tone: "Slow pauses, dry warmth",
    provider: "mock",
    providerVoiceId: "mock-mystery",
    previewUrl: "",
    premium: false,
    active: true,
  },
  {
    slug: "crisp",
    name: "Crisp explainer",
    tone: "Even pace, bright edges",
    provider: "mock",
    providerVoiceId: "mock-crisp",
    previewUrl: "",
    premium: true,
    active: true,
  },
  {
    slug: "warm",
    name: "Warm guide",
    tone: "Conversational, friendly",
    provider: "mock",
    providerVoiceId: "mock-warm",
    previewUrl: "",
    premium: true,
    active: true,
  },
] as const;

export function computeCreditCost(params: {
  lengthSeconds: number;
  creditMultiplier: number;
  premiumVoice: boolean;
}) {
  const blocks = Math.ceil(params.lengthSeconds / BASE_BLOCK_SECONDS);
  const styledCredits = Math.ceil(blocks * params.creditMultiplier);
  const voiceSurcharge = params.premiumVoice ? PREMIUM_VOICE_SURCHARGE : 0;
  return {
    blocks,
    styleExtra: styledCredits - blocks,
    voiceSurcharge,
    totalCredits: styledCredits + voiceSurcharge,
  };
}
