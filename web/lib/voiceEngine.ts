import { NARRATION_PACES } from "@/lib/onboarding";

export interface VoiceTuning {
  slug: string;
  rate: number;
  pitch: number;
  volume: number;
  preferredNames: readonly string[];
  sampleLine: string;
  ambientFreq: number;
}

export const VOICE_TUNINGS: Record<string, VoiceTuning> = {
  calm: {
    slug: "calm",
    rate: 0.94,
    pitch: 0.92,
    volume: 1,
    preferredNames: ["Daniel", "Arthur", "Oliver", "Alex", "Matthew", "Google UK English Male"],
    sampleLine:
      "At dusk, the harbor clock stopped at eleven forty-two, and nobody on the pier heard it strike.",
    ambientFreq: 146.83, // D3
  },
  mystery: {
    slug: "mystery",
    rate: 0.87,
    pitch: 0.82,
    volume: 1,
    preferredNames: ["Fred", "Rishi", "Gordon", "Brian", "George", "Google UK English Male"],
    sampleLine:
      "Only one logbook survived that crossing, and the last three pages were written in pencil from shore.",
    ambientFreq: 130.81, // C3
  },
  crisp: {
    slug: "crisp",
    rate: 1.06,
    pitch: 1.02,
    volume: 1,
    preferredNames: ["Samantha", "Karen", "Victoria", "Serena", "Ava", "Google US English"],
    sampleLine:
      "Here is the strange part. The signal lasted fourteen seconds, bounced twice, and disappeared for good.",
    ambientFreq: 174.61, // F3
  },
  warm: {
    slug: "warm",
    rate: 0.98,
    pitch: 1.05,
    volume: 1,
    preferredNames: ["Moira", "Tessa", "Zoe", "Allison", "Libby", "Google UK English Female"],
    sampleLine:
      "Every small town keeps one story on the shelf that sounds invented, until you check the date on the photo.",
    ambientFreq: 164.81, // E3
  },
};

export function getVoiceTuning(slug: string): VoiceTuning {
  return VOICE_TUNINGS[slug] ?? VOICE_TUNINGS.calm;
}

export function getPaceMultiplier(paceLabel: string): number {
  const match = NARRATION_PACES.find((p) => p.label === paceLabel);
  return match?.rate ?? 1.0;
}

export function buildVoiceSampleLine(params: {
  voiceSlug: string;
  niche?: string;
  tone?: string;
}): string {
  const tuning = getVoiceTuning(params.voiceSlug);
  const niche = params.niche?.trim();
  if (!niche) return tuning.sampleLine;

  const cleanNiche = niche.toLowerCase();
  const cleanTone = params.tone ? params.tone.toLowerCase() : "measured";

  return `Welcome to your studio. Tonight we are exploring ${cleanNiche} with a ${cleanTone} delivery, ready for your review before anything goes live.`;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  const all = window.speechSynthesis.getVoices();
  const english = all.filter((v) => v.lang.toLowerCase().startsWith("en"));
  return english.length > 0 ? english : all;
}

export function waitForVoices(timeoutMs = 900): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSupported()) return Promise.resolve([]);
  const existing = getEnglishVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener("voiceschanged", onChange);
      window.clearTimeout(timer);
      resolve(getEnglishVoices());
    };
    const onChange = () => {
      if (getEnglishVoices().length > 0) finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    window.speechSynthesis.addEventListener("voiceschanged", onChange);
  });
}

export function pickBestDeviceVoice(
  slug: string,
  preferredName?: string
): SpeechSynthesisVoice | null {
  const voices = getEnglishVoices();
  if (voices.length === 0) return null;

  if (preferredName && preferredName.trim()) {
    const exact = voices.find((v) => v.name === preferredName.trim());
    if (exact) return exact;
  }

  const tuning = getVoiceTuning(slug);
  for (const hint of tuning.preferredNames) {
    const match = voices.find((v) =>
      v.name.toLowerCase().includes(hint.toLowerCase())
    );
    if (match) return match;
  }

  // Spread fallback across distinct voices so the 4 cards sound different when possible.
  const order = ["calm", "mystery", "crisp", "warm"];
  const idx = Math.max(0, order.indexOf(slug));
  return voices[idx % voices.length] ?? voices[0];
}

