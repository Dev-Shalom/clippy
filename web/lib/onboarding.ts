import {
  ALLOWED_LENGTHS,
  FREE_TRIAL_MAX_SECONDS,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  computeCreditCost,
} from "@/convex/config";

export {
  ALLOWED_LENGTHS,
  FREE_TRIAL_MAX_SECONDS,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  computeCreditCost,
};

export interface StudioProfile {
  niche: string;
  audience: string;
  tone: string;
  defaultLengthSeconds: number;
  frequency: string;
  defaultStyleSlug: string;
  defaultVoiceSlug: string;
  updatedAt?: number;
}

export const NICHE_SUGGESTIONS = [
  "Short mysteries",
  "Everyday history",
  "Science explained",
  "Internet lore",
  "Bedtime folklore",
  "Tech stories",
] as const;

export const AUDIENCE_SUGGESTIONS = [
  "Curious adults",
  "Teens & young adults",
  "Gamers",
  "General viewers",
  "Night listeners",
] as const;

export const TONE_OPTIONS = [
  { label: "Calm & curious", hint: "Measured, reflective storytelling" },
  { label: "Dry & mysterious", hint: "Quiet tension, crisp hooks" },
  { label: "Warm & friendly", hint: "Approachable, easy pacing" },
  { label: "Crisp & direct", hint: "Tight facts, zero filler" },
  { label: "Playful", hint: "Light wit, upbeat rhythm" },
] as const;

export const FREQUENCY_OPTIONS = [
  { value: "Daily", hint: "One draft ready every day" },
  { value: "3 times a week", hint: "Steady pace with room to edit" },
  { value: "Twice a week", hint: "Balanced weekly schedule" },
  { value: "Weekly", hint: "One standout story each week" },
  { value: "Manual only", hint: "Generate only when you start one" },
] as const;

export function formatLengthLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = seconds / 60;
  return `${mins} min`;
}

export function getStyleBySlug(slug: string) {
  return LAUNCH_STYLES.find((s) => s.slug === slug) ?? LAUNCH_STYLES[0];
}

export function getVoiceBySlug(slug: string) {
  return LAUNCH_VOICES.find((v) => v.slug === slug) ?? LAUNCH_VOICES[0];
}

export const DEFAULT_PROFILE: StudioProfile = {
  niche: "",
  audience: "",
  tone: TONE_OPTIONS[0].label,
  defaultLengthSeconds: 30,
  frequency: FREQUENCY_OPTIONS[1].value,
  defaultStyleSlug: LAUNCH_STYLES[0].slug,
  defaultVoiceSlug: LAUNCH_VOICES[0].slug,
};
