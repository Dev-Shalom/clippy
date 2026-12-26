import { getStyleBySlug, type StudioProfile } from "@/lib/onboarding";

export type CameraMotion = "zoom-in" | "zoom-out" | "pan-left" | "pan-right";

export interface StoryboardScene {
  id: string;
  label: string;
  narration: string;
  caption: string;
  imageSrc: string;
  bleedCrop: boolean;
  cameraMotion: CameraMotion;
  durationSec: number;
  startSec: number;
  imageSource?: string;
  imageLicence?: string;
  imageAttribution?: string;
  imageQuery?: string;
}

export interface Storyboard {
  title: string;
  niche: string;
  styleSlug: string;
  voiceSlug: string;
  totalDurationSec: number;
  scenes: StoryboardScene[];
  fullScript: string;
}

interface ImagePoolItem {
  src: string;
  bleedCrop: boolean;
}

const STYLE_IMAGE_POOLS: Record<string, readonly ImagePoolItem[]> = {
  cartoon: [
    { src: "/images/style-2d-cartoon.jpg", bleedCrop: false },
    { src: "/images/hero-pier-house.jpg", bleedCrop: false },
    { src: "/images/how-approval-desk.jpg", bleedCrop: false },
    { src: "/images/hero-pier-dawn.jpg", bleedCrop: false },
    { src: "/images/hero-story-pier.jpg", bleedCrop: false },
  ],
  blocky: [
    { src: "/images/style-roblox-blocky.jpg", bleedCrop: false },
    { src: "/images/hero-pier-dawn.jpg", bleedCrop: false },
    { src: "/images/how-approval-desk.jpg", bleedCrop: false },
    { src: "/images/approval-clock-tower.jpg", bleedCrop: false },
    { src: "/images/hero-pier-house.jpg", bleedCrop: false },
  ],
  dark: [
    { src: "/images/style-dark-illustrated.jpg", bleedCrop: false },
    { src: "/images/hero-pier-lantern.jpg", bleedCrop: false },
    { src: "/images/approval-clock-tower.jpg", bleedCrop: false },
    { src: "/images/hero-story-pier.jpg", bleedCrop: false },
    { src: "/images/hero-pier-house.jpg", bleedCrop: false },
  ],
  comic: [
    { src: "/images/style-clean-comic.jpg", bleedCrop: true },
    { src: "/images/approval-clock-tower.jpg", bleedCrop: false },
    { src: "/images/hero-pier-lantern.jpg", bleedCrop: false },
    { src: "/images/how-approval-desk.jpg", bleedCrop: false },
    { src: "/images/hero-pier-dawn.jpg", bleedCrop: false },
  ],
};

const MOTIONS: readonly CameraMotion[] = [
  "zoom-in",
  "pan-right",
  "zoom-out",
  "pan-left",
];

