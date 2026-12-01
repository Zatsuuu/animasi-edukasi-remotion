import {decodeMonoF32} from './util';

export type Segment = {start: number; end: number};

export type AudioAnalysis = {
  hop: number; // detik per sampel envelope (0.01)
  db: Float32Array; // level dB per hop
  segments: Segment[]; // segmen suara (detik)
  threshold: number;
};

/** Analisis energi untuk menemukan bagian yang benar-benar diucapkan. */
export function analyzeSpeech(file: string): AudioAnalysis {
  const sr = 16000;
  const pcm = decodeMonoF32(file, sr);
  const hopN = sr / 100;
  const frames = Math.floor(pcm.length / hopN);
  const db = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let j = 0; j < hopN; j++) {
      const v = pcm[i * hopN + j];
      s += v * v;
    }
    db[i] = 10 * Math.log10(s / hopN + 1e-10);
  }
  const sorted = Array.from(db).sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const threshold = Math.max(p95 - 30, -62);
  // segmentasi + tutup celah pendek (< 0.12 s)
  const raw: Segment[] = [];
  let cur: Segment | null = null;
  for (let i = 0; i < frames; i++) {
    const t = i / 100;
    if (db[i] > threshold) {
      if (!cur) cur = {start: t, end: t + 0.01};
      else cur.end = t + 0.01;
    } else if (cur && t - cur.end > 0.12) {
      raw.push(cur);
      cur = null;
    }
  }
  if (cur) raw.push(cur);
  const segments = raw.filter((s) => s.end - s.start > 0.06);
  return {hop: 0.01, db, segments, threshold};
}

/** Envelope amplitudo 0..1 per frame video (untuk sinkron bibir karakter). */
export function frameEnvelope(file: string, fps: number, durationSec: number) {
  const sr = 16000;
  const pcm = decodeMonoF32(file, sr);
  const total = Math.ceil(durationSec * fps);
  const out: number[] = [];
  const per = sr / fps;
  for (let f = 0; f < total; f++) {
    const a = Math.floor(f * per);
    const b = Math.min(pcm.length, Math.floor((f + 1) * per));
    let s = 0;
    for (let i = a; i < b; i++) s += pcm[i] * pcm[i];
    const rms = Math.sqrt(s / Math.max(1, b - a));
    out.push(rms);
  }
  const sorted = [...out].sort((x, y) => x - y);
  const ref = sorted[Math.floor(sorted.length * 0.97)] || 1;
  // normalisasi + haluskan sedikit
  const norm = out.map((v) => Math.min(1, v / ref));
  const sm = norm.map((v, i) => {
    const p = norm[i - 1] ?? v;
    const n = norm[i + 1] ?? v;
    return Math.round(((p + 2 * v + n) / 4) * 1000) / 1000;
  });
  return sm;
}
