"use client";

import { useState } from "react";

const STYLES = [
  {
    id: "cartoon",
    name: "2D cartoon",
    desc: "Flat colour blocks, clean bold ink outlines and crisp dusk lighting for fast story beats.",
    multiplier: "1.0x credits",
    image: "/images/style-2d-cartoon.jpg",
    alt: "2D cartoon village street illustration at dusk with bold ink outlines",
    featured: true,
  },
  {
    id: "blocky",
    name: "Roblox-style story",
    desc: "Stylized blocky 3D diorama worlds with soft morning shadows and clean geometric props.",
    multiplier: "1.2x credits",
    image: "/images/style-roblox-blocky.jpg",
    alt: "Blocky 3D toy-style house and forest park diorama",
    featured: false,
  },
  {
    id: "dark",
    name: "Dark illustrated",
    desc: "Graphic-novel ink work, misty charcoal depth and amber light built for mystery tales.",
    multiplier: "1.3x credits",
    image: "/images/style-dark-illustrated.jpg",
    alt: "Dark ink illustrated misty forest archway lit by an amber lantern",
    featured: false,
  },
  {
    id: "comic",
    name: "Clean comic",
    desc: "Sharp panel contours, subtle halftone dot texture and vivid twilight colour contrast.",
    multiplier: "1.1x credits",
    image: "/images/style-clean-comic.jpg",
    alt: "Clean modern comic illustration of a rooftop overlooking a city skyline",
    featured: true,
  },
] as const;

const SUBTITLE_MODES = ["Clean bold", "Panel box", "Minimal"] as const;

export function StyleShowcase() {
  const [subMode, setSubMode] = useState(0);

  return (
    <div className="cp-style-block">
      <div className="cp-style-controls">
        <span className="cp-style-controls-label">Subtitle preview</span>
        <div className="cp-segmented" role="tablist" aria-label="Subtitle treatment">
          <div
            className="cp-segmented-thumb"
            style={{
              width: `calc((100% - 8px) / ${SUBTITLE_MODES.length})`,
              transform: `translateX(${subMode * 100}%)`,
            }}
            aria-hidden="true"
          />
          {SUBTITLE_MODES.map((label, i) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={subMode === i}
              className="cp-segmented-btn"
              data-active={subMode === i ? "true" : "false"}
              onClick={() => setSubMode(i)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="cp-bento-styles">
        {STYLES.map((style) => (
          <article
            key={style.id}
            className="cp-bento-card"
            data-style={style.id}
            data-wide={style.featured ? "true" : "false"}
          >
            <div className="cp-bento-media">
              <img
                src={style.image}
                alt={style.alt}
                referrerPolicy="no-referrer" loading="lazy" decoding="async"
              />
              <div className="cp-bento-scrim" aria-hidden="true" />
              <span className="cp-sub-preview" data-mode={subMode}>
                The harbor bell rings once.
              </span>
            </div>
            <div className="cp-bento-body">
              <div className="cp-bento-head">
                <h3>{style.name}</h3>
                <span className="cp-bento-mult cp-tabular">{style.multiplier}</span>
              </div>
              <p>{style.desc}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