let activeToken = 0;
let activeTimer: number | null = null;

function clearActiveTimer() {
  if (activeTimer !== null) {
    window.clearInterval(activeTimer);
    activeTimer = null;
  }
}

export function stopSpeaking(): void {
  activeToken += 1;
  clearActiveTimer();
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors on restricted mobile WebViews.
    }
  }
}

export interface SpeakOptions {
  text: string;
  voiceSlug: string;
  pace?: string;
  preferredDeviceVoice?: string;
  onStart?: (deviceVoiceName: string) => void;
  onProgress?: (ratio: number) => void;
  onBoundary?: (charIndex: number) => void;
  onEnd?: () => void;
  onUnavailable?: (reason: string) => void;
}

export function speakText(options: SpeakOptions): () => void {
  if (!isSpeechSupported()) {
    options.onUnavailable?.("This browser does not include built-in speech preview.");
    return () => undefined;
  }

  stopSpeaking();
  const token = activeToken;

  const text = options.text.trim();
  if (!text) {
    options.onEnd?.();
    return () => undefined;
  }

  const tuning = getVoiceTuning(options.voiceSlug);
  const paceMult = options.pace ? getPaceMultiplier(options.pace) : 1.0;
  const finalRate = Math.min(1.45, Math.max(0.72, tuning.rate * paceMult));

  const startUtterance = (voices: SpeechSynthesisVoice[]) => {
    if (token !== activeToken) return;

    const utterance = new SpeechSynthesisUtterance(text);
    const chosen =
      voices.length > 0
        ? pickBestDeviceVoice(options.voiceSlug, options.preferredDeviceVoice)
        : null;

    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    } else {
      utterance.lang = "en-US";
    }

    utterance.rate = finalRate;
    utterance.pitch = tuning.pitch;
    utterance.volume = tuning.volume;

    // Estimate duration for smooth progress sync across browsers that skip onboundary.
    const wordCount = Math.max(1, text.split(/\s+/).length);
    const estMs = Math.max(2200, (wordCount / (2.55 * finalRate)) * 1000);
    const startedAt = performance.now();

    utterance.onstart = () => {
      if (token !== activeToken) return;
      options.onStart?.(chosen?.name ?? "System default voice");
      clearActiveTimer();
      activeTimer = window.setInterval(() => {
        if (token !== activeToken) {
          clearActiveTimer();
          return;
        }
        const ratio = Math.min(0.98, (performance.now() - startedAt) / estMs);
        options.onProgress?.(ratio);
      }, 60);
    };

    utterance.onboundary = (event) => {
      if (token !== activeToken) return;
      if (typeof event.charIndex === "number" && text.length > 0) {
        options.onBoundary?.(event.charIndex);
        options.onProgress?.(Math.min(0.98, event.charIndex / text.length));
      }
    };

    utterance.onend = () => {
      if (token !== activeToken) return;
      clearActiveTimer();
      options.onProgress?.(1);
      options.onEnd?.();
    };

    utterance.onerror = (event) => {
      if (token !== activeToken) return;
      clearActiveTimer();
      // Browsers report interrupted/canceled when a preview is stopped or replaced.
      if (event.error !== "interrupted" && event.error !== "canceled") {
        options.onUnavailable?.(
          "Voice preview could not play in this browser. Try again, or check that sound is allowed for this site."
        );
      }
      options.onEnd?.();
    };

    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utterance);
      // Kickstart progress in case a browser delays firing onstart.
      if (!activeTimer) {
        activeTimer = window.setInterval(() => {
          if (token !== activeToken) {
            clearActiveTimer();
            return;
          }
          const ratio = Math.min(0.98, (performance.now() - startedAt) / estMs);
          options.onProgress?.(ratio);
        }, 80);
      }
    } catch {
      clearActiveTimer();
      options.onUnavailable?.("Could not start audio playback on this device.");
      options.onEnd?.();
    }
  };

  const immediateVoices = getEnglishVoices();
  if (immediateVoices.length > 0) {
    startUtterance(immediateVoices);
  } else {
    void waitForVoices(750).then(startUtterance);
  }

  return () => {
    if (token === activeToken) {
      stopSpeaking();
    }
  };
}

