"use client";

import { useEffect, useRef, useState } from "react";

const SCENES = [
  {
    image: "/images/hero-story-pier.jpg",
    alt: "Illustrated pier and clock tower at dusk",
    caption: "Every night at two, the harbor bell rings once.",
  },
  {
    image: "/images/hero-pier-house.jpg",
    alt: "Illustrated house beside the pier",
    caption: "Nobody has lived on Pier Four since 1962.",
  },
  {
    image: "/images/hero-pier-lantern.jpg",
    alt: "Illustrated lantern glowing beside the water",
    caption: "Then one winter, the light came back on.",
  },
  {
    image: "/images/hero-pier-dawn.jpg",
    alt: "Illustrated pier at dawn",
    caption: "By sunrise, the logbook had a new page.",
  },
] as const;

const SCENE_MS = 2600;

export function SampleDemo() {
  const [scene, setScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const startedAt = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (!playing) return;
    startedAt.current = performance.now() - progress * SCENE_MS * SCENES.length;
    const tick = (now: number) => {
      const total = SCENE_MS * SCENES.length;
      const elapsed = (now - startedAt.current) % total;
      setProgress(elapsed / total);
      setScene(Math.min(SCENES.length - 1, Math.floor(elapsed / SCENE_MS)));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // progress is read once when playback starts or resumes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  function jumpTo(index: number) {
    setScene(index);
    setProgress(index / SCENES.length);
    if (playing) {
      startedAt.current = performance.now() - index * SCENE_MS;
    }
  }

  const current = SCENES[scene];

  return (
    <div className="cp-sample">
      <div className="cp-sample-player">
        <img src={current.image} alt={current.alt} loading="lazy" decoding="async" />
        <span className="cp-sample-badge">Sample storyboard</span>
        <p className="cp-sample-caption" aria-live="polite">
          {current.caption}
        </p>
        <div className="cp-sample-controls">
          <button
            type="button"
            className="cp-sample-play"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? "Pause sample storyboard" : "Play sample storyboard"}
          >
            {playing ? "Pause" : "Play sample"}
          </button>
          <div className="cp-sample-dots" aria-label="Sample scenes">
            {SCENES.map((item, index) => (
              <button
                key={item.caption}
                type="button"
                data-active={scene === index ? "true" : "false"}
                onClick={() => jumpTo(index)}
                aria-label={`Show sample scene ${index + 1}`}
              />
            ))}
          </div>
          <span className="cp-tabular">
            {scene + 1} / {SCENES.length}
          </span>
        </div>
        <div className="cp-sample-track" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      <div className="cp-sample-copy">
        <h3>See the shape before you sign up</h3>
        <p>
          This playable storyboard shows scene pacing, framing and captions. It is
          not a finished export and it has no narration track, so it will not sound
          like a rendered Clipply video.
        </p>
        <ul className="cp-spec-list">
          <li>
            <strong>Beta export</strong>
            <span>720 x 1280 vertical, WebM or MP4 where your browser supports it</span>
          </li>
          <li>
            <strong>Captions</strong>
            <span>Burned into the export, with subtitle text kept with the project</span>
          </li>
          <li>
            <strong>Audio today</strong>
            <span>Ambient bed in the file. Narration plays live in the studio and is not muxed into the export yet</span>
          </li>
          <li>
            <strong>Watermark</strong>
            <span>No Clipply watermark on beta exports</span>
          </li>
        </ul>
        <a className="cp-btn" href="/signup">
          Try the free beta
          <i aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
