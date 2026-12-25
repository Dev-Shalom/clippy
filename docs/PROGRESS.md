# Clipply progress and handoff

Read this file first, every session. Update it at the end of every slice. Both Claude and Google AI Studio work from the same repo, so this file is how each knows what the other did.

Last updated: 25 Dec 2026, free-first P0 branch
Current phase: Phase 2 video engine built; free-first P0 wiring on branch `free-first-p0` (not merged)

## Where we are

Auth (Google + password via Convex), onboarding, Studio workbench, admin shell and the Phase 2 video engine are built. The pipeline runs free-first: local template scripts, browser speech, local artwork library, browser Canvas export and email preview need no keys and call no paid APIs.

Free-first P0 (branch `free-first-p0`): provider mode is now `mock | free | live` with per-stage env switches (`PROVIDER_SCRIPT=template|gemini`, `PROVIDER_VOICE=browser|kokoro`, `PROVIDER_IMAGES=library|pixabay`, `PROVIDER_RENDER=browser`, `PROVIDER_EMAIL=preview|resend`). Optional free adapters (Gemini Flash-Lite script, Pixabay images, Resend-ready email, Kokoro worker voice) fall back to the local free implementation when a key is missing or quota is hit, and log the fallback. Browser export length now matches the chosen storyboard length (540x960, WebM or MP4 where supported; narration is not muxed into the file yet). Credits are checked and deducted in `createFreeDraft` (dev tier bypasses). `.env.example` lists names only; real keys go in Vercel/Convex env, never the repo.

## Repo layout

- `PROJECT_SPEC.md`: what to build and how it should look
- `brand/`: logo files and brand guide (The Frame)
- `skills/`: design and process rules to follow in every build
- `docs/REGISTER.md`: risks and improvements with IDs
- `docs/PROGRESS.md`: this file
- `web/`: the Next.js app
- `web/public/images/`: hero scene and four launch style reference images
- `package.json`: root workspace delegating scripts to `clipply` (`web/`)

## Done

- [x] Product spec (PROJECT_SPEC.md)
- [x] Name chosen: Clipply
- [x] Brand: The Frame (three corner brackets, two eye ticks, ember dot)
- [x] Design skills added: Emil Kowalski, taste, app-build standards, human-made design, fullstack design audit
- [x] Phase 1, slice 1: `web/` Next.js 15 app with the landing page, light and dark theme toggle with outward reveal transition
- [x] AI Studio migration: root workspace `package.json`, `output: "standalone"` in `web/next.config.mjs`, port 3000 (`0.0.0.0`)
- [x] Phase 1, Hero v2 to v4 (owner screenshot fixes and Apple-inspired landing polish):
  - Fixed hero clock loop bug: capped at `00:28` and loops cleanly back to `00:00` synchronized with 4 full-bleed story scene crossfades
  - Removed all sharp right-angle `.cp-corner` brackets across every component; standardized smooth Apple-style rounded corners (`22px` to `48px` and pills)
  - Rebuilt hero device as a realistic modern iPhone hardware frame (side buttons, Dynamic Island, iOS `9:41` status bar, signal/battery icons, Home Indicator, full-bleed imagery, contrast scrims, live captions, bottom ember progress bar)
  - Made slide-out email preview card non-interactive (`pointer-events: none`, `aria-hidden="true"`) and removed the underneath toggle button
  - Generated 5 reference images into `web/public/images/` for the hero scene and all 4 launch styles (`2D cartoon`, `Roblox-style story`, `Dark illustrated`, `Clean comic`)
  - Upgraded `PipelineStrip` to auto-advance through all 6 steps and loop back to `Queued`, pausing on hover/focus, with circular chevron icon buttons
  - Replaced sticky left-rail `ScrollHowItWorks` with centered horizontal 4-step `HowItWorksDeck`
  - Redesigned `ApprovalShowcase` into a calm dual-pane email preview and 3-stage delivery timeline with no mark-posted/replay buttons
  - Applied alternating clean canvas vs subtle dot-matrix freckle texture (`.cp-freckles`) across all 10 landing bands in both light and dark modes
  - Preserved owner-approved header/wordmark, hero headline, `VoicesSection`, pricing plans and FAQ accordion
  - Bricolage Grotesque (400, 500) for headings only; Geist stays for body copy
