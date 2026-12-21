"use client";

import { useEffect, useState } from "react";

const VOICES = [
  {
    id: "calm",
    name: "Calm narrator",
    tone: "Measured, low register",
    tier: "Standard",
    duration: "00:08",
    bars: [22, 46, 30, 62, 44, 70, 38, 52, 26, 60, 48, 34, 58, 28, 42, 24],
  },
  {
    id: "mystery",
    name: "Late-night storyteller",
    tone: "Slow pauses, dry warmth",
    tier: "Standard",
    duration: "00:09",
    bars: [18, 32, 24, 54, 76, 42, 20, 64, 80, 36, 26, 58, 44, 22, 34, 18],
  },
  {
    id: "crisp",
    name: "Crisp explainer",
    tone: "Even pace, bright edges",
    tier: "Premium",
    duration: "00:07",
    bars: [36, 68, 52, 82, 60, 74, 48, 86, 64, 58, 72, 46, 78, 54, 62, 40],
  },
  {
    id: "warm",
    name: "Warm guide",
    tone: "Conversational, friendly",
    tier: "Premium",
    duration: "00:08",
    bars: [28, 52, 44, 66, 54, 40, 72, 60, 48, 78, 50, 36, 62, 44, 38, 26],
  },
] as const;

export function VoicesSection() {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playingId) {
      setProgress(0);
      return;
    }

    const start = performance.now();
    const durationMs = 4500;
    let rafId = 0;

    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / durationMs);
      setProgress(next);
      if (next >= 1) {
        setPlayingId(null);
        setProgress(0);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playingId]);

  return (
    <div className="cp-voices-grid">
      {VOICES.map((voice) => {
        const isPlaying = playingId === voice.id;
        return (
          <article
            key={voice.id}
            className="cp-voice-card"
            data-playing={isPlaying ? "true" : "false"}
          >
            <div className="cp-voice-top">
              <div>
                <h3>{voice.name}</h3>
                <p className="cp-voice-tone">{voice.tone}</p>
              </div>
              <button
                type="button"
                className="cp-play-btn"
                data-playing={isPlaying ? "true" : "false"}
                onClick={() => setPlayingId(isPlaying ? null : voice.id)}
                aria-label={isPlaying ? `Stop ${voice.name} preview` : `Preview ${voice.name}`}
              >
                {isPlaying ? (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <rect x="3.5" y="3" width="3" height="10" rx="1" />
                    <rect x="9.5" y="3" width="3" height="10" rx="1" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d="M4.5 3.1a.6.6 0 0 1 .9-.52l7.8 4.9a.6.6 0 0 1 0 1.04l-7.8 4.9a.6.6 0 0 1-.9-.52V3.1z" />
                  </svg>
                )}
              </button>
            </div>

            <div className="cp-voice-wave" aria-hidden="true">
              {voice.bars.map((h, i) => {
                const passed = isPlaying && i / voice.bars.length <= progress;
                return (
                  <span
                    key={i}
                    className="cp-voice-bar"
                    data-passed={passed ? "true" : "false"}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </div>

            <div className="cp-voice-meta">
              <span>{voice.tier} voice</span>
              <span className="cp-tabular">
                {isPlaying ? "Playing preview" : voice.duration}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
