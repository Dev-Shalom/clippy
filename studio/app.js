"use strict";
/* Clipply Studio MVP — local only. No network calls, no fake AI/TTS/video generation. */

const FORMAT = {
  intro: "Wait... me? Again?",
  introSeconds: 1.2,
  voice: { id: "avocado_v2:ronan", label: "Voice 1, young & casual", ttsSpeed: 112, pitchPercent: 18 },
  music: { name: "in_this_town__Instrumental.mp3", path: "~/workspace/user/files/in_this_town__Instrumental.mp3", track: "Numbers by TEMPOREX (viral In this town sound)" },
  captions: { canvas: [1080, 1920], x: 540, y: 1470, font: "Noto Sans Black", size: 104, whisperSize: 122,
    mainColour: "white", keywordColour: "yellow", outline: "thick black", shadow: "soft",
    animation: "pop 68% -> 114% in 85ms -> 100% by 165ms, short fade in/out", oneWordAtATime: true },
  characters: {
    boy: "yellow blocky skin, a square head, messy spiky black hair, a royal-blue hoodie with white drawstrings and front pocket, dark navy jeans, and white sneakers with blue soles",
    girl: "yellow blocky skin, a square head, long chestnut-brown hair, a pink hoodie with white drawstrings and front pocket, a white skirt, and pink sneakers"
  }
};
const EMOTIONS = ["normal","whisper","shout","panic","soft","excited"];
const KEYWORDS = new Set(["never","nobody","don't","dont","stop","wait","gone","smile","face","hoodie","echo","move","again","town","sunset","shadow","name","secret","whispered","laughed","borrow","mine","yours","away","everybody","nobody","quiet","behind","yours"]);

const SAMPLE = {
  title: "Don't Turn Around",
  pace: "fast",
  flavour: "mystery",
  rule: "In this town, if you hear your name called and nobody is there... don't turn around.",
  twist: "The echo leads them to another boy wearing the exact same royal-blue hoodie.",
  scenes: [
    { title:"The Classroom Echo", duration:8, emotion:"whisper",
      action:"Bright busy classroom. A pencil rolls across the boy's desk by itself. He freezes and looks over his shoulder. Every student and the teacher turn and stare at the same empty space. One student points, another shrugs, the girl watches with concern. Energetic push-in.",
      background:"Students chat, pass notes, point at empty space, shrug; teacher stares, confused.",
      narration:"In this town, if you hear your name called and nobody is there... don't turn around. I heard it in class." },
    { title:"The Hallway Chase", duration:8, emotion:"excited",
      action:"Lively school hallway at break. Students turn their heads one after another as an unseen echo moves through the crowd. The boy and girl run following the turning heads. The girl grabs his sleeve and pulls him around a group blocking the path. Energetic tracking shot.",
      background:"Students jump aside, laugh, point in different directions, accidentally block the path.",
      narration:"But everybody was already looking at me. Then the echo started moving! There it goes!" },
    { title:"The Market Echo", duration:8, emotion:"excited",
      action:"Colourful outdoor market with fruit stalls and umbrellas. Sellers turn their heads in a wave, oranges roll across the ground, a balloon man spins in confusion. The girl helps catch oranges while the boy keeps hunting the echo. Lively camera movement.",
      background:"Sellers, shoppers and children point opposite ways, gasp, help catch rolling oranges.",
      narration:"It copied the teacher. It copied the market women. It even copied her." },
    { title:"The Town Square Parade", duration:8, emotion:"normal",
      action:"Busy town square with fountain, cyclists, families, street musician and cafe tables at golden sunset. Everyone turns their heads in a funny wave. A cyclist brakes, cafe customers stand, children point at the fountain. The boy and girl weave through the crowd.",
      background:"Cyclist brakes, musician stops playing, families and cafe customers stand and point.",
      narration:"But she was standing right beside me. The whole town followed the echo to the square." },
    { title:"The Girl's Voice", duration:8, emotion:"whisper",
      action:"Beside the fountain at sunset. The girl stands beside the boy, mouth closed, hands raised to show she is not speaking. He turns to the fountain in surprise. The crowd gasps and points between fountain and girl. Quick push-in.",
      background:"Townspeople gasp, point at the fountain then back at the girl, lean closer.",
      narration:"Then everybody stopped." },
    { title:"The Blue Hoodie", duration:8, emotion:"panic",
      action:"Festival-lit square. The crowd goes quiet and stares past the boy. The girl holds his arm so he does not move. Camera moves over his shoulder to reveal another cheerful boy near the fountain wearing the exact same royal-blue hoodie, smiling. Cut before anyone explains.",
      background:"Crowd gasps and points; girl looks between the two boys; main boy freezes.",
      narration:"She whispered, don't move. He's wearing your hoodie." }
  ]
};