- [x] Phase 1, Hero v4.1 (owner screenshot polish):
  - Generated 5 additional bespoke images in `web/public/images/`: three cohesive vertical Pier Four story scenes matching every hero caption (`hero-pier-house.jpg`, `hero-pier-lantern.jpg`, `hero-pier-dawn.jpg`), plus unique `approval-clock-tower.jpg` and `how-approval-desk.jpg` so sections stop repeating the same photo
  - Bleed-cropped `style-clean-comic.jpg` (`scale(1.15)`) in both `StyleShowcase` and `HowItWorksDeck` to eliminate white and black outer panel borders
  - Added subtle animated geometric grid/frame SVG background and soft ambient glow to the hero section plus gentle float drift on hero chips
  - Softened dot-matrix freckle contrast slightly in both light and dark modes
  - Updated header and footer `clipply` wordmarks to scroll smoothly to top (`#top`) instead of reloading
  - Redesigned `CreditCalculator` result panel into a clear itemized breakdown receipt with proportional credit bar, removing the `ceil(...)` math string
- [x] Security patch for Vercel deployment: upgraded `next` (`15.1.6` -> `15.1.12`), `react` (`19.0.0` -> `19.0.9`), and `react-dom` (`19.0.0` -> `19.0.9`) to resolve CVE-2025-66478 / CVE-2025-55182
- [x] Mobile layout overhaul from live Vercel screenshots:
  - Left-aligned mobile hero copy and tightened vertical spacing so the headline, CTA, and top of the iPhone sit cleanly in the initial mobile viewport
  - Reordered mobile hero stage so the iPhone appears first and the static email preview renders as a compact horizontal card tilted subtly across its bottom bezel edge
  - Fixed the tall empty gap inside mobile `How it works` by keeping Step 2 thumbnails in a 3-column horizontal strip, Step 4 as a compact horizontal row, and tightening key/value rows so all 4 steps share similar compact heights
- [x] Phase 1, Slice 2 (Convex setup, Google + email auth, duplicate-account prevention, legal pages):
  - Added `convex`, pinned `@convex-dev/auth` (`0.0.99`), and upgraded `next` (`15.5.31`) and `@auth/core` (`0.41.3`) in `web/package.json` to resolve security advisories
  - Added full MVP schema in `web/convex/schema.ts`, pricing/catalog helpers in `web/convex/config.ts`, Google + Password auth in `web/convex/auth.ts`, HTTP router in `web/convex/http.ts`, `users.ts` (`currentUser`, `saveProfile`), and admin-gated `catalog.ts`
  - Enforced duplicate-account prevention in `createOrUpdateUser`: normalized email check links verified Google OAuth onto an existing password account instead of duplicating, and blocks unverified password sign-ups when an account already exists
  - Enabled built-in failed sign-in rate limiting (`maxFailedAttempsPerHour: 10`), suspended-account checks in `beforeSessionCreation`, and free-trial ledger grant atomically on first signup
  - Wired `ConvexAuthNextjsServerProvider` (`storage="inMemory"`) + `middleware.ts` so sessions stay in HttpOnly cookies rather than `localStorage`
  - Rebuilt `/signup` and `/login` as a single zero-delay `AuthExperience` (`web/components/AuthCard.tsx`) with `history.replaceState` URL sync, calmly anchored split layout, slower smoothed horizontal sliding form track on desktop and mobile, preserved shared email input, and a pure CSS/SVG animated `AuthMotionStage` (`web/components/AuthMotionStage.tsx`) with a compact mobile header band (no static images)
  - Built `/privacy` and `/terms` legal pages with Google OAuth / YouTube disclosures, `/app` post-auth workspace stub, `error.tsx` boundary, and `loading.tsx` skeleton
  - Added `.env.example` and `web/.env.example` placeholders with zero secrets
