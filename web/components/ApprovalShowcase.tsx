"use client";

import { useState } from "react";

const TABS = [
  { id: "sent", label: "Sent" },
  { id: "approved", label: "Approved" },
  { id: "published", label: "Published" },
] as const;

const COPY = [
  {
    title: "Your inbox is the gatekeeper",
    detail:
      "When email sending is enabled, the preview email includes the title, caption, length and a signed single-use Approve link valid for 7 days.",
    status: "Waiting for your tap",
  },
  {
    title: "One tap authorizes the upload",
    detail:
      "The token is marked used so it cannot be replayed. Upload uses your connected Google account only after that approval.",
    status: "Queued for YouTube Data API",
  },
  {
    title: "Live on your channel with full metadata",
    detail:
      "After upload, check visibility, made-for-kids and altered-content disclosure in YouTube. Keep your export file and subtitle text with the project.",
    status: "Published to connected channel",
  },
] as const;

export function ApprovalShowcase() {
  const [step, setStep] = useState(0);

  return (
    <div className="cp-approval-wrap">
      <div className="cp-approval-control">
        <div className="cp-segmented" role="tablist" aria-label="Approval stage">
          <div
            className="cp-segmented-thumb"
            style={{
              width: `calc((100% - 8px) / ${TABS.length})`,
              transform: `translateX(${step * 100}%)`,
            }}
            aria-hidden="true"
          />
          {TABS.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={step === i}
              className="cp-segmented-btn"
              data-active={step === i ? "true" : "false"}
              onClick={() => setStep(i)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cp-approval-shell">
        {/* Left: Calm realistic email preview */}
        <div className="cp-approval-mail-card">
          <div className="cp-mail-meta-row">
            <span>From Clipply</span>
            <span className="cp-tabular">00:28 · 720 x 1280 beta</span>
          </div>
          <div className="cp-mail-thumb">
            <img
              src="/images/approval-clock-tower.jpg"
              alt="Historic stone harbor clock tower on a wet jetty at twilight"
              referrerPolicy="no-referrer" loading="lazy" decoding="async"
            />
          </div>
          <p className="cp-mail-title">The clock on Pier Four</p>
          <p className="cp-mail-caption">
            Every night at two, the harbor bell rings once. Nobody has lived on Pier Four since 1962.
          </p>
          <div className="cp-mail-status-line" data-state={step}>
            <span className="cp-mail-status-dot" aria-hidden="true" />
            <span>{COPY[step].status}</span>
          </div>
        </div>

        {/* Right: Clean editorial status timeline */}
        <div className="cp-approval-info-pane">
          <div className="cp-approval-copy-stack">
            {COPY.map((item, i) => (
              <div
                key={item.title}
                className="cp-approval-copy-layer"
                data-active={step === i ? "true" : "false"}
                aria-hidden={step !== i}
              >
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="cp-approval-steps">
            <div className="cp-approval-step-row" data-reached="true">
              <span className="cp-approval-step-dot" aria-hidden="true" />
              <span className="cp-approval-step-label">Preview email delivered</span>
              <span className="cp-approval-step-val">Done</span>
            </div>
            <div className="cp-approval-step-row" data-reached={step >= 1 ? "true" : "false"}>
              <span className="cp-approval-step-dot" aria-hidden="true" />
              <span className="cp-approval-step-label">Single-use token verified</span>
              <span className="cp-approval-step-val">
                {step >= 1 ? "Verified" : "Pending"}
              </span>
            </div>
            <div className="cp-approval-step-row" data-reached={step >= 2 ? "true" : "false"}>
              <span className="cp-approval-step-dot" aria-hidden="true" />
              <span className="cp-approval-step-label">Uploaded after approval</span>
              <span className="cp-approval-step-val">
                {step === 2 ? "Live" : step === 1 ? "Uploading" : "Waiting"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
