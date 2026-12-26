import { getStyleBySlug, getVoiceBySlug } from "@/lib/onboarding";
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
  RenderProvider,
  ScriptProvider,
  VoiceProvider,
} from "@/lib/providers/types";
import { buildSrt, buildVtt } from "@/lib/subtitles";

/**
 * Free-first adapters. Every adapter is optional: a missing key, a quota
 * response (429), or a network failure falls back to the local free
 * implementation and says so in the job-step note. Keys are read only on
 * the server (pipeline API route); never expose them to the client.
 */

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 20000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// --- Script: local template (free) ---------------------------------------

export const templateScriptProvider: ScriptProvider = {
  info: {
    stage: "script",
    providerId: "template-story-engine",
    mode: "free",
    label: "Local story template engine (free)",
    quotaNote: "No quota. Runs in-process.",
    configured: true,
  },
  run: (input) => mockScriptProvider.run(input),
};

// --- Script: Gemini Flash-Lite free tier, template fallback ---------------

interface GeminiScene {
  narration?: unknown;
  caption?: unknown;
  imageQuery?: unknown;
}

function parseGeminiStoryboard(text: string): { title: string; scenes: GeminiScene[] } | null {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    const parsed = JSON.parse(cleaned) as { title?: unknown; scenes?: unknown };
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length === 0) return null;
    return {
      title: typeof parsed.title === "string" ? parsed.title.slice(0, 140) : "",
      scenes: parsed.scenes.slice(0, 8) as GeminiScene[],
    };
  } catch {
    return null;
  }
}

export const geminiScriptProvider: ScriptProvider = {
  info: {
    stage: "script",
    providerId: "gemini-flash-lite",
    mode: "free",
    label: "Gemini Flash-Lite free tier (template fallback)",
    quotaNote: "Free tier is small and per-project; 429 falls back to templates.",
    configured: Boolean(env("GEMINI_API_KEY")),
  },
  async run(input: PipelineInput) {
    const fallback = await mockScriptProvider.run(input);
    const apiKey = env("GEMINI_API_KEY");
    if (!apiKey) {
      return {
        ...fallback,
        quotaUnits: 0,
        note: "GEMINI_API_KEY not set, used local template script (free).",
      };
    }
    const model = env("GEMINI_MODEL") || "gemini-2.5-flash-lite";
    const sceneCount = fallback.storyboard.scenes.length;
    const avoid = input.profile.avoidTopics.join(", ") || "none";
    const prompt = [
      "Write a short vertical-video storyboard as strict JSON only, no markdown.",
      `Topic: ${input.topic}`,
      `Niche: ${input.profile.niche}. Audience: ${input.profile.audience}. Tone: ${input.profile.tone}.`,
      `Hook style: ${input.profile.hookStyle || "curiosity gap"}. Ending: ${input.profile.endingStyle || "quiet twist"}.`,
      `Avoid topics: ${avoid}. Target length: ${input.lengthSeconds} seconds, exactly ${sceneCount} scenes.`,
      "Vary sentence openings, settings and examples so repeat videos do not feel templated.",
      'Shape: {"title":"...","scenes":[{"narration":"one or two spoken sentences","caption":"short on-screen caption","imageQuery":"2-4 word stock photo search"}]}',
    ].join("\n");
    try {
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.8, responseMimeType: "application/json" },
          }),
        }
      );
      if (!res.ok) {
        return {
          ...fallback,
          quotaUnits: 0,
          note: `Gemini returned ${res.status} (quota or key issue), used local template script (free).`,
        };
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      const parsed = parseGeminiStoryboard(text);
      if (!parsed) {
        return {
          ...fallback,
          quotaUnits: 1,
          note: "Gemini reply was not valid storyboard JSON, used local template script (free).",
        };
      }
      const scenes = fallback.storyboard.scenes.map((scene, idx) => {
        const gem = parsed.scenes[idx] ?? parsed.scenes[parsed.scenes.length - 1];
        const narration =
          typeof gem.narration === "string" && gem.narration.trim()
            ? gem.narration.trim().slice(0, 600)
            : scene.narration;
        return {
          ...scene,
          narration,
          caption:
            typeof gem.caption === "string" && gem.caption.trim()
              ? gem.caption.trim().slice(0, 160)
              : scene.caption,
          imageQuery:
            typeof gem.imageQuery === "string" ? gem.imageQuery.trim().slice(0, 80) : undefined,
        };
      });
      const fullScript = scenes.map((s) => s.narration).join(" ");
      return {
        storyboard: {
          ...fallback.storyboard,
          title: parsed.title || fallback.storyboard.title,
          scenes,
          fullScript,
        },
        wordCount: fullScript.split(/\s+/).filter(Boolean).length,
        estimatedCostUsd: 0,
        quotaUnits: 1,
        note: `Gemini ${model} wrote ${scenes.length} scenes on the free tier (1 request).`,
      };
    } catch {
      return {
        ...fallback,
        quotaUnits: 0,
        note: "Gemini request failed or timed out, used local template script (free).",
      };
    }
  },
};

