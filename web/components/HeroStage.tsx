"use client";

import { useEffect, useState } from "react";

const TOTAL_SECONDS = 28;

const SCENES = [
  {
    start: 0,
    end: 6,
    label: "Hook",
    caption: "Every night at two, the harbor bell rings once.",
    image: "/images/hero-story-pier.jpg",
    style: "Pier Four · 01",
    alt: "Wooden harbor pier at twilight with glowing lighthouse",
  },
  {
    start: 7,
    end: 13,
    label: "Scene 2",
    caption: "Nobody has lived on Pier Four since 1962.",
    image: "/images/hero-pier-house.jpg",
    style: "Pier Four · 02",
    alt: "Abandoned wooden watchhouse cottage sitting on Pier Four in misty moonlight",
  },
  {
    start: 14,
    end: 20,
    label: "Scene 3",
    caption: "Still, the lantern lights every single fog.",
    image: "/images/hero-pier-lantern.jpg",
    style: "Pier Four · 03",
    alt: "Warm amber brass harbor lantern glowing through thick night fog",
  },
  {
    start: 21,
    end: 28,
    label: "Scene 4",
    caption: "One tap in your email sends it straight to YouTube.",
    image: "/images/hero-pier-dawn.jpg",
    style: "Pier Four · 04",
    alt: "Quiet harbor pier at peaceful dawn after the morning fog lifts",
  },
] as const;

function formatClock(sec: number) {
  const clamped = Math.max(0, Math.min(TOTAL_SECONDS, sec));
  return `00:${String(clamped).padStart(2, "0")}`;
}

function getSceneIndex(sec: number) {
  for (let i = 0; i < SCENES.length; i++) {
    if (sec >= SCENES[i].start && sec <= SCENES[i].end) return i;
  }
  return 0;
}

