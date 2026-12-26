"use client";

import { useEffect, useState } from "react";

const STAGES = [
  {
    id: "queued",
    code: "00:00",
    label: "Queued",
    title: "Topic selected",
    detail: "No prompt written. The job enters the render queue with the exact credit cost locked upfront.",
    output: "Brief: Why the brass bell rings at Pier Four",
  },
  {
    id: "scripting",
    code: "00:05",
    label: "Script",
    title: "Narration drafted",
    detail: "Short spoken sentences paced to 6 to 8 seconds per scene so every frame has room to breathe.",
    output: "4 scenes · 68 words · Natural pause marks",
  },
  {
    id: "voicing",
    code: "00:11",
    label: "Voice",
    title: "Audio recorded",
    detail: "Your browser voice previews narration live in beta, while captions stay timed to the storyboard.",
    output: "Browser voice preview · 00:28 storyboard",
  },
  {
    id: "imaging",
    code: "00:18",
    label: "Frames",
    title: "Scenes framed",
    detail: "Each vertical scene follows your chosen style template, palette and framing rules consistently.",
    output: "4 vertical frames · 720 x 1280 beta · Slow push",
  },
  {
    id: "assembling",
    code: "00:24",
    label: "Render",
    title: "Video assembled",
    detail: "Camera motion, captions and the ambient bed render in your browser. Narration is not muxed into the beta export yet.",
    output: "WebM or MP4 where supported · Burned-in captions",
  },
  {
    id: "ready",
    code: "00:28",
    label: "Email",
    title: "Sent for approval",
    detail: "When email sending is enabled, a signed single-use Approve link arrives in your inbox. Nothing publishes without your tap.",
    output: "Link valid 7 days · YouTube waits for approval",
  },
] as const;

export function PipelineStrip() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setActive((prev) => (prev + 1) % STAGES.length);
    }, 4200);

    return () => window.clearInterval(timer);
  }, [paused]);

  const current = STAGES[active];

  return (
    <div
      className="cp-pipeline"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="cp-pipeline-rail" role="tablist" aria-label="Video production pipeline">
        <div
          className="cp-pipeline-indicator"
          style={{
            transform: `translateX(${active * 100}%)`,
          }}
          aria-hidden="true"
        />
        {STAGES.map((stage, i) => (
          <button
            key={stage.id}
            type="button"
            role="tab"
            aria-selected={active === i}
            className="cp-pipeline-step"
            data-active={active === i ? "true" : "false"}
            data-done={i < active ? "true" : "false"}
            onClick={() => setActive(i)}
          >
            <span className="cp-pipeline-code cp-tabular">{stage.code}</span>
            <span className="cp-pipeline-name">{stage.label}</span>
          </button>
        ))}
      </div>

      <div className="cp-pipeline-panel">
        <div className="cp-pipeline-stack">
          {STAGES.map((stage, i) => (
            <div
              key={stage.id}
              className="cp-pipeline-content"
              data-active={active === i ? "true" : "false"}
              aria-hidden={active !== i}
            >
              <div className="cp-pipeline-meta cp-tabular">
                <span>Step {i + 1} of {STAGES.length}</span>
                <span aria-hidden="true">·</span>
                <span>{stage.code}</span>
              </div>
              <h3>{stage.title}</h3>
              <p className="cp-pipeline-detail">{stage.detail}</p>
              <p className="cp-pipeline-output cp-tabular">{stage.output}</p>
            </div>
          ))}
        </div>

        <div className="cp-pipeline-nav">
          <span className="cp-pipeline-progress-text cp-tabular">
            {active + 1} / {STAGES.length}
          </span>
          <div className="cp-chevron-row">
            <button
              type="button"
              className="cp-chevron-btn"
              onClick={() => setActive((prev) => (prev - 1 + STAGES.length) % STAGES.length)}
              aria-label="Previous pipeline step"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button
              type="button"
              className="cp-chevron-btn"
              onClick={() => setActive((prev) => (prev + 1) % STAGES.length)}
              aria-label="Next pipeline step"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <span className="cp-sr-only" role="status">
          Showing {current.title}
        </span>
      </div>
    </div>
  );
}