// --- Voice: browser speech (free) and Kokoro stub/endpoint ----------------

export const browserVoiceProvider: VoiceProvider = {
  info: {
    stage: "voice",
    providerId: "browser-speech",
    mode: "free",
    label: "Browser speech preview + SRT/VTT (free)",
    quotaNote: "No quota. Narration plays live; it is not muxed into exports yet.",
    configured: true,
  },
  async run(input, storyboard) {
    const base = await mockVoiceProvider.run(input, storyboard);
    return {
      ...base,
      mode: "free",
      quotaUnits: 0,
      sceneTimings: storyboard.scenes.map((s) => ({
        sceneId: s.id,
        startSec: s.startSec,
        durationSec: s.durationSec,
      })),
    };
  },
};

export const kokoroVoiceProvider: VoiceProvider = {
  info: {
    stage: "voice",
    providerId: "kokoro-82m",
    mode: "free",
    label: "Kokoro-82M narration (free, worker endpoint)",
    quotaNote: "Apache-2.0 model. Needs KOKORO_ENDPOINT worker; falls back to browser speech.",
    configured: Boolean(env("KOKORO_ENDPOINT")),
  },
  async run(input, storyboard) {
    const endpoint = env("KOKORO_ENDPOINT");
    const srt = buildSrt(storyboard.scenes);
    const vtt = buildVtt(storyboard.scenes);
    const voice = getVoiceBySlug(input.voiceSlug);
    const sceneTimings = storyboard.scenes.map((s) => ({
      sceneId: s.id,
      startSec: s.startSec,
      durationSec: s.durationSec,
    }));
    if (!endpoint) {
      return {
        voiceSlug: voice.slug,
        mode: "free",
        estimatedDurationSec: storyboard.totalDurationSec,
        srt,
        vtt,
        estimatedCostUsd: 0,
        quotaUnits: 0,
        sceneTimings,
        note: "KOKORO_ENDPOINT not set, prepared browser-speech cues instead (free). Exported narration needs the Kokoro worker.",
      };
    }
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: storyboard.fullScript,
          voice: input.voiceSlug,
          scenes: storyboard.scenes.map((s) => ({ id: s.id, narration: s.narration })),
        }),
      });
      if (!res.ok) throw new Error(`Kokoro worker ${res.status}`);
      const data = (await res.json()) as { audioUrl?: unknown; audioBase64?: unknown; mimeType?: unknown };
      const audioUrl = typeof data.audioUrl === "string" ? data.audioUrl : typeof data.audioBase64 === "string" ? `data:${typeof data.mimeType === "string" ? data.mimeType : "audio/wav"};base64,${data.audioBase64}` : undefined;
      return {
        voiceSlug: voice.slug,
        mode: "free",
        estimatedDurationSec: storyboard.totalDurationSec,
        srt,
        vtt,
        estimatedCostUsd: 0,
        quotaUnits: 1,
        audioUrl,
        sceneTimings,
        note: audioUrl
          ? "Kokoro worker returned narration audio for the export."
          : "Kokoro worker replied without audioUrl; browser-speech cues prepared.",
      };
    } catch {
      return {
        voiceSlug: voice.slug,
        mode: "free",
        estimatedDurationSec: storyboard.totalDurationSec,
        srt,
        vtt,
        estimatedCostUsd: 0,
        quotaUnits: 0,
        sceneTimings,
        note: "Kokoro worker unreachable, prepared browser-speech cues instead (free).",
      };
    }
  },
};

