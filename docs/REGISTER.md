# Register

Every loophole and improvement, with an ID, fix, priority and status.

| ID | Finding | Fix | Priority | Status |
|---|---|---|---|---|
| R-001 | YouTube uploads may be forced private until API audit passes | Submit audit in Phase 3 | High | Open |
| R-002 | Default YouTube upload quota is small and shared across users | Request quota extension after audit | High | Open |
| R-003 | Cost per video unknown | Measure in Phase 2, then set prices | High | Open |
| R-004 | Repetitive output can hurt channels under YouTube's rules | Variety rules in script prompts | Medium | Open |
| R-005 | Reference-by-link breaks YouTube terms and copyright | Post-MVP, upload or transcript only | High | Deferred |
| R-006 | Emil Kowalski and taste skill text | Added to skills/emil-kowalski/ and skills/taste/ | High | Done |
| R-007 | Next.js app lives in web/ without root package.json | Added root workspace package.json delegating scripts to clipply | Medium | Done |
| R-008 | Heading typeface changed from Geist to Bricolage Grotesque per Hero v2 owner request | Loaded via next/font/google (400, 500) in web/app/layout.tsx; Geist stays for body | Medium | Done |
| R-009 | Muted text contrast unmeasured in slice 1 | Tuned --muted to #59595e (light, 6.9:1) and #a1a1aa (dark, 7.6:1) | Medium | Done |
| R-010 | Style cards lack final raster reference images | Generated hero scene and 4 launch style reference images in web/public/images/ | Medium | Done |
| R-011 | /signup, /privacy and /terms links currently 404 | Built /signup, /login, /privacy, /terms, and /app stub in Phase 1 slice 2 | High | Done |
| R-012 | Voices preview section had silent animation-only playback | Wired real Web Speech API audio preview in `VoicesSection`, onboarding Step 6, and Studio Workbench; cloud voices remain queued for paid tier | Low | Done |
| R-013 | Hero v2 approval card overlapped device text and Post chip | Rebuilt as synchronized vertical phone + dedicated right lane with zero overlap | High | Done |
| R-014 | Hero scene switches popped abruptly via React key remount | Kept all scene layers mounted and switched via opacity/transform transitions | Medium | Done |
| R-015 | Hero timecode incremented indefinitely past clip duration | Capped elapsed counter at 00:28 and looped cleanly back to 00:00 | High | Done |
| R-016 | Sharp right-angle corner brackets clashed with rounded cards | Removed all .cp-corner elements and standardized smooth rounded radii sitewide | Medium | Done |
| R-017 | Hero phone showed wireframe placeholders and clickable preview card | Replaced with realistic iPhone hardware frame, real imagery, and non-interactive email card | High | Done |
| R-018 | Pipeline strip required manual Prev/Next text clicks without looping | Added auto-advance loop with pause-on-hover and circular chevron buttons | Medium | Done |
| R-019 | Sticky left-rail How it works felt dense and Approval had noisy buttons | Replaced with centered HowItWorksDeck and calm dual-pane ApprovalShowcase | Medium | Done |
| R-020 | Hero scenes reused style showcase photos and mismatched captions | Generated 3 cohesive Pier Four vertical scenes matched 1:1 to captions plus unique approval and deck art | Medium | Done |
| R-021 | Clean comic card showed white and black outer border margins | Applied bleed crop scale on comic artwork in StyleShowcase and HowItWorksDeck | Low | Done |
| R-022 | Credit calculator displayed developer `ceil(...)` math formula | Replaced with itemized credit breakdown receipt and proportional bar | Medium | Done |
| R-023 | Clicking clipply logo reloaded page and hero backdrop felt plain | Wired smooth scroll to `#top`, added subtle animated SVG frame backdrop and gentle chip drift | Low | Done |
| R-024 | Vercel blocked deploy on Next.js 15.1.6 (CVE-2025-66478 / CVE-2025-55182) | Upgraded `next` to `15.1.12` and `react`/`react-dom` to `19.0.9` in `web/package.json` | High | Done |
| R-025 | Mobile hero centered copy and stacked email card above the iPhone | Left-aligned mobile hero copy, tightened above-the-fold framing, put iPhone first with compact tilted approval card layered over lower bezel | High | Done |
| R-026 | Mobile How it works Step 1 showed huge blank space below rows | Kept Step 2 style strip in a 3-col horizontal grid and Step 4 as compact horizontal row so all 4 steps match heights cleanly | High | Done |
| R-027 | Duplicate accounts possible when mixing Google Sign-In and email/password | Added normalized email lookup in Convex `createOrUpdateUser` to link verified Google OAuth onto existing accounts and block duplicate password sign-ups | High | Done |
| R-028 | Live Convex deployment and Google OAuth credentials not yet connected | Owner added Convex env vars and Google OAuth credentials; awaiting live sign-in and onboarding save test | High | In progress |
| R-029 | Dependency audit flagged advisories in `next@15.1.6` / `15.1.12` and `@auth/core@0.41.1` | Upgraded `next` to `15.5.31` and `@auth/core` to `0.41.3` (within `@convex-dev/auth` peer range) | High | Done |
| R-030 | Auth tabs triggered slow Next.js route reloads between `/signup` and `/login`, and showcase used static photos | Replaced with unified zero-delay `AuthExperience` (calm anchored split stage + slower horizontal sliding form track + `history.replaceState`) and desktop-only animated CSS/SVG `AuthMotionStage` (hidden on mobile for a clean single-card flow) | High | Done |
| R-031 | `/onboarding` route missing and `profiles` lacked default style/voice fields | Added optional `defaultStyleSlug`/`defaultVoiceSlug` + `getMyProfile` in Convex, built 4-step `/onboarding` wizard with live credit receipt and timing-preview voices, and upgraded `/app` to `StudioHome` | High | Done |
| R-032 | Signup redirected via soft router push before HttpOnly cookie settled, and unsynced Convex `users:getMyProfile` crashed `/app` | Added auto sign-in fallback and full navigation straight to `/onboarding` after signup (returning users go to `/app`), auto-forwarded profile-less `/app` visitors to `/onboarding`, removed duplicate unconfigured notice, and wrapped live queries in `ConvexQueryBoundary` | High | Done |
| R-033 | Onboarding needed deeper preference capture and Studio needed real working free-tier audio + video features before paid APIs | Extended Convex `profiles` + added `videos.ts`, built `voiceEngine.ts` (Web Speech + Web Audio ambient bed), `storyEngine.ts` (personalized topic & storyboard generator), `videoRenderer.ts` (540×960 HTML5 Canvas + `MediaRecorder` export), upgraded `/onboarding` to 6 steps with real audible voice preview, built `StudioWorkbench` in `/app`, and wired `VoicesSection` playback | High | Done |
| R-034 | Phase 2 provider adapters, server pipeline route, SRT/VTT subtitles, and unit cost calibration needed before connecting paid APIs | Added modular `web/lib/providers/*` (`script`, `voice`, `images`, `render`, `email` with free mock adapters), `web/lib/subtitles.ts` (`.srt`/`.vtt`), `GET /api/pipeline/status`, authenticated `POST /api/pipeline/run`, Convex `recordPipelineRun`/`getVideoJobs`, and Studio UI panels for job logs, `.srt` download, unit economics, and email preview | High | Done |
| R-035 | Owner needed protected `/admin` shell to manage tiers, credits, catalog seeding, drafts, and pipeline modes | Built fail-closed `web/convex/admin.ts` (requires `ADMIN_EMAILS` match + verified identity), `web/components/AdminDashboard.tsx`, dynamic `/admin` route, clean access-denied boundary, and conditional `Admin` nav link | High | Done |
