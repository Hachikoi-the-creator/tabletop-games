import { useSettings } from "@/store/settingsStore";

/** Number of recorded variations for each sampled sound, in `public/sounds/<kind>-<n>.mp3`. */
const SAMPLES = {
  place: 3,
  capture: 3,
  drop: 3,
  seed: 2,
  hop: 3,
  line: 2,
  box: 2,
  flip: 2,
  match: 1,
  mismatch: 1,
  thunk: 3,
  bonus: 1,
  bust: 1,
  turn: 1,
  win: 1,
  draw: 1,
  deal: 3,
  card: 3,
  shuffle: 1,
  slap: 3,
  dice: 3,
  climb: 1,
  slide: 1,
  stone: 3,
  wood: 3,
  check: 1,
  pencil: 3,
} as const;

type SampleKind = keyof typeof SAMPLES;

export type SfxKind = SampleKind | "throw";

export type SfxOptions = {
  /** 0 to 1, relative to the sound's normal level. */
  volume?: number;
  /** Seconds to wait before playing, to line up with an animation. */
  delay?: number;
};

const LEVELS: Partial<Record<SfxKind, number>> = {
  seed: 0.7,
  hop: 0.75,
  line: 0.8,
  turn: 0.6,
  win: 0.8,
  draw: 0.8,
  shuffle: 0.7,
  deal: 0.8,
  climb: 0.75,
  slide: 0.75,
  check: 0.7,
  pencil: 0.9,
};

const STEADY_PITCH: SfxKind[] = [
  "win",
  "draw",
  "match",
  "bust",
  "bonus",
  "climb",
  "slide",
  "check",
];

let audio: AudioContext | null = null;
let loading: Promise<void> | null = null;
const buffers = new Map<SampleKind, AudioBuffer[]>();

function context() {
  if (typeof AudioContext === "undefined") return null;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

async function loadSample(ctx: AudioContext, kind: SampleKind, index: number) {
  const response = await fetch(
    `${import.meta.env.BASE_URL}sounds/${kind}-${index + 1}.mp3`,
  );
  if (!response.ok) throw new Error(`Missing sound ${kind}-${index + 1}`);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

/** Fetches and decodes every sample. Safe to call more than once. */
export function preloadSfx() {
  if (loading || typeof fetch === "undefined") return loading;
  const ctx = context();
  if (!ctx) return null;
  const kinds = Object.keys(SAMPLES) as SampleKind[];
  loading = Promise.all(
    kinds.map(async (kind) => {
      try {
        const list = await Promise.all(
          Array.from({ length: SAMPLES[kind] }, (_, index) =>
            loadSample(ctx, kind, index),
          ),
        );
        buffers.set(kind, list);
      } catch {
        buffers.delete(kind);
      }
    }),
  ).then(() => undefined);
  return loading;
}

function blip(
  ctx: AudioContext,
  frequency: number,
  duration: number,
  delay: number,
  gainValue: number,
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  const start = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

/** Band-passed noise swept up and back down, like air rushing past a dart. */
function whoosh(ctx: AudioContext, delay: number, volume: number) {
  const duration = 0.34;
  const noise = ctx.createBuffer(
    1,
    Math.ceil(ctx.sampleRate * duration),
    ctx.sampleRate,
  );
  const data = noise.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  const start = ctx.currentTime + delay;
  filter.frequency.setValueAtTime(500, start);
  filter.frequency.exponentialRampToValueAtTime(2600, start + duration * 0.4);
  filter.frequency.exponentialRampToValueAtTime(700, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.32 * volume, start + duration * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.start(start);
  source.stop(start + duration + 0.02);
}

/** High, grainy noise with a wavering level, like a pencil dragged across paper. */
function scratch(ctx: AudioContext, delay: number) {
  const duration = 0.32;
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (Math.random() < 0.3 ? 1 : 0.35);
  }
  const source = ctx.createBufferSource();
  source.buffer = noise;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 4200;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  const start = ctx.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.07, start + duration * 0.6);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function synth(ctx: AudioContext, kind: SampleKind, delay: number) {
  if (kind === "pencil") {
    scratch(ctx, delay);
    return;
  }
  if (kind === "win" || kind === "draw") {
    blip(ctx, 523, 0.14, delay, 0.05);
    blip(ctx, 659, 0.14, delay + 0.12, 0.05);
    blip(ctx, 784, 0.22, delay + 0.24, 0.05);
    return;
  }
  if (
    kind === "capture" ||
    kind === "box" ||
    kind === "match" ||
    kind === "bonus"
  ) {
    blip(ctx, 190, 0.12, delay, 0.05);
    blip(ctx, 420, 0.16, delay + 0.08, 0.04);
    return;
  }
  if (kind === "climb" || kind === "slide") {
    const [low, high] = kind === "climb" ? [392, 784] : [784, 392];
    blip(ctx, low, 0.12, delay, 0.04);
    blip(ctx, (low + high) / 2, 0.12, delay + 0.09, 0.04);
    blip(ctx, high, 0.16, delay + 0.18, 0.04);
    return;
  }
  if (
    kind === "thunk" ||
    kind === "bust" ||
    kind === "slap" ||
    kind === "dice" ||
    kind === "wood" ||
    kind === "stone"
  ) {
    blip(ctx, 150, 0.09, delay, 0.07);
    blip(ctx, 95, 0.12, delay + 0.01, 0.05);
    return;
  }
  blip(ctx, 540, 0.12, delay, 0.04);
}

function sample(
  ctx: AudioContext,
  kind: SampleKind,
  buffer: AudioBuffer,
  delay: number,
  volume: number,
) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (!STEADY_PITCH.includes(kind))
    source.playbackRate.value = 0.94 + Math.random() * 0.12;
  const gain = ctx.createGain();
  gain.gain.value = volume * (LEVELS[kind] ?? 1);
  source.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime + delay);
}

export function playSfx(kind: SfxKind, options: SfxOptions = {}) {
  if (!useSettings.getState().sfx) return;
  const ctx = context();
  if (!ctx) return;
  void preloadSfx();
  const delay = Math.max(0, options.delay ?? 0);
  const volume = Math.min(Math.max(options.volume ?? 1, 0), 1);
  if (kind === "throw") {
    whoosh(ctx, delay, volume);
    return;
  }
  const list = buffers.get(kind);
  const buffer = list?.[Math.floor(Math.random() * list.length)];
  if (buffer) sample(ctx, kind, buffer, delay, volume);
  else synth(ctx, kind, delay);
}
