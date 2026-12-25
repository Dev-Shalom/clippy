import type { StoryboardScene } from "@/lib/storyEngine";

function pad(num: number, size = 2): string {
  return String(Math.floor(num)).padStart(size, "0");
}

export function formatSrtTimestamp(seconds: number): string {
  const totalMs = Math.round(Math.max(0, seconds) * 1000);
  const hrs = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const ms = totalMs % 1000;
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

export function formatVttTimestamp(seconds: number): string {
  return formatSrtTimestamp(seconds).replace(",", ".");
}

export function buildSrt(scenes: readonly StoryboardScene[]): string {
  return scenes
    .map((scene, idx) => {
      const start = formatSrtTimestamp(scene.startSec);
      const end = formatSrtTimestamp(scene.startSec + scene.durationSec);
      return `${idx + 1}\n${start} --> ${end}\n${scene.narration.trim()}`;
    })
    .join("\n\n")
    .concat(scenes.length > 0 ? "\n" : "");
}

export function buildVtt(scenes: readonly StoryboardScene[]): string {
  const body = scenes
    .map((scene) => {
      const start = formatVttTimestamp(scene.startSec);
      const end = formatVttTimestamp(scene.startSec + scene.durationSec);
      return `${start} --> ${end}\n${scene.narration.trim()}`;
    })
    .join("\n\n");
  return body ? `WEBVTT\n\n${body}\n` : "WEBVTT\n";
}
