import { useSettings } from "@/store/settingsStore";

export type SfxKind = "move" | "capture" | "win" | "throw" | "thunk";

let audio: AudioContext | null = null;

function context() {
  if (typeof AudioContext === "undefined") return null;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  return audio;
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

function sweep(
  ctx: AudioContext,
  from: number,
  to: number,
  duration: number,
  gainValue: number,
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "triangle";
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  const start = ctx.currentTime;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + duration * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function playSfx(kind: SfxKind) {
  if (!useSettings.getState().sfx) return;
  const ctx = context();
  if (!ctx) return;
  if (kind === "move") blip(ctx, 540, 0.12, 0, 0.04);
  if (kind === "throw") sweep(ctx, 900, 260, 0.32, 0.025);
  if (kind === "thunk") {
    blip(ctx, 150, 0.09, 0, 0.07);
    blip(ctx, 95, 0.12, 0.01, 0.05);
  }
  if (kind === "capture") {
    blip(ctx, 190, 0.12, 0, 0.05);
    blip(ctx, 420, 0.16, 0.08, 0.04);
  }
  if (kind === "win") {
    blip(ctx, 523, 0.14, 0, 0.05);
    blip(ctx, 659, 0.14, 0.12, 0.05);
    blip(ctx, 784, 0.22, 0.24, 0.05);
  }
}
