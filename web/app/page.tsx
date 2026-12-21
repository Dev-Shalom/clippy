import { ApprovalShowcase } from "@/components/ApprovalShowcase";
import { CreditCalculator } from "@/components/CreditCalculator";
import { FaqAccordion } from "@/components/FaqAccordion";
import { HeaderNav } from "@/components/HeaderNav";
import { HeroStage } from "@/components/HeroStage";
import { HowItWorksDeck } from "@/components/HowItWorksDeck";
import { PipelineStrip } from "@/components/PipelineStrip";
import { ScrollReveal } from "@/components/ScrollReveal";
import { StyleShowcase } from "@/components/StyleShowcase";
import { VoicesSection } from "@/components/VoicesSection";

const plans = [
  {
    name: "Free trial",
    desc: "A small credit grant for short videos so you can test the full workflow from topic to YouTube preview.",
    meta: "Short videos only",
  },
  {
    name: "Creator",
    desc: "Monthly credits tuned for a steady publishing schedule on one YouTube channel.",
    meta: "Cost shown before confirming",
  },
  {
    name: "Studio",
    desc: "More monthly credits and access to longer storytelling formats up to 3 minutes.",
    meta: "Up to 3 min videos",
  },
];

const faq = [
  {
    q: "What access does Clipply get to my channel?",
    a: "You connect through Google OAuth with upload permission. Clipply uploads only the videos you explicitly approve.",
  },
  {
    q: "Who owns the finished videos?",
    a: "You keep the videos generated for your channel, including the narration, captions and final MP4 export.",
  },
  {
    q: "What happens when my credits run out?",
    a: "Making new videos pauses until your plan renews or you add credits. Your channel and published videos stay untouched.",
  },
  {
    q: "Do I see the credit cost before confirming?",
    a: "Yes. The server computes the exact cost from length, style and voice, and displays it before generation starts.",
  },
  {
    q: "Can I review a video before it goes live?",
    a: "Every finished render sends an email preview with a signed single-use Approve link. Nothing posts until you tap Approve.",
  },
];

