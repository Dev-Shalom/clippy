#!/usr/bin/env python3
"""Clipply Studio local render.

Assembles a compiled video (from Google Vids / Flow) or individual clips with
timed voice segments, ducked background music and word-by-word ASS captions
in Shalom's saved format, using FFmpeg. No network, no fake TTS/video gen.

Examples:
  python3 render.py --help
  python3 render.py --project dont-turn-around-project.json --video compiled.mp4 \
      --music ~/workspace/user/files/in_this_town__Instrumental.mp3 \
      --voice-dir ./voice --output final.mp4
  python3 render.py --project project.json --clips clip1.mp4 clip2.mp4 ... --dry-run

Voice files expected in --voice-dir: intro.mp3, scene-01.mp3, scene-02.mp3, ...
Missing voice files are skipped with a warning (music + captions still render).
"""
import argparse
import json
import shlex
import subprocess
import sys
from pathlib import Path

KEYWORDS = {"never", "nobody", "don't", "dont", "stop", "wait", "gone", "smile",
            "face", "hoodie", "echo", "move", "again", "town", "sunset", "shadow",
            "name", "secret", "whispered", "laughed", "borrow", "mine", "yours",
            "away", "everybody", "quiet", "behind"}
INTRO_SECONDS = 1.2


def segments(project):
    intro = project.get("intro", {})
    segs = [{"label": "Intro", "text": intro.get("text", "Wait... me? Again?"),
             "emotion": intro.get("emotion", "excited"), "start": 0.0,
             "duration": float(intro.get("seconds", INTRO_SECONDS)),
             "voice": "intro.mp3"}]
    t = segs[0]["duration"]
    for i, scene in enumerate(project.get("scenes", []), 1):
        dur = float(scene.get("duration", 8))
        segs.append({"label": f"Scene {i}", "text": scene.get("narration", ""),
                     "emotion": scene.get("emotion", "normal"), "start": t,
                     "duration": dur,
                     "voice": scene.get("voiceFile", f"scene-{i:02d}.mp3")})
        t += dur
    return segs


def word_events(segs):
    events = []
    for seg in segs:
        words = seg["text"].split()
        if not words:
            continue
        weights = []
        for w in words:
            base = max(2, len("".join(c for c in w if c.isalnum())))
            if w.endswith("..."):
                base += 6
            elif w.endswith((".", "!", "?")):
                base += 5
            elif w.endswith((",", ";", ":")):
                base += 3
            weights.append(base)
        total = sum(weights)
        usable = max(0.6, seg["duration"] - 0.25)
        t = seg["start"] + 0.08
        for w, weight in zip(words, weights):
            d = usable * weight / total
            clean = "".join(c for c in w.lower() if c.isalpha() or c == "'")
            events.append({"word": w, "start": t, "end": t + d,
                           "emotion": seg["emotion"],
                           "keyword": clean in KEYWORDS or seg["emotion"] == "whisper"})
            t += d
    return events


def ass_time(t):
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def build_ass(project, segs):
    head = f"""[Script Info]
Title: {project.get('title', 'Clipply episode')} — Clipply captions
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Noto Sans Black,104,&H00FFFFFF,&H0000D6FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,7,3,5,40,40,40,1
Style: Keyword,Noto Sans Black,104,&H0000D6FF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,7,3,5,40,40,40,1
Style: Whisper,Noto Sans Black,122,&H0000D6FF,&H00FFFFFF,&H00000000,&H80000000,-1,-1,0,0,100,100,0,0,1,7,3,5,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"""
    pop = (r"{\an5\pos(540,1470)\fad(25,25)\fscx68\fscy68"
           r"\t(0,85,\fscx114\fscy114)\t(85,165,\fscx100\fscy100)}")
    lines = []
    for ev in word_events(segs):
        style = "Whisper" if ev["emotion"] == "whisper" else "Keyword" if ev["keyword"] else "Main"
        word = ev["word"].replace("{", "").replace("}", "")
        lines.append(f"Dialogue: 0,{ass_time(ev['start'])},{ass_time(ev['end'])},"
                     f"{style},,0,0,0,,{pop}{word}")
    return head + "\n" + "\n".join(lines) + "\n"


def main(argv=None):
    p = argparse.ArgumentParser(description="Clipply Studio local FFmpeg render (hybrid route).")
    p.add_argument("--project", required=True, help="Project JSON exported from Clipply Studio")
    p.add_argument("--video", help="Compiled video downloaded from Google Vids / Flow")
    p.add_argument("--clips", nargs="+", help="Individual clip files, in scene order (alternative to --video)")
    p.add_argument("--music", help="Background music file (saved format: in_this_town__Instrumental.mp3)")
    p.add_argument("--voice-dir", help="Folder with intro.mp3, scene-01.mp3, ... voice segments")
    p.add_argument("--output", default="clipply-final.mp4", help="Output MP4 path")
    p.add_argument("--captions-out", help="Also write the generated ASS captions to this path")
    p.add_argument("--music-volume", type=float, default=0.32, help="Music level under voice (default 0.32)")
    p.add_argument("--pitch", type=float, default=1.0,
                   help="Optional voice pitch multiplier, e.g. 1.18 for the cartoonish +18%% (default 1.0 = leave voice as-is)")
    p.add_argument("--dry-run", action="store_true", help="Print the FFmpeg command and caption count without rendering")
    args = p.parse_args(argv)

    project_path = Path(args.project).expanduser()
    if not project_path.exists():
        p.error(f"project file not found: {project_path}")
    project = json.loads(project_path.read_text(encoding="utf-8"))
    segs = segments(project)
    total = sum(s["duration"] for s in segs)

    if not args.video and not args.clips:
        p.error("give --video (compiled) or --clips (individual scene clips)")

    ass_text = build_ass(project, segs)
    ass_path = Path(args.captions_out).expanduser() if args.captions_out else Path(args.output).with_suffix(".ass")
    ass_path.write_text(ass_text, encoding="utf-8")
    n_words = ass_text.count("Dialogue:")

    inputs, filters = [], []
    # Video inputs
    if args.video:
        inputs += ["-i", str(Path(args.video).expanduser())]
        video_src = "[0:v]"
        next_idx = 1
    else:
        for clip in args.clips:
            inputs += ["-i", str(Path(clip).expanduser())]
        n = len(args.clips)
        parts = "".join(f"[{i}:v]scale=1080:1920:force_original_aspect_ratio=increase,"
                        f"crop=1080:1920,setsar=1,fps=30[v{i}];" for i in range(n))
        filters.append(parts + "".join(f"[v{i}]" for i in range(n)) +
                       f"concat=n={n}:v=1:a=0[vcat]")
        video_src = "[vcat]"
        next_idx = n
    if args.video:
        filters.append(f"{video_src}scale=1080:1920:force_original_aspect_ratio=increase,"
                       f"crop=1080:1920,setsar=1,fps=30[vbase]")
    else:
        filters.append(f"{video_src}null[vbase]")
    ass_escaped = str(ass_path.resolve()).replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")
    filters.append(f"[vbase]subtitles='{ass_escaped}'[vout]")

    # Audio: music + timed voice segments
    audio_labels = []
    if args.music:
        inputs += ["-stream_loop", "-1", "-i", str(Path(args.music).expanduser())]
        filters.append(f"[{next_idx}:a]atrim=0:{total:.2f},volume={args.music_volume},"
                       f"afade=t=out:st={max(0, total - 1.2):.2f}:d=1.2[music]")
        audio_labels.append("[music]")
        next_idx += 1
    voice_dir = Path(args.voice_dir).expanduser() if args.voice_dir else None
    missing = []
    for seg in segs:
        if not voice_dir:
            break
        vf = voice_dir / seg["voice"]
        if not vf.exists():
            missing.append(seg["voice"])
            continue
        inputs += ["-i", str(vf)]
        delay_ms = int(seg["start"] * 1000)
        pitch = ""
        if args.pitch and abs(args.pitch - 1.0) > 0.001:
            pitch = f"asetrate=48000*{args.pitch},aresample=48000,atempo={1/args.pitch:.4f},"
        label = f"[voice{next_idx}]"
        filters.append(f"[{next_idx}:a]aresample=48000,{pitch}adelay={delay_ms}|{delay_ms},"
                       f"volume=1.15{label}")
        audio_labels.append(label)
        next_idx += 1
    if missing:
        print(f"warning: missing voice files skipped: {', '.join(missing)}", file=sys.stderr)
    if audio_labels:
        filters.append("".join(audio_labels) +
                       f"amix=inputs={len(audio_labels)}:duration=first:normalize=0,"
                       f"loudnorm=I=-14:TP=-1.5[aout]")
    else:
        filters.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{total:.2f}[aout]")

    cmd = ["ffmpeg", "-y", *inputs,
           "-filter_complex", ";".join(filters),
           "-map", "[vout]", "-map", "[aout]",
           "-t", f"{total:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
           "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
           "-movflags", "+faststart", str(Path(args.output).expanduser())]

    print(f"Project: {project.get('title')} · {len(segs)-1} scenes · {total:.1f}s · {n_words} caption words")
    print(f"Captions written: {ass_path}")
    print("FFmpeg command:\n  " + " ".join(shlex.quote(c) for c in cmd))
    if args.dry_run:
        print("\nDry run only — nothing rendered.")
        return 0
    result = subprocess.run(cmd)
    if result.returncode == 0:
        print(f"\nDone: {args.output}")
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