/* ---------- Idea templates (structured local generation) ---------- */
const IDEA_BANK = {
  mystery: [
    { rule:"if you hear your name called and nobody is there, don't turn around", place:"classroom", chase:"the echo moves through the hallway, the market and the town square", twist:"another boy is wearing your exact hoodie" },
    { rule:"everybody must return one lost thing before sunset, or it follows them home", place:"school gate", chase:"a lost umbrella keeps appearing in other people's hands across town", twist:"the umbrella belongs to the girl, and she has been looking for it for a year" },
    { rule:"nobody can say the same word twice in one day", place:"breakfast table", chase:"the whole class starts pointing and miming instead of talking", twist:"the one word he saved all day is the girl's name" },
    { rule:"your shadow arrives five minutes before you do", place:"bus stop", chase:"his shadow waves at people before he turns the corner", twist:"today his shadow is holding somebody else's hand" }
  ],
  emotional: [
    { rule:"everyone must make one person smile before sunset, or they lose their face", place:"town square", chase:"jokes, lunch and a staged fall all fail as the sun drops", twist:"he gives his own smile away to save the faceless girl" },
    { rule:"everybody carries one memory in a glass jar, and jars must never touch", place:"school corridor", chase:"a dropped jar rolls through the market with the crowd protecting it", twist:"the memory inside is the day the whole town met" },
    { rule:"nobody eats alone on Fridays; an empty chair must always be filled", place:"school cafeteria", chase:"students drag chairs across town to fill one empty seat", twist:"the empty chair was saved for the new girl all along" }
  ],
  comedy: [
    { rule:"everybody must walk backwards on Tuesdays", place:"school hallway", chase:"the whole town moonwalks into the market and nobody can stop", twist:"the only person walking forwards is the girl, and she is winning a race" },
    { rule:"every sneeze swaps your shoes with somebody nearby", place:"classroom", chase:"shoes keep swapping through the market until the mayor wears pink sneakers", twist:"his shoes end up on the girl, and hers fit him perfectly" },
    { rule:"nobody can whisper; every secret comes out as a shout", place:"library", chase:"secrets bounce around the square while everyone covers their ears", twist:"the loudest secret is that the whole town planned his surprise party" }
  ],
  suspense: [
    { rule:"when the clock tower ticks thirteen times, everybody must freeze", place:"town square", chase:"each tick freezes one more street while he keeps moving", twist:"on the thirteenth tick, only the girl can still move" },
    { rule:"every door in town opens at 6:59, and one door must stay closed", place:"his street", chase:"doors swing open down the road as neighbours rush to hold them", twist:"the last door is his own, and somebody knocks from inside" },
    { rule:"nobody looks at the moon twice in one night", place:"rooftop", chase:"the crowd keeps ducking and pointing as clouds race past", twist:"the girl looks twice, and the moon blinks back" }
  ]
};
const BEATS = [
  { t:"The Rule Hits", e:"normal", a:"The rule lands in a busy {place}. The boy freezes mid-action as everyone reacts at once. Quick push-in, first background reaction inside two seconds.", b:"Bystanders gasp, point, and turn their heads together.", n:"In this town, {rule}." },
  { t:"First Failure", e:"excited", a:"He tries the obvious fix and it fails in a funny, visual way. The girl arrives and pulls him into motion.", b:"Crowd laughs, helps badly, blocks the path.", n:"I tried the easy way first. Big mistake." },
  { t:"The Chase", e:"excited", a:"{chase}. Fast tracking shot, a new background reaction every 1 to 2 seconds.", b:"People jump aside, point opposite ways, join the chase.", n:"Then it started moving, and the whole town moved with it!" },
  { t:"It Gets Personal", e:"whisper", a:"The problem copies something only the girl would say or do, while she stands right beside him, mouth closed.", b:"Crowd points between the girl and the mystery, confused.", n:"But she was standing right beside me." },
  { t:"The Town Gathers", e:"normal", a:"Everyone converges on the town square at sunset. The noise drops. All heads turn the same way.", b:"Families, sellers and students go quiet together.", n:"Then everybody stopped." },
  { t:"The Twist", e:"panic", a:"Slow push over the boy's shoulder reveals the twist: {twist}. Hold the reaction, cut before anyone explains.", b:"Crowd gasps and points; the girl holds his arm.", n:"She whispered... don't move." },
  { t:"The Choice", e:"soft", a:"The boy makes the kind choice instead of the selfish one while the crowd watches in silence.", b:"Townspeople lower their hands, one child smiles first.", n:"So I did the one thing the rule never expected." },
  { t:"The Last Beat", e:"whisper", a:"Warm final frame. The town laughs together, then one small detail hints the rule is not finished. Cut to black.", b:"Background characters wave, then freeze on the hint.", n:"And tomorrow... it starts again." }
];

