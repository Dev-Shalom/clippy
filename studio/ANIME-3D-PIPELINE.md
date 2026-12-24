# Clipply Anime/3D Studio Pipeline — 20-repo capability matrix

Verified from GitHub repo metadata/README on 2026-12-24. Heavy GPU models were inspected, not blindly installed. “Use now” means feasible on Shalom's Mac/this VM with browser, Node, Python or ffmpeg. Model weights, dataset terms and commercial rights must be rechecked before paid/client use.

| Repo | Real capability | License* | Needs | Clipply classification / fit |
|---|---|---|---|---|
| heygen-com/hyperframes | HTML/GSAP/Puppeteer/ffmpeg video editor, HTML to MP4 | Apache-2.0 | Node/browser/ffmpeg | **Use now** — scene cutting, captions, overlays, agent-editable timelines |
| remotion-dev/remotion | Programmatic React video rendering | Custom Remotion license | Node/React, headless Chrome | **Use now, license-check** — deterministic scenes; company use may need paid license |
| processing/p5.js | Creative-coding canvas/WebGL effects | LGPL-2.1 | Browser | **Use now** — rain, petals, speed lines, shake, particles |
| opentoonz/opentoonz | Full 2D animation studio, xsheet, effects | BSD-style/custom notices | Desktop app | **Optional adapter** — hand-drawn cleanup, traditional cuts |
| JohnHeibel/ClaudeAnimationBase | p5.js/p5.brush acted-emotion cartoon starter | MIT | Browser/Node | **Use now as reference** — emotion poses, agent animation guide; replace character/assets |
| shitagaki-lab/see-through | Single anime image to layered decomposition | Apache-2.0 code | Python, model weights, likely GPU | **Future GPU/API** — split Shalom art into hair/face/clothes layers |
| lllyasviel/sd-forge-layerdiffuse | Transparent/layered diffusion in SD Forge | Apache-2.0 code | Stable Diffusion Forge + GPU + weights | **Future GPU** — transparent character/prop layers |
| Misakago/langcore-live2d-studio | WebGL2 Live2D-style animation + local face capture | AGPL-3.0 | Browser, camera/MediaPipe | **Optional adapter** — face-tracked acting; AGPL obligations if distributed |
| shinshin86/mesh-avatar-studio | One illustration to animated 2D mesh avatar/editor | MIT | Browser/coding agent | **Use now/adapter** — mesh warp for head, hair, hoodie, mouth |
| Inochi2D/inochi2d | Realtime 2D puppet SDK/rig format | BSD-2-Clause | Desktop/SDK integration | **Optional adapter** — reusable Shalom puppet rig |
| QwenAudio/CosyVoice | Multilingual TTS, voice cloning/inference/training | Apache-2.0 code | Python, weights, GPU recommended | **Future GPU/API** — expressive voice; only clone voices with consent |
| ACE-Music/ACE-Step-1.5 | Local music generation | MIT code | Python, weights, Mac/GPU/CPU varies | **Optional/future** — original town themes; check weight/output terms |
| Open-LLM-VTuber/Open-LLM-VTuber | Hands-free LLM + Live2D avatar, interruption | Check repo LICENSE | Python, LLM/TTS/ASR APIs or local models | **Optional adapter** — interactive Shalom avatar, not core renderer |
| yeemachine/kalidokit | Face/eye/pose/finger blendshape solving for MediaPipe | MIT | Browser, camera/MediaPipe | **Use now/adapter** — record Shalom acting, drive avatar mouth/brows/head |
| pixiv/three-vrm | VRM avatars in Three.js/WebGL | MIT | Browser, VRM model | **Use now if VRM exists** — true 3D browser Shalom, orbit/parallax |
| k4yt3x/video2x | ML upscale + frame interpolation (RealESRGAN/RIFE/Anime4K) | AGPL-3.0 | Vulkan/GPU, models | **Optional finishing** — upscale/interpolate; AGPL if distributing modified app |
| bloc97/Anime4K | Real-time anime upscale shaders/models | MIT | GPU/shader runtime | **Use now/adapter** — clean line-art upscale in player/render |
| Wan-Video/Wan2.2 | Open large video generation models | Apache-2.0 code | Large weights, serious GPU/VRAM | **Future GPU/API** — generated action clips, consistency still needs refs/control |
| lllyasviel/FramePack | Practical long video diffusion, lower-memory approach | Apache-2.0 code | GPU + weights | **Future GPU** — extend/generate shots on capable GPU |
| bilibili/Index-anisora | Anime video generation model | Apache-2.0 code | Large weights, GPU | **Future GPU/API** — anime shots; style/character control must be tested |

\*Code license is not automatically the same as model-weight, dataset, generated-output, trademark or character rights.

## Clipply workflow
1. **Story/cutting:** HyperFrames or Remotion timeline; one beat every 1–2 seconds; Shalom centre frame.
2. **Character layers:** See-through/LayerDiffuse when GPU available; otherwise hand-separated PNG/SVG layers.
3. **Rig/acting:** Mesh Avatar Studio + Inochi2D/Live2D-style mesh; Kalidokit/LangCore for optional face capture.
4. **3D option:** three-vrm when a Shalom VRM model exists; camera orbit, parallax, props in real depth.
5. **Effects:** p5.js rain/petals/speed lines/shake/flash; ClaudeAnimationBase emotion-pose reference.
6. **Voice/music:** current TTS now; CosyVoice and ACE-Step as adapters, never clone a voice without consent.
7. **Generated inserts:** Wan2.2/FramePack/AniSora only as optional GPU/API shots, directed by storyboard and reference locks.
8. **Finishing:** ffmpeg captions/mix; Anime4K/Video2X optional upscale/interpolation after checking artifacts.
9. **Traditional cleanup:** OpenToonz for hand-drawn smears, impact frames and cleanup.

## Safety rule
Do not install heavy models or run untrusted code just because a repo is popular. Inspect code, pin versions, check weights/licenses, run in a separate environment, and keep Shalom's assets/keys out of third-party tools unless he approves.
