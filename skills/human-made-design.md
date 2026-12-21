<!-- Source: owner's Claude skill 'human-made-design', copied verbatim. Follow it as written. -->
# HUMAN MADE DESIGN (avoid the AI look)

---
name: "human-made-design"
description: "Use when asked to enhance, redesign or create a flyer, poster, social graphic, banner or UI so it looks made by a human designer, not AI; also writes a portable prompt for other AI tools."
---

# Human-Made Design

Adapted from two open-source skills: Anthropic's `frontend-design` (github.com/anthropics/skills) and `avoid-ai-design` by funboy322 (MIT, github.com/funboy322/avoid-ai-design). Rewritten for flyers, posters and social graphics as well as web UI.

Core idea: AI design looks like AI because nobody made the choices. Replace every default with a decision that comes from the subject.

## 1. Ground it in the subject
Before designing, write down in one line each:
- What is being sold or said (the product, the offer).
- Who sees it and where (WhatsApp status, Instagram feed, printed A5, shop window).
- The single job of the piece (get a chat started, announce an opening, drive a visit).
- The most characteristic object in that subject's world. A tailor has a tape measure, chalk, a swing tag, a woven label. A bakery has a paper bag and a stamp. A clinic has a appointment card. This object is where the distinctive idea comes from.
If the user supplied an image, read every piece of text on it and keep all facts (name, phone, prices, items) exactly.

## 2. Audit for AI tells (when enhancing an existing design)
List each tell you see, ranked by who notices:
- P0, anyone notices: purple/blue or navy-to-gold gradients; neon glow; glassmorphism cards; gradient headline text; emoji used as product icons; sparkles emoji; blurry floating circles or blobs as decoration; generic stock 3D renders; text with fake drop shadow.
- P1, a designer notices: content chopped into identical rounded cards with the same radius and shadow; tracked-out ALL CAPS eyebrow label above the headline; near-black background with one shiny gold or acid accent; pill-shaped gradient button; centered everything; one word in the headline coloured differently; arrows stapled to CTAs; meta joined with middle dots; copy like "Elevate your style" or "Look sharp. Feel great." stacks of three.
- P2, craft gaps: no type scale, flat spacing with no rhythm, weak contrast on small text, facts (phone number) not the easiest thing to read.
Also avoid the second-order defaults models reach for when told to avoid slop: warm cream background + big serif + terracotta accent; black + single acid-green accent; newspaper hairline-rule layout; Space Grotesk/Inter/Fraunces by reflex.

## 3. Commit to one direction
Write a compact plan:
- Palette: 4 to 6 named hex values with one clearly dominant colour, pulled from the subject (fabric, leather, packaging, local signage), not from a tech template.
- Type: one or two families with clear roles and a real scale (e.g. 1 : 1.5 : 2.5 : 6). Pick faces for character, never the default you would use anywhere.
- Layout: an ASCII sketch. Decide alignment on purpose. Allow asymmetry, overlap and generous empty space.
- Signature detail: ONE memorable element drawn from the subject's object (a swing-tag CTA, a stitched seam, a tape-measure edge, a receipt, a stamp).
- Copy: plain, specific, sentence case. Say what happens ("Order on WhatsApp"), not mood.
Then review the plan: if a similar brief would get the same plan, change the part that is generic and say why.

## 4. Build
- Spend boldness in one place; keep everything else quiet.
- The contact detail or call to action must be the second most readable thing after the brand.
- Replace emoji icons with typography, simple custom line drawings, or real product photos.
- Structure must carry meaning: only number things that are a sequence; only box things that belong together.
- Check contrast (4.5:1 for small text), safe margins for social crops (keep text 60px+ from edges on 1080px), and legibility at phone-thumbnail size.
- Before finishing, remove one accessory (Chanel rule).

## 5. Re-audit and judge
Run the tell list again: no P0 may survive. Then three tests:
1. Justified: every choice serves the direction.
2. Coherent: palette, type, layout and signature detail reinforce each other.
3. Not a re-run: it does not look like the last de-slop pass.

## 6. Portable prompt (always offer)
After the design, write a prompt the user can paste into any AI image or design model (ChatGPT, Gemini, Midjourney, Ideogram, Canva AI). Structure it as:
1. Role: senior graphic designer at an independent studio, not a template generator.
2. Brief: brand, what is sold, audience, where it will be posted, format and exact size.
3. Exact text, in quotes, line by line, with the instruction to render it exactly and add no other text.
4. Direction: palette hexes, typeface style, layout description, the one signature detail.
5. Negative list: the P0/P1 tells above written as "Do not use ...".
6. Quality bar: print-sharp, flat graphic design, realistic textures, generous margins, phone number clearly legible.
For image models that cannot hit exact text, advise generating the artwork without text and adding text in Canva/CapCut.