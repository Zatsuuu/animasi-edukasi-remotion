import React from 'react';
import {COLORS, FONT_MONO, FONT_SANS, VIDEO} from '../../config/theme';
import {clamp, ease, lerp} from '../../lib/ease';

/** 0→1 dengan sedikit overshoot, dimulai pada detik `at`. */
export const pop = (t: number, at: number, dur = 0.38) => ease.back(clamp((t - at) / dur));
export const fade = (t: number, at: number, dur = 0.25) => clamp((t - at) / dur);
/** muncul pada `at`, hilang pada `until` */
export const window01 = (t: number, at: number, until: number, dur = 0.25) =>
  clamp((t - at) / dur) * (1 - clamp((t - until) / dur));

export const Badge: React.FC<{t: number}> = ({t}) => (
  <div
    style={{
      position: 'absolute',
      right: 48,
      top: 232,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '10px 20px 10px 12px',
      borderRadius: 999,
      background: 'rgba(14,16,22,0.62)',
      fontFamily: FONT_SANS,
      fontWeight: 800,
      fontSize: 27,
      color: '#fff',
      opacity: fade(t, 0.4, 0.5),
    }}
  >
    <span
      style={{
        width: 38,
        height: 38,
        borderRadius: 12,
        background: COLORS.yellow,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <svg width="24" height="24" viewBox="0 0 24 24">
        <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" fill={COLORS.ink} />
      </svg>
    </span>
    fakta<span style={{color: COLORS.yellow}}>menarik</span>
  </div>
);

export type TitlePart = {t: string; hl?: boolean};

/** Judul atas: putih tebal dengan kata kunci kuning (seperti video referensi). */
export const TitleBar: React.FC<{t: number; parts: TitlePart[]; at: number; until?: number}> = ({t, parts, at, until = 1e9}) => {
  const v = window01(t, at, until, 0.3);
  if (v <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 56,
        right: 56,
        top: 110,
        opacity: v,
        transform: `translateY(${(1 - ease.out(v)) * -28}px)`,
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: 58,
        lineHeight: 1.12,
        color: '#fff',
        letterSpacing: -1,
        textShadow: '0 4px 18px rgba(0,0,0,0.55), 0 2px 0 rgba(0,0,0,0.4)',
      }}
    >
      {parts.map((p, i) => (
        <span key={i} style={{color: p.hl ? COLORS.yellow : '#fff'}}>
          {p.t}
        </span>
      ))}
    </div>
  );
};

/** Label kecil seperti pada video referensi. Opsional garis penunjuk ke titik (px). */
export const Chip: React.FC<{
  x: number;
  y: number;
  text: string;
  t: number;
  at: number;
  until?: number;
  tone?: 'dark' | 'yellow' | 'blue' | 'green' | 'red';
  size?: number;
  target?: {x: number; y: number};
}> = ({x, y, text, t, at, until = 1e9, tone = 'dark', size = 34, target}) => {
  const v = window01(t, at, until, 0.22);
  if (v <= 0) return null;
  const s = pop(t, at) * (1 - clamp((t - until) / 0.22));
  const bg = {dark: 'rgba(14,16,22,0.86)', yellow: COLORS.yellow, blue: COLORS.blue, green: COLORS.green, red: COLORS.red}[tone];
  const fg = tone === 'dark' || tone === 'red' ? '#fff' : COLORS.ink;
  return (
    <>
      {target && (
        <svg width={VIDEO.width} height={VIDEO.height} style={{position: 'absolute', left: 0, top: 0, opacity: v, pointerEvents: 'none'}}>
          <line x1={x} y1={y} x2={lerp(x, target.x, s)} y2={lerp(y, target.y, s)} stroke={'#fff'} strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={lerp(x, target.x, s)} cy={lerp(y, target.y, s)} r={9 * s} fill={'#fff'} />
        </svg>
      )}
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          transform: `translate(-50%,-50%) scale(${Math.max(0.01, s)})`,
          opacity: v,
          padding: '10px 26px 12px',
          borderRadius: 999,
          background: bg,
          color: fg,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: size,
          whiteSpace: 'nowrap',
          boxShadow: '0 8px 22px rgba(0,0,0,0.35)',
        }}
      >
        {text}
      </div>
    </>
  );
};

