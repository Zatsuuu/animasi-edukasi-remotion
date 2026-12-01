import fs from 'node:fs';
import {P} from './util';

export type ScriptSentence = {id: number; text: string; words: string[]};

/**
 * Membaca bagian "NASKAH FULL UNTUK ELEVENLABS V3" dari file TXT, membuang
 * audio tag seperti [curiously] / [sighs], lalu memecahnya menjadi kalimat.
 */
export function parseScript(file = P.inputScript): ScriptSentence[] {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');
  const headerIdx = lines.findIndex((l) => /NASKAH FULL UNTUK ELEVENLABS/i.test(l));
  if (headerIdx < 0) {
    throw new Error('Bagian "NASKAH FULL UNTUK ELEVENLABS V3" tidak ditemukan di TXT.');
  }
  // lewati garis "====" setelah judul bagian
  let i = headerIdx + 1;
  while (i < lines.length && /^=+$/.test(lines[i].trim())) i++;
  const body: string[] = [];
  for (; i < lines.length; i++) {
    if (/^=+$/.test(lines[i].trim())) break;
    body.push(lines[i]);
  }
  const paragraphs = body
    .join('\n')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n/g, ' ').trim())
    .filter(Boolean);
  const firstTag = paragraphs.findIndex((p) => p.startsWith('['));
  const spoken = paragraphs.slice(firstTag < 0 ? 0 : firstTag);

  const sentences: string[] = [];
  for (const para of spoken) {
    const clean = para
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // pecah di . ! ? kecuali elipsis "..."
    const parts = clean.split(/(?<=[.!?])(?<!\.\.\.)\s+/).map((s) => s.trim());
    for (const s of parts) if (s) sentences.push(s);
  }
  return sentences.map((text, id) => ({
    id,
    text,
    words: text.split(/\s+/).filter(Boolean),
  }));
}
