import { ApprovalShowcase } from "@/components/ApprovalShowcase";
import { CreditCalculator } from "@/components/CreditCalculator";
import { FaqAccordion } from "@/components/FaqAccordion";
import { HeaderNav } from "@/components/HeaderNav";
import { HeroStage } from "@/components/HeroStage";
import { HowItWorksDeck } from "@/components/HowItWorksDeck";
import { PipelineStrip } from "@/components/PipelineStrip";
import { SampleDemo } from "@/components/SampleDemo";
import { ScrollReveal } from "@/components/ScrollReveal";
import { StyleShowcase } from "@/components/StyleShowcase";
import { VoicesSection } from "@/components/VoicesSection";

const plans = [
  {
    name: "Free beta",
    price: "$0",
    credits: "9 credits included",
    desc: "Test the workflow with short stories up to 30 seconds. That covers a few short renders depending on style and voice.",
    meta: "720 x 1280 export · No watermark",
    cta: "Start free beta",
    href: "/signup",
  },
  {
    name: "Creator",
    price: "Beta pricing soon",
    credits: "Monthly credits to be announced",
    desc: "For a steady publishing schedule on one YouTube channel. Paid plans are not open yet, so no card is taken in beta.",
    meta: "Cost shown before confirming",
    cta: "Join the beta first",
    href: "/signup",
  },
  {
    name: "Studio",
    price: "Beta pricing soon",
    credits: "Higher monthly credits to be announced",
    desc: "For longer storytelling formats from 15 seconds to 3 minutes when paid plans open.",
    meta: "15 seconds to 3 minutes",
    cta: "Join the beta first",
    href: "/signup",
  },
];

const faq = [
  {
    q: "Is Clipply free right now?",
    a: "Clipply is in free beta. New accounts get 9 credits for short videos up to 30 seconds. Paid Creator and Studio prices are not open yet, and no card is taken in beta.",
  },
  {
    q: "What do I get when I export?",
    a: "Beta export is a 720 x 1280 vertical file, WebM or MP4 where your browser supports it, with captions burned in and no Clipply watermark. The ambient bed is in the file. Narration plays live in the studio and is not muxed into the export yet.",
  },
  {
    q: "What access does Clipply get to my channel?",
    a: "You connect through Google OAuth with upload permission. Clipply should upload only videos you explicitly approve. You can revoke access in your Google account security settings.",
  },
  {
    q: "Who owns the finished videos?",
    a: "You keep the videos generated for your channel. You are still responsible for checking facts, rights, YouTube rules and any altered-content disclosure before publishing.",
  },
  {
    q: "What happens when my credits run out?",
    a: "Making new videos pauses until more credits are available. Your channel and published videos stay untouched. A 3-minute premium-voice video can cost more than the 9-credit free beta grant.",
  },
  {
    q: "Do I see the credit cost before confirming?",
    a: "Yes. Cost is based on length, style and voice, rounded up to whole credits, and shown before generation starts.",
  },
  {
    q: "Can I review a video before it goes live?",
    a: "Yes. Nothing should post without your explicit approval. Approval links are single-use and valid for 7 days when email sending is enabled. Check title, visibility, made-for-kids and disclosure settings in YouTube after upload.",
  },
  {
    q: "Which free providers does the beta use?",
    a: "Free generation runs by default: template scripts, free Openverse images matched per scene, browser voice preview, and 720 x 1280 browser rendering. Adding free keys switches on Gemini scripts, Pixabay stock images, and a Kokoro voice worker for narration inside the file. If a provider is unavailable, Clipply falls back instead of charging you for a broken run.",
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
                <span className="cp-beta-badge">Free beta · No card required</span>
                <h1>Your channel, posted for you.</h1>
                <p className="cp-lead">
                  Pick a topic and a style. Clipply drafts the story, scenes and
                  captions, then waits for your approval before any YouTube upload.
                </p>
                <div className="cp-hero-actions">
                  <a className="cp-btn" href="/signup">
                    Make my first video
                    <i aria-hidden="true" />
                  </a>
                  <a className="cp-btn cp-btn-ghost" href="#sample">
                    Watch the sample
                  </a>
                </div>
                <p className="cp-hero-fact">
                  4 styles. 15 seconds to 3 minutes. Beta export is 720 x 1280.
                </p>
              </div>

              <HeroStage />
            </div>
          </div>
        </section>

        <section id="sample" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>Watch a sample first</h2>
                <p className="cp-section-lead">
                  No account needed to judge the pacing and caption style.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal delay={90}>
              <SampleDemo />
            </ScrollReveal>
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
                  Press play to hear pacing and register with your browser voice.
                  The exact voice depends on your device. In beta, narration plays
                  live in the studio. A Kokoro voice worker can be connected later
                  for exported narration.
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
                  Every video uses the same transparent credit formula, rounded up
                  to whole credits. The free beta grant is 9 credits.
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
                  Clipply never posts silently. Finished videos wait for your explicit
                  approval. Approval links are single-use and valid for 7 days when
                  email sending is enabled.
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
                <h2>Beta pricing, plainly stated</h2>
                <p className="cp-section-lead">
                  Free beta is open now. Paid plans are not open yet, so Creator and
                  Studio show beta status instead of invented prices.
                </p>
              </div>
            </ScrollReveal>
            <div className="cp-plans">
              {plans.map((plan, i) => (
                <ScrollReveal key={plan.name} delay={i * 70}>
                  <article className="cp-plan-card">
                    <h3>{plan.name}</h3>
                    <p className="cp-plan-price">{plan.price}</p>
                    <p className="cp-plan-credits">{plan.credits}</p>
                    <p>{plan.desc}</p>
                    <span className="cp-plan-meta">{plan.meta}</span>
                    <a className="cp-btn cp-plan-cta" href={plan.href}>
                      {plan.cta}
                      <i aria-hidden="true" />
                    </a>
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

        <section id="about" className="cp-section">
          <div className="cp-wrap">
            <ScrollReveal>
              <div className="cp-section-head">
                <h2>About Clipply</h2>
                <p className="cp-section-lead">
                  Clipply is a beta tool for turning a topic into a short vertical
                  story video with scenes, captions and an approval step before any
                  YouTube upload. It is built free-first, so the beta can run on
                  browser tools and free provider tiers before paid APIs are added.
                </p>
                <p className="cp-section-lead">
                  Need help? Read <a href="/support">support</a>. A public support
                  email will be published before public launch.
                </p>
              </div>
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
            <a href="#sample">Sample</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">Questions</a>
            <a href="#about">About</a>
            <a href="/support">Support</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
          </div>
        </footer>
      </div>
    </>
  );
}
