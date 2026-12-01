/**
 * Sintesis musik latar & efek suara (tanpa aset eksternal / tanpa hak cipta).
 * Semua dihasilkan oleh kode ini dan ditulis sebagai WAV 16-bit mono 44.1 kHz.
 */
import fs from 'node:fs';
import path from 'node:path';
import {ensureDir, P} from './util';

const SR = 44100;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(file: string, data: Float32Array, gain = 1) {
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0 ? Math.min(gain / peak, gain * 4) : 1;
  const n = data.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, data[i] * g));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, buf);
}

const buf = (sec: number) => new Float32Array(Math.floor(sec * SR));
const TAU = Math.PI * 2;

function add(dst: Float32Array, src: Float32Array, at: number, vol = 1) {
  const o = Math.floor(at * SR);
  for (let i = 0; i < src.length && o + i < dst.length; i++) dst[o + i] += src[i] * vol;
}

/** nada dengan envelope: attack/decay eksponensial */
function tone(
  freq: number,
  dur: number,
  opts: {
    harmonics?: number[];
    attack?: number;
    decay?: number;
    vibrato?: number;
    sweepTo?: number;
    square?: boolean;
  } = {},
) {
  const out = buf(dur);
  const h = opts.harmonics ?? [1];
  const att = opts.attack ?? 0.005;
  const dec = opts.decay ?? dur / 3;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    const f = opts.sweepTo ? freq + (opts.sweepTo - freq) * (t / dur) : freq;
    phase += (TAU * f * (1 + (opts.vibrato ? 0.01 * Math.sin(TAU * 5.5 * t) : 0))) / SR;
    let s = 0;
    h.forEach((amp, k) => {
      const v = Math.sin(phase * (k + 1));
      s += amp * (opts.square ? Math.sign(v) * 0.6 + v * 0.4 : v);
    });
    const env = Math.min(1, t / att) * Math.exp(-t / dec);
    out[i] = s * env;
  }
  return out;
}

function noise(dur: number, seed: number) {
  const r = rng(seed);
  const o = buf(dur);
  for (let i = 0; i < o.length; i++) o[i] = r() * 2 - 1;
  return o;
}

/** low-pass satu kutub */
function lp(x: Float32Array, cutoff: number) {
  const a = 1 - Math.exp((-TAU * cutoff) / SR);
  let y = 0;
  const o = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    y += a * (x[i] - y);
    o[i] = y;
  }
  return o;
}
function hp(x: Float32Array, cutoff: number) {
  const l = lp(x, cutoff);
  return x.map((v, i) => v - l[i]) as Float32Array;
}

function env(x: Float32Array, fn: (t: number, dur: number) => number) {
  const d = x.length / SR;
  return x.map((v, i) => v * fn(i / SR, d)) as Float32Array;
}

/* ------------------------------ SFX ------------------------------ */
function sfxAlarm() {
  const out = buf(3.2);
  // pola "bi-bi-bi-bip" berulang, seperti jam weker digital
  for (let g = 0; g < 3; g++) {
    for (let k = 0; k < 4; k++) {
      const beep = tone(1568, 0.09, {harmonics: [1, 0.35, 0.2], attack: 0.004, decay: 0.2, square: true});
      add(out, beep, g * 1.05 + k * 0.14, 0.7);
    }
  }
  return env(out, (t, d) => Math.min(1, (d - t) / 0.3));
}
const sfxWhoosh = () =>
  env(hp(lp(noise(0.55, 11), 4200), 300), (t, d) => Math.sin((Math.PI * t) / d) ** 2);
const sfxPop = () => tone(520, 0.16, {sweepTo: 980, decay: 0.05, harmonics: [1, 0.2]});
const sfxDing = () => {
  const a = tone(1318, 0.9, {decay: 0.22, harmonics: [1, 0.25, 0.1]});
  const b = tone(1976, 0.9, {decay: 0.16, harmonics: [1]});
  const o = buf(0.9);
  add(o, a, 0);
  add(o, b, 0.0, 0.5);
  return o;
};
const sfxBoing = () => tone(420, 0.55, {sweepTo: 160, decay: 0.22, vibrato: 1, harmonics: [1, 0.3]});
const sfxThud = () => tone(95, 0.3, {sweepTo: 45, decay: 0.07, harmonics: [1, 0.4]});
const sfxClick = () => env(hp(noise(0.05, 5), 1500), (t) => Math.exp(-t / 0.008));
const sfxTick = () => tone(1900, 0.06, {decay: 0.012, harmonics: [1, 0.5]});
const sfxRustle = () =>
  env(hp(lp(noise(0.8, 21), 3500), 600), (t, d) => {
    const burst = 0.5 + 0.5 * Math.sin(TAU * 9 * t) * Math.sin(TAU * 3.3 * t);
    return burst * Math.sin((Math.PI * t) / d);
  });
function sfxSnore() {
  const out = buf(2.6);
  for (let k = 0; k < 2; k++) {
    const n = env(lp(noise(1.1, 40 + k), 380), (t, d) => Math.sin((Math.PI * t) / d) ** 1.5);
    add(out, n, 0.1 + k * 1.25, 1);
  }
  return out;
}
function sfxSparkle() {
  const out = buf(1.0);
  [1318, 1568, 1976, 2349, 2637].forEach((f, i) => {
    add(out, tone(f, 0.45, {decay: 0.09, harmonics: [1, 0.2]}), i * 0.07, 0.6);
  });
  return out;
}
function sfxChime() {
  const out = buf(1.6);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    add(out, tone(f, 1.2, {decay: 0.35, harmonics: [1, 0.3, 0.1]}), i * 0.12, 0.7);
  });
  return out;
}
const sfxZip = () => tone(300, 0.22, {sweepTo: 1400, decay: 0.12, harmonics: [1, 0.2]});

