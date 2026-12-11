// Three sound packs, synthesised so there are no audio files to ship.
import type { Pack } from './settings';

let context: AudioContext | null = null;
let enabled = true;
let current: Pack = 'mechanical';

export const setSound = (on: boolean, pack: Pack) => {
  enabled = on;
  current = pack;
};

function audio(): AudioContext | null {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  return context.state === 'running' ? context : null;
}

/** A short burst of filtered noise: the "click" of one part striking another. */
function click(ctx: AudioContext, delay: number, frequency: number, length: number, volume: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 3;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + delay);
}

/** A pitched note that fades out, optionally sliding to another pitch. */
function tone(ctx: AudioContext, delay: number, from: number, length: number, volume: number, type: OscillatorType = 'sine', to = from) {
  const at = ctx.currentTime + delay;
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  source.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(gain).connect(ctx.destination);
  source.start(at);
  source.stop(at + length + 0.02);
}

/** The raw audio clock, for the metronome, which books its clicks ahead of time. */
export function audioContext(): AudioContext {
  audio();
  return context!;
}

/** One metronome click at an exact audio time. Plays even with click sounds off. */
export function beat(at: number, accent: boolean): AudioScheduledSourceNode {
  const ctx = audioContext();
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.frequency.value = accent ? 1760 : 1175;
  gain.gain.setValueAtTime(accent ? 0.6 : 0.35, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  source.connect(gain).connect(ctx.destination);
  source.start(at);
  source.stop(at + 0.06);
  return source;
}

type Name = 'detent' | 'press' | 'release' | 'tap' | 'step' | 'ring';
type Voice = (ctx: AudioContext) => void;

const packs: Record<Pack, Record<Name, Voice>> = {
  mechanical: {
    detent: (c) => click(c, 0, 3400 + Math.random() * 300, 0.018, 0.5),
    press: (c) => { click(c, 0, 900, 0.05, 0.9); click(c, 0.006, 2600, 0.02, 0.4); },
    release: (c) => click(c, 0, 1500, 0.035, 0.55),
    tap: (c) => click(c, 0, 2200, 0.02, 0.35),
    step: (c) => { tone(c, 0, 988, 0.25, 0.35); tone(c, 0.16, 988, 0.25, 0.35); },
    ring: (c) => [880, 1318.5].forEach((f, i) => { tone(c, i * 0.18, f, 0.9, 0.4); tone(c, i * 0.18, f * 2.76, 0.9, 0.12); }),
  },
  arcade: {
    detent: (c) => tone(c, 0, 1200, 0.03, 0.08, 'square'),
    press: (c) => tone(c, 0, 220, 0.11, 0.18, 'square', 660),
    release: (c) => tone(c, 0, 660, 0.07, 0.1, 'square', 330),
    tap: (c) => tone(c, 0, 880, 0.05, 0.09, 'square'),
    step: (c) => [523, 784].forEach((f, i) => tone(c, i * 0.1, f, 0.12, 0.2, 'square')),
    ring: (c) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(c, i * 0.09, f, 0.12, 0.22, 'square')),
  },
  soft: {
    detent: (c) => tone(c, 0, 620, 0.05, 0.12, 'sine', 520),
    press: (c) => tone(c, 0, 330, 0.16, 0.3, 'sine', 220),
    release: (c) => tone(c, 0, 440, 0.1, 0.14),
    tap: (c) => tone(c, 0, 520, 0.08, 0.14),
    step: (c) => tone(c, 0, 659, 0.8, 0.3),
    ring: (c) => [523, 659, 784].forEach((f, i) => tone(c, i * 0.25, f, 1.4, 0.28)),
  },
};

function play(name: Name, pack: Pack = current) {
  const ctx = audio();
  if (ctx) packs[pack][name](ctx);
}
const effect = (name: Name) => () => {
  if (enabled) play(name);
};

export const sounds = {
  detent: effect('detent'),
  press: effect('press'),
  release: effect('release'),
  tap: effect('tap'),
  // Timers and alarms play even with click sounds off.
  step: () => play('step'),
  count: () => {
    const ctx = audio();
    if (ctx) tone(ctx, 0, 880, 0.12, 0.3);
  },
  ring: (pack?: Pack) => play('ring', pack),
};
