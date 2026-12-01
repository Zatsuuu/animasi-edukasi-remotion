import React from 'react';
import {COLORS, FONT_MONO, FONT_SANS, VIDEO} from '../config/theme';
import {Badge, Burst, Chip, DigitalClock, Flash, IconBed, IconClock, IconMoon, IconPhone, IconSun, InfoCard, TitleBar, Vignette, Zzz, fade, pop, window01} from '../components/graphics/ui';
import {projectToScreen} from '../components/three/camera';
import {clamp, ease, trackNum} from '../lib/ease';
import {SCENES, sEnd, sStart, wEnd, wStart} from '../lib/timeline';
import type {Frame} from './director';

const w = wStart;

/** Titik waktu kilatan transisi (potongan adegan + perubahan pose besar). */
export const FLASH_CENTERS: number[] = [
  ...SCENES.slice(1).map((s) => s.start),
  sEnd(1) - 0.37,
  w(13, 3),
];

export function flashAmount(t: number): number {
  let a = 0;
  for (const c of FLASH_CENTERS) {
    const up = clamp((t - (c - 0.09)) / 0.09);
    const down = 1 - clamp((t - c) / 0.24);
    a = Math.max(a, t < c ? up * 0.9 : down * 0.9);
  }
  return a;
}

const fmtHour = (h: number) => {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.floor((h % 1) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};

const Spinner: React.FC<{x: number; y: number; t: number; v: number}> = ({x, y, t, v}) => (
  <svg width={110} height={110} viewBox="0 0 100 100" style={{position: 'absolute', left: x - 55, top: y - 55, opacity: v}}>
    <circle cx="50" cy="50" r="38" fill="rgba(14,16,22,0.7)" />
    <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="8" />
    <circle cx="50" cy="50" r="28" fill="none" stroke={COLORS.yellow} strokeWidth="8" strokeLinecap="round" strokeDasharray="44 140" transform={`rotate(${t * 140} 50 50)`} />
  </svg>
);

const BigTerm: React.FC<{t: number; at: number; until: number; text: string; y: number}> = ({t, at, until, text, y}) => {
  const v = window01(t, at, until, 0.25);
  if (v <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: v, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 124, letterSpacing: -2, lineHeight: 1}}>
      {text.split('').map((ch, i) => {
        const p = pop(t, at + i * 0.035, 0.35);
        const bob = Math.sin(t * 3 + i * 0.5) * 6;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              whiteSpace: 'pre',
              color: COLORS.yellow,
              WebkitTextStroke: '9px #15171C',
              paintOrder: 'stroke fill',
              transform: `translateY(${bob + (1 - p) * -60}px) scale(${Math.max(0.01, p)}) rotate(${(1 - p) * 20}deg)`,
              textShadow: '0 10px 0 rgba(0,0,0,0.3)',
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const PollCard: React.FC<{t: number; at: number; x: number; y: number; text: string; color: string; icon: React.ReactNode; highlight?: number}> = ({t, at, x, y, text, color, icon, highlight = 0}) => {
  const s = pop(t, at, 0.42);
  const v = fade(t, at, 0.15);
  if (v <= 0) return null;
  const pulse = 1 + highlight * 0.06 * Math.sin(t * 9);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 380,
        transform: `translate(-50%,-50%) scale(${Math.max(0.01, s) * pulse}) rotate(${(1 - s) * -8}deg)`,
        opacity: v,
        padding: '22px 22px 24px',
        borderRadius: 30,
        background: color,
        boxShadow: highlight ? `0 0 0 8px #fff, 0 16px 40px rgba(0,0,0,0.45)` : '0 16px 40px rgba(0,0,0,0.4)',
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: 33,
        lineHeight: 1.1,
        textAlign: 'center',
        color: COLORS.ink,
      }}
    >
      <div style={{display: 'flex', justifyContent: 'center', marginBottom: 6}}>{icon}</div>
      {text}
    </div>
  );
};

const IconTile: React.FC<{t: number; at: number; x: number; y: number; label: string; children: React.ReactNode}> = ({t, at, x, y, label, children}) => {
  const s = pop(t, at, 0.4);
  const v = fade(t, at, 0.15);
  if (v <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 300,
        transform: `translate(-50%,-50%) scale(${Math.max(0.01, s)})`,
        opacity: v,
        padding: '16px 10px 18px',
        borderRadius: 28,
        background: 'rgba(14,16,22,0.86)',
        boxShadow: '0 14px 34px rgba(0,0,0,0.4)',
        textAlign: 'center',
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: 32,
        color: '#fff',
      }}
    >
      <div style={{display: 'flex', justifyContent: 'center'}}>{children}</div>
      <div style={{marginTop: 4}}>{label}</div>
    </div>
  );
};

