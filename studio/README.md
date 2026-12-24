# clipply studio

Shalom's personal studio for "In this town" videos. It runs on your Mac only.
Nothing is uploaded anywhere.

## Open it

If your Terminal is in the `web` folder, run:

```bash
cd ../studio
python3 -m http.server 8766
```

Leave that Terminal window open. Then open this in your browser:

```text
http://localhost:8766
```

To stop it later, click the Terminal window and press Control + C.

## Make a video: five steps

The screen shows one step at a time. Use the numbered steps at the top, or
the Back and Next buttons at the bottom. Your work saves by itself on this Mac.

1. **Story.** Pick a feeling and a pace, then press **Make my story**.
   Clipply writes the town rule, the scenes and the twist. Edit the two
   lines under "Your story, in two lines" any time.
2. **Scenes and prompts.** Each scene is one clip. Change the line the voice
   says or what happens, then press **Copy all prompts**. In Google Vids,
   paste one prompt at a time, attach the same character reference picture
   to every clip, keep it portrait, and press Insert after each clip.
3. **Upload clips.** Download the finished video from Google Vids and drop
   it into the box on this step.
4. **Voice and captions.** Attach the voice files if you have them
   (`intro.mp3`, `scene-01.mp3`, `scene-02.mp3`, and so on), then press
   **Play preview** to check the captions on the phone.
5. **Export.** Press **Download project file**. You can also download the
   prompts, the captions, and the render plan with the posting caption.

## Make the final MP4

Put the downloaded project file, your video and the voice files in this
`studio` folder, then run:

```bash
python3 render.py --project project.json --video compiled.mp4 \
  --music ~/workspace/user/files/in_this_town__Instrumental.mp3 \
  --voice-dir ./voice --output final.mp4
```

This joins the video, voice, background sound and captions into one
1080 by 1920 MP4. Add `--dry-run` to see the exact command without
rendering. Missing voice files are skipped with a warning.

## Your saved format is built in

- Opening: "Wait... me? Again?" then a hard cut into the story
- Voice: young and casual, cartoonish, speed 112, pitch raised 18 percent.
  Whisper for secrets, shout for panic, soft for emotion.
- Background sound: `in_this_town__Instrumental.mp3`, tempo matched to
  the story pace. Fast story, fast sound.
- Captions: one word at a time, low on the screen, white with black
  outline, yellow key words, bigger italic yellow whisper.
- Same boy and girl in every clip, lively background people in every scene.

Full format: `PRODUCTION-FORMAT.md`. Reference form: `REFERENCE-FORM.md`.

## What Clipply does not do yet

- It does not generate the clips. That stays in Google Vids for now,
  because it is free and keeps the characters consistent.
- It does not make the voice. Attach voice files for now.
- It does not post. Export gives you the file and caption, you post it.

## Files

- `index.html`, `styles.css`, `app.js`: the studio. No installs needed.
- `render.py`: makes the final MP4 with FFmpeg.
- `sample-project.json`: small sample for testing `render.py --dry-run`.

The sample story loaded first is **Don't Turn Around**, six fast scenes.
Press **Start over with sample** at the top to bring it back.
