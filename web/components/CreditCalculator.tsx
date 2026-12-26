"use client";

import { useState } from "react";

const LENGTHS = [
  { label: "15s", seconds: 15 },
  { label: "30s", seconds: 30 },
  { label: "60s", seconds: 60 },
  { label: "2 min", seconds: 120 },
  { label: "3 min", seconds: 180 },
] as const;

const STYLE_RATES = [
  { id: "cartoon", label: "2D cartoon", mult: 1.0 },
  { id: "comic", label: "Clean comic", mult: 1.1 },
  { id: "blocky", label: "Roblox-style", mult: 1.2 },
  { id: "dark", label: "Dark illustrated", mult: 1.3 },
] as const;

const VOICE_TIERS = [
  { id: "standard", label: "Included voice", surcharge: 0 },
  { id: "premium", label: "Extra-credit voice", surcharge: 2 },
] as const;

export function CreditCalculator() {
  const [lengthIdx, setLengthIdx] = useState(1);
  const [styleIdx, setStyleIdx] = useState(0);
  const [voiceIdx, setVoiceIdx] = useState(0);

  const length = LENGTHS[lengthIdx];
  const style = STYLE_RATES[styleIdx];
  const voice = VOICE_TIERS[voiceIdx];

  const blocks = Math.ceil(length.seconds / 10);
  const styledCredits = Math.ceil(blocks * style.mult);
  const styleExtra = styledCredits - blocks;
  const totalCredits = styledCredits + voice.surcharge;

  const basePct = (blocks / totalCredits) * 100;
  const stylePct = (styleExtra / totalCredits) * 100;
  const voicePct = (voice.surcharge / totalCredits) * 100;

  return (
    <div className="cp-calc">
      <div className="cp-calc-controls">
        <div className="cp-calc-group">
          <span className="cp-calc-label">Video length</span>
          <div className="cp-segmented" role="tablist" aria-label="Video length">
            <div
              className="cp-segmented-thumb"
              style={{
                width: `calc((100% - 8px) / ${LENGTHS.length})`,
                transform: `translateX(${lengthIdx * 100}%)`,
              }}
              aria-hidden="true"
            />
            {LENGTHS.map((item, i) => (
              <button
                key={item.label}
                type="button"
                role="tab"
                aria-selected={lengthIdx === i}
                className="cp-segmented-btn"
                data-active={lengthIdx === i ? "true" : "false"}
                onClick={() => setLengthIdx(i)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="cp-calc-group">
          <span className="cp-calc-label">Visual style</span>
          <div className="cp-choice-row" role="tablist" aria-label="Style multiplier">
            {STYLE_RATES.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={styleIdx === i}
                className="cp-choice-btn"
                data-active={styleIdx === i ? "true" : "false"}
                onClick={() => setStyleIdx(i)}
              >
                <span>{item.label}</span>
                <span className="cp-tabular">{item.mult.toFixed(1)}x</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cp-calc-group">
          <span className="cp-calc-label">Voice tier</span>
          <div className="cp-segmented" role="tablist" aria-label="Voice tier">
            <div
              className="cp-segmented-thumb"
              style={{
                width: `calc((100% - 8px) / ${VOICE_TIERS.length})`,
                transform: `translateX(${voiceIdx * 100}%)`,
              }}
              aria-hidden="true"
            />
            {VOICE_TIERS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={voiceIdx === i}
                className="cp-segmented-btn"
                data-active={voiceIdx === i ? "true" : "false"}
                onClick={() => setVoiceIdx(i)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="cp-calc-result">
        <div className="cp-calc-receipt-head">
          <span className="cp-calc-res-label">Estimated cost</span>
          <span className="cp-calc-res-badge cp-tabular">{length.label} video</span>
        </div>

        <div className="cp-calc-num" key={totalCredits}>
          {totalCredits}
          <span>{totalCredits === 1 ? "credit" : "credits"}</span>
        </div>

        <div className="cp-calc-bar" aria-hidden="true">
          <span
            className="cp-calc-seg cp-calc-seg-base"
            style={{ width: `${basePct}%` }}
          />
          {styleExtra > 0 && (
            <span
              className="cp-calc-seg cp-calc-seg-style"
              style={{ width: `${stylePct}%` }}
            />
          )}
          {voice.surcharge > 0 && (
            <span
              className="cp-calc-seg cp-calc-seg-voice"
              style={{ width: `${voicePct}%` }}
            />
          )}
        </div>

        <div className="cp-calc-breakdown">
          <div className="cp-calc-line">
            <div className="cp-calc-line-left">
              <span className="cp-calc-dot cp-calc-dot-base" aria-hidden="true" />
              <span>Base length</span>
              <small className="cp-tabular">{length.label}</small>
            </div>
            <strong className="cp-tabular">{blocks} cr</strong>
          </div>

          <div className="cp-calc-line">
            <div className="cp-calc-line-left">
              <span className="cp-calc-dot cp-calc-dot-style" aria-hidden="true" />
              <span>{style.label}</span>
              <small className="cp-tabular">{style.mult.toFixed(1)}x</small>
            </div>
            <strong className="cp-tabular">
              {styleExtra > 0 ? `+${styleExtra} cr` : "Included"}
            </strong>
          </div>

          <div className="cp-calc-line">
            <div className="cp-calc-line-left">
              <span className="cp-calc-dot cp-calc-dot-voice" aria-hidden="true" />
              <span>{voice.label}</span>
            </div>
            <strong className="cp-tabular">
              {voice.surcharge > 0 ? `+${voice.surcharge} cr` : "Included"}
            </strong>
          </div>
        </div>

        <p className="cp-calc-note">
          Rounded up to whole credits and shown before rendering starts.{" "}
          {totalCredits > 9
            ? "This costs more than the 9-credit free beta grant."
            : "This fits inside the 9-credit free beta grant."}{" "}
          Paid plan prices are not open yet.
        </p>
      </div>
    </div>
  );
}