export const Overlays: React.FC<{f: Frame}> = ({f}) => {
  const t = f.t;
  const P = (v: [number, number, number] | {x: number; y: number; z: number}) =>
    projectToScreen(f.shot, Array.isArray(v) ? v : [v.x, v.y, v.z]);
  const head = P(f.anchors.head);
  const top = P(f.anchors.top);
  const CX = VIDEO.width / 2;
  const CY = 1255;
  const sc = f.scene;

  let body: React.ReactNode = null;

  if (sc === 1) {
    const a0 = w(0, 9);
    const alarmScr = P([3.9, 3.9, -2.2]);
    body = (
      <>
        <TitleBar t={t} at={0.5} until={sEnd(1)} parts={[{t: 'Alarm bunyi, tapi '}, {t: 'mata berat', hl: true}]} />
        <Zzz t={t} at={0.3} until={a0 + 0.3} x={head.x + 70} y={head.y - 70} />
        <Burst t={t} at={a0 + 0.05} until={sStart(1) + 0.9} text="BRRRING!" x={Math.min(Math.max(alarmScr.x, 300), 780)} y={Math.max(alarmScr.y - 130, 360)} size={118} />
        <Chip t={t} at={w(0, 12) + 0.25} until={sEnd(0)} x={CX} y={CY} text="ngantuk berat…" tone="yellow" size={40} />
        <Burst t={t} at={sStart(1) + 1.7} until={sStart(1) + 3.3} text="hhh…" x={head.x} y={head.y - 190} size={96} color="#FFFFFF" rot={4} />
      </>
    );
  } else if (sc === 2) {
    const s2 = sStart(2);
    const s3 = sStart(3);
    const brainScr = P([f.anchors.head.x, f.anchors.head.y + 1.45, f.anchors.head.z]);
    const clockScr = P([f.anchors.head.x + 1.1, f.anchors.head.y + 0.9, f.anchors.head.z - 1.4]);
    body = (
      <>
        <TitleBar t={t} at={s2} until={s3} parts={[{t: 'Ada alasan '}, {t: 'ilmiah', hl: true}]} />
        <TitleBar t={t} at={s3} parts={[{t: 'Jam biologis ', hl: true}, {t: 'tubuh'}]} />
        <Chip t={t} at={s2 + 1.6} until={s3 - 0.2} x={CX - 260} y={Math.max(brainScr.y - 90, 380)} text="otak" tone="yellow" target={{x: brainScr.x - 40, y: brainScr.y}} />
        <Chip t={t} at={w(3, 3) + 0.6} until={w(3, 8)} x={CX + 260} y={Math.max(clockScr.y - 130, 400)} text="jam biologis" tone="blue" target={clockScr} />
        <Chip t={t} at={w(3, 9)} x={CX} y={CY} text="RITME SIRKADIAN" tone="yellow" size={46} />
      </>
    );
  } else if (sc === 3) {
    const s4 = sStart(4);
    const s5 = sStart(5);
    body = (
      <>
        <TitleBar t={t} at={s4} until={s5} parts={[{t: 'Ritme '}, {t: 'sirkadian', hl: true}]} />
        <TitleBar t={t} at={s5} parts={[{t: 'Tidur terlalu '}, {t: 'malam', hl: true}, {t: '?'}]} />
        <Chip t={t} at={w(4, 7)} until={w(4, 9) + 0.6} x={CX} y={CY} text="waktunya ngantuk" tone="blue" size={40} />
        <Chip t={t} at={w(4, 11)} until={sEnd(4) + 0.5} x={CX} y={CY} text="siap beraktivitas" tone="green" size={40} />
        <DigitalClock t={t} at={w(5, 4)} until={w(5, 10)} time="02:00" label="TIDUR TERLALU MALAM" tone="night" x={CX} y={420} />
        <DigitalClock t={t} at={w(5, 12)} time="06:00" label="ALARM BUNYI" tone="day" x={CX} y={420} />
        <Zzz t={t} at={w(5, 5)} until={w(5, 11)} x={head.x + 80} y={head.y - 120} scale={0.9} />
      </>
    );
  } else if (sc === 4) {
    const s6 = sStart(6);
    const s7 = sStart(7);
    const s8 = sStart(8);
    const s9 = sStart(9);
    const brainScr = P([f.anchors.head.x, f.anchors.head.y + 1.45, f.anchors.head.z]);
    body = (
      <>
        <TitleBar t={t} at={s6} until={s7} parts={[{t: 'Apa itu '}, {t: 'sleep inertia', hl: true}, {t: '?'}]} />
        <TitleBar t={t} at={s7} until={s9} parts={[{t: 'Otak masih '}, {t: 'lambat', hl: true}]} />
        <TitleBar t={t} at={s9} parts={[{t: 'Otak minta '}, {t: 'waktu tambahan', hl: true}]} />
        <BigTerm t={t} at={w(6, 5)} until={s8 - 0.2} text="SLEEP INERTIA" y={CY - 80} />
        <Spinner x={brainScr.x + 190} y={brainScr.y + 10} t={t} v={window01(t, w(7, 4), s8, 0.3)} />
        <Chip t={t} at={w(7, 4)} until={s8} x={CX - 230} y={Math.max(brainScr.y - 110, 400)} text="otak: loading…" tone="dark" target={{x: brainScr.x - 60, y: brainScr.y}} />
        <Chip t={t} at={w(8, 3)} until={w(8, 6)} x={CX} y={CY} text="mata sudah terbuka" tone="green" size={40} />
        <Chip t={t} at={w(8, 6)} until={s9 - 0.1} x={CX} y={CY} text="tubuh masih berat" tone="red" size={40} />
        <Zzz t={t} at={w(9, 2)} until={sEnd(9) + 2} x={head.x + 90} y={top.y + 30} />
      </>
    );
  } else if (sc === 5) {
    const s10 = sStart(10);
    const s11 = sStart(11);
    const hr = trackNum([{t: w(10, 3), v: 23.0}, {t: w(10, 9), v: 25.9, e: 'linear'}], t);
    const phoneScr = P([f.anchors.handR.x, f.anchors.handR.y + 0.1, f.anchors.handR.z + 0.2]);
    body = (
      <>
        <TitleBar t={t} at={s10} until={s11} parts={[{t: 'Main '}, {t: 'ponsel', hl: true}, {t: ' sampai larut'}]} />
        <TitleBar t={t} at={s11} parts={[{t: 'Cahaya '}, {t: 'layar', hl: true}, {t: ' vs jam tubuh'}]} />
        <DigitalClock t={t} at={w(10, 3)} until={sEnd(10) + 0.3} time={fmtHour(hr)} label="LARUT MALAM" tone="night" x={CX} y={430} />
        <InfoCard t={t} at={s11 + 0.5} title="CAHAYA LAYAR" bullets={['Mengganggu sinyal alami tubuh', 'Tubuh sulit bersiap tidur']} x={56} y={330} w={640} />
        <Chip t={t} at={w(11, 2)} until={w(11, 5)} x={CX + 230} y={Math.max(phoneScr.y - 230, 700)} text="layar menyala" tone="blue" target={phoneScr} />
        <Chip t={t} at={w(11, 5)} x={CX} y={CY} text="sinyal tidur terganggu" tone="red" size={40} />
      </>
    );
  } else if (sc === 6) {
    const s12 = sStart(12);
    body = (
      <>
        <TitleBar t={t} at={s12} parts={[{t: 'Cara '}, {t: 'mengatasinya', hl: true}]} />
        <Burst t={t} at={s12 + 0.1} until={w(12, 3)} text="?" x={CX} y={520} size={300} color={COLORS.yellow} rot={6} />
        <IconTile t={t} at={w(13, 4)} x={190} y={CY} label="Jam sama"><IconClock size={96} /></IconTile>
        <IconTile t={t} at={w(13, 10)} x={540} y={CY} label="Kurangi ponsel"><IconPhone size={96} off /></IconTile>
        <IconTile t={t} at={w(13, 17)} x={890} y={CY} label="Tidur cukup"><IconBed size={96} /></IconTile>
      </>
    );
  } else if (sc === 7) {
    const s14 = sStart(14);
    const s16 = sStart(16);
    const s17 = sStart(17);
    const hl = window01(t, s16, s17 + 0.2, 0.2);
    body = (
      <>
        <TitleBar t={t} at={s14} parts={[{t: 'Kamu tim yang '}, {t: 'mana?', hl: true}]} />
        <PollCard t={t} at={w(15, 3)} x={215} y={1150} text="TIM LANGSUNG BANGUN" color={COLORS.green} icon={<IconSun size={72} />} highlight={0} />
        <PollCard t={t} at={w(15, 8)} x={865} y={1150} text="TIM 5 MENIT LAGI" color={COLORS.orange} icon={<IconMoon size={72} />} highlight={hl} />
        <Zzz t={t} at={s16 + 0.4} until={s17} x={head.x + 100} y={top.y + 40} scale={0.9} />
        <div
          style={{
            position: 'absolute',
            left: CX,
            top: 450,
            transform: `translate(-50%,-50%) scale(${Math.max(0.01, pop(t, w(17, 1)))})`,
            opacity: fade(t, w(17, 1), 0.15),
            padding: '20px 40px 24px',
            borderRadius: 999,
            background: COLORS.yellow,
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 50,
            color: COLORS.ink,
            boxShadow: '0 14px 34px rgba(0,0,0,0.4)',
            whiteSpace: 'nowrap',
          }}
        >
          TULIS DI KOMENTAR!
        </div>
      </>
    );
  } else if (sc === 8) {
    const s18 = sStart(18);
    const s19 = sStart(19);
    const bounce = Math.abs(Math.sin(t * 5)) * 26;
    body = (
      <>
        <TitleBar t={t} at={s19} parts={[{t: 'Sampai '}, {t: 'jumpa!', hl: true}]} />
        <div
          style={{
            position: 'absolute',
            left: CX,
            top: 450,
            transform: `translate(-50%,-50%) scale(${Math.max(0.01, pop(t, w(18, 2))) * (1 + 0.03 * Math.sin(t * 6))})`,
            opacity: fade(t, w(18, 2), 0.15),
            width: 880,
            padding: '26px 30px 30px',
            borderRadius: 40,
            background: COLORS.yellow,
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 54,
            lineHeight: 1.1,
            color: COLORS.ink,
            textAlign: 'center',
            boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
          }}
        >
          FOLLOW UNTUK FAKTA MENARIK LAINNYA!
          <div style={{marginTop: 18, display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 36px', borderRadius: 999, background: COLORS.ink, color: '#fff', fontSize: 40}}>
            <svg width="34" height="34" viewBox="0 0 34 34"><path d="M17 4v26M4 17h26" stroke={COLORS.yellow} strokeWidth="6" strokeLinecap="round" /></svg>
            Follow
          </div>
        </div>
        <div style={{position: 'absolute', left: CX, top: 1560 + bounce * (window01(t, s18, s19, 0.3)), transform: 'translateX(-50%)', opacity: window01(t, s18 + 0.2, s19 - 0.1, 0.3)}}>
          <svg width="110" height="90" viewBox="0 0 110 90"><path d="M15 20l40 44 40-44" fill="none" stroke="#fff" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <Chip t={t} at={s18 + 0.4} until={s19 - 0.1} x={CX} y={1700} text="kolom komentar" tone="dark" size={34} />
      </>
    );
  }

  return (
    <>
      <Vignette strength={f.world.night > 0.5 ? 0.5 : 0.28} />
      <Badge t={t} />
      {body}
      <Flash amount={flashAmount(t)} />
    </>
  );
};

