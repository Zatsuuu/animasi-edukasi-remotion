import React from 'react';
import {AbsoluteFill} from 'remotion';
import {COLORS, FONT_SANS, SUBTITLE, VIDEO} from '../../config/theme';
import {clamp, ease} from '../../lib/ease';
import {CUES, WORDS} from '../../lib/timeline';

/**
 * Subtitle gaya video referensi: kotak gelap membulat, teks putih tebal,
 * kata yang sedang diucapkan berwarna kuning, kata berikutnya redup. Maks 2 baris.
 */
export const Subtitles: React.FC<{t: number}> = ({t}) => {
  // cue aktif: bertahan sampai cue berikutnya mulai (maks 0.35 dtk setelah selesai)
  let idx = -1;
  for (let i = 0; i < CUES.length; i++) {
    if (t >= CUES[i].start - 0.04) idx = i;
    else break;
  }
  if (idx < 0) return null;
  const cue = CUES[idx];
  if (t > cue.end + 0.35) return null;

  const words = WORDS.slice(cue.from, cue.to + 1);
  const enter = ease.out(clamp((t - (cue.start - 0.04)) / 0.12));
  const exit = 1 - clamp((t - (cue.end + 0.2)) / 0.15);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: SUBTITLE.centerY * VIDEO.height,
          transform: `translateY(-50%) translateY(${(1 - enter) * 16}px) scale(${0.96 + 0.04 * enter})`,
          opacity: enter * exit,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            maxWidth: SUBTITLE.maxWidth,
            padding: '20px 34px 22px',
            borderRadius: 34,
            background: COLORS.inkSoft,
            boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
            textAlign: 'center',
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: SUBTITLE.fontSize,
            lineHeight: 1.18,
            letterSpacing: -0.5,
            WebkitTextStroke: '0px',
          }}
        >
          {words.map((w, i) => {
            const spoken = t >= w.start;
            const current = t >= w.start && t < w.end + 0.04;
            const color = current ? COLORS.yellow : spoken ? COLORS.white : COLORS.dim;
            const pop = current ? 1 + 0.07 * Math.sin(clamp((t - w.start) / 0.18) * Math.PI) : 1;
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  color,
                  marginRight: i < words.length - 1 ? '0.26em' : 0,
                  transform: `scale(${pop})`,
                  textShadow: current ? '0 0 18px rgba(255,216,74,0.45)' : '0 2px 0 rgba(0,0,0,0.35)',
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