export function HeroStage() {
  const [elapsed, setElapsed] = useState(0);
  const [cardVisible, setCardVisible] = useState(false);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCardVisible(true);
      setElapsed(4);
      return;
    }

    const introTimer = window.setTimeout(() => setCardVisible(true), 950);

    const clock = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setElapsed((prev) => (prev >= TOTAL_SECONDS ? 0 : prev + 1));
    }, 1000);

    return () => {
      window.clearTimeout(introTimer);
      window.clearInterval(clock);
    };
  }, []);

  const sceneIdx = getSceneIndex(elapsed);
  const current = SCENES[sceneIdx];
  const progress = elapsed / TOTAL_SECONDS;

  return (
    <div
      className="cp-stage"
      aria-label="Preview of an iPhone playing a Clipply vertical story video with an email approval card"
    >
      {/* Subtle rotating concentric hairline rings */}
      <div className="cp-rings" aria-hidden="true">
        <svg className="cp-ring cp-ring-outer" viewBox="0 0 640 640" fill="none">
          <circle
            cx="320"
            cy="320"
            r="308"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 12"
          />
        </svg>
        <svg className="cp-ring cp-ring-inner" viewBox="0 0 480 480" fill="none">
          <circle
            cx="240"
            cy="240"
            r="230"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="84 40"
          />
          <circle cx="240" cy="10" r="3" fill="var(--ember)" />
        </svg>
      </div>

      {/* Floating studio chips cleanly outside the hardware frame */}
      <div className="cp-chip cp-chip-mic" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>Voiceover</span>
      </div>

      <div className="cp-chip cp-chip-img" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8.5" cy="10" r="1.4" fill="currentColor" />
          <path d="M4 17l5-5 4 4 3-3 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        <span>4 styles</span>
      </div>

      <div className="cp-chip cp-chip-cap" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 13h4M13 13h4M7 16h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>Subtitles</span>
      </div>

      <div className="cp-stage-rig" data-open={cardVisible ? "true" : "false"}>
        {/* Non-interactive static email preview card sliding cleanly from behind the iPhone */}
        <div
          className="cp-email-card"
          data-open={cardVisible ? "true" : "false"}
          aria-hidden="true"
        >
          <div className="cp-email-top">
            <span className="cp-email-sender">clipply</span>
            <span className="cp-email-label">Preview</span>
          </div>
          <p className="cp-email-subject">Your video is ready to approve</p>
          <div className="cp-email-thumb">
            <img
              src="/images/approval-clock-tower.jpg"
              alt=""
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="cp-email-details">
            <span className="cp-email-title">The clock on Pier Four</span>
            <span className="cp-email-duration cp-tabular">00:28</span>
          </div>
          <div className="cp-email-static-cta">
            <span>Approve and post</span>
            <i />
          </div>
          <p className="cp-email-note">Single-use signed link</p>
        </div>

        {/* Realistic modern iPhone hardware frame */}
        <div className="cp-iphone">
          {/* Hardware side buttons */}
          <span className="cp-hw-btn cp-hw-action" aria-hidden="true" />
          <span className="cp-hw-btn cp-hw-vol-up" aria-hidden="true" />
          <span className="cp-hw-btn cp-hw-vol-down" aria-hidden="true" />
          <span className="cp-hw-btn cp-hw-power" aria-hidden="true" />

          <div className="cp-iphone-screen">
            {/* Full-bleed crossfading story scenes */}
            {SCENES.map((item, i) => (
              <div
                key={item.image}
                className="cp-iphone-slide"
                data-active={sceneIdx === i ? "true" : "false"}
              >
                <img
                  src={item.image}
                  alt={i === 0 ? item.alt : ""}
                  referrerPolicy="no-referrer"
                  className="cp-iphone-photo"
                  data-active={sceneIdx === i ? "true" : "false"}
                />
              </div>
            ))}

            {/* Measured contrast scrims so status bar and captions stay crystal legible */}
            <div className="cp-iphone-scrim-top" aria-hidden="true" />
            <div className="cp-iphone-scrim-bottom" aria-hidden="true" />

            {/* Authentic iOS status bar + Dynamic Island */}
            <div className="cp-ios-bar" aria-hidden="true">
              <span className="cp-ios-time">9:41</span>
              <div className="cp-dynamic-island">
                <span className="cp-island-dot" />
                <span className="cp-island-cam" />
              </div>
              <div className="cp-ios-icons">
                <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
                  <rect x="0" y="6" width="2.2" height="4" rx="0.7" />
                  <rect x="3.5" y="4" width="2.2" height="6" rx="0.7" />
                  <rect x="7" y="2" width="2.2" height="8" rx="0.7" />
                  <rect x="10.5" y="0" width="2.2" height="10" rx="0.7" />
                </svg>
                <svg width="19" height="10" viewBox="0 0 19 10" fill="none">
                  <rect x="0.6" y="0.6" width="15" height="8.8" rx="2.4" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.1" />
                  <rect x="2.2" y="2.2" width="11.8" height="5.6" rx="1.2" fill="currentColor" />
                  <path d="M17.2 3.2v3.6" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* Clean looping REC + 00:00 / 00:28 indicator */}
            <div className="cp-player-hud">
              <span className="cp-player-rec">
                <span className="cp-rec-dot" aria-hidden="true" />
                <span>REC</span>
              </span>
              <span className="cp-player-clock cp-tabular">
                {formatClock(elapsed)} / {formatClock(TOTAL_SECONDS)}
              </span>
            </div>

            {/* Bottom vertical Shorts-style caption, metadata and progress */}
            <div className="cp-player-bottom">
              <div className="cp-player-captions">
                {SCENES.map((item, i) => (
                  <p
                    key={item.label}
                    className="cp-player-caption"
                    data-active={sceneIdx === i ? "true" : "false"}
                  >
                    {item.caption}
                  </p>
                ))}
              </div>

              <div className="cp-player-meta">
                <span className="cp-player-title">The clock on Pier Four</span>
                <span className="cp-player-sub">{current.style}</span>
              </div>

              <div className="cp-player-track" aria-hidden="true">
                <div
                  className="cp-player-track-fill"
                  style={{ transform: `scaleX(${progress})` }}
                />
              </div>

              <div className="cp-home-indicator" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
