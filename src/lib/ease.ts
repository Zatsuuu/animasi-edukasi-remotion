export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const inv = (a: number, b: number, x: number) => clamp((x - a) / (b - a));

export type EaseName = 'linear' | 'in' | 'out' | 'inOut' | 'back' | 'elastic' | 'hold';

export const ease: Record<EaseName, (t: number) => number> = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  elastic: (t) => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  },
  hold: (t) => (t >= 1 ? 1 : 0),
};

export type Key<T> = {t: number; v: T; e?: EaseName};

/** Interpolasi keyframe angka. `e` pada key menentukan easing menuju key tersebut. */
export function trackNum(keys: Key<number>[], t: number): number {
  if (!keys.length) return 0;
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b.t) {
      const u = inv(a.t, b.t, t);
      return lerp(a.v, b.v, ease[b.e ?? 'inOut'](u));
    }
  }
  return keys[keys.length - 1].v;
}

export function trackVec(keys: Key<number[]>[], t: number): number[] {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b.t) {
      const u = ease[b.e ?? 'inOut'](inv(a.t, b.t, t));
      return a.v.map((x, k) => lerp(x, b.v[k], u));
    }
  }
  return keys[keys.length - 1].v;
}

/** noise halus deterministik (tanpa Math.random agar render konsisten) */
export function wobble(t: number, seed = 0): number {
  return (
    Math.sin(t * 1.7 + seed * 12.9898) * 0.5 +
    Math.sin(t * 2.9 + seed * 78.233) * 0.3 +
    Math.sin(t * 0.7 + seed * 3.1) * 0.2
  );
}

export const smoothPulse = (t: number, a: number, b: number, c: number, d: number) =>
  clamp(inv(a, b, t)) * (1 - clamp(inv(c, d, t)));
