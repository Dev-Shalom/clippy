"use client";

import { useState } from "react";

const STEPS = [
  {
    id: "niche",
    tab: "01 Niche",
    title: "Tell us your niche",
    desc: "Answer five short questions about your channel, audience, tone, length and posting rhythm.",
  },
  {
    id: "style",
    tab: "02 Style and voice",
    title: "Pick a style and a voice",
    desc: "Choose from four launch styles and listen to narration samples before starting a video.",
  },
  {
    id: "topic",
    tab: "03 Topics",
    title: "Choose a ready topic",
    desc: "Ten tailored topic ideas wait inside your workspace. Tap one with zero prompts to write.",
  },
  {
    id: "approve",
    tab: "04 Approval",
    title: "Approve, we post",
    desc: "A preview email arrives with a single Approve button. Tap once and Clipply uploads to YouTube.",
  },
] as const;

function StepPreview({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="cp-deck-card-inner">
        <div className="cp-deck-rows">
          <div className="cp-deck-row">
            <span>Channel niche</span>
            <strong>Unsolved maritime stories</strong>
          </div>
          <div className="cp-deck-row">
            <span>Target audience</span>
            <strong>Short-form mystery viewers</strong>
          </div>
          <div className="cp-deck-row">
            <span>Default length</span>
            <strong>30 seconds</strong>
          </div>
          <div className="cp-deck-row">
            <span>Posting rhythm</span>
            <strong>Three videos a week</strong>
          </div>
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="cp-deck-card-inner">
        <div className="cp-deck-style-strip">
          <div className="cp-deck-thumb">
            <img src="/images/style-2d-cartoon.jpg" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
            <span>2D cartoon</span>
          </div>
          <div className="cp-deck-thumb" data-selected="true">
            <img src="/images/style-dark-illustrated.jpg" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
            <span>Dark illustrated</span>
          </div>
          <div className="cp-deck-thumb" data-crop="comic">
            <img src="/images/style-clean-comic.jpg" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
            <span>Clean comic</span>
          </div>
        </div>
        <div className="cp-deck-voice-strip">
          <span>Selected voice: Late-night storyteller</span>
          <span className="cp-tabular">Standard tier</span>
        </div>
      </div>
    );
  }
  if (index === 2) {
    return (
      <div className="cp-deck-card-inner">
        <div className="cp-deck-topics">
          <div className="cp-deck-topic" data-selected="true">
            <span>The lighthouse with no logbook</span>
            <span className="cp-deck-topic-dot" />
          </div>
          <div className="cp-deck-topic">Why Pier Four went quiet in 1962</div>
          <div className="cp-deck-topic">The radio signal nobody answered</div>
          <div className="cp-deck-topic">Three footsteps on an empty deck</div>
        </div>
      </div>
    );
  }
  return (
    <div className="cp-deck-card-inner">
      <div className="cp-deck-approve-row">
        <div className="cp-deck-approve-thumb">
          <img src="/images/how-approval-desk.jpg" alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" />
        </div>
        <div className="cp-deck-approve-info">
          <span className="cp-deck-approve-kicker">Ready in your inbox</span>
          <h4>The lighthouse with no logbook</h4>
          <p>720 x 1280 beta export with burned-in captions. Approve first, then check YouTube visibility and disclosure settings after upload.</p>
          <span className="cp-deck-approve-pill">
            <span>Approve link valid 7 days</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function HowItWorksDeck() {
  const [active, setActive] = useState(0);

  return (
    <div className="cp-deck">
      <div className="cp-deck-tabs-wrap">
        <div className="cp-segmented cp-deck-segmented" role="tablist" aria-label="How Clipply works">
          <div
            className="cp-segmented-thumb"
            style={{
              width: `calc((100% - 8px) / ${STEPS.length})`,
              transform: `translateX(${active * 100}%)`,
            }}
            aria-hidden="true"
          />
          {STEPS.map((step, i) => (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={active === i}
              className="cp-segmented-btn"
              data-active={active === i ? "true" : "false"}
              onClick={() => setActive(i)}
            >
              {step.tab}
            </button>
          ))}
        </div>
      </div>

      <div className="cp-deck-stage">
        <div className="cp-deck-copy-stack">
          {STEPS.map((step, i) => (
            <div
              key={step.id}
              className="cp-deck-copy"
              data-active={active === i ? "true" : "false"}
              aria-hidden={active !== i}
            >
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="cp-deck-preview-stack">
          {STEPS.map((step, i) => (
            <div
              key={step.id}
              className="cp-deck-preview-layer"
              data-active={active === i ? "true" : "false"}
              aria-hidden={active !== i}
            >
              <StepPreview index={i} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
