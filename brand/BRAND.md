# Clipply brand: The Frame

## The idea
A viewfinder with one corner missing. Three bracket corners frame a scene, with two short vertical ticks inside like eyes, giving it a quiet personality without becoming a face. The fourth corner is replaced by an ember dot: the moment the video is posted. Frame plus dot says "scene made, then sent".

## Why it works
- Subject object: the camera frame and the post signal. No paperclip, no mascot, nothing that resembles another brand.
- One idea, three parts: frame, eyes, dot. The eyes are the only touch of personality. It survives at 16px.
- It becomes the app's visual system: every scene thumbnail, card and progress step uses the same corner brackets.

## Files
- clipply-mark.svg: mark on light backgrounds
- clipply-mark-dark.svg: mark on dark backgrounds
- clipply-app-icon.svg: white mark on ember, for app icon and social avatar
- clipply-lockup.svg: mark plus wordmark. The wordmark is live text set in Geist 450. Convert it to outlines before final export.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| ink | #111111 | #F5F5F5 | text, mark |
| paper | #FFFFFF | #0B0B0C | background |
| ember | #E8501F | #E8501F | the dot, primary action, focus ring. Only accent. |
| line | #E6E6E6 | #26262A | hairline borders |
| muted | #6B6B6B | #9A9AA0 | secondary text |

Check ember on white for small text contrast before using it for body copy. Use it for the dot, buttons with white text at 16px or larger, and focus rings.

## Type
- Geist, self-hosted. Weights 400 body, 450 headings and wordmark, 500 labels.
- Wordmark is lowercase: clipply.

## Mark rules
- Clear space: at least the width of the dot on every side.
- Minimum size: 16px for the mark, 80px wide for the lockup.
- The dot is always ember, except on the app icon where it is white.
- The eyes are always the same colour as the brackets. Do not add a mouth or any other facial feature.
- Do not: rotate, fill the brackets, add a fourth bracket, add gradients or glow, outline the dot, put the mark on busy images, stretch it.

## Using the frame in the product
- Scene thumbnails show the corner brackets in the corners at 1.5px, in muted colour. The active or finished scene turns the bracket ink and shows the ember dot.
- Generation progress is the storyboard strip. Each scene frame fills in when done. The ember dot sits on the frame currently rendering.
- Empty states show a single empty frame with the dot.
- Loading state: the dot pulses once every 1.2 seconds. Opacity and scale only. Stops under prefers-reduced-motion.

## Logo motion (landing hero and splash)
1. The three brackets fade in and scale from 0.96, staggered 60ms apart, 400ms each, ease-out cubic-bezier(0.23, 1, 0.32, 1).
2. The dot enters last with a spring, landing in the fourth corner.
3. The eyes blink once (scaleY to 0.1 and back, 150ms) after the dot lands, then the dot pulses once, then still.
Animate only transform and opacity. Play once, never loop.

## Voice
Plain, specific, sentence case. Says what happens: "Pick a style", "Approve and post". No hype, no exclamation marks, no em dashes.

Examples:
- Headline: "Your channel, posted for you."
- Button: "Make my first video"
- Email subject: "Your video is ready to approve"

## Tagline options (pick one)
- Your channel, posted for you.
- Pick a topic. We post the video.
- Videos that post themselves.