/** Kartu info bergaya monospace (seperti kartu "SATU PENELITIAN" di referensi). */
export const InfoCard: React.FC<{
  t: number;
  at: number;
  until?: number;
  title: string;
  bullets: string[];
  foot?: string;
  x?: number;
  y?: number;
  w?: number;
}> = ({t, at, until = 1e9, title, bullets, foot, x = 56, y = 330, w = 600}) => {
  const v = window01(t, at, until, 0.3);
  if (v <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        opacity: v,
        transform: `translateX(${(1 - ease.out(v)) * -60}px)`,
        padding: '22px 28px 24px',
        borderRadius: 24,
        background: 'rgba(14,16,22,0.88)',
        boxShadow: '0 12px 34px rgba(0,0,0,0.4)',
        fontFamily: FONT_MONO,
        color: '#E8EAF0',
      }}
    >
      <div style={{color: COLORS.yellow, fontWeight: 700, fontSize: 25, letterSpacing: 1.5, marginBottom: 14}}>{title}</div>
      {bullets.map((b, i) => {
        const bv = fade(t, at + 0.3 + i * 0.35, 0.3);
        return (
          <div key={i} style={{display: 'flex', gap: 14, fontSize: 28, fontWeight: 500, lineHeight: 1.35, marginBottom: 8, opacity: bv, transform: `translateY(${(1 - bv) * 10}px)`}}>
            <span style={{width: 14, height: 14, borderRadius: 7, background: COLORS.green, marginTop: 11, flex: '0 0 auto'}} />
            <span>{b}</span>
          </div>
        );
      })}
      {foot && <div style={{marginTop: 10, fontSize: 21, color: 'rgba(255,255,255,0.45)'}}>{foot}</div>}
    </div>
  );
};

/* ---------------------------- ikon SVG ---------------------------- */
export const IconClock: React.FC<{size?: number; color?: string; hand?: number}> = ({size = 120, color = COLORS.yellow, hand = 0}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="42" fill="#fff" stroke={color} strokeWidth="9" />
    {Array.from({length: 12}).map((_, i) => (
      <line key={i} x1="50" y1="14" x2="50" y2={i % 3 === 0 ? 24 : 19} stroke="#2A2D36" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
    ))}
    <line x1="50" y1="50" x2="50" y2="28" stroke="#E5484D" strokeWidth="5" strokeLinecap="round" transform={`rotate(${hand} 50 50)`} />
    <line x1="50" y1="50" x2="50" y2="34" stroke="#2A2D36" strokeWidth="6" strokeLinecap="round" transform={`rotate(${hand / 12 + 140} 50 50)`} />
    <circle cx="50" cy="50" r="5" fill="#2A2D36" />
  </svg>
);

export const IconPhone: React.FC<{size?: number; off?: boolean}> = ({size = 120, off}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="28" y="10" width="44" height="80" rx="9" fill="#1B1F2A" stroke="#6EC1FF" strokeWidth="5" />
    <rect x="33" y="18" width="34" height="58" rx="4" fill="#BFE6FF" />
    <circle cx="50" cy="83" r="3" fill="#6EC1FF" />
    {off && <line x1="14" y1="86" x2="86" y2="14" stroke="#FF5D6C" strokeWidth="9" strokeLinecap="round" />}
  </svg>
);

export const IconBed: React.FC<{size?: number}> = ({size = 120}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x="8" y="30" width="7" height="46" rx="3" fill="#8A5A3A" />
    <rect x="8" y="56" width="84" height="16" rx="5" fill="#CFE2F4" />
    <rect x="85" y="46" width="7" height="30" rx="3" fill="#8A5A3A" />
    <rect x="16" y="44" width="22" height="13" rx="6" fill="#fff" />
    <rect x="34" y="48" width="52" height="14" rx="6" fill="#F29A4B" />
    <text x="62" y="30" fontSize="20" fontWeight="800" fill="#9B8CFF" fontFamily="sans-serif">Z</text>
    <text x="74" y="20" fontSize="14" fontWeight="800" fill="#9B8CFF" fontFamily="sans-serif">z</text>
  </svg>
);

