import { Mark } from "@/components/Logo";
import { ThemeToggle } from "./theme-toggle";

const steps = [
  ["Tell us your niche", "A few questions about your channel, your audience and how long your videos should be."],
  ["Pick a style and a voice", "Choose how it looks and listen to the voice before you commit."],
  ["Choose a topic", "Ideas for your niche are ready. Tap one. You write no prompts."],
  ["Approve, we post", "A preview lands in your email. One tap on Approve and it goes to your channel."],
];
const styles = [["2D cartoon", "Flat colour, bold outlines."], ["Roblox-style story", "Blocky toy look, simple worlds."], ["Dark illustrated", "Ink and shadow for scary stories."], ["Clean comic", "Panel frames with halftone."]];
const plans = [["Free trial", "A few short videos to see how it feels."], ["Creator", "Monthly credits for a steady channel."], ["Studio", "More credits and longer videos."]];
const faq = [
  ["What access does Clipply get to my channel?", "You connect through Google. Clipply uploads only the videos you approve."],
  ["What happens when my credits run out?", "Making new videos pauses until your plan renews or you add credits. Your channel is untouched."],
  ["Do I see the cost first?", "Yes. The credit cost is shown before you confirm any video."],
];
const times = ["00:00", "00:07", "00:14", "00:21"];

export default function Home() {
  return (
    <>
      <div className="cp-wrap">
        <nav className="cp-nav" aria-label="Main">
          <a className="cp-brand" href="/"><Mark /> clipply</a>
          <div className="cp-nav-r"><a href="#how">How it works</a><a href="#styles">Styles</a><a href="#pricing">Pricing</a><ThemeToggle /></div>
        </nav>
        <header className="hero">
          <h1>Your channel, posted for you.</h1>
          <p className="lead">Pick a topic and a style. Clipply writes, voices and edits the story, then posts it to YouTube once you approve.</p>
          <a className="btn" href="/signup">Make my first video <i /></a>
          <div className="strip" aria-hidden="true">
            {times.map((t, i) => (
              <div key={t} className={`frame ${i < 3 ? "done" : ""}`} style={{ "--i": i } as React.CSSProperties}>
                <small>{t}</small>{i === 3 && <span className="dot" />}
              </div>
            ))}
          </div>
        </header>
      </div>
      <main>
        <section id="how"><div className="cp-wrap"><h2>How it works</h2>
          <div className="steps">{steps.map(([t, d]) => <div key={t}><b>{t}</b><p>{d}</p></div>)}</div></div></section>
        <section id="styles"><div className="cp-wrap"><h2>Four styles at launch</h2>
          <div className="styles">{styles.map(([t, d]) => <div className="card" key={t}><div className="ph">Preview image</div><h3>{t}</h3><p>{d}</p></div>)}</div></div></section>
        <section id="pricing"><div className="cp-wrap"><h2>Pricing</h2>
          <p className="lead" style={{ margin: "0 0 0" }}>You pay in credits. Longer videos cost more credits, and you see the number before you confirm. Prices are announced at launch.</p>
          <div className="plans">{plans.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div></div></section>
        <section className="faq"><div className="cp-wrap"><h2>Questions</h2>
          {faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
      </main>
      <div className="cp-wrap"><footer><span>clipply</span><span><a href="/privacy">Privacy</a>&nbsp;&nbsp;<a href="/terms">Terms</a></span></footer></div>
    </>
  );
}