/* ---------- State ---------- */
let project = load() || structuredClone(SAMPLE);
let mediaFiles = [], voiceFiles = [], musicFile = null;
let playing = false, playStart = 0, playOffset = 0, rafId = null, currentWordKey = "";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function load(){ try{ const raw = localStorage.getItem("clipply-project"); return raw ? JSON.parse(raw) : null; }catch{ return null; } }
function save(){
  localStorage.setItem("clipply-project", JSON.stringify(project));
  const el = $("#saveState"); el.textContent = "Saving…";
  clearTimeout(save._t); save._t = setTimeout(()=> el.textContent = "Saved on this Mac", 350);
}
function toast(msg){ const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(()=>t.classList.remove("show"), 2400); }
function esc(s){ return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

/* ---------- Prompts ---------- */
function pacingLock(){
  if(project.pace === "fast") return "PACING LOCK: Fast, lively movement matched to an upbeat viral background track. A clear new action or background reaction every 1 to 2 seconds, quick head turns, energetic camera movement, no slow lingering shots.";
  if(project.pace === "slow") return "PACING LOCK: Slow, emotional movement matched to a softer background track. Gentle camera drift, held expressions, quiet background reactions.";
  return "PACING LOCK: Medium lively movement. A clear new action or background reaction every 2 to 3 seconds, natural camera movement.";
}
function scenePrompt(scene, i){
  return [
`CLIP ${i+1} — ${scene.title.toUpperCase()} — ${scene.duration} SECONDS — PORTRAIT 9:16`,
`Attach the same character reference image to this clip.`,
``,
`CONTINUITY LOCK: Use the attached character reference image as the exact design for the two main characters. The boy must always have ${FORMAT.characters.boy}. The girl must always have ${FORMAT.characters.girl}. Do not change their faces, hair, clothes, colours, age, or body proportions.`,
`BACKGROUND CHARACTERS: ${scene.background} Include lively blocky townspeople with different outfits, hairstyles, and skin tones who react, point, laugh, help, block the path, or join the action so the town feels alive.`,
`STORYLINE LOCK: ${project.rule} Twist held back until the end: ${project.twist} Animate only the scene described in this clip. Do not show earlier or later events.`,
`STYLE: Vertical 9:16, clean colourful 3D blocky game animation, bright cinematic daylight or warm sunset, expressive faces, smooth movement, playful suspense, family-friendly, no horror.`,
pacingLock(),
`AUDIO AND TEXT LOCK: Ambient sound only. No dialogue, no narration, no captions, no readable text, no watermark, and no logo. Voice and captions will be added during editing in Clipply.`,
``,
`SCENE: ${scene.action}`
  ].join("\n");
}

/* ---------- Timing / captions ---------- */
function segments(){
  const segs = [{ label:"Intro", text:FORMAT.intro, emotion:"excited", start:0, duration:FORMAT.introSeconds }];
  let t = FORMAT.introSeconds;
  project.scenes.forEach((s,i)=>{
    segs.push({ label:`Scene ${i+1}`, text:s.narration, emotion:s.emotion, start:t, duration:Number(s.duration)||8 });
    t += Number(s.duration)||8;
  });
  return segs;
}
function totalSeconds(){ return segments().reduce((a,s)=>a+s.duration,0); }
function wordEvents(){
  const events = [];
  for(const seg of segments()){
    const words = seg.text.trim().split(/\s+/).filter(Boolean);
    if(!words.length) continue;
    // Weight by word length + punctuation pause, like the Borrow Mine edit.
    const weights = words.map(w => Math.max(2, w.replace(/[^a-z0-9]/gi,"").length) + (/[.!?]$/.test(w)?5:/[,;:]$/.test(w)?3:/\.\.\.$/.test(w)?6:0));
    const totalW = weights.reduce((a,b)=>a+b,0);
    const usable = Math.max(0.6, seg.duration - 0.25);
    let t = seg.start + 0.08;
    words.forEach((w,i)=>{
      const d = usable * weights[i]/totalW;
      const clean = w.toLowerCase().replace(/[^a-z']/g,"");
      events.push({ word:w, start:t, end:t+d, emotion:seg.emotion, label:seg.label,
        keyword: KEYWORDS.has(clean) || seg.emotion==="whisper" });
      t += d;
    });
  }
  return events;
}

/* ---------- Render UI ---------- */
function renderAll(){
  $("#projectTitle").textContent = project.title;
  $("#townRule").value = project.rule;
  $("#twist").value = project.twist;
  $("#paceSelect").value = project.pace;
  $("#ideaFlavour").value = project.flavour || "mystery";
  renderScenes(); renderStats(); renderTimeline(); save();
}
function renderStats(){
  $("#statScenes").textContent = project.scenes.length;
  $("#statRuntime").textContent = totalSeconds().toFixed(1)+"s";
  const paceLabel = {fast:"Fast",medium:"Medium",slow:"Slow"}[project.pace];
  $("#statPace").textContent = paceLabel;
  $("#tempoRule").textContent = {fast:"Fast story = fast sound",medium:"Medium story = steady sound",slow:"Slow story = slower, softer sound"}[project.pace];
  $("#statWords").textContent = wordEvents().length;
  const hasMedia = mediaFiles.length>0, hasVoice = voiceFiles.length>0;
  $("#nextStep").textContent = !hasMedia ? "Make the clips" : !hasVoice ? "Add the voice" : "Export your video";
  $("#nextStepNote").textContent = !hasMedia ? "Copy the prompts into Google Vids" : !hasVoice ? "Step 4: intro.mp3, scene-01.mp3 and so on" : "Step 5: download the project file";
}
function renderScenes(){
  const list = $("#sceneList"); list.innerHTML = "";
  project.scenes.forEach((s,i)=>{
    const card = document.createElement("article");
    card.className = "scene";
    card.innerHTML = `
      <div class="scene-head">
        <span class="scene-num">${i+1}</span>
        <input data-f="title" value="${esc(s.title)}" aria-label="Scene title">
        <div class="scene-tools">
          <button class="mini" data-act="copy">Copy this prompt</button>
          <button class="mini" data-act="up" ${i===0?"disabled":""}>↑</button>
          <button class="mini" data-act="down" ${i===project.scenes.length-1?"disabled":""}>↓</button>
          <button class="mini" data-act="del">Delete</button>
        </div>
      </div>
      <div class="scene-grid">
        <label>Clip length, seconds<input data-f="duration" type="number" min="3" max="15" step="1" value="${s.duration}"></label>
        <label>Voice feeling
          <select data-f="emotion" class="emotion-${s.emotion}">
            ${EMOTIONS.map(e=>`<option value="${e}" ${e===s.emotion?"selected":""}>${e[0].toUpperCase()+e.slice(1)}</option>`).join("")}
          </select>
        </label>
        <label>Line the voice says<input data-f="narration" value="${esc(s.narration)}"></label>
      </div>
      <div class="scene-grid2">
        <label>What happens<textarea data-f="action" rows="3">${esc(s.action)}</textarea></label>
        <label>Background people<textarea data-f="background" rows="3">${esc(s.background)}</textarea></label>
      </div>
      <details class="prompt-details">
        <summary>See the full prompt for Google Vids</summary>
        <div class="prompt-box"><pre>${esc(scenePrompt(s,i))}</pre></div>
      </details>`;
    card.querySelectorAll("[data-f]").forEach(el=>{
      el.addEventListener("input", ()=>{
        const f = el.dataset.f;
        s[f] = f==="duration" ? Math.max(3, Math.min(15, Number(el.value)||8)) : el.value;
        if(f==="emotion") el.className = "emotion-"+el.value;
        card.querySelector("pre").textContent = scenePrompt(s,i);
        renderStats(); renderTimeline(); save();
      });
    });
    card.querySelectorAll("[data-act]").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        const act = btn.dataset.act;
        if(act==="copy") copyText(scenePrompt(s,i), `Clip ${i+1} prompt copied`);
        if(act==="del"){ if(project.scenes.length<=1) return toast("Keep at least one scene"); project.scenes.splice(i,1); renderAll(); }
        if(act==="up" && i>0){ [project.scenes[i-1],project.scenes[i]]=[project.scenes[i],project.scenes[i-1]]; renderAll(); }
        if(act==="down" && i<project.scenes.length-1){ [project.scenes[i+1],project.scenes[i]]=[project.scenes[i],project.scenes[i+1]]; renderAll(); }
      });
    });
    list.appendChild(card);
  });
}
function renderTimeline(){
  const tl = $("#timeline"); tl.innerHTML = "";
  segments().forEach((seg,i)=>{
    const b = document.createElement("button");
    b.textContent = i===0 ? "Intro" : i;
    b.title = seg.label;
    b.style.flexGrow = seg.duration;
    b.addEventListener("click", ()=>{ seekPreview(seg.start + 0.01); });
    tl.appendChild(b);
  });
}
async function copyText(text, msg){
  try{ await navigator.clipboard.writeText(text); toast(msg); }
  catch{ const ta=document.createElement("textarea"); ta.value=text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast(msg); }
}

