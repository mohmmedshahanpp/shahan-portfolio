import { useStore } from "@/store/useStore";

/**
 * UI sound cues, synthesized with the Web Audio API (no audio files to
 * download). Silent unless the visitor turns sound on in the navbar.
 */
export type SoundName = "tick" | "click" | "pop" | "key" | "whoosh";

let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function getContext() {
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

function tone(
  ctx: AudioContext,
  { from, to, duration, gain, type }: { from: number; to: number; duration: number; gain: number; type: OscillatorType },
) {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

function hiss(ctx: AudioContext, { from, to, duration, gain }: { from: number; to: number; duration: number; gain: number }) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  source.buffer = noise;
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + duration * 0.3);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t);
  source.stop(t + duration + 0.02);
}

export function playSound(name: SoundName) {
  if (!useStore.getState().sound) return;
  const ctx = getContext();
  switch (name) {
    case "tick":
      return tone(ctx, { from: 1800, to: 1200, duration: 0.03, gain: 0.025, type: "triangle" });
    case "click":
      return tone(ctx, { from: 900, to: 420, duration: 0.09, gain: 0.07, type: "sine" });
    case "pop":
      return tone(ctx, { from: 520, to: 120, duration: 0.14, gain: 0.1, type: "sine" });
    case "key":
      return hiss(ctx, { from: 3200, to: 2400, duration: 0.025, gain: 0.05 });
    case "whoosh":
      return hiss(ctx, { from: 300, to: 2400, duration: 0.5, gain: 0.12 });
  }
}
