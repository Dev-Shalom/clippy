# Clipply: MVP build spec

Replace Clipply everywhere once the name is chosen. This file is the source of truth. If anything here conflicts with a skill file, the skill file wins on design and security, this file wins on product behaviour.

## 1. Product in one paragraph

A subscription web app that turns a niche and a topic into a finished storytelling video and posts it to the user's YouTube channel after they approve it. The user never writes prompts. They pick a niche, a style, a voice and a topic. The app does the script, narration, images, slow zoom motion, subtitles, music and sound effects, shows the credit cost first, then sends an email preview with an Approve button. Approve posts the video.

## 2. Who uses it

- **Creator:** wants a steady channel without editing. Cares about speed, cost and not looking mass-produced.
- **Owner/admin:** the founder. Needs full control, analytics, support and unlimited testing credits.

## 3. Scope

**In (MVP)**
1. Landing page with how it works, styles, pricing, FAQ
2. Sign up, login, onboarding questionnaire
3. Style picker, 4 styles, each a card with a reference image behind the label
4. Voice picker with a play button that previews the voice
5. Topic suggestions from the user's niche
6. Length selector (15s, 30s, 60s, 2 min, 3 min) with the credit cost shown before confirming
7. Generation pipeline with live progress
8. Preview email with signed one-time Approve button
9. YouTube connect and auto-post with title, caption, tags
10. Credits, free trial, subscription plans, locked state when credits run out
11. Admin dashboard
12. Dev tier: unlimited credits, set by admin only

**Out until after launch**
- Pasting a link to clone another video (see section 12)
- More than 4 styles, multiple channels per user, mobile app

## 4. Look and feel

Follow skills/app-build-standards.md exactly. Product specifics on top of it:

- **Theme:** white default, dark toggle that reveals outward from the toggle button using View Transitions, fade fallback.
- **Accent:** one only. Default ember `#E8501F`. No second accent, no gradients.
- **Type:** Geist, self-hosted. Weights 400, 450, 500 only.
- **Borders and surfaces:** hairline borders, flat surfaces, subtle noise texture allowed.
- **Signature element:** the storyboard strip. Scenes are shown as a row of thin-line frames with timecodes (00:00, 00:07, 00:14). It appears in the landing hero, in the style cards and in the generation progress screen, where frames fill in as each scene finishes.
- **Character art:** if a character is used, it must be an original, refined, thin-line SVG illustration (1 to 1.5px strokes). Not blocky, not bouncing, not resembling any existing mascot or game character. When in doubt, use no character and let the storyboard strip carry the page.
- **Copy:** sentence case, plain and specific. No hype, no invented stats, no emoji. No em dashes anywhere, including generated captions and emails.
- **Layout:** wide (about 1240px), one idea per section, real product mockups scaled with transform. Mobile first, check 360, 390, 768, 1024, 1440.

### Landing page sections, in order
1. Hero: one headline, one sentence, one button, storyboard strip animating in
2. How it works: 4 steps shown as a scroll-driven scene that follows the scroll and reverses
3. Styles: the 4 style cards with real reference images
4. Voices: play buttons with short samples
5. Pricing: plans in a simple table, credits explained in one line
6. FAQ: YouTube permission, who owns the videos, what happens when credits run out
7. Footer with privacy policy and terms links (required for Google review)

## 5. The 4 launch styles

Each style is data, not code: `id`, `name`, `previewImage`, `imagePromptTemplate`, `palette`, `subtitleStyle`, `creditMultiplier`.

1. **2D cartoon:** flat colour, bold outlines, friendly shapes
2. **Roblox-style story:** blocky 3D-toy look, simple environments
3. **Dark illustrated:** moody ink and shadow, for scary and mystery stories
4. **Clean comic:** panel-like frames, halftone texture

Styles are the only thing that changes between video types. Adding a style later means adding one record.

## 6. User flows

### Onboarding
1. Create account (email and Google)
2. Questions: niche, audience, tone, preferred length, posting frequency
3. Connect YouTube (can skip, required before posting)
4. Pick a style
5. Pick a voice, press play to hear it
6. See 10 topic ideas, choose one
7. See credit cost, confirm, generate

### Generation
`queued -> scripting -> voicing -> imaging -> assembling -> rendering -> ready -> approved -> posting -> posted`
Failed steps move to `failed` with a plain-language reason and a Retry button that resumes from the failed step.

### Approval and posting
1. Video ready. If the user is in the app, show the preview and an Approve button.
2. If not, send an email with thumbnail, title, caption, preview link and an Approve button.
3. Approve link carries a signed token, single use, expires in 7 days.
4. Approval creates a post job. On success store the YouTube video ID and show a link.

## 7. Credits

- Cost = `ceil(lengthSeconds / 10) * style.creditMultiplier`, plus `voiceSurcharge` for premium voices.
- All constants live in one config file so pricing can change without touching logic.
- The server computes every cost. The client only displays it.
- Money is stored as integer kobo. Keep a credit ledger table: every grant and spend is a row.
- Free trial: small credit grant, short videos only.
- When credits reach zero, generation is locked until renewal or top-up.
- Dev tier skips the credit check. Only admins can set it.