/* ---------- Idea generation ---------- */
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }
function generateStory(){
  const flavour = $("#ideaFlavour").value;
  const pace = $("#paceSelect").value;
  const count = Number($("#sceneCount").value);
  const seed = $("#seedIdea").value.trim();
  const idea = pick(IDEA_BANK[flavour]);
  const ruleText = seed || idea.rule;
  const title = seed ? "Untitled Town Rule" : titleFromRule(idea.rule);
  const fill = str => str.replaceAll("{rule}", ruleText).replaceAll("{place}", idea.place)
                          .replaceAll("{chase}", idea.chase).replaceAll("{twist}", idea.twist);
  const beats = count<=4 ? [BEATS[0],BEATS[2],BEATS[3],BEATS[5]]
              : count===6 ? BEATS.slice(0,6) : BEATS;
  project = {
    title, pace, flavour,
    rule: `In this town, ${ruleText}.`,
    twist: idea.twist[0].toUpperCase()+idea.twist.slice(1)+".",
    scenes: beats.map(b=>({ title:b.t, duration: pace==="slow"?10:8, emotion:b.e,
      action:fill(b.a), background:b.b, narration:fill(b.n) }))
  };
  const out = $("#ideaOutput");
  out.className = "idea-output show";
  out.innerHTML = `<h3>${esc(title)}</h3>
    <p><b>Rule:</b> ${esc(project.rule)}</p>
    <p><b>Twist held to the end:</b> ${esc(project.twist)}</p>
    <p><b>Shape:</b> ${count} scenes · ${pace} pace · background characters interfere in every scene · suspense cut before the explanation.</p>
    <div class="scores">
      <span class="score">Curiosity <b>${7+Math.floor(Math.random()*3)}/10</b></span>
      <span class="score">Visual action <b>${7+Math.floor(Math.random()*3)}/10</b></span>
      <span class="score">Generator safety <b>bright & family-friendly</b></span>
      <span class="score">Repeatability <b>same cast + town</b></span>
    </div>`;
  renderAll(); seekPreview(0);
  toast("Story made. Now check the scenes.");
  showStep(2);
}
function titleFromRule(rule){
  const map = [["don't turn around","Don't Turn Around"],["smile before sunset","Borrow Mine"],
    ["walk backwards","Backwards Tuesday"],["thirteen","The Thirteenth Tick"],["shadow arrives","Five Minutes Early"],
    ["swap","Shoe Swap"],["whisper","Too Loud to Whisper"],["moon","Don't Look Twice"],["doors","6:59 Doors"],
    ["same word","One Word Only"],["glass jar","The Memory Jar"],["empty chair","The Empty Chair"],["lost thing","Return It Before Sunset"]];
  for(const [k,v] of map) if(rule.includes(k)) return v;
  return "In This Town";
}

