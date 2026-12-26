import { getStyleBySlug } from "@/lib/onboarding";
import type { StoryboardScene } from "@/lib/storyEngine";
import { createAmbientBed } from "@/lib/voiceEngine";

export interface RenderedVideoResult {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: string;
  durationSec: number;
  hasAudioTrack: boolean;
  hasNarrationTrack?: boolean;
}

export interface RenderOptions {
  title: string;
  scenes: StoryboardScene[];
  styleSlug: string;
  voiceSlug: string;
  captionStyle: string;
  includeAmbientBed?: boolean;
  narrationAudioUrl?: string;
  onProgress?: (ratio: number, stageLabel: string) => void;
  signal?: AbortSignal;
}

const WIDTH = 540;
const HEIGHT = 960;
const FPS = 24;

function pickSupportedMimeType(): { mimeType: string; extension: string } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
    { mimeType: "video/mp4;codecs=avc1.42E01E,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
  ];
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported !== "function" ||
      MediaRecorder.isTypeSupported(candidate.mimeType)
    ) {
      return candidate;
    }
  }
  return null;
}

export function isVideoRenderSupported(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    "captureStream" in HTMLCanvasElement.prototype
  );
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load scene image: ${src}`));
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSceneImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  motion: StoryboardScene["cameraMotion"],
  progress: number,
  bleedCrop: boolean,
  alpha: number
) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasAspect = WIDTH / HEIGHT;

  let drawW = WIDTH;
  let drawH = HEIGHT;
  if (imgAspect > canvasAspect) {
    drawH = HEIGHT;
    drawW = HEIGHT * imgAspect;
  } else {
    drawW = WIDTH;
    drawH = WIDTH / imgAspect;
  }

  const baseBleed = bleedCrop ? 1.16 : 1.04;
  let zoom = baseBleed;
  let panX = 0;
  let panY = 0;

  if (motion === "zoom-in") {
    zoom = baseBleed + 0.08 * progress;
  } else if (motion === "zoom-out") {
    zoom = baseBleed + 0.08 * (1 - progress);
  } else if (motion === "pan-left") {
    zoom = baseBleed + 0.06;
    panX = (0.5 - progress) * 26;
  } else {
    zoom = baseBleed + 0.06;
    panX = (progress - 0.5) * 26;
  }

  drawW *= zoom;
  drawH *= zoom;
  const x = (WIDTH - drawW) / 2 + panX;
  const y = (HEIGHT - drawH) / 2 + panY;

  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  captionStyle: string,
  sceneProgress: number
) {
  const clean = text.trim();
  if (!clean) return;

  ctx.save();
  const isBoldCentered = captionStyle === "Bold centered";
  const isWordHighlight = captionStyle === "Word highlight";

  const fontSize = isBoldCentered ? 31 : 24;
  ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = "middle";

  const maxTextWidth = WIDTH - 84;
  const lines = wrapTextLines(ctx, clean, maxTextWidth, isBoldCentered ? 4 : 3);
  const lineHeight = fontSize * 1.28;
  const totalTextHeight = lines.length * lineHeight;

  if (isWordHighlight) {
    const allWords = lines.join(" ").split(/\s+/).filter(Boolean);
    const activeIndex = Math.min(
      allWords.length - 1,
      Math.floor(sceneProgress * allWords.length)
    );

    const centerY = HEIGHT * 0.69;
    const plateH = totalTextHeight + 36;
    drawRoundedRect(ctx, 32, centerY - plateH / 2, WIDTH - 64, plateH, 20);
    ctx.fillStyle = "rgba(12, 12, 14, 0.72)";
    ctx.fill();

    let wordCursor = 0;
    lines.forEach((line, lineIdx) => {
      const words = line.split(/\s+/).filter(Boolean);
      const lineWidth = ctx.measureText(line).width;
      let cursorX = (WIDTH - lineWidth) / 2;
      const y = centerY - totalTextHeight / 2 + lineIdx * lineHeight + lineHeight / 2;

      words.forEach((word, wIdx) => {
        const isActive = wordCursor === activeIndex;
        const label = wIdx < words.length - 1 ? `${word} ` : word;
        const wordW = ctx.measureText(label).width;

        ctx.textAlign = "left";
        ctx.fillStyle = isActive ? "#E8501F" : "#FFFFFF";
        ctx.fillText(label, cursorX, y);
        cursorX += wordW;
        wordCursor += 1;
      });
    });
  } else if (isBoldCentered) {
    const centerY = HEIGHT * 0.54;
    ctx.textAlign = "center";
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(10, 10, 12, 0.85)";
    ctx.fillStyle = "#FFFFFF";

    lines.forEach((line, idx) => {
      const y = centerY - totalTextHeight / 2 + idx * lineHeight + lineHeight / 2;
      ctx.strokeText(line, WIDTH / 2, y);
      ctx.fillText(line, WIDTH / 2, y);
    });
  } else {
    // Clean bottom subtitle plate
    const plateBottom = HEIGHT - 78;
    const plateH = totalTextHeight + 30;
    const plateY = plateBottom - plateH;

    drawRoundedRect(ctx, 28, plateY, WIDTH - 56, plateH, 16);
    ctx.fillStyle = "rgba(10, 10, 12, 0.74)";
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    lines.forEach((line, idx) => {
      const y = plateY + 15 + idx * lineHeight + lineHeight / 2;
      ctx.fillText(line, WIDTH / 2, y);
    });
  }

  ctx.restore();
}

export async function renderStoryboardVideo(
  options: RenderOptions
): Promise<RenderedVideoResult> {
  if (!isVideoRenderSupported()) {
    throw new Error(
      "This browser cannot record canvas video exports. You can still preview scenes and voice narration live."
    );
  }

  const picked = pickSupportedMimeType();
  if (!picked) {
    throw new Error("No supported video format is available in this browser.");
  }

  const { scenes, title, styleSlug, voiceSlug, captionStyle, signal, onProgress } = options;
  if (scenes.length === 0) {
    throw new Error("Add at least one scene before rendering.");
  }

  const style = getStyleBySlug(styleSlug);
  const accentHex = style.palette[2] || "#E8501F";

  onProgress?.(0.05, "Loading artwork");

  const images = await Promise.all(
    scenes.map((scene) => loadImage(scene.imageSrc))
  );

  if (signal?.aborted) {
    throw new Error("Render cancelled.");
  }

  // Honest export length: each scene plays for its storyboard duration,
  // so a 60s choice exports about 60s (rendering takes that long in-tab).
  const sceneDurationsMs = scenes.map((scene) =>
    Math.max(1000, Math.round((scene.durationSec || 5) * 1000))
  );
  const sceneStartMs: number[] = [];
  let totalMs = 0;
  for (const duration of sceneDurationsMs) {
    sceneStartMs.push(totalMs);
    totalMs += duration;
  }
  const crossfadeMs = 420;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize the rendering canvas.");
  }

  const canvasStream = canvas.captureStream(FPS);

  let audioCtx: AudioContext | null = null;
  let ambientHandle: ReturnType<typeof createAmbientBed> | null = null;
  let hasAudioTrack = false;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  let hasNarrationTrack = false;
  let narrationSource: AudioBufferSourceNode | null = null;
  if (AudioCtx && (options.includeAmbientBed !== false || options.narrationAudioUrl)) {
    try {
      audioCtx = new AudioCtx();
      await audioCtx.resume().catch(() => undefined);
      const mixDest = audioCtx.createMediaStreamDestination();
      if (options.narrationAudioUrl) {
        try {
          const buf = await (await fetch(options.narrationAudioUrl)).arrayBuffer();
          const decoded = await audioCtx.decodeAudioData(buf);
          const src = audioCtx.createBufferSource(); src.buffer = decoded;
          const g = audioCtx.createGain(); g.gain.value = 1;
          src.connect(g); g.connect(mixDest); narrationSource = src;
          hasNarrationTrack = true;
        } catch { hasNarrationTrack = false; }
      }
      ambientHandle = options.includeAmbientBed === false ? null : createAmbientBed(audioCtx, {
        voiceSlug,
        gainLevel: options.narrationAudioUrl ? 0.025 : 0.05,
        connectToSpeakers: false,
        externalDestination: mixDest,
      });
      const audioTrack = mixDest.stream.getAudioTracks()[0];
      if (audioTrack) { canvasStream.addTrack(audioTrack); hasAudioTrack = true; }
    } catch {
      // Proceed silently with video-only track if audio context is unavailable.
      audioCtx = null;
      ambientHandle = null;
    }
  }

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(canvasStream, {
    mimeType: picked.mimeType,
    videoBitsPerSecond: 1_800_000,
  });

  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const cleanup = () => {
    try { narrationSource?.stop(); } catch {}
    ambientHandle?.stop();
    if (audioCtx && audioCtx.state !== "closed") {
      void audioCtx.close().catch(() => undefined);
    }
    canvasStream.getTracks().forEach((track) => track.stop());
  };

  return await new Promise<RenderedVideoResult>((resolve, reject) => {
    let rafId = 0;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      cancelAnimationFrame(rafId);
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors.
        }
      }
      cleanup();
      reject(err);
    };

    const onAbort = () => fail(new Error("Render cancelled."));
    signal?.addEventListener("abort", onAbort, { once: true });

    recorder.onerror = () => fail(new Error("Video encoding stopped unexpectedly."));

    recorder.onstop = () => {
      signal?.removeEventListener("abort", onAbort);
      cleanup();
      if (settled) return;
      settled = true;
      const blob = new Blob(chunks, { type: picked.mimeType });
      if (blob.size === 0) {
        reject(new Error("Browser produced an empty video file."));
        return;
      }
      const url = URL.createObjectURL(blob);
      resolve({
        blob,
        url,
        mimeType: picked.mimeType,
        extension: picked.extension,
        durationSec: Math.round(totalMs / 1000),
        hasAudioTrack,
        hasNarrationTrack,
      });
    };

    const startTime = performance.now();
    recorder.start(250);
    try { narrationSource?.start(); } catch { hasNarrationTrack = false; }

    const drawFrame = (now: number) => {
      if (settled) return;
      const elapsed = Math.min(totalMs, now - startTime);
      const overall = elapsed / totalMs;
      let sceneIndex = scenes.length - 1;
      for (let i = 0; i < scenes.length; i++) {
        if (elapsed < sceneStartMs[i] + sceneDurationsMs[i]) {
          sceneIndex = i;
          break;
        }
      }
      const sceneElapsed = elapsed - sceneStartMs[sceneIndex];
      const sceneProgress = Math.min(1, sceneElapsed / sceneDurationsMs[sceneIndex]);
      const scene = scenes[sceneIndex];

      // Background fill
      ctx.fillStyle = "#0b0b0e";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw current scene image
      drawSceneImage(
        ctx,
        images[sceneIndex],
        scene.cameraMotion,
        sceneProgress,
        scene.bleedCrop,
        1
      );

      // Smooth crossfade from previous scene during start of each scene
      if (sceneIndex > 0 && sceneElapsed < crossfadeMs) {
        const prevAlpha = 1 - sceneElapsed / crossfadeMs;
        drawSceneImage(
          ctx,
          images[sceneIndex - 1],
          scenes[sceneIndex - 1].cameraMotion,
          1,
          scenes[sceneIndex - 1].bleedCrop,
          prevAlpha
        );
      }

      // Subtle atmospheric scrim for crisp legibility
      const topGrad = ctx.createLinearGradient(0, 0, 0, 220);
      topGrad.addColorStop(0, "rgba(0, 0, 0, 0.56)");
      topGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, WIDTH, 220);

      const bottomGrad = ctx.createLinearGradient(0, HEIGHT * 0.45, 0, HEIGHT);
      bottomGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      bottomGrad.addColorStop(1, "rgba(0, 0, 0, 0.72)");
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, HEIGHT * 0.45, WIDTH, HEIGHT * 0.55);

      // Quiet top metadata pill
      ctx.save();
      drawRoundedRect(ctx, 26, 30, 148, 34, 999);
      ctx.fillStyle = "rgba(10, 10, 12, 0.62)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(46, 47, 5, 0, Math.PI * 2);
      ctx.fillStyle = accentHex;
      ctx.fill();
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`clipply · ${scene.label}`, 60, 47);

      // Short title top-left under pill
      ctx.font = '500 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      const titleLines = wrapTextLines(ctx, title, WIDTH - 56, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, 28, 86 + idx * 20);
      });
      ctx.restore();

      // Captions
      drawCaption(ctx, scene.narration, captionStyle, sceneProgress);

      // Bottom playback progress bar
      ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
      ctx.fillRect(28, HEIGHT - 34, WIDTH - 56, 4);
      ctx.fillStyle = accentHex;
      ctx.fillRect(28, HEIGHT - 34, (WIDTH - 56) * overall, 4);

      onProgress?.(0.1 + overall * 0.88, `Rendering ${scene.label.toLowerCase()}`);

      if (elapsed >= totalMs) {
        onProgress?.(0.99, "Finalizing video");
        if (recorder.state !== "inactive") {
          recorder.stop();
        }
        return;
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
  });
}