function cleanFocus(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  return trimmed ? trimmed : fallback;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function mentionsAvoided(text: string, avoidTopics: readonly string[]): boolean {
  if (!avoidTopics || avoidTopics.length === 0) return false;
  const lower = text.toLowerCase();
  return avoidTopics.some((term) => {
    const clean = term.trim().toLowerCase();
    return clean.length >= 3 && lower.includes(clean);
  });
}

export function generateTopicIdeas(
  profile: StudioProfile,
  count = 4,
  excludeTitles: readonly string[] = []
): string[] {
  const niche = cleanFocus(profile.niche, "everyday mysteries");
  const focusList =
    profile.subTopics.length > 0
      ? profile.subTopics
      : [niche, "hidden details", "quiet turning points", "forgotten records"];
  const audience = cleanFocus(profile.audience, "curious viewers").toLowerCase();
  const excluded = new Set(excludeTitles.map((t) => t.trim().toLowerCase()));

  const templates: ((subject: string) => string)[] = [
    (s) => `Why ${s.toLowerCase()} changed overnight without anyone noticing`,
    (s) => `The overlooked detail inside ${s.toLowerCase()} most people skip`,
    (s) => `Three minutes before ${s.toLowerCase()} stopped making sense`,
    (s) => `What ${audience} keep getting wrong about ${s.toLowerCase()}`,
    (s) => `The quiet record left behind by ${s.toLowerCase()}`,
    (s) => `How one ordinary decision reshaped ${s.toLowerCase()}`,
    (s) => `The second clue in ${s.toLowerCase()} that reframes the story`,
    (s) => `Why ${s.toLowerCase()} still holds up under a closer look`,
    (s) => `The small clue behind ${niche.toLowerCase()}: ${s.toLowerCase()}`,
    (s) => `A short guide to ${s.toLowerCase()} nobody explained clearly`,
  ];

  const candidates: string[] = [];
  const seed = hashString(
    `${niche}|${focusList.join(",")}|${profile.hookStyle}|${excludeTitles.length}`
  );

  for (let i = 0; i < templates.length * 2; i++) {
    const subject = focusList[(seed + i) % focusList.length];
    const tpl = templates[(seed + i * 3) % templates.length];
    const title = tpl(subject);
    const key = title.toLowerCase();
    if (
      excluded.has(key) ||
      candidates.some((c) => c.toLowerCase() === key) ||
      mentionsAvoided(title, profile.avoidTopics)
    ) {
      continue;
    }
    candidates.push(title);
    if (candidates.length >= count) break;
  }

  return candidates;
}

function buildHookLine(topic: string, profile: StudioProfile): string {
  const cleanTopic = topic.trim().replace(/[.?!]+$/, "");
  switch (profile.hookStyle) {
    case "Cold fact":
      return `Most people miss this detail on the first pass: ${cleanTopic.toLowerCase()}.`;
    case "Middle of the scene":
      return `Picture the room going quiet the moment someone brought up ${cleanTopic.toLowerCase()}.`;
    case "Contrarian take":
      return `The common explanation behind ${cleanTopic.toLowerCase()} leaves out the part that actually matters.`;
    case "Question opener":
    default:
      return `Have you ever noticed why ${cleanTopic.toLowerCase()} still draws people back?`;
  }
}

function buildEndingLine(profile: StudioProfile): string {
  switch (profile.endingStyle) {
    case "Clean takeaway":
      return `Once you see the pattern behind it, the whole sequence becomes much easier to spot next time.`;
    case "Comment prompt":
      return `What detail stood out most to you, and which part would you look into next?`;
    case "Quiet fade":
      return `The record closes right there, leaving just the quiet fact on the page.`;
    case "Open loop":
    default:
      return `And the strange part is what happened right after, which belongs to another night.`;
  }
}

function buildBodyBeats(topic: string, profile: StudioProfile): string[] {
  const niche = cleanFocus(profile.niche, "this topic").toLowerCase();
  const audience = cleanFocus(profile.audience, "viewers").toLowerCase();
  const subFocus =
    profile.subTopics.length > 0
      ? profile.subTopics[0].toLowerCase()
      : niche;

  const toneNote = (() => {
    switch (profile.tone) {
      case "Dry & mysterious":
        return "Nothing about the timing lined up, and the footnotes made it harder to ignore.";
      case "Warm & friendly":
        return "When you slow it down, the human reason behind it actually makes a lot of sense.";
      case "Crisp & direct":
        return "Strip away the guesses and only three confirmed details remain on the timeline.";
      case "Playful":
        return "At first glance it looks like a harmless quirk, right until the second piece drops in.";
      case "Calm & curious":
      default:
        return "If you look past the headline version, a quieter and more interesting story shows up.";
    }
  })();

  const beats = [
    `In ${niche}, small moments around ${subFocus} rarely stay simple once you check the dates.`,
    `${toneNote}`,
    `That is why ${audience} keep returning to ${topic.trim().toLowerCase().replace(/[.?!]+$/, "")} whenever the subject comes up.`,
    `One ordinary adjustment shifted the outcome before anyone realized it was worth writing down.`,
  ];

  if (profile.inspirationNote.trim()) {
    beats.push(
      `Keep the pacing unhurried, letting each image linger long enough for the detail to land.`
    );
  }

  return beats;
}

function shortenCaption(sentence: string): string {
  const words = sentence.trim().split(/\s+/);
  if (words.length <= 12) return sentence.trim();
  return `${words.slice(0, 12).join(" ")}...`;
}

export function computeSceneCount(lengthSeconds: number): number {
  if (lengthSeconds <= 15) return 3;
  if (lengthSeconds <= 30) return 4;
  if (lengthSeconds <= 60) return 5;
  return 6;
}

export function computeSceneTimings(
  totalDurationSec: number,
  sceneCount: number
): { startSec: number; durationSec: number }[] {
  const clampedTotal = Math.max(10, totalDurationSec);
  const count = Math.max(2, sceneCount);
  const base = clampedTotal / count;
  return Array.from({ length: count }, (_, idx) => {
    const startSec = Number((idx * base).toFixed(2));
    const durationSec =
      idx === count - 1
        ? Number((clampedTotal - startSec).toFixed(2))
        : Number(base.toFixed(2));
    return { startSec, durationSec };
  });
}

export function generateStoryboard(
  topic: string,
  profile: StudioProfile,
  overrides?: {
    styleSlug?: string;
    voiceSlug?: string;
    lengthSeconds?: number;
  }
): Storyboard {
  const style = getStyleBySlug(overrides?.styleSlug ?? profile.defaultStyleSlug);
  const voiceSlug = overrides?.voiceSlug ?? profile.defaultVoiceSlug;
  const totalDurationSec =
    overrides?.lengthSeconds ?? profile.defaultLengthSeconds ?? 30;
  const cleanTitle = cleanFocus(topic, `A closer look at ${profile.niche || "today's story"}`);

  const sceneCount = computeSceneCount(totalDurationSec);
  const pool = STYLE_IMAGE_POOLS[style.slug] ?? STYLE_IMAGE_POOLS.cartoon;
  const hook = buildHookLine(cleanTitle, profile);
  const ending = buildEndingLine(profile);
  const bodyBeats = buildBodyBeats(cleanTitle, profile);

  const narrations: string[] = [hook];
  const bodyNeeded = Math.max(1, sceneCount - 2);
  for (let i = 0; i < bodyNeeded; i++) {
    narrations.push(bodyBeats[i % bodyBeats.length]);
  }
  narrations.push(ending);

  // Keep preview renders snappy while reflecting requested clip structure
  const timings = computeSceneTimings(totalDurationSec, sceneCount);

  const visualHints = ["wide establishing shot", "close detail", "unexpected clue", "reaction moment", "turning point", "quiet final frame"];
  const topicWords = cleanTitle.replace(/^(why|how|what|the|three minutes before)\s+/i, "").split(/\s+/).filter((w) => w.length > 3).slice(0, 4).join(" ");
  const scenes: StoryboardScene[] = narrations.map((narration, index) => {
    const image = pool[index % pool.length];
    const label =
      index === 0
        ? "Hook"
        : index === narrations.length - 1
          ? "Close"
          : `Scene ${index + 1}`;
    return {
      id: `scene-${index + 1}`,
      label,
      narration,
      caption: shortenCaption(narration),
      imageSrc: image.src,
      bleedCrop: image.bleedCrop,
      cameraMotion: MOTIONS[index % MOTIONS.length],
      durationSec: timings[index].durationSec,
      startSec: timings[index].startSec,
      imageQuery: `${topicWords || profile.niche} ${visualHints[index % visualHints.length]}`.trim(),
    };
  });

  return {
    title: cleanTitle,
    niche: cleanFocus(profile.niche, "Short stories"),
    styleSlug: style.slug,
    voiceSlug,
    totalDurationSec,
    scenes,
    fullScript: scenes.map((s) => s.narration).join(" "),
  };
}