// --- Images: local library (free) and Pixabay free API --------------------

export const libraryImageProvider: ImageProvider = {
  info: {
    stage: "images",
    providerId: "local-style-library",
    mode: "free",
    label: "Local launch artwork library (free)",
    quotaNote: "No quota. About five images per style, so scenes repeat.",
    configured: true,
  },
  async run(input, storyboard) {
    const base = await mockImageProvider.run(input, storyboard);
    return { ...base, quotaUnits: 0 };
  },
};

interface PixabayHit {
  webformatURL?: string;
  pageURL?: string;
  user?: string;
}

// Pixabay terms require caching API responses for 24 hours.
const pixabayCache = new Map<string, { at: number; hits: PixabayHit[] }>();
const PIXABAY_CACHE_MS = 24 * 60 * 60 * 1000;

export const pixabayImageProvider: ImageProvider = {
  info: {
    stage: "images",
    providerId: "pixabay-free",
    mode: "free",
    label: "Pixabay free stock images (library fallback)",
    quotaNote: "Free API, responses cached 24h. Download/self-host before permanent use.",
    configured: Boolean(env("PIXABAY_API_KEY")),
  },
  async run(input, storyboard) {
    const fallback = await libraryImageProvider.run(input, storyboard);
    const apiKey = env("PIXABAY_API_KEY");
    if (!apiKey) {
      // No-key free path: Openverse CC images, proxied for canvas CORS.
      try {
        const scenes = [];
        let found = 0;
        for (const scene of storyboard.scenes) {
          const q = encodeURIComponent((scene.imageQuery || input.topic).slice(0, 80));
          const res = await fetchWithTimeout(`https://api.openverse.org/v1/images/?q=${q}&license_type=all&filter_dead=false&page_size=3`, { method: "GET", headers: { "User-Agent": "Clipply/1.0" } }, 8000);
          const data = res.ok ? (await res.json()) as { results?: { url?: string; foreign_landing_url?: string; creator?: string; license?: string }[] } : { results: [] };
          const hit = (data.results ?? []).find((r) => typeof r.url === "string" && r.url.startsWith("https://"));
          if (hit?.url) { found++; scenes.push({ ...scene, imageSrc: `/api/images/proxy?url=${encodeURIComponent(hit.url)}`, imageSource: hit.foreign_landing_url ?? "https://openverse.org", imageLicence: `CC ${hit.license ?? ""}`.trim(), imageAttribution: hit.creator ? `Image by ${hit.creator} via Openverse` : "Image via Openverse" }); }
          else scenes.push(scene);
        }
        if (found > 0) return { scenes, assetCount: found, estimatedCostUsd: 0, quotaUnits: 0, note: `Assigned ${found} free Openverse images matched per scene (no key needed). Add PIXABAY_API_KEY for stock photos.` };
      } catch { /* fall through to library */ }
      return { ...fallback, note: "No image key and Openverse unavailable, used local artwork library (free)." };
    }
    const style = getStyleBySlug(input.styleSlug);
    const query =
      storyboard.scenes.find((s) => s.imageQuery)?.imageQuery ||
      `${input.topic} ${style.name}`.slice(0, 90);
    const cacheKey = query.toLowerCase();
    let hits = pixabayCache.get(cacheKey)?.hits;
    let quotaUnits = 0;
    if (!hits || Date.now() - (pixabayCache.get(cacheKey)?.at ?? 0) > PIXABAY_CACHE_MS) {
      try {
        const url =
          `https://pixabay.com/api/?key=${encodeURIComponent(apiKey)}` +
          `&q=${encodeURIComponent(query)}&image_type=photo&orientation=vertical` +
          `&safesearch=true&per_page=${Math.max(3, Math.min(20, storyboard.scenes.length))}`;
        const res = await fetchWithTimeout(url, { method: "GET" });
        if (!res.ok) {
          return {
            ...fallback,
            note: `Pixabay returned ${res.status}, used local artwork library (free).`,
          };
        }
        const data = (await res.json()) as { hits?: PixabayHit[] };
        hits = (data.hits ?? []).filter(
          (h) => typeof h.webformatURL === "string" && h.webformatURL.startsWith("https://")
        );
        quotaUnits = 1;
        pixabayCache.set(cacheKey, { at: Date.now(), hits });
      } catch {
        return { ...fallback, note: "Pixabay request failed, used local artwork library (free)." };
      }
    }
    if (!hits || hits.length === 0) {
      return { ...fallback, quotaUnits, note: "Pixabay found no vertical images, used local artwork library (free)." };
    }
    const scenes = storyboard.scenes.map((scene, idx) => {
      const hit = hits[idx % hits.length];
      return {
        ...scene,
        imageSrc: hit.webformatURL as string,
        imageSource: hit.pageURL ?? "https://pixabay.com",
        imageLicence: "Pixabay Content License",
        imageAttribution: hit.user ? `Image by ${hit.user} via Pixabay` : "Image via Pixabay",
      };
    });
    return {
      scenes,
      assetCount: scenes.length,
      estimatedCostUsd: 0,
      quotaUnits,
      note: `Assigned ${scenes.length} Pixabay vertical images for "${query}" (free tier, attribution stored per scene).`,
    };
  },
};

