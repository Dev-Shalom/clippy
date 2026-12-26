"use client";

import { useEffect, useRef } from "react";
import { Mark } from "@/components/Logo";
import { ThemeToggle } from "@/app/theme-toggle";

export function HeaderNav() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header className="cp-header">
      <div className="cp-wrap">
        <nav className="cp-nav" aria-label="Main">
          <a
            className="cp-brand"
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Mark size={28} intro rec />
            <span>clipply</span>
          </a>

          <div className="cp-nav-links">
            <a href="#sample">Sample</a>
            <a href="#how">How it works</a>
            <a href="#styles">Styles</a>
            <a href="#voices">Voices</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">Questions</a>
          </div>

          <div className="cp-nav-actions">
            <a className="cp-nav-signin" href="/login">
              Sign in
            </a>
            <ThemeToggle />
          </div>
        </nav>
      </div>
      <div ref={progressRef} className="cp-scroll-bar" aria-hidden="true" />
    </header>
  );
}
