import {clamp, ease, EaseName, lerp} from '../../lib/ease';

/**
 * Parameter pose karakter. Sudut dalam derajat.
 * "L" = sisi kiri layar (x negatif), "R" = sisi kanan layar (x positif) saat karakter menghadap kamera.
 */
export type Pose = {
  // akar (pelvis)
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  // badan & kepala
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  headY: number;
  headZ: number;
  // lengan: Sh = bahu (X: angkat ke depan, Z: buka ke samping), Elb = siku
  lShX: number;
  lShZ: number;
  lElb: number;
  rShX: number;
  rShZ: number;
  rElb: number;
  // kaki
  lHip: number;
  lKnee: number;
  rHip: number;
  rKnee: number;
  legSpread: number;
  // wajah
  eyeOpen: number; // 0 tutup … 1 terbuka lebar
  pupilX: number;
  pupilY: number;
  browRaise: number; // -1 … 1
  browTilt: number; // -1 (sedih) … 1 (marah)
  mouthOpen: number;
  smile: number; // -1 cemberut … 1 senyum
  mouthWide: number;
  blush: number;
  tired: number; // kantung mata
  // perilaku
  talk: number; // seberapa kuat lip-sync mengikuti suara (0..1)
  gesture: number; // gerak tangan saat bicara (0..1)
  lHand: number; // 0 kepal, 1 tunjuk, 2 jempol, 3 terbuka
  rHand: number;
  // properti di tangan
  phone: number; // 0..1 ponsel di tangan R
  scale: number;
};

export const NEUTRAL: Pose = {
  x: 0, y: 1.32, z: 0, rx: 0, ry: 0, rz: 0,
  torsoX: 0, torsoY: 0, torsoZ: 0,
  headX: 0, headY: 0, headZ: 0,
  lShX: 0, lShZ: 8, lElb: 8,
  rShX: 0, rShZ: 8, rElb: 8,
  lHip: 0, lKnee: 0, rHip: 0, rKnee: 0, legSpread: 5,
  eyeOpen: 1, pupilX: 0, pupilY: 0,
  browRaise: 0, browTilt: 0,
  mouthOpen: 0, smile: 0.5, mouthWide: 1,
  blush: 0.25, tired: 0,
  talk: 0, gesture: 0,
  lHand: 3, rHand: 3,
  phone: 0,
  scale: 1,
};

const KEYS = Object.keys(NEUTRAL) as (keyof Pose)[];

export function makePose(over: Partial<Pose> = {}): Pose {
  return {...NEUTRAL, ...over};
}

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Pose;
  for (const k of KEYS) {
    // tangan (bentuk diskrit) berpindah di tengah transisi
    if (k === 'lHand' || k === 'rHand') {
      o[k] = t < 0.5 ? a[k] : b[k];
    } else {
      o[k] = lerp(a[k], b[k], t);
    }
  }
  return o;
}

export type PoseKey = {t: number; pose: Pose; e?: EaseName};

/** Sampling timeline pose; `e` pada key = easing menuju pose tersebut. */
export function samplePose(keys: PoseKey[], t: number): Pose {
  if (t <= keys[0].t) return keys[0].pose;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b.t) {
      const u = clamp((t - a.t) / Math.max(1e-6, b.t - a.t));
      return blendPose(a.pose, b.pose, ease[b.e ?? 'inOut'](u));
    }
  }
  return keys[keys.length - 1].pose;
}

/** Preset pose dasar yang dipakai ulang oleh adegan. */
export const PRESET = {
  // tidur miring menghadap kamera, kepala di bantal (kiri), kaki ke kanan
  sleep: makePose({
    x: 0.1, y: 1.72, z: -1.35, rz: 90, ry: -8,
    headZ: -55, headY: 0, headX: 6,
    torsoX: 4,
    lShX: 25, lShZ: 8, lElb: 60,
    rShX: -10, rShZ: 5, rElb: 20,
    lHip: 20, lKnee: 40, rHip: 45, rKnee: 70,
    eyeOpen: 0, browRaise: -0.2, mouthOpen: 0.08, smile: 0.1, blush: 0.35, tired: 0.8,
  }),
  // duduk di tepi kasur, kaki menggantung ke arah kamera
  sitEdge: makePose({
    x: 0.2, y: 1.28, z: -0.15, rx: 0,
    torsoX: 8,
    lShX: 10, lShZ: 10, lElb: 20,
    rShX: 10, rShZ: 10, rElb: 20,
    lHip: 88, lKnee: 88, rHip: 88, rKnee: 88, legSpread: 10,
  }),
  stand: makePose({y: 1.32}),
} as const;
