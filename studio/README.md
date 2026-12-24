# Clipply Studio — Shalom's personal "In this town" MVP

Local-only hybrid studio. No deploy, no accounts, no uploads, no spending.

## Run it

```bash
cd ~/workspace/clipply-studio
python3 -m http.server 8765
```

Then open <http://localhost:8765> in your browser.
(You can also just open `index.html` directly, but the local server is cleaner.)

## The hybrid workflow

1. **Idea engine** — generate a storyline from structured local templates
   (town rule, chase, twist, pace). Honest label: this is template
   combination, not an AI model. Edit everything after generating.
2. **Storyboard** — edit each scene's action, background characters,
   narration line and emotion (normal / whisper / shout / panic / soft /
   excited). Every scene auto-builds a Google Vids / Flow prompt with the
   continuity lock, storyline lock, pacing lock and audio/text lock.
   Copy buttons on every prompt.
3. **Generate clips manually** in Google Vids / Flow — attach the same
   character reference image every clip, Portrait 9:16, insert each clip,
   download the compiled video.
4. **Media** — drop the compiled video (or individual clips) into Clipply.
   Preview is local object URLs only; nothing leaves the machine.
   Attach voice segments (`intro.mp3`, `scene-01.mp3`, …) and optionally
   override the music.
5. **Caption preview** — phone preview plays the video (or a timing-only
   run) with your saved caption format: one word at a time, previous word
   leaves, lower position (x=540, y=1470 on 1080×1920), white/yellow
   keywords, pop animation, bigger italic yellow whisper words.
6. **Export** — project JSON, prompt pack TXT, captions ASS (exact saved
   style), and a render plan with posting caption.
7. **Render** — `render.py` assembles everything with FFmpeg:

```bash
cd ~/workspace/clipply-studio
python3 render.py --project dont-turn-around-project.json \
  --video compiled.mp4 \
  --music ~/workspace/user/files/in_this_town__Instrumental.mp3 \
  --voice-dir ./voice \
  --output dont-turn-around-final.mp4
```

Add `--dry-run` to see the exact FFmpeg command without rendering, or
`--clips clip1.mp4 clip2.mp4 ...` instead of `--video` to join individual
clips. `--pitch 1.18` applies the cartoonish +18% pitch to voice segments
if they were generated flat. Missing voice files are skipped with a
warning; music and captions still render.

## Saved format baked in

- Signature intro: "Wait... me? Again?" (record scratch, point at self,
  shocked face, hard cut into story)
- Voice 1 young & casual (`avocado_v2:ronan`), TTS speed 112, pitch +18%,
  delivery matched to each scene's emotion
- Background sound: `in_this_town__Instrumental.mp3`
  (`~/workspace/user/files/`), tempo matched to storyline pace;
  suspense = pull sound back before the reveal
- Captions: Noto Sans Black 104, white with thick black outline and soft
  shadow, yellow keywords, whisper italic 122 yellow, lower position,
  pop 68% → 114% in 85ms → 100% by 165ms
- Same boy/girl designs via fixed character reference; lively background
  characters in every scene

Source of truth: `~/workspace/borrow-mine-edit/series-production-format.md`.

## What is intentionally NOT automated yet

- **Video generation** — manual in Google Vids / Flow (free, best character
  consistency today). Adapter slot marked in the UI for a paid video API
  later; the software does not depend on one generator.
- **TTS voice generation** — attach segment files for now. Adapter slot
  marked; Clipply does not fake a voice.
- **Posting** — export gives you the MP4 + posting caption; you post it.
  Use the platform's licensed sound where possible to avoid claims.

## Files

- `index.html`, `styles.css`, `app.js` — the studio (no dependencies,
  project autosaves to browser localStorage)
- `render.py` — FFmpeg assembly (Python 3 standard library only)
- `sample-project.json` — minimal sample for testing `render.py --dry-run`;
  export the full project JSON from the UI for real renders

Sample project preloaded in the UI: **Don't Turn Around**, six fast
8-second scenes.