/* ---------------------------- MUSIK ---------------------------- */
function musicLoop() {
  const bpm = 84;
  const beat = 60 / bpm;
  const bars = 8;
  const out = buf(bars * 4 * beat);
  const r = rng(99);
  const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  // Cmaj7 | Am7 | Dm7 | G7  (masing-masing 2 bar)
  const chords = [
    {root: 48, notes: [60, 64, 67, 71]},
    {root: 45, notes: [57, 60, 64, 67]},
    {root: 50, notes: [62, 65, 69, 72]},
    {root: 43, notes: [59, 62, 65, 67]},
  ];
  for (let b = 0; b < bars; b++) {
    const ch = chords[Math.floor(b / 2)];
    const t0 = b * 4 * beat;
    // pad piano listrik: dipetik di beat 1 dan 3 (agak lembut)
    [0, 2].forEach((bt) => {
      ch.notes.forEach((m, i) => {
        const strum = i * 0.018;
        const n = tone(hz(m), 1.6 * beat, {
          harmonics: [1, 0.35, 0.12, 0.05],
          attack: 0.012,
          decay: 0.55,
          vibrato: 1,
        });
        add(out, lp(n, 2600), t0 + bt * beat + strum, 0.16);
      });
    });
    // bass
    [0, 1.5, 2, 3.25].forEach((bt) => {
      add(out, tone(hz(ch.root), 0.9 * beat, {harmonics: [1, 0.25], attack: 0.01, decay: 0.22}), t0 + bt * beat, 0.3);
    });
    // melodi pentatonik sederhana
    const mel = [76, 79, 81, 79, 72, 74, 76, 72];
    const pat = [0.5, 1.25, 2.5, 3.25];
    pat.forEach((bt, i) => {
      if ((b + i) % 2 === 0) {
        const m = mel[(b * 3 + i) % mel.length];
        add(out, lp(tone(hz(m), 0.9 * beat, {harmonics: [1, 0.2], attack: 0.01, decay: 0.3}), 3000), t0 + bt * beat, 0.09);
      }
    });
    // drum lo-fi
    for (let k = 0; k < 4; k++) {
      const tb = t0 + k * beat;
      if (k === 0 || k === 2) add(out, tone(110, 0.25, {sweepTo: 45, decay: 0.07, harmonics: [1]}), tb, 0.42);
      if (k === 1 || k === 3) add(out, env(hp(lp(noise(0.2, 70 + b + k), 5000), 900), (t) => Math.exp(-t / 0.05)), tb, 0.22);
      const swing = k % 2 === 0 ? 0 : 0.03;
      add(out, env(hp(noise(0.06, 300 + b * 4 + k), 6500), (t) => Math.exp(-t / 0.015)), tb + beat / 2 + swing, 0.1 * (0.7 + r() * 0.5));
    }
  }
  // desis kaset halus
  const hiss = env(lp(noise(out.length / SR, 77), 6000), () => 0.003);
  add(out, hiss, 0);
  // crossfade ujung supaya loop mulus
  const fade = Math.floor(0.04 * SR);
  for (let i = 0; i < fade; i++) {
    out[i] *= i / fade;
    out[out.length - 1 - i] *= i / fade;
  }
  return lp(out, 9000);
}

export function synthAll(force = false): string[] {
  const made: string[] = [];
  const jobs: [string, () => Float32Array, number][] = [
    [path.join(P.publicSfx, 'alarm.wav'), sfxAlarm, 0.85],
    [path.join(P.publicSfx, 'whoosh.wav'), sfxWhoosh, 0.8],
    [path.join(P.publicSfx, 'pop.wav'), sfxPop, 0.8],
    [path.join(P.publicSfx, 'ding.wav'), sfxDing, 0.7],
    [path.join(P.publicSfx, 'boing.wav'), sfxBoing, 0.8],
    [path.join(P.publicSfx, 'thud.wav'), sfxThud, 0.9],
    [path.join(P.publicSfx, 'click.wav'), sfxClick, 0.8],
    [path.join(P.publicSfx, 'tick.wav'), sfxTick, 0.7],
    [path.join(P.publicSfx, 'rustle.wav'), sfxRustle, 0.7],
    [path.join(P.publicSfx, 'snore.wav'), sfxSnore, 0.6],
    [path.join(P.publicSfx, 'sparkle.wav'), sfxSparkle, 0.7],
    [path.join(P.publicSfx, 'chime.wav'), sfxChime, 0.7],
    [path.join(P.publicSfx, 'zip.wav'), sfxZip, 0.7],
    [P.music, musicLoop, 0.7],
  ];
  for (const [file, fn, gain] of jobs) {
    if (!force && fs.existsSync(file)) continue;
    writeWav(file, fn(), gain);
    made.push(path.basename(file));
  }
  return made;
}

if (require.main === module) {
  const made = synthAll(true);
  console.log('Dibuat:', made.join(', '));
}