export function playVoiceFallbackTone(voiceSlug: string): boolean {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;
  try {
    const ctx = new AudioCtx(); const tuning = getVoiceTuning(voiceSlug);
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.setValueAtTime(tuning.ambientFreq * 2, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(tuning.ambientFreq * 2.4, ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.75);
    window.setTimeout(() => void ctx.close().catch(() => undefined), 900);
    return true;
  } catch { return false; }
}

export interface AmbientBedHandle {
  destinationNode: MediaStreamAudioDestinationNode | null;
  stop: () => void;
}

/**
 * Generates a soft, royalty-free ambient harmonic pad using Web Audio API.
 * Used for both live studio preview and muxing a real audio track into
 * in-browser MediaRecorder exports.
 */
export function createAmbientBed(
  audioCtx: AudioContext,
  options?: { voiceSlug?: string; gainLevel?: number; connectToSpeakers?: boolean; externalDestination?: AudioNode }
): AmbientBedHandle {
  const tuning = getVoiceTuning(options?.voiceSlug ?? "calm");
  const root = tuning.ambientFreq;
  const master = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.8;

  const targetGain = options?.gainLevel ?? 0.045;
  master.gain.setValueAtTime(0.0001, audioCtx.currentTime);
  master.gain.exponentialRampToValueAtTime(targetGain, audioCtx.currentTime + 1.2);

  // Subtle slow chord oscillators: root + fifth + gentle octave shimmer
  const freqs = [root, root * 1.498, root * 2];
  const oscs: OscillatorNode[] = [];
  const gains: GainNode[] = [];

  freqs.forEach((f, idx) => {
    const osc = audioCtx.createOscillator();
    osc.type = idx === 0 ? "sine" : "triangle";
    osc.frequency.value = f;

    const g = audioCtx.createGain();
    g.gain.value = idx === 0 ? 0.55 : idx === 1 ? 0.28 : 0.14;

    osc.connect(g);
    g.connect(filter);
    osc.start();
    oscs.push(osc);
    gains.push(g);
  });

  // Slow gentle LFO breathing on the filter cutoff
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.11;
  lfoGain.gain.value = 130;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  filter.connect(master);

  let destinationNode: MediaStreamAudioDestinationNode | null = null;
  if (typeof audioCtx.createMediaStreamDestination === "function") {
    destinationNode = audioCtx.createMediaStreamDestination();
    master.connect(destinationNode);
  }

  if (options?.externalDestination) master.connect(options.externalDestination);
  if (options?.connectToSpeakers) {
    master.connect(audioCtx.destination);
  }

  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    const now = audioCtx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    } catch {
      // AudioContext may already be closed.
    }
    window.setTimeout(() => {
      oscs.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore stop errors.
        }
      });
      try {
        lfo.stop();
        lfo.disconnect();
        filter.disconnect();
        master.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
    }, 400);
  };

  return { destinationNode, stop };
}

let previewAudio: HTMLAudioElement | null = null;
export function stopServerVoicePreview(){ if(previewAudio){previewAudio.pause();previewAudio=null} }
/** Real recorded sample from the free Kokoro worker when KOKORO_ENDPOINT is set. Returns false to fall back to browser speech. */
export async function playServerVoicePreview(voiceSlug:string,onEnd?:()=>void):Promise<boolean>{
  try{
    const res=await fetch("/api/voice/preview",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({voiceSlug})});
    if(!res.ok) return false;
    const data=await res.json() as {audioUrl?:string};
    if(!data.audioUrl) return false;
    stopServerVoicePreview(); stopSpeaking();
    previewAudio=new Audio(data.audioUrl);
    previewAudio.onended=()=>{previewAudio=null;onEnd?.()};
    previewAudio.onerror=()=>{previewAudio=null;onEnd?.()};
    await previewAudio.play(); return true;
  }catch{return false}
}