export default function Home() {
  return (
    <>
      <a className="cp-skip" href="#main">
        Skip to content
      </a>

      <HeaderNav />

      <main id="main">
        {/* 1. Full-screen Hero — clean canvas with subtle ambient frame geometry */}
        <section id="top" className="cp-hero-band" aria-label="Introduction">
          <div className="cp-hero-bg" aria-hidden="true">
            <svg className="cp-hero-grid-svg" viewBox="0 0 1440 820" fill="none" preserveAspectRatio="xMidYMid slice">
              <path d="M120 0v820M360 0v820M600 0v820M840 0v820M1080 0v820M1320 0v820" stroke="currentColor" strokeOpacity="0.045" strokeWidth="1" />
              <path d="M0 164h1440M0 328h1440M0 492h1440M0 656h1440" stroke="currentColor" strokeOpacity="0.045" strokeWidth="1" />
              <path d="M112 156h16M120 148v16" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M592 656h16M600 648v16" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M352 492h16M360 484v16" stroke="var(--ember)" strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
              <circle className="cp-hero-drift-a" cx="212" cy="242" r="2.5" fill="var(--ember)" fillOpacity="0.65" />
              <circle className="cp-hero-drift-b" cx="518" cy="186" r="2" fill="currentColor" fillOpacity="0.28" />
              <circle className="cp-hero-drift-c" cx="154" cy="614" r="2" fill="currentColor" fillOpacity="0.26" />
              <rect className="cp-hero-reticle" x="88" y="210" width="44" height="44" rx="10" stroke="currentColor" strokeOpacity="0.11" strokeWidth="1" strokeDasharray="4 6" />
              <circle className="cp-hero-arc" cx="1010" cy="410" r="370" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" strokeDasharray="2 10" />
              <path className="cp-hero-wave" d="M72 708c84-16 142 12 224-4s132-28 214-8" stroke="currentColor" strokeOpacity="0.09" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <div className="cp-hero-glow" />
          </div>
          <div className="cp-wrap">
            <div className="cp-hero-grid">
              <div className="cp-hero-copy">
                <h1>Your channel, posted for you.</h1>
                <p className="cp-lead">
                  Pick a topic and a style. Clipply writes, voices and edits the
                  story, then posts it to YouTube once you approve.
                </p>
                <div className="cp-hero-actions">
                  <a className="cp-btn" href="/signup">
                    Make my first video
                    <i aria-hidden="true" />
                  </a>
                </div>
                <p className="cp-hero-fact">
                  4 launch styles. Lengths from 15s to 3 min. No prompts to write.
                </p>
              </div>

              <HeroStage />
            </div>
          </div>
        </section>

        {/* 2. Auto-cycling Pipeline Reel — dot-matrix freckled canvas */}
        <section id="pipeline" className="cp-section cp-freckles">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>One topic in, a finished video out.</h2>
                <p className="cp-section-lead">
                  Follow every stage automatically, or step across the timeline with the
                  arrows below.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <PipelineStrip />
            </ScrollReveal>
          </div>
        </section>

        {/* 3. Centered Horizontal How It Works Showcase — clean canvas */}
        <section id="how" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head cp-section-head-center">
                <h2>How it works</h2>
                <p className="cp-section-lead">
                  Four steps from niche setup to a finished video waiting in your inbox.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <HowItWorksDeck />
            </ScrollReveal>
          </div>
        </section>

        {/* 4. Asymmetric Launch Styles with Real Reference Images — freckled canvas */}
        <section id="styles" className="cp-section cp-freckles">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>Four styles at launch</h2>
                <p className="cp-section-lead">
                  Each style sets the palette, framing and captions across every scene.
                  Preview the subtitle look right over the artwork.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <StyleShowcase />
            </ScrollReveal>
          </div>
        </section>

        {/* 5. Voices Picker — clean canvas */}
        <section id="voices" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>Pick a voice that fits the story</h2>
                <p className="cp-section-lead">
                  Press play on a voice card to inspect pacing and register. Audio
                  previews connect to your chosen voice provider in Phase 2.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <VoicesSection />
            </ScrollReveal>
          </div>
        </section>

        {/* 6. Credit Calculator — freckled canvas */}
        <section id="credits" className="cp-section cp-freckles">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>See the cost before you render</h2>
                <p className="cp-section-lead">
                  Every video uses the same transparent credit formula. Adjust length,
                  style and voice to estimate a single run.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <CreditCalculator />
            </ScrollReveal>
          </div>
        </section>

        {/* 7. Calm Apple-style Approval Showcase — clean canvas */}
        <section id="approval" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head cp-section-head-center">
                <h2>You approve every upload</h2>
                <p className="cp-section-lead">
                  Clipply never posts silently. Every finished video waits for your tap
                  in a single-use approval email.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <ApprovalShowcase />
            </ScrollReveal>
          </div>
        </section>

        {/* 8. Simple Plans — freckled canvas */}
        <section id="pricing" className="cp-section cp-freckles">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>Simple plans, paid in credits</h2>
                <p className="cp-section-lead">
                  Longer videos cost more credits, and you see the number before you
                  confirm. Prices are announced at launch.
                </p>
              </div>
            </ScrollReveal>
            <div className="cp-plans">
              {plans.map((plan, i) => (
                <ScrollReveal key={plan.name} delay={i * 70}>
                  <article className="cp-plan-card">
                    <h3>{plan.name}</h3>
                    <p>{plan.desc}</p>
                    <span className="cp-plan-meta">{plan.meta}</span>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* 9. FAQ — clean canvas */}
        <section id="faq" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>Questions</h2>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={80}>
              <FaqAccordion items={faq} />
            </ScrollReveal>
          </div>
        </section>

        {/* 10. Closing band — freckled canvas */}
        <section className="cp-section cp-freckles">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-close">
                <h2>Start with your first story.</h2>
                <a className="cp-btn" href="/signup">
                  Make my first video
                  <i aria-hidden="true" />
                </a>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <div className="cp-wrap">
        <footer className="cp-footer">
          <a className="cp-footer-brand" href="#top">
            clipply
          </a>
          <div className="cp-footer-links">
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
          </div>
        </footer>
      </div>
    </>
  );
}