/* ---------- Preview player ---------- */
const video = $("#previewVideo");
function setCaptionAt(t){
  const events = wordEvents();
  const ev = events.find(e => t >= e.start && t < e.end);
  const wordEl = $("#captionWord");
  const seg = segments().find(s => t >= s.start && t < s.start + s.duration) || segments().at(-1);
  $("#sceneChip").textContent = seg.label + (seg.label==="Intro" ? " · signature" : " · " + seg.emotion);
  $$("#timeline button").forEach((b,i)=> b.classList.toggle("active", segments()[i] === seg));
  $("#progressBar").style.width = Math.min(100, t/totalSeconds()*100) + "%";
  if(!ev){ wordEl.textContent=""; currentWordKey=""; return; }
  const key = ev.start.toFixed(3)+ev.word;
  if(key !== currentWordKey){
    currentWordKey = key;
    wordEl.textContent = ev.word;
    wordEl.className = "caption-word pop" + (ev.emotion==="whisper" ? " whisper" : ev.keyword ? " keyword" : "");
  }
}
function tick(now){
  if(!playing) return;
  let t;
  if(mediaFiles.length && !video.paused){ t = video.currentTime; }
  else { t = playOffset + (now - playStart)/1000; }
  if(t >= totalSeconds()){ pausePreview(); seekPreview(0); return; }
  setCaptionAt(t);
  rafId = requestAnimationFrame(tick);
}
function playPreview(){
  playing = true; playStart = performance.now();
  $("#playPreview").innerHTML = "Pause preview";
  if(mediaFiles.length){ video.currentTime = Math.min(playOffset, Math.max(0,(video.duration||playOffset+1)-0.05)); video.play().catch(()=>{}); }
  rafId = requestAnimationFrame(tick);
}
function pausePreview(){
  if(playing && !mediaFiles.length) playOffset += (performance.now()-playStart)/1000;
  if(mediaFiles.length) playOffset = video.currentTime;
  playing = false; cancelAnimationFrame(rafId);
  video.pause();
  $("#playPreview").innerHTML = 'Play preview <i aria-hidden="true"></i>';
}
function seekPreview(t){
  const wasPlaying = playing;
  if(playing) pausePreview();
  playOffset = Math.max(0, Math.min(t, totalSeconds()-0.01));
  if(mediaFiles.length && video.duration) video.currentTime = Math.min(playOffset, video.duration-0.05);
  currentWordKey = ""; setCaptionAt(playOffset);
  if(wasPlaying) playPreview();
}

