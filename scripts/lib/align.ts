import type {AudioAnalysis, Segment} from './analyze';
import type {ScriptSentence} from './script';
import type {SubCue, SubWord} from './types';

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

const syllables = (w: string) => {
  const m = norm(w).match(/[aiueo]+/g);
  return Math.max(1, m ? m.length : 1);
};

const weightOf = (w: string) => syllables(w) + 0.45 + (/[,;:]$/.test(w) ? 0.0 : 0);

/* ------------------------------------------------------------------ */
/* 1) PERKIRAAN dari jeda audio (dipakai jika Whisper tidak tersedia)   */
/* ------------------------------------------------------------------ */
export function estimateWordTimings(
  sentences: ScriptSentence[],
  analysis: AudioAnalysis,
): SubWord[] {
  const segs = analysis.segments;
  if (!segs.length) throw new Error('Tidak ada suara terdeteksi pada audio.');
  // jam "waktu ucap" kumulatif: jumlah durasi segmen suara
  const cum: number[] = [0];
  for (const s of segs) cum.push(cum[cum.length - 1] + (s.end - s.start));
  const totalSpeech = cum[cum.length - 1];

  const speechClockToTime = (c: number): number => {
    for (let i = 0; i < segs.length; i++) {
      if (c <= cum[i + 1] + 1e-9) return segs[i].start + Math.max(0, c - cum[i]);
    }
    return segs[segs.length - 1].end;
  };

  // bobot kalimat
  const sw = sentences.map((s) => s.words.reduce((a, w) => a + weightOf(w), 0));
  const totalW = sw.reduce((a, b) => a + b, 0);
  const sCum: number[] = [];
  sw.reduce((a, b) => (sCum.push(a + b), a + b), 0);

  // kandidat batas kalimat = celah antar segmen
  type Gap = {i: number; c: number; dur: number}; // setelah segmen i
  const gaps: Gap[] = [];
  for (let i = 0; i < segs.length - 1; i++) {
    gaps.push({i, c: cum[i + 1], dur: segs[i + 1].start - segs[i].end});
  }

  const S = sentences.length;
  const boundaries = S - 1; // batas antar kalimat
  const sigma = totalSpeech * 0.04;
  const INF = 1e18;
  // dp[b][g] = biaya terbaik bila batas ke-b memakai gap g
  const dp: number[][] = Array.from({length: boundaries}, () =>
    new Array(gaps.length).fill(INF),
  );
  const prev: number[][] = Array.from({length: boundaries}, () =>
    new Array(gaps.length).fill(-1),
  );
  const cost = (b: number, g: number) => {
    const predicted = (sCum[b] / totalW) * totalSpeech;
    const e = (gaps[g].c - predicted) / sigma;
    return e * e - 3 * Math.min(gaps[g].dur, 1.3);
  };
  for (let g = 0; g < gaps.length; g++) dp[0][g] = cost(0, g);
  for (let b = 1; b < boundaries; b++) {
    for (let g = b; g < gaps.length; g++) {
      for (let h = 0; h < g; h++) {
        if (dp[b - 1][h] >= INF) continue;
        const v = dp[b - 1][h] + cost(b, g);
        if (v < dp[b][g]) {
          dp[b][g] = v;
          prev[b][g] = h;
        }
      }
    }
  }
  let bestG = -1;
  let best = INF;
  for (let g = 0; g < gaps.length; g++) {
    if (dp[boundaries - 1][g] < best) {
      best = dp[boundaries - 1][g];
      bestG = g;
    }
  }
  if (bestG < 0) throw new Error('Penyelarasan kalimat gagal.');
  const chosen: number[] = new Array(boundaries);
  for (let b = boundaries - 1, g = bestG; b >= 0; b--) {
    chosen[b] = g;
    g = prev[b][g];
  }

  // rentang waktu-ucap per kalimat
  const sentenceRange: {c0: number; c1: number}[] = [];
  for (let s = 0; s < S; s++) {
    const c0 = s === 0 ? 0 : gaps[chosen[s - 1]].c;
    const c1 = s === S - 1 ? totalSpeech : gaps[chosen[s]].c;
    sentenceRange.push({c0, c1});
  }

  const out: SubWord[] = [];
  sentences.forEach((sen, si) => {
    const {c0, c1} = sentenceRange[si];
    const ws = sen.words.map(weightOf);
    const wsum = ws.reduce((a, b) => a + b, 0);
    let acc = 0;
    sen.words.forEach((w, wi) => {
      const a = c0 + ((c1 - c0) * acc) / wsum;
      acc += ws[wi];
      const b = c0 + ((c1 - c0) * acc) / wsum;
      let start = speechClockToTime(a + 1e-6);
      let end = speechClockToTime(b - 1e-6);
      // kata yang melewati jeda: pangkas sampai akhir segmen tempat ia mulai
      const seg = segs.find((s) => start >= s.start - 1e-6 && start <= s.end + 1e-6);
      if (seg && end > seg.end + 0.05) end = seg.end;
      if (end < start + 0.05) end = start + 0.05;
      out.push({text: w, start: r3(start), end: r3(end), sentence: si});
    });
  });
  return fixMonotonic(out);
}