- [x] Phase 1–2 bridge (deeper 6-step onboarding, real free browser voices, working Studio Workbench):
  - Extended `web/convex/schema.ts` and `web/convex/users.ts` (`subTopics`, `contentGoal`, `hookStyle`, `endingStyle`, `avoidTopics`, `inspirationNote`, `narrationPace`, `captionStyle`, `preferredDeviceVoice`) and added `web/convex/videos.ts` (`listMyVideos`, `createFreeDraft`, `approveDraft`)
  - Built `web/lib/voiceEngine.ts` (Web Speech API audible previews with pace/voice matching + Web Audio ambient bed synthesizer)
  - Built `web/lib/storyEngine.ts` (personalized topic ideas filtered by `avoidTopics` + timed multi-scene storyboards matching hook/tone/ending/style)
  - Built `web/lib/videoRenderer.ts` (in-browser 540×960 HTML5 Canvas + Ken Burns motion + styled captions + ambient audio + `MediaRecorder` export)
  - Upgraded `/onboarding` (`OnboardingFlow.tsx`) to 6 deep preference steps with real playable voice previews and optional device voice selector
  - Built `web/components/StudioWorkbench.tsx` and wired it into `/app` (`StudioHome.tsx`) with idea refresh, live 5-stage pipeline, rendered `<video>` + live narrated storyboard playback, inline editable scene scripts, Download, Approve, and saved draft history
  - Wired real audible Web Speech playback into landing-page `VoicesSection.tsx`

## Not tested

- Visual check in a real browser across 360, 390, 768, 1024 and 1440 widths (ask owner for screenshots).
- View Transitions circular dark/light reveal and image Ken Burns crossfade smoothness on real mobile devices.
- Feel-check of looping hero iPhone clock, email slide timing, and alternating dot-matrix texture density on Retina and standard displays.

## Known gaps

- Free test mode uses browser Web Speech voices and Canvas/MediaRecorder exports (spoken narration plays live alongside previews; server-side cloud voices, muxed MP4 narration, and payments plug in next).
- Pricing shows plan names only. Prices are announced at launch, after cost per video is measured in Phase 2.
- Live Convex sync for updated `profiles` fields and `videos.ts` requires running `cd web && npx convex dev` (or `npx convex deploy` for production).
- Draft `/privacy` and `/terms` copy needs legal review before the Phase 3 Google API compliance audit.

## Review notes (Claude, 21 Dec 2026)

- Gradients: owner approved keeping them. The hero glow is ember-tinted and low opacity, which matches the brand. The phone camera dot was a blue-grey gradient and is now neutral to stay on palette. Scrims over photos stay for text legibility.
- Images: all 10 JPGs recompressed from 7.8 MB to about 1 MB (landscape 1200px wide, portrait 640px wide). Images below the hero now load lazily. Hero images stay eager so the scene cycle does not flash.
- Middle dots in labels like "Pier Four · 01": owner said leave them.
- Still to check by eye: pace of the email card in the hero (owner found the Campusly one too fast), phone and desktop widths, dark mode.
- Bricolage Grotesque (400, 500) is bundled locally via `@fontsource/bricolage-grotesque`, so builds work without fetching from Google Fonts.
- FAQ "Who owns the finished videos?" is a legal promise. Confirm it before putting it in the terms page.

## What is left

### Phase 1: Foundation (in progress)
- [x] Slice 2: Convex setup, auth (email and Google), session cookies, login rate limiting
- [x] Slice 3: onboarding questionnaire (niche, audience, tone, length, frequency), style picker, voice picker with preview
- [x] Slice 4: admin shell (`/admin`, role plus `ADMIN_EMAILS` allow-list plus verified Google sign-in, server-side checks, dev tier switching, credit grants, catalog seeding, and provider mode status)
- [x] Pages: `/signup`, `/login`, `/privacy`, `/terms`
- [x] Error boundary and skeleton loaders

### Phase 2: Video engine
- [x] Provider adapters: script, voice, images, render, email, each with a free working mock (`web/lib/providers/*`)
- [x] Server pipeline route and job step logger (`POST /api/pipeline/run`, `GET /api/pipeline/status`, Convex `recordPipelineRun` / `getVideoJobs`)
- [x] Subtitle generator (`.srt` / `.vtt` downloads via `web/lib/subtitles.ts`) and browser Canvas/Web Audio draft render
- [x] Credit cost calculator and unit-economics breakdown shown inside Studio (`web/lib/providers/costModel.ts`)
- [ ] Connect live paid provider adapters and dedicated FFmpeg worker service for server-muxed MP4 narration
- [ ] Measure real live API cost per video and update `docs/REGISTER.md` (`R-003`)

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
- White default theme, one accent (ember #E8501F), Geist body + Bricolage Grotesque headings (400, 500)
- Primary buttons are ink-filled with an ember dot, because white on ember fails contrast at body size
- Smooth rounded corners everywhere across UI cards (no sharp right-angle brackets)
- Alternating clean and dot-matrix freckle section backgrounds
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