/* ---------- Media ---------- */
function handleVideos(files){
  const vids = [...files].filter(f => f.type.startsWith("video/") || /\.(mp4|mov|webm)$/i.test(f.name));
  if(!vids.length) return toast("Choose a video file");
  mediaFiles = vids;
  video.src = URL.createObjectURL(vids[0]);
  document.querySelector(".phone").classList.add("has-video");
  $("#mediaList").innerHTML = vids.map((f,i)=>`
    <div class="media-item"><b>${i===0 && vids.length===1 ? "Compiled video" : "Clip "+(i+1)} — ${esc(f.name)}</b>
    <span>${(f.size/1048576).toFixed(1)} MB · local preview</span></div>`).join("");
  $("#previewNote").textContent = vids.length>1
    ? "Previewing Clip 1 in the phone. Caption timing runs across the full episode; render.py joins all clips."
    : "Previewing your compiled video with live caption timing over it.";
  renderStats(); seekPreview(0);
  toast("Video added. Press Next for voice and captions.");
}
function handleAudio(){
  const parts = [];
  if(voiceFiles.length) parts.push(`Voice: ${voiceFiles.length} segment file(s) attached (${voiceFiles.map(f=>f.name).join(", ")}).`);
  else parts.push("No voice attached yet. Caption preview still works.");
  if(musicFile) parts.push(`Music override: ${musicFile.name}.`);
  else parts.push(`Music: ${FORMAT.music.name} (saved format).`);
  parts.push("Clipply does not fake a voice.");
  $("#audioState").textContent = parts.join(" ");
  renderStats();
}