/* ------------------------------------------------------------------ */
/* 2) Selaraskan teks naskah dengan kata hasil Whisper                  */
/* ------------------------------------------------------------------ */
export type WhisperWord = {text: string; start: number; end: number};

function lev(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({length: n + 1}, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n];
}

const sim = (a: string, b: string) => {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return 0;
  return 1 - lev(x, y) / Math.max(x.length, y.length);
};

export function alignScriptToWhisper(
  sentences: ScriptSentence[],
  wwords: WhisperWord[],
): {words: SubWord[]; score: number} {
  const flat: {text: string; sentence: number}[] = [];
  sentences.forEach((s) => s.words.forEach((w) => flat.push({text: w, sentence: s.id})));
  const n = flat.length;
  const m = wwords.length;
  const GAP = -0.45;
  const H: number[][] = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  const T: number[][] = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    H[i][0] = i * GAP;
    T[i][0] = 1;
  }
  for (let j = 1; j <= m; j++) {
    H[0][j] = j * GAP;
    T[0][j] = 2;
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const s = sim(flat[i - 1].text, wwords[j - 1].text);
      const diag = H[i - 1][j - 1] + (s >= 0.5 ? s : -0.6);
      const up = H[i - 1][j] + GAP;
      const left = H[i][j - 1] + GAP;
      if (diag >= up && diag >= left) {
        H[i][j] = diag;
        T[i][j] = 0;
      } else if (up >= left) {
        H[i][j] = up;
        T[i][j] = 1;
      } else {
        H[i][j] = left;
        T[i][j] = 2;
      }
    }
  }
  const match: (number | null)[] = new Array(n).fill(null);
  let i = n;
  let j = m;
  let matched = 0;
  while (i > 0 || j > 0) {
    const t = i === 0 ? 2 : j === 0 ? 1 : T[i][j];
    if (t === 0) {
      if (sim(flat[i - 1].text, wwords[j - 1].text) >= 0.5) {
        match[i - 1] = j - 1;
        matched++;
      }
      i--;
      j--;
    } else if (t === 1) i--;
    else j--;
  }
  const score = matched / Math.max(n, 1);

  // beri waktu: kata cocok memakai waktu Whisper, sisanya diinterpolasi
  const out: SubWord[] = flat.map((f, idx) => {
    const mj = match[idx];
    return {
      text: f.text,
      sentence: f.sentence,
      start: mj !== null ? wwords[mj].start : NaN,
      end: mj !== null ? wwords[mj].end : NaN,
    };
  });
  for (let k = 0; k < out.length; ) {
    if (!Number.isNaN(out[k].start)) {
      k++;
      continue;
    }
    let e = k;
    while (e < out.length && Number.isNaN(out[e].start)) e++;
    const left = k > 0 ? out[k - 1].end : 0;
    const right = e < out.length ? out[e].start : left + 0.3 * (e - k);
    const span = Math.max(0.05 * (e - k), right - left);
    const wsum = out.slice(k, e).reduce((a, w) => a + weightOf(w.text), 0);
    let acc = 0;
    for (let q = k; q < e; q++) {
      const w = weightOf(out[q].text);
      out[q].start = left + (span * acc) / wsum;
      acc += w;
      out[q].end = left + (span * acc) / wsum;
    }
    k = e;
  }
  return {words: fixMonotonic(out.map((w) => ({...w, start: r3(w.start), end: r3(w.end)}))), score};
}

