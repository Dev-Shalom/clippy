<!-- Source: owner's Claude skill 'app-build-standards', copied verbatim. Follow it as written. -->
# APP BUILD STANDARDS (master rules, read first)

---
name: app-build-standards
description: Standing design, process and engineering rules for building any app, website or UI for this user (Shalom). Use whenever the user asks to plan, design, build, redesign or fix an app, site, landing page, dashboard or mobile screen, even if they do not mention these rules.
---

# App build standards

## Design (apply every time)
- Apply Emil Kowalski's design-engineering rules, Apple's motion and typography approach, and the taste skill. Read those skills before designing UI.
- Minimal. White default theme, dark/light toggle that reveals outward from the toggle (View Transitions) with a quick fade fallback. One accent colour. Hairline borders. No gradient blobs, glass panels, three-icon-card grids, emoji bullets, hype copy or invented stats.
- Type: Geist (self-hosted). Light weights only: 400 body, 450 headings, 500 labels. Never heavy bold.
- Motion: press feedback scale 0.97 in ~100ms, strong ease-out cubic-bezier(0.23,1,0.32,1), UI changes 150-300ms, big entrances 500-700ms, springs for things users can interrupt. Animate only transform and opacity. Respect prefers-reduced-motion. Pause or limit looping motion. Scroll-driven scenes follow the scroll and reverse.
- SVG decoration is welcome but sparse and thin (1 to 1.5px strokes), theme-aware, never crowding text. A subtle noise texture is fine.
- Immersive: wide layout (about 1240px), real product mockups, one idea per section.

## Responsive (every time)
- Mobile first. Check 360, 390, 768, 1024, 1440. No sideways scroll: use overflow-x: clip on the root, never overflow hidden on an ancestor of a sticky element.
- Scale mockups with transform, never squash them. No split screens on phones. 44px touch targets, safe-area insets, hover effects only under (hover: hover).

## Process
1. Rough idea: five-layer brief (identity, world, task, example, constraint), ask questions, get approval.
2. Write a plan with risks. Build in small slices.
3. Before every push: npm install, tsc --noEmit, production build.
4. Keep docs/REGISTER.md: every loophole and improvement with an ID, fix, priority and status. Add new findings as they appear.
5. Push to GitHub with the token the user pastes in chat, using a one-off auth header. Never store the token in files, git config or memory. Fetch and rebase before push. Remind the user to narrow or revoke the token.
6. After each slice say what changed, how to test it, and what is untested. Ask for screenshots.

## Engineering lessons already learned
- Money is integer kobo. The server computes every price and total. Verify webhook signatures, make handlers idempotent, keep a ledger.
- Convex: throw ConvexError for messages users should see. Commit regenerated api types. Pin @convex-dev/auth 0.0.99 with @auth/core 0.41.1. Do all permission checks on the server. Admin needs role, email allow-list and Google sign-in.
- CSS: never set position on a shared class like .wrap (it overrode sticky). Prefix and scope class names (a .foot clash broke buttons). If rules start fighting, rewrite the stylesheet instead of patching.
- React: re-renders reset className, so never put scroll-reveal classes on an element whose className changes with state.
- Never leave a blank screen on error: use an error boundary.

## Communication
Plain language. Be honest about what was not tested. Offer short decision lists. Say what comes next.
