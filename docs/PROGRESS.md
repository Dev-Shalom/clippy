# Clipply progress and handoff

Read this file first, every session. Update it at the end of every slice. Both Claude and Google AI Studio work from the same repo, so this file is how each knows what the other did.

Last updated: 21 Dec 2026, by Claude
Current phase: Phase 1 (Foundation), slice 1 done, hero v2 requested before slice 2

## Where we are

The product spec, brand and design skills are written and in this repo. The first code slice, the landing page, is built in `web/`. Nothing else is built yet. There is no auth, database, onboarding, admin or video engine.

## Repo layout

- `PROJECT_SPEC.md`: what to build and how it should look
- `brand/`: logo files and brand guide (The Frame)
- `skills/`: design and process rules to follow in every build
- `docs/REGISTER.md`: risks and improvements with IDs
- `docs/PROGRESS.md`: this file
- `web/`: the Next.js app

## Done

- [x] Product spec (PROJECT_SPEC.md)
- [x] Name chosen: Clipply
- [x] Brand: The Frame (three corner brackets, two eye ticks, ember dot)
- [x] Design skills added: Emil Kowalski, taste, app-build standards, human-made design, fullstack design audit
- [x] Phase 1, slice 1: `web/` Next.js 15 app with the landing page: hero with storyboard strip, how it works, four style cards, pricing, FAQ, footer, light and dark theme toggle with reveal transition
- [x] Checks passed on slice 1: `npm install`, `tsc --noEmit`, `npm run build`

## Not tested

- Landing page has not been viewed in a browser. Check at 360, 390, 768, 1024 and 1440 widths.
- Dark mode reveal transition not tested on real devices.
- Contrast of muted text in both themes not measured.

## Known gaps in slice 1

- Style cards show "Preview image" placeholders. Real reference images are still to be made.
- Pricing shows plan names only. Prices are announced at launch, after cost per video is measured in Phase 2.
- Links to `/signup`, `/privacy` and `/terms` lead nowhere yet.
- Voices section from the spec is not on the landing page yet.
- Scroll-driven "how it works" scene is a plain list for now.
- No skeleton loaders or error boundary yet (needed once data loads).


## Owner feedback on slice 1 (21 Dec 2026), top priority

The owner likes the landing page but says it is too plain and too normal. Reference: the Campusly landing page (dark, full-screen hero, big headline on the left, animated phone mockup on the right with floating icon chips, thin concentric rings behind, a ticket sliding out from behind the device). Do this before auth:

1. **Hero v2:** on load the visitor sees one full-screen hero that entices them. Big headline "Your channel, posted for you." (owner likes this line), short sub line, one button, and a live animated product mockup on the right.
2. **Recording feel:** the ember dot blinks like a recording light, including the dot in the logo. Show a REC label and a ticking timecode in the mockup.
3. **Something slides out from the side:** like the receipt in the Campusly hero. Here it is the email preview card with an Approve button sliding out from behind the device. Slower pace than the Campusly one, which the owner finds too fast.
4. **Moving SVG:** thin line SVG scene inside the mockup with a slow zoom, floating icon chips (mic, image, captions, send) drifting slowly, slow-rotating rings behind. Animate only transform and opacity.
5. **Scroll animations:** every section reveals on scroll with a stagger. Smooth anchor scrolling stays (owner likes it).
6. **Font:** change the heading typeface to something with more character, keep it minimalist. Geist stays for body. This overrides the Geist-only rule in app-build-standards for headings only, by the owner's request.
7. **Entry experience:** the first screen the visitor sees must be the hero, and it must feel animated and sleek, not a static page. Keep what the owner already likes about the current layout and nav.
8. Respect prefers-reduced-motion. Check 360, 390, 768, 1024, 1440.

## What is left

### Phase 1: Foundation (in progress)
- [ ] Slice 2: Convex setup, auth (email and Google), session cookies, login rate limiting
- [ ] Slice 3: onboarding questionnaire (niche, audience, tone, length, frequency), style picker, voice picker with preview
- [ ] Slice 4: admin shell (role plus email allow-list plus Google sign-in, server-side checks), dev tier, mock mode flag for all providers
- [ ] Pages: `/signup`, `/login`, `/privacy`, `/terms`
- [ ] Error boundary and skeleton loaders

### Phase 2: Video engine
- [ ] Provider adapters: script, voice, images, render, email, each with a mock
- [ ] Worker service and job queue
- [ ] Script, voice, images, zoom motion, subtitles, music, SFX, final MP4
- [ ] Credit cost calculator shown before generating
- [ ] Measure real cost per video, record it in docs/REGISTER.md

### Phase 3: The loop
- [ ] Preview email with signed one-time Approve button
- [ ] YouTube connect (Google OAuth) and auto-post
- [ ] Submit the Google API compliance audit (needs live privacy and terms pages)

### Phase 4: Launch
- [ ] Credits ledger, plans, payments (Paystack or Stripe), free trial, locked state
- [ ] Closed beta with about 10 users

### Phase 5: Growth
- [ ] Reference feature (upload or transcript only, never download from links)
- [ ] More styles and voices, analytics

## Decisions made

- Product name: Clipply (repo is named clippy)
- Subscription with monthly credits, not one-time payment
- MVP is storytelling videos: still images with slow zoom, narration, subtitles, music
- Four launch styles: 2D cartoon, Roblox-style story, dark illustrated, clean comic
- Backend: Convex for data and auth, separate worker for rendering
- White default theme, one accent (ember #E8501F), Geist, light weights only
- Primary buttons are ink-filled with an ember dot, because white on ember fails contrast at body size
- Reference-by-link is post-MVP

## Open decisions

- Payment provider: Paystack or Stripe
- Real credit prices, after Phase 2 cost measurement
- Domain and trademark check for "Clipply"
- Final voice provider for production

## Rules for whoever builds next

1. Read this file, then PROJECT_SPEC.md, then everything in skills/ and brand/.
2. Build in small slices. Before every push run `npm install`, `npx tsc --noEmit` and `npm run build` inside `web/`.
3. Say what changed, how to test it and what is untested.
4. Add new findings to docs/REGISTER.md.
5. Update this file: move finished items to Done, add new known gaps, change "Last updated".
6. Never commit tokens or secrets. Use environment variables.