/** Whisper-only: tanpa naskah, kelompokkan token menjadi kata + kalimat. */
export function wordsFromWhisperOnly(wwords: WhisperWord[]): SubWord[] {
  let sentence = 0;
  const out: SubWord[] = [];
  wwords.forEach((w, i) => {
    out.push({text: w.text, start: r3(w.start), end: r3(w.end), sentence});
    const next = wwords[i + 1];
    if (/[.!?]$/.test(w.text) && next && next.start - w.end > 0.2) sentence++;
  });
  return fixMonotonic(out);
}

function fixMonotonic(words: SubWord[]): SubWord[] {
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (i > 0 && w.start < words[i - 1].end) w.start = words[i - 1].end;
    if (w.end < w.start + 0.04) w.end = r3(w.start + 0.04);
  }
  return words;
}

const r3 = (x: number) => Math.round(x * 1000) / 1000;

/* ------------------------------------------------------------------ */
/* 3) Potong menjadi cue tampilan (maks 2 baris, gaya TikTok)           */
/* ------------------------------------------------------------------ */
export function buildCues(words: SubWord[], maxChars = 34, maxWords = 6): SubCue[] {
  const cues: SubCue[] = [];
  let from = 0;
  const flush = (to: number) => {
    if (to < from) return;
    const slice = words.slice(from, to + 1);
    cues.push({
      id: cues.length,
      start: slice[0].start,
      end: slice[slice.length - 1].end,
      sentence: slice[0].sentence,
      from,
      to,
      text: slice.map((w) => w.text).join(' '),
    });
    from = to + 1;
  };
  for (let i = 0; i < words.length; i++) {
    const cnt = i - from + 1;
    const chars = words.slice(from, i + 1).reduce((a, w) => a + w.text.length + 1, -1);
    const next = words[i + 1];
    const endsSentence = !next || next.sentence !== words[i].sentence;
    const punct = /[,;:.!?…]$/.test(words[i].text);
    const gap = next ? next.start - words[i].end : 0;
    const tooLong = next && chars + next.text.length + 1 > maxChars;
    if (
      endsSentence ||
      cnt >= maxWords ||
      tooLong ||
      (punct && cnt >= 3) ||
      (gap > 0.45 && cnt >= 2)
    ) {
      flush(i);
    }
  }
  // gabungkan cue 1 kata dengan tetangganya bila satu kalimat
  for (let i = cues.length - 1; i > 0; i--) {
    const c = cues[i];
    if (c.to === c.from && cues[i - 1].sentence === c.sentence) {
      const p = cues[i - 1];
      const merged = words.slice(p.from, c.to + 1).reduce((a, w) => a + w.text.length + 1, -1);
      if (merged <= maxChars + 6) {
        p.to = c.to;
        p.end = c.end;
        p.text = words.slice(p.from, p.to + 1).map((w) => w.text).join(' ');
        cues.splice(i, 1);
      }
    }
  }
  cues.forEach((c, i) => (c.id = i));
  return cues;
}

export function toSrt(cues: SubCue[]): string {
  const f = (t: number) => {
    const ms = Math.round(t * 1000);
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const x = ms % 1000;
    const p = (v: number, l = 2) => String(v).padStart(l, '0');
    return `${p(h)}:${p(m)}:${p(s)},${p(x, 3)}`;
  };
  return (
    cues.map((c, i) => `${i + 1}\n${f(c.start)} --> ${f(c.end)}\n${c.text}\n`).join('\n') + '\n'
  );
}

export type {Segment};