// --- Render: browser canvas (free, honest labels) -------------------------

export const browserRenderProvider: RenderProvider = {
  info: {
    stage: "render",
    providerId: "browser-canvas-recorder",
    mode: "free",
    label: "Browser Canvas export 720x1280 (free)",
    quotaNote: "Runs on the user device. WebM, or MP4 where supported. Narration not muxed yet.",
    configured: true,
  },
  run: (input, storyboard) => mockRenderProvider.run(input, storyboard),
};

// --- Email: preview (free) and Resend-ready preview -----------------------

export const previewEmailProvider: EmailProvider = {
  info: {
    stage: "email",
    providerId: "email-preview",
    mode: "free",
    label: "Approval email preview, no send (free)",
    quotaNote: "No quota. Nothing is sent in preview mode.",
    configured: true,
  },
  async buildPreview(input, storyboard) {
    const base = await mockEmailProvider.buildPreview(input, storyboard);
    return { ...base, mode: "free", quotaUnits: 0, sent: false };
  },
};

export const resendEmailProvider: EmailProvider = {
  info: {
    stage: "email",
    providerId: "resend-free",
    mode: "free",
    label: "Resend free tier approval email (preview until approval flow)",
    quotaNote: "Free tier 3,000/mo, 100/day. Sending waits for recipient + signed approval token.",
    configured: Boolean(env("RESEND_API_KEY") && env("RESEND_FROM_EMAIL")),
  },
  async buildPreview(input, storyboard) {
    const base = await mockEmailProvider.buildPreview(input, storyboard);
    const ready = Boolean(env("RESEND_API_KEY") && env("RESEND_FROM_EMAIL"));
    return {
      ...base,
      mode: "free",
      quotaUnits: 0,
      sent: false,
      summary: ready
        ? `${base.summary} Resend is configured; the send step activates with the approval-token flow, so this run only prepared the preview.`
        : `${base.summary} RESEND_API_KEY / RESEND_FROM_EMAIL not set, so this is a preview only and nothing was sent.`,
    };
  },
};
