"use client";

import { useEffect, useState } from "react";
import { Mark } from "@/components/Logo";

type AuthMode = "signUp" | "signIn";

const CREATE_BEATS = [
  { time: "00:00", label: "Topic locked", step: 0 },
  { time: "00:09", label: "Script & voice", step: 1 },
  { time: "00:18", label: "Frames & captions", step: 2 },
  { time: "00:28", label: "Ready to approve", step: 3 },
] as const;

const SIGNIN_BEATS = [
  { time: "01", label: "Drafts waiting", step: 0 },
  { time: "02", label: "Review email sent", step: 1 },
  { time: "03", label: "One-tap approve", step: 2 },
  { time: "04", label: "Published", step: 3 },
] as const;

const WAVE_HEIGHTS = [28, 56, 84, 48, 92, 62, 34];

export function AuthMotionStage({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === "signUp";
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setBeat((prev) => (prev + 1) % 4);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const beats = isSignUp ? CREATE_BEATS : SIGNIN_BEATS;
  const activeBeat = beats[beat];
  const progressPct = ((beat + 1) / 4) * 100;

  return (
    <div className="cp-amotion" data-mode={mode}>
      {/* Ambient animated backdrop layers (pure CSS, zero images) */}
      <div className="cp-amotion-grid" aria-hidden="true" />
      <div className="cp-amotion-orb cp-amotion-orb-a" aria-hidden="true" />
      <div className="cp-amotion-orb cp-amotion-orb-b" aria-hidden="true" />

      {/* Top live status pill */}
      <div className="cp-amotion-top">
        <span className="cp-amotion-status">
          <i className="cp-amotion-dot" aria-hidden="true" />
          <span className="cp-amotion-status-text">
            {isSignUp ? "Studio render engine" : "Approval queue live"}
          </span>
        </span>
        <span className="cp-amotion-clock cp-tabular" aria-hidden="true">
          {activeBeat.time}
        </span>
      </div>

      {/* Center animated motion centerpiece */}
      <div className="cp-amotion-center" aria-hidden="true">
        {/* Orbiting minimal geometric frame rings */}
        <svg className="cp-amotion-orbit" viewBox="0 0 360 360" fill="none">
          <circle
            cx="180"
            cy="180"
            r="164"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
            strokeDasharray="4 10"
          />
          <circle
            className="cp-amotion-orbit-arc"
            cx="180"
            cy="180"
            r="134"
            stroke="rgba(232,80,31,0.38)"
            strokeWidth="1.25"
            strokeDasharray="96 746"
            strokeLinecap="round"
          />
          <circle
            cx="180"
            cy="180"
            r="102"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />
        </svg>

        {/* Live viewfinder studio module */}
        <div className="cp-amotion-deck">
          <div className="cp-amotion-deck-head">
            <span className="cp-amotion-rec">
              <i />
              <span>{isSignUp ? "DRAFT" : "READY"}</span>
            </span>
            <Mark size={20} rec />
          </div>

          {/* Animated mini storyboard reel (3 vector frames cycling) */}
          <div className="cp-amotion-reel">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="cp-amotion-frame"
                data-active={beat % 3 === idx ? "true" : "false"}
              >
                {idx === 0 && (
                  <svg viewBox="0 0 80 56" fill="none" className="cp-amotion-frame-svg">
                    <circle cx="56" cy="18" r="7" fill="rgba(232,80,31,0.85)" />
                    <path
                      d="M8 44L28 24L44 37L58 26L72 44"
                      stroke="rgba(255,255,255,0.82)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {idx === 1 && (
                  <svg viewBox="0 0 80 56" fill="none" className="cp-amotion-frame-svg">
                    <rect
                      x="14"
                      y="16"
                      width="52"
                      height="6"
                      rx="3"
                      fill="rgba(255,255,255,0.8)"
                    />
                    <rect
                      x="22"
                      y="28"
                      width="36"
                      height="5"
                      rx="2.5"
                      fill="rgba(232,80,31,0.9)"
                    />
                    <rect
                      x="28"
                      y="38"
                      width="24"
                      height="4"
                      rx="2"
                      fill="rgba(255,255,255,0.4)"
                    />
                  </svg>
                )}
                {idx === 2 && (
                  <svg viewBox="0 0 80 56" fill="none" className="cp-amotion-frame-svg">
                    <circle
                      cx="40"
                      cy="28"
                      r="14"
                      stroke="rgba(255,255,255,0.32)"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M34 28.5L38.2 32.8L46.5 23.5"
                      stroke="rgba(232,80,31,0.95)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </div>
            ))}
          </div>

          {/* Live animated narration waveform */}
          <div className="cp-amotion-wave-row">
            <div className="cp-amotion-bars">
              {WAVE_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  className="cp-amotion-bar"
                  style={{
                    height: `${h}%`,
                    animationDelay: `${i * -0.18}s`,
                  }}
                />
              ))}
            </div>
            <div className="cp-amotion-caption-wrap">
              {beats.map((item, idx) => (
                <span
                  key={`${mode}-${item.label}`}
                  className="cp-amotion-caption"
                  data-active={beat === idx ? "true" : "false"}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          {/* Progress track */}
          <div className="cp-amotion-track">
            <span
              className="cp-amotion-track-fill"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom mode-aware copy */}
      <div className="cp-amotion-bottom">
        <div className="cp-amotion-copy-stack">
          <div className="cp-amotion-copy" data-active={isSignUp ? "true" : "false"}>
            <p className="cp-amotion-quote">
              Pick a topic. Clipply scripts, voices, and edits every clip before asking for your tap.
            </p>
          </div>

          <div className="cp-amotion-copy" data-active={!isSignUp ? "true" : "false"}>
            <p className="cp-amotion-quote">
              Your drafts stay parked safely until you open your preview email and approve.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
