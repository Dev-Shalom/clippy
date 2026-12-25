import { isAuthenticatedNextjs } from "@convex-dev/auth/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { ALLOWED_LENGTHS, LAUNCH_STYLES, LAUNCH_VOICES } from "@/convex/config";
import { CAPTION_STYLES, normalizeProfile, type StudioProfile } from "@/lib/onboarding";
import { runVideoPipeline } from "@/lib/providers";
import type { StoryboardScene } from "@/lib/storyEngine";

export const dynamic = "force-dynamic";

const ALLOWED_STYLE_SLUGS = new Set<string>(LAUNCH_STYLES.map((s) => s.slug));
const ALLOWED_VOICE_SLUGS = new Set<string>(LAUNCH_VOICES.map((v) => v.slug));
const ALLOWED_CAPTIONS = new Set<string>(CAPTION_STYLES.map((c) => c.label));

function sanitizeString(value: unknown, maxLen: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLen) : "";
}

function sanitizeStringArray(value: unknown, maxItems = 12, maxLen = 60): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const clean = item.trim().slice(0, maxLen);
    if (clean) out.push(clean);
    if (out.length >= maxItems) break;
  }
  return out;
}

export async function POST(request: NextRequest) {
  // Enforce session authentication when Convex Auth is configured.
  if (process.env.NEXT_PUBLIC_CONVEX_URL) {
    const authed = await isAuthenticatedNextjs();
    if (!authed) {
      return NextResponse.json(
        { error: "Sign in to run the video pipeline." },
        { status: 401 }
      );
    }
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const topic = sanitizeString(body.topic, 180);
  if (!topic) {
    return NextResponse.json(
      { error: "Enter a story topic before running the pipeline." },
      { status: 400 }
    );
  }

  const styleSlug = sanitizeString(body.styleSlug, 40).toLowerCase();
  if (!ALLOWED_STYLE_SLUGS.has(styleSlug)) {
    return NextResponse.json(
      { error: "Choose one of the supported launch styles." },
      { status: 400 }
    );
  }

  const voiceSlug = sanitizeString(body.voiceSlug, 40).toLowerCase();
  if (!ALLOWED_VOICE_SLUGS.has(voiceSlug)) {
    return NextResponse.json(
      { error: "Choose one of the supported launch voices." },
      { status: 400 }
    );
  }

  const lengthSeconds = Number(body.lengthSeconds);
  if (!(ALLOWED_LENGTHS as readonly number[]).includes(lengthSeconds)) {
    return NextResponse.json(
      { error: "Choose one of the supported video lengths." },
      { status: 400 }
    );
  }

  const rawCaption = sanitizeString(body.captionStyle, 60);
  const captionStyle = ALLOWED_CAPTIONS.has(rawCaption) ? rawCaption : CAPTION_STYLES[0].label;
  const includeAmbientBed = body.includeAmbientBed !== false;

  const rawProfile =
    body.profile && typeof body.profile === "object"
      ? (body.profile as Record<string, unknown>)
      : {};

  const profile: StudioProfile = normalizeProfile({
    niche: sanitizeString(rawProfile.niche, 120) || "Short mysteries",
    audience: sanitizeString(rawProfile.audience, 120) || "Curious viewers",
    tone: sanitizeString(rawProfile.tone, 80) || "Calm & curious",
    defaultLengthSeconds: lengthSeconds,
    frequency: sanitizeString(rawProfile.frequency, 80) || "3 times a week",
    defaultStyleSlug: styleSlug,
    defaultVoiceSlug: voiceSlug,
    subTopics: sanitizeStringArray(rawProfile.subTopics),
    contentGoal: sanitizeString(rawProfile.contentGoal, 80),
    hookStyle: sanitizeString(rawProfile.hookStyle, 80),
    endingStyle: sanitizeString(rawProfile.endingStyle, 80),
    avoidTopics: sanitizeStringArray(rawProfile.avoidTopics),
    inspirationNote: sanitizeString(rawProfile.inspirationNote, 320),
    narrationPace: sanitizeString(rawProfile.narrationPace, 60),
    captionStyle,
    preferredDeviceVoice: sanitizeString(rawProfile.preferredDeviceVoice, 140),
  });

  const allowedMotions = new Set(["zoom-in", "zoom-out", "pan-left", "pan-right"]);
  const existingScenes: StoryboardScene[] | undefined = Array.isArray(body.existingScenes)
    ? body.existingScenes
        .slice(0, 8)
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
        .map((s, idx) => {
          const rawSrc = sanitizeString(s.imageSrc, 200);
          const safeImageSrc =
            rawSrc.startsWith("/images/") && !rawSrc.includes("..") ? rawSrc : "";
          const rawMotion = sanitizeString(s.cameraMotion, 20);
          const cameraMotion = allowedMotions.has(rawMotion)
            ? (rawMotion as StoryboardScene["cameraMotion"])
            : "zoom-in";
          return {
            id: sanitizeString(s.id, 40) || `scene-${idx + 1}`,
            label: sanitizeString(s.label, 40) || `Scene ${idx + 1}`,
            narration: sanitizeString(s.narration, 600),
            caption: sanitizeString(s.caption, 200),
            imageSrc: safeImageSrc,
            bleedCrop: Boolean(s.bleedCrop),
            cameraMotion,
            durationSec: Math.max(1, Number(s.durationSec) || 5),
            startSec: Math.max(0, Number(s.startSec) || 0),
          };
        })
    : undefined;

  try {
    const result = await runVideoPipeline({
      topic,
      profile,
      styleSlug,
      voiceSlug,
      lengthSeconds,
      captionStyle,
      includeAmbientBed,
      existingScenes,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Pipeline failed to prepare this draft.",
      },
      { status: 500 }
    );
  }
}