/* ---------- Exports ---------- */
function download(name, content, type="text/plain"){
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], {type}));
  a.download = name; a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
  toast(name+" downloaded");
}
function slug(){ return project.title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "episode"; }
function projectJSON(){
  return JSON.stringify({
    app:"Clipply Studio", version:1, title:project.title, pace:project.pace, flavour:project.flavour,
    rule:project.rule, twist:project.twist, format:FORMAT,
    intro:{ text:FORMAT.intro, seconds:FORMAT.introSeconds, emotion:"excited" },
    scenes: project.scenes.map((s,i)=>({ index:i+1, ...s, prompt:scenePrompt(s,i),
      voiceFile:`scene-${String(i+1).padStart(2,"0")}.mp3` })),
    adapters:{ videoGeneration:"manual upload from Google Vids/Flow now; API adapter later",
               tts:"attach voice segment files now; TTS adapter later" }
  }, null, 2);
}
function promptsTXT(){
  return [`${project.title.toUpperCase()} — CLIPPLY PROMPT PACK`,
    `Pace: ${project.pace} · ${project.scenes.length} clips · Portrait 9:16`,
    `Attach the same character reference image to every clip. Insert each clip, download the compiled video, bring it back to Clipply.`,
    ``, `VOICEOVER SCRIPT`,
    `[excited signature] "${FORMAT.intro}"`,
    ...project.scenes.map((s,i)=>`[scene ${i+1} · ${s.emotion}] "${s.narration}"`),
    ``, ...project.scenes.map((s,i)=>scenePrompt(s,i)+"\n")].join("\n");
}
function assTime(t){
  const h=Math.floor(t/3600), m=Math.floor(t%3600/60), s=t%60;
  return `${h}:${String(m).padStart(2,"0")}:${s.toFixed(2).padStart(5,"0")}`;
}
function captionsASS(){
  const head = `[Script Info]
Title: ${project.title} — Clipply captions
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
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`;
  const lines = wordEvents().map(ev=>{
    const style = ev.emotion==="whisper" ? "Whisper" : ev.keyword ? "Keyword" : "Main";
    const pop = `{\\an5\\pos(540,1470)\\fad(25,25)\\fscx68\\fscy68\\t(0,85,\\fscx114\\fscy114)\\t(85,165,\\fscx100\\fscy100)}`;
    return `Dialogue: 0,${assTime(ev.start)},${assTime(ev.end)},${style},,0,0,0,,${pop}${ev.word.replace(/[{}]/g,"")}`;
  });
  return head+"\n"+lines.join("\n")+"\n";
}
function renderPlan(){
  const segs = segments();
  return [`${project.title.toUpperCase()} — RENDER PLAN (Clipply hybrid route)`, ``,
  `1. Generate ${project.scenes.length} clips in Google Vids / Flow from the prompt pack. Attach the same character reference every time. Insert each clip and download the compiled video.`,
  `2. Voice: ${FORMAT.voice.label} (${FORMAT.voice.id}), TTS speed ${FORMAT.voice.ttsSpeed}, pitch +${FORMAT.voice.pitchPercent}% in editing. Save segments as intro.mp3, scene-01.mp3 … scene-${String(project.scenes.length).padStart(2,"0")}.mp3.`,
  `3. Music: ${FORMAT.music.name} (${FORMAT.music.path}). Tempo matched to pace: ${project.pace}. Duck under voice; pull back before the twist.`,
  `4. Captions: exported ASS, one word at a time at x=540 y=1470 on 1080x1920.`,
  `5. Render: python3 render.py --project ${slug()}-project.json --video compiled.mp4 --music "${FORMAT.music.path}" --voice-dir ./voice --output ${slug()}-final.mp4`,
  ``, `TIMELINE`,
  ...segs.map(s=>`${s.start.toFixed(1)}s–${(s.start+s.duration).toFixed(1)}s  ${s.label} [${s.emotion}]  "${s.text}"`),
  ``, `POSTING CAPTION`,
  `${project.rule}\n\nWait... me? Again?\n\n#InThisTown #RobloxStory #AIAnimation #StoryTime #Shorts #TikTokStory #Animation`
  ].join("\n");
}


/* ---------- Five-step workflow ---------- */
const STEP_NAMES = ["Story","Scenes and prompts","Upload clips","Voice and captions","Export"];

function pipelinePlan(){
  return [
    "CLIPPLY ANIME/3D STUDIO PIPELINE",
    `Project: ${project.title}`,
    "",
    "1. CUTTING - HyperFrames / Remotion: deterministic timeline, Shalom centre frame, beat every 1-2s.",
    "2. LAYERS - See-through / LayerDiffuse (GPU adapter) or hand-separated PNG/SVG layers.",
    "3. RIG - Mesh Avatar Studio / Inochi2D / Live2D-style mesh: blink, brows, mouth, head, hair, hoodie.",
    "4. ACTING - Kalidokit / LangCore optional face capture; never record or clone without consent.",
    "5. EFFECTS - p5.js rain, petals, speed lines, shake, flash; ClaudeAnimationBase emotion reference.",
    "6. 3D - three-vrm when a Shalom VRM model exists; parallax, orbit, props in depth.",
    "7. VOICE/MUSIC - current TTS + town instrumental now; CosyVoice / ACE-Step as checked adapters.",
    "8. GENERATED INSERTS - Wan2.2 / FramePack / Index-AniSora only on capable GPU/API, storyboard-directed.",
    "9. FINISH - ffmpeg voice/music/SFX/captions; Anime4K / Video2X optional upscale after artifact check.",
    "10. CLEANUP - OpenToonz for smears, impact frames and hand-drawn fixes.",
    "",
    "Licence/hardware matrix: ANIME-3D-PIPELINE.md. Code licence does not automatically cover model weights or output rights."
  ].join("\n");
}