export const IconMoon: React.FC<{size?: number}> = ({size = 90}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M62 10a40 40 0 1 0 28 66A34 34 0 0 1 62 10z" fill="#EDEBFF" />
  </svg>
);
export const IconSun: React.FC<{size?: number}> = ({size = 90}) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="20" fill={COLORS.yellow} />
    {Array.from({length: 8}).map((_, i) => (
      <line key={i} x1="50" y1="12" x2="50" y2="24" stroke={COLORS.yellow} strokeWidth="7" strokeLinecap="round" transform={`rotate(${i * 45} 50 50)`} />
    ))}
  </svg>
);

/** Jam digital besar (adegan larut malam & sirkadian). */
export const DigitalClock: React.FC<{
  t: number;
  at: number;
  until?: number;
  time: string;
  label: string;
  tone?: 'night' | 'day';
  x?: number;
  y?: number;
}> = ({t, at, until = 1e9, time, label, tone = 'night', x = 540, y = 360}) => {
  const v = window01(t, at, until, 0.25);
  if (v <= 0) return null;
  const s = pop(t, at);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%,-50%) scale(${Math.max(0.01, s)})`,
        opacity: v,
        padding: '18px 40px 20px',
        borderRadius: 30,
        background: tone === 'night' ? 'rgba(10,14,40,0.9)' : 'rgba(255,248,230,0.95)',
        border: `4px solid ${tone === 'night' ? COLORS.purple : COLORS.orange}`,
        boxShadow: '0 14px 36px rgba(0,0,0,0.4)',
        textAlign: 'center',
        fontFamily: FONT_MONO,
      }}
    >
      <div style={{fontSize: 88, fontWeight: 700, color: tone === 'night' ? '#D8D2FF' : COLORS.ink, letterSpacing: 4, lineHeight: 1}}>{time}</div>
      <div style={{fontSize: 26, fontWeight: 700, letterSpacing: 3, color: tone === 'night' ? COLORS.red : COLORS.orange, marginTop: 8}}>{label}</div>
    </div>
  );
};

/** Efek teks komik besar (BRRRING!, Zzz, dll). */
export const Burst: React.FC<{t: number; at: number; until: number; text: string; x: number; y: number; color?: string; size?: number; rot?: number}> = ({
  t, at, until, text, x, y, color = COLORS.red, size = 120, rot = -8,
}) => {
  const v = window01(t, at, until, 0.12);
  if (v <= 0) return null;
  const s = pop(t, at, 0.3);
  const shake = Math.sin(t * 60) * 5 * v;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%,-50%) rotate(${rot + shake}deg) scale(${Math.max(0.01, s)})`,
        opacity: v,
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: size,
        color,
        WebkitTextStroke: '8px #fff',
        paintOrder: 'stroke fill',
        textShadow: '0 10px 0 rgba(0,0,0,0.25)',
        letterSpacing: 2,
      }}
    >
      {text}
    </div>
  );
};

/** Huruf Z melayang untuk tidur / mengantuk. */
export const Zzz: React.FC<{t: number; at: number; until: number; x: number; y: number; scale?: number}> = ({t, at, until, x, y, scale = 1}) => {
  const v = window01(t, at, until, 0.4);
  if (v <= 0) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const ph = ((t - at) * 0.55 + i / 3) % 1;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x + ph * 90 * scale + Math.sin(ph * 6 + i) * 10,
              top: y - ph * 190 * scale,
              opacity: v * Math.sin(ph * Math.PI),
              transform: `scale(${(0.6 + ph * 0.9) * scale}) rotate(${-10 + ph * 20}deg)`,
              fontFamily: FONT_SANS,
              fontWeight: 800,
              fontSize: 90,
              color: '#E6E1FF',
              WebkitTextStroke: '5px #6A5ACD',
              paintOrder: 'stroke fill',
            }}
          >
            Z
          </div>
        );
      })}
    </>
  );
};

export const Flash: React.FC<{amount: number}> = ({amount}) =>
  amount > 0.01 ? <div style={{position: 'absolute', inset: 0, background: '#fff', opacity: amount}} /> : null;

export const Vignette: React.FC<{strength?: number}> = ({strength = 0.4}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)`}} />
);
