export type SubWord = {
  text: string;
  /** detik */
  start: number;
  end: number;
  /** indeks kalimat naskah */
  sentence: number;
};

export type SubCue = {
  id: number;
  start: number;
  end: number;
  sentence: number;
  /** indeks ke array words */
  from: number;
  to: number;
  text: string;
};

export type SubtitleFile = {
  meta: {
    /** "whisper" = timestamp dari Whisper; "estimated" = perkiraan dari analisis jeda audio */
    source: 'whisper' | 'estimated';
    model?: string;
    textSource: 'script' | 'whisper';
    audioDuration: number;
    generatedAt: string;
    note: string;
  };
  words: SubWord[];
  cues: SubCue[];
};

export type AudioInfo = {
  fps: number;
  duration: number;
  durationInFrames: number;
  firstSpeech: number;
  lastSpeech: number;
};