## 8. Data model

- `users`: id, email, role (user, admin), tier (free, paid, dev), createdAt, suspended
- `profiles`: userId, niche, audience, tone, defaultLength, frequency
- `youtubeConnections`: userId, channelId, encryptedRefreshToken, connectedAt
- `styles`: see section 5
- `voices`: id, name, provider, providerVoiceId, previewUrl, premium
- `videos`: id, userId, topic, styleId, voiceId, lengthSeconds, status, creditCost, assetUrls, youtubeVideoId, errorReason
- `jobs`: id, videoId, step, attempts, log, startedAt, finishedAt
- `creditLedger`: id, userId, delta, reason, videoId, createdAt
- `subscriptions`: userId, plan, status, renewsAt, providerRef
- `approvalTokens`: id, videoId, hash, expiresAt, usedAt
- `supportMessages`: id, userId, body, status

## 9. Backend and worker split

- **App backend:** Convex (the owner's standard) for data, auth, permissions and ledger. Throw ConvexError for user-visible messages. Follow the version pins in skills/app-build-standards.md.
- **Worker:** a separate Node or Python service that pulls jobs, runs the pipeline and uploads assets. Video rendering does not run inside the app backend.
- **Provider adapters:** every outside service sits behind an interface so it can be swapped.

| Step | Interface | Testing (free) | Production |
|---|---|---|---|
| Script | `generateScript(topic, style, length)` | Ollama or Gemini free tier | cheap API model |
| Voice | `synthesize(text, voice)` | open-source TTS | ElevenLabs or cheaper natural voice |
| Images | `generateImage(prompt, style)` | free tier or local model | cheap image API |
| Motion and render | `render(scenes, audio, subtitles)` | FFmpeg | FFmpeg or Remotion |
| Email | `sendEmail(to, template)` | log to console | Resend |

- **Mock mode:** an env flag makes every adapter return placeholder assets instantly so the whole UI can be built and tested without paying anyone.
- One image per 6 to 8 seconds of video. Motion is a slow zoom or pan done in code.

## 10. Admin dashboard

- Overview: signups, active users, videos made, credits used, average cost per video
- Users: search, view, suspend, delete, grant credits, set dev tier
- Jobs: status, error log, retry
- Support: inbox
- Admin needs role plus email allow-list plus Google sign-in. Every admin action is checked on the server.

## 11. Security rules

From skills/fullstack-design-audit.md, all mandatory:
- No session tokens in localStorage or sessionStorage. httpOnly, Secure, SameSite cookies.
- Server-side authorisation on every admin and user action. Hidden buttons are not security.
- Rate limit login per IP and per account.
- Verify payment webhook signatures. Handlers are idempotent.
- Encrypt YouTube refresh tokens at rest.
- Skeleton loaders for every async component. Error boundary so there is never a blank screen.
- Semantic colour tokens in one central file.
- WCAG 2.1 AA: contrast, keyboard use, focus states, labels.

## 12. YouTube and reference-link handling

- Google OAuth with the upload scope. Upload via the YouTube Data API.
- Uploads from unverified API projects may be forced private until Google's compliance audit passes, and default upload quota is small and shared. Submit the audit during Phase 3. Needs a live privacy policy and terms page.
- **Reference by link is post-MVP.** Do not download videos from links. Safe version later: user uploads their own images or clips, or a link is used only for its public transcript and title, then the app extracts pacing and style and writes an original video.

## 13. Phases and acceptance

**Phase 1: Foundation**
Done when: landing page live, signup and login work, onboarding saves answers, admin can log in and see a user list, dev tier works, mock mode on.

**Phase 2: Video engine**
Done when: choosing a style, voice and topic produces a real MP4 with narration, images, zoom, subtitles and music, cost per video is measured and written in docs/REGISTER.md.

**Phase 3: The loop**
Done when: email preview arrives, Approve posts to a connected test channel, Google audit submitted.

**Phase 4: Launch**
Done when: credits, plans, payments, free trial and locked state work, 10 beta users complete a video.

**Phase 5: Growth**
Reference feature, more styles, more voices, analytics.

## 14. Working rules for the builder

1. Read every file in skills/ before writing any UI.
2. Build in small slices. Before every push: `npm install`, `tsc --noEmit`, production build.
3. Keep docs/REGISTER.md. Every loophole or improvement gets an ID, fix, priority and status.
4. After each slice, say what changed, how to test it and what is untested.
5. Never store tokens or secrets in files or config. Use environment variables.

## 15. Decisions still open

- Product name
- Final accent colour (default ember `#E8501F`)
- Payment provider (Paystack or Stripe) before Phase 4
- Real credit prices after Phase 2 cost measurement

## 16. Brand

Brand direction is The Frame. Read brand/BRAND.md before designing any UI. Use the logo files in brand/. The corner-bracket frame and ember dot are the visual system for thumbnails, progress states, empty states and loading.
