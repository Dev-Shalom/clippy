import {
  ALLOWED_LENGTHS,
  FREE_TRIAL_MAX_SECONDS,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  PREMIUM_VOICE_SURCHARGE,
  computeCreditCost,
} from "@/convex/config";

export {
  ALLOWED_LENGTHS,
  FREE_TRIAL_MAX_SECONDS,
  LAUNCH_STYLES,
  LAUNCH_VOICES,
  PREMIUM_VOICE_SURCHARGE,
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
  subTopics: string[];
  contentGoal: string;
  hookStyle: string;
  endingStyle: string;
  avoidTopics: string[];
  inspirationNote: string;
  narrationPace: string;
  captionStyle: string;
  preferredDeviceVoice: string;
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

export const SUB_TOPIC_SUGGESTIONS: Record<string, readonly string[]> = {
  "Short mysteries": [
    "Missing ships",
    "Unexplained signals",
    "Locked rooms",
    "Cold cases",
    "Strange maps",
    "Lost towns",
  ],
  "Everyday history": [
    "Forgotten inventions",
    "Daily life",
    "Royal quirks",
    "Ancient markets",
    "Postal oddities",
    "Old architecture",
  ],
  "Science explained": [
    "Deep ocean",
    "Space weather",
    "Memory & sleep",
    "Optical illusions",
    "Weird physics",
    "Animal senses",
  ],
  "Internet lore": [
    "Lost websites",
    "Early forums",
    "Mystery videos",
    "Game glitches",
    "Viral hoaxes",
    "Archive finds",
  ],
  "Bedtime folklore": [
    "Forest tales",
    "Coastal myths",
    "Lantern stories",
    "Winter legends",
    "Traveler fables",
    "Night sky myths",
  ],
  "Tech stories": [
    "Hardware fails",
    "Early computers",
    "Famous bugs",
    "Design pivots",
    "Hidden easter eggs",
    "Cable networks",
  ],
};

export const DEFAULT_SUB_TOPIC_SUGGESTIONS = [
  "Origin stories",
  "Unsolved puzzles",
  "Hidden details",
  "Turning points",
  "Surprising numbers",
  "Small moments",
  "Myths vs facts",
  "Behind the scenes",
] as const;

export const AUDIENCE_SUGGESTIONS = [
  "Curious adults",
  "Teens & young adults",
  "Gamers",
  "General viewers",
  "Night listeners",
] as const;

export const CONTENT_GOALS = [
  { label: "Grow subscribers", hint: "Memorable stories worth following for the next one" },
  { label: "Boost watch time", hint: "Tight pacing and open loops that hold to the end" },
  { label: "Spark comments", hint: "Thought-provoking angles viewers want to debate" },
  { label: "Build calm authority", hint: "Measured, clear explainers people save and revisit" },
] as const;

export const TONE_OPTIONS = [
  { label: "Calm & curious", hint: "Measured, reflective storytelling" },
  { label: "Dry & mysterious", hint: "Quiet tension, crisp hooks" },
  { label: "Warm & friendly", hint: "Approachable, easy pacing" },
  { label: "Crisp & direct", hint: "Tight facts, zero filler" },
  { label: "Playful", hint: "Light wit, upbeat rhythm" },
] as const;

export const HOOK_STYLES = [
  { label: "Question opener", hint: "Starts with a sharp question viewers want answered" },
  { label: "Cold fact", hint: "Drops an unexpected detail in the first sentence" },
  { label: "Middle of the scene", hint: "Opens straight inside the moment that matters" },
  { label: "Contrarian take", hint: "Challenges the version most people assume is true" },
] as const;

export const ENDING_STYLES = [
  { label: "Open loop", hint: "Leaves one lingering question that invites replay" },
  { label: "Clean takeaway", hint: "Wraps up cleanly with one clear idea to remember" },
  { label: "Comment prompt", hint: "Asks viewers what they would have done" },
  { label: "Quiet fade", hint: "Ends softly on the final image, no loud callout" },
] as const;

export const AVOID_SUGGESTIONS = [
  "Graphic violence",
  "Politics",
  "Clickbait hype",
  "Medical advice",
  "Financial advice",
  "Celebrity gossip",
  "Jumpscares",
  "Slang overload",
] as const;

export const FREQUENCY_OPTIONS = [
  { value: "Daily", hint: "One draft ready every day" },
  { value: "3 times a week", hint: "Steady pace with room to edit" },
  { value: "Twice a week", hint: "Balanced weekly schedule" },
  { value: "Weekly", hint: "One standout story each week" },
  { value: "Manual only", hint: "Generate only when you start one" },
] as const;

export const NARRATION_PACES = [
  { label: "Slow & reflective", hint: "More room between sentences", rate: 0.9 },
  { label: "Balanced", hint: "Natural storytelling cadence", rate: 1.0 },
  { label: "Brisk", hint: "Snappy short-form delivery", rate: 1.12 },
] as const;

export const CAPTION_STYLES = [
  { label: "Bold centered", hint: "High-contrast phrase lines centered in frame" },
  { label: "Clean bottom", hint: "Quiet lower-third subtitles with subtle plate" },
  { label: "Word highlight", hint: "Ember accent marks the active phrase rhythm" },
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

export function getSubTopicSuggestions(niche: string): readonly string[] {
  const exact = SUB_TOPIC_SUGGESTIONS[niche.trim()];
  if (exact) return exact;
  const lower = niche.trim().toLowerCase();
  const matchedKey = Object.keys(SUB_TOPIC_SUGGESTIONS).find(
    (key) => lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)
  );
  if (matchedKey && lower.length > 2) {
    return SUB_TOPIC_SUGGESTIONS[matchedKey];
  }
  return DEFAULT_SUB_TOPIC_SUGGESTIONS;
}

export function normalizeProfile(
  input: Partial<StudioProfile> | null | undefined
): StudioProfile {
  return {
    niche: input?.niche ?? DEFAULT_PROFILE.niche,
    audience: input?.audience ?? DEFAULT_PROFILE.audience,
    tone: input?.tone ?? DEFAULT_PROFILE.tone,
    defaultLengthSeconds:
      input?.defaultLengthSeconds ?? DEFAULT_PROFILE.defaultLengthSeconds,
    frequency: input?.frequency ?? DEFAULT_PROFILE.frequency,
    defaultStyleSlug: input?.defaultStyleSlug ?? DEFAULT_PROFILE.defaultStyleSlug,
    defaultVoiceSlug: input?.defaultVoiceSlug ?? DEFAULT_PROFILE.defaultVoiceSlug,
    subTopics: Array.isArray(input?.subTopics) ? input.subTopics : [],
    contentGoal: input?.contentGoal || DEFAULT_PROFILE.contentGoal,
    hookStyle: input?.hookStyle || DEFAULT_PROFILE.hookStyle,
    endingStyle: input?.endingStyle || DEFAULT_PROFILE.endingStyle,
    avoidTopics: Array.isArray(input?.avoidTopics) ? input.avoidTopics : [],
    inspirationNote: input?.inspirationNote ?? "",
    narrationPace: input?.narrationPace || DEFAULT_PROFILE.narrationPace,
    captionStyle: input?.captionStyle || DEFAULT_PROFILE.captionStyle,
    preferredDeviceVoice: input?.preferredDeviceVoice ?? "",
    updatedAt: input?.updatedAt,
  };
}

export const DEFAULT_PROFILE: StudioProfile = {
  niche: "",
  audience: "",
  tone: TONE_OPTIONS[0].label,
  defaultLengthSeconds: 30,
  frequency: FREQUENCY_OPTIONS[1].value,
  defaultStyleSlug: LAUNCH_STYLES[0].slug,
  defaultVoiceSlug: LAUNCH_VOICES[0].slug,
  subTopics: [],
  contentGoal: CONTENT_GOALS[0].label,
  hookStyle: HOOK_STYLES[0].label,
  endingStyle: ENDING_STYLES[0].label,
  avoidTopics: [],
  inspirationNote: "",
  narrationPace: NARRATION_PACES[1].label,
  captionStyle: CAPTION_STYLES[0].label,
  preferredDeviceVoice: "",
};

export interface StudioExtraPreferences {
  subTopics: string[];
  contentGoal: string;
  hookStyle: string;
  endingStyle: string;
  avoidTopics: string[];
  inspirationNote: string;
  narrationPace: string;
  captionStyle: string;
  preferredDeviceVoice: string;
}

const PREFS_STORAGE_KEY = "clipply:studio-prefs-v1";

export function extractExtraPreferences(profile: StudioProfile): StudioExtraPreferences {
  return {
    subTopics: profile.subTopics,
    contentGoal: profile.contentGoal,
    hookStyle: profile.hookStyle,
    endingStyle: profile.endingStyle,
    avoidTopics: profile.avoidTopics,
    inspirationNote: profile.inspirationNote,
    narrationPace: profile.narrationPace,
    captionStyle: profile.captionStyle,
    preferredDeviceVoice: profile.preferredDeviceVoice,
  };
}

export function saveLocalStudioPreferences(profile: StudioProfile): void {
  if (typeof window === "undefined") return;
  try {
    const payload = extractExtraPreferences(profile);
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function clearLocalStudioPreferences(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function readLocalStudioPreferences(): Partial<StudioExtraPreferences> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioExtraPreferences>;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Merges server profile with any locally cached extended preferences when the
 * live Convex deployment has not yet pushed the newer optional fields.
 */
export function mergeServerAndLocalProfile(
  serverProfile: Partial<StudioProfile> | null | undefined
): StudioProfile {
  const local = readLocalStudioPreferences();
  const hasExtendedOnServer =
    serverProfile !== null &&
    serverProfile !== undefined &&
    ("subTopics" in serverProfile || "hookStyle" in serverProfile);

  if (hasExtendedOnServer || !local) {
    return normalizeProfile(serverProfile);
  }

  return normalizeProfile({
    ...serverProfile,
    subTopics: Array.isArray(local.subTopics) ? local.subTopics : [],
    contentGoal: local.contentGoal,
    hookStyle: local.hookStyle,
    endingStyle: local.endingStyle,
    avoidTopics: Array.isArray(local.avoidTopics) ? local.avoidTopics : [],
    inspirationNote: local.inspirationNote,
    narrationPace: local.narrationPace,
    captionStyle: local.captionStyle,
    preferredDeviceVoice: local.preferredDeviceVoice,
  });
}