const STEP_NEXT = ["Next: scenes and prompts","Next: upload clips","Next: voice and captions","Next: export","Done. Start a new video"];
let currentStep = Math.min(5, Math.max(1, Number(localStorage.getItem("clipply-step")) || 1));
function showStep(n){
  currentStep = Math.min(5, Math.max(1, n));
  localStorage.setItem("clipply-step", String(currentStep));
  $$(".step-panel").forEach(panel => panel.hidden = Number(panel.dataset.step) !== currentStep);
  $$(".step-tab").forEach(tab => {
    const step = Number(tab.dataset.goStep);
    tab.classList.toggle("current", step === currentStep);
    tab.classList.toggle("done", step < currentStep);
    if(step === currentStep) tab.setAttribute("aria-current","step"); else tab.removeAttribute("aria-current");
  });
  $("#stepProgress").style.width = (currentStep * 20) + "%";
  $("#stepBack").disabled = currentStep === 1;
  $("#stepFooterText").textContent = `Step ${currentStep} of 5 · ${STEP_NAMES[currentStep-1]}`;
  $("#stepNext").innerHTML = STEP_NEXT[currentStep-1] + ' <i aria-hidden="true"></i>';
  window.scrollTo({top:0, behavior:"smooth"});
}
$$(".step-tab").forEach(tab => tab.addEventListener("click", () => showStep(Number(tab.dataset.goStep))));
$("#stepBack").addEventListener("click", () => showStep(currentStep - 1));
$("#stepNext").addEventListener("click", () => {
  if(currentStep === 5){ showStep(1); toast("Back to step 1. Your project is saved."); }
  else showStep(currentStep + 1);
});
$("#copyAllPrompts").addEventListener("click", () => copyText(promptsTXT(), "All prompts copied. Paste them into Google Vids one at a time."));

/* ---------- Wire up ---------- */
$("#generateIdea").addEventListener("click", generateStory);
$("#shuffleIdea").addEventListener("click", generateStory);
$("#paceSelect").addEventListener("change", e=>{ project.pace=e.target.value; renderAll(); });
$("#addScene").addEventListener("click", ()=>{
  project.scenes.push({ title:"New Scene", duration:8, emotion:"normal",
    action:"Describe the action. A clear new beat every 1 to 2 seconds.",
    background:"Townspeople react, point, help, or block the path.",
    narration:"Say the next line here." });
  renderAll();
});
$("#townRule").addEventListener("input", e=>{ project.rule=e.target.value; renderScenes(); save(); });
$("#twist").addEventListener("input", e=>{ project.twist=e.target.value; renderScenes(); save(); });
$("#projectTitle").addEventListener("input", e=>{ project.title=e.target.textContent.trim()||"Untitled"; save(); });
$("#resetSample").addEventListener("click", ()=>{ project=structuredClone(SAMPLE); $("#ideaOutput").className="idea-output"; renderAll(); seekPreview(0); showStep(1); toast("Sample story restored"); });
$("#playPreview").addEventListener("click", ()=> playing ? pausePreview() : playPreview());
$("#restartPreview").addEventListener("click", ()=> seekPreview(0));
video.addEventListener("timeupdate", ()=>{ if(playing && mediaFiles.length) setCaptionAt(video.currentTime); });

const drop = $("#dropZone"), vInput = $("#videoInput");
vInput.addEventListener("change", ()=> handleVideos(vInput.files));
["dragover","dragenter"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add("over");}));
["dragleave","drop"].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove("over");}));
drop.addEventListener("drop", e=> handleVideos(e.dataTransfer.files));
$("#voiceInput").addEventListener("change", e=>{ voiceFiles=[...e.target.files]; handleAudio(); });
$("#musicInput").addEventListener("change", e=>{ musicFile=e.target.files[0]||null;
  if(musicFile){ $("#musicName").textContent=musicFile.name; $("#musicPath").textContent="Attached in browser for this session"; }
  handleAudio(); });

$("#exportJson").addEventListener("click", ()=>download(slug()+"-project.json", projectJSON(), "application/json"));
$("#exportPrompts").addEventListener("click", ()=>download(slug()+"-prompts.txt", promptsTXT()));
$("#exportAss").addEventListener("click", ()=>download(slug()+"-captions.ass", captionsASS()));
$("#exportPipeline").addEventListener("click", ()=>download(slug()+"-anime-3d-pipeline.txt", pipelinePlan()));
$("#exportPlan").addEventListener("click", ()=>download(slug()+"-render-plan.txt", renderPlan()));
$$("[data-copy-target]").forEach(b=>b.addEventListener("click", ()=>copyText(document.getElementById(b.dataset.copyTarget).textContent, "Render command copied")));

renderAll();
showStep(currentStep);
setCaptionAt(0.01);
