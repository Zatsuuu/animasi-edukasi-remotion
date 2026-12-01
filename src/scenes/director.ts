import {rigAnchors, Anchors} from '../components/character/rig';
import {makePose, Pose, PoseKey, PRESET, samplePose} from '../components/character/pose';
import type {Shot} from '../components/three/camera';
import type {WorldState} from '../components/three/World';
import {Key, trackNum, trackVec, clamp, inv, EaseName} from '../lib/ease';
import {DURATION_SEC, sceneAt, sEnd, sStart, SceneId, wStart} from '../lib/timeline';
import {mix} from '../components/three/primitives';

export type Frame = {
  t: number;
  scene: SceneId;
  shot: Shot;
  pose: Pose;
  world: WorldState;
  anchors: Anchors;
};

/* --------- util --------- */
const w = wStart;
type ShotKey = {t: number; pos: number[]; look: number[]; fov: number; lift?: number; e?: EaseName};
function shotAt(keys: ShotKey[], t: number): Shot {
  const pos = trackVec(keys.map((k) => ({t: k.t, v: k.pos, e: k.e})), t);
  const look = trackVec(keys.map((k) => ({t: k.t, v: k.look, e: k.e})), t);
  const fov = trackNum(keys.map((k) => ({t: k.t, v: k.fov, e: k.e})), t);
  const lift = trackNum(keys.map((k) => ({t: k.t, v: k.lift ?? 0.1, e: k.e})), t);
  return {pos: pos as Shot['pos'], look: look as Shot['look'], fov, lift};
}
const pk = (t: number, base: Pose, over: Partial<Pose> = {}, e?: EaseName): PoseKey => ({t, pose: {...base, ...over}, e});
const num = (keys: [number, number, EaseName?][], t: number) =>
  trackNum(keys.map(([tt, v, e]): Key<number> => ({t: tt, v, e})), t);

const baseWorld = (t: number): WorldState => ({
  stage: 'bedroom',
  night: 0,
  bg: '#FBE7C8',
  bedroom: {night: 0, blanketLeft: -0.7, blanketHeight: 1, curtain: 0.15, lamp: 0, alarmShake: 0, alarmHour: 6, time: t},
  sky: {angle: 0, night: 0, time: t},
  studioPop: 0,
  phoneGlow: 0,
  brain: {show: 0, pulse: 0, calm: 0},
  bioClock: {show: 0, hour: 6},
  time: t,
});

const SLEEP = PRESET.sleep;
const SIT = PRESET.sitEdge;
const STAND_STUDIO = makePose({x: -70, y: 1.32, z: 0, talk: 1, gesture: 0.6, smile: 0.8, eyeOpen: 1, blush: 0.35});
const SIT_SKY = makePose({...SIT, x: 70.2, z: 0.85});

/* ================= ADEGAN 1 : pembuka ================= */
function scene1(t: number) {
  const a0 = w(0, 9);
  const c = w(0, 14);
  const e0 = sEnd(0);
  const s1 = sStart(1);
  const e1 = sEnd(1);
  const world = baseWorld(t);
  world.night = num([[0, 1], [a0, 1], [a0 + 2, 0.82]], t);
  world.bg = mix('#10142E', '#2A2547', inv(a0, a0 + 3, t));
  world.bedroom.night = world.night;
  world.bedroom.lamp = 1;
  world.bedroom.alarmHour = 6;
  const ringing = t >= a0 && t < s1 + 0.9;
  world.bedroom.alarmShake = ringing ? 1 : 0;
  world.bedroom.blanketLeft = num([[0, -0.7], [c - 0.2, -0.7], [c + 0.55, -2.55, 'out'], [s1 + 0.2, -2.55], [s1 + 0.9, -1.2], [e1 - 0.45, -1.2], [e1 - 0.3, 1.2]], t);
  world.bedroom.blanketHeight = num([[0, 1], [c - 0.2, 1], [c + 0.55, 1.5], [s1 + 0.2, 1.5], [s1 + 0.9, 1.1], [e1 - 0.3, 0.8]], t);

  const peek = {eyeOpen: 0.5, browRaise: -0.3, browTilt: 0.5, smile: -0.5, mouthOpen: 0.1, headX: 4, rShX: 35, rElb: 85};
  const poseKeys: PoseKey[] = [
    pk(0, SLEEP, {mouthOpen: 0.12}),
    pk(a0 - 0.05, SLEEP),
    pk(a0 + 0.5, SLEEP, {eyeOpen: 0.25, browTilt: 0.4, smile: -0.3}),
    pk(w(0, 10) + 0.5, SLEEP, peek),
    pk(w(0, 12) + 0.1, SLEEP, {...peek, eyeOpen: 0.75, browRaise: 0.4, mouthOpen: 0.25}),
    pk(w(0, 13) + 0.3, SLEEP, {...peek, eyeOpen: 0.18, browRaise: -0.4, mouthOpen: 0.3, headX: 12}),
    pk(c + 0.4, SLEEP, {eyeOpen: 0.04, rShX: 55, rElb: 120, lShX: 45, lElb: 110, mouthOpen: 0.05, smile: 0.2}),
    pk(e0 - 0.1, SLEEP, {eyeOpen: 0.02, rShX: 55, rElb: 120, lShX: 45, lElb: 110}),
    pk(s1 + 0.3, SLEEP, {eyeOpen: 0.55, browRaise: 0.3, rShX: 40, rElb: 90, smile: -0.3}),
    pk(s1 + 1.8, SLEEP, {eyeOpen: 0.45, mouthOpen: 0.4, smile: -0.2, headX: 18, browRaise: -0.2}),
    pk(e1 - 0.45, SLEEP, {eyeOpen: 0.4, mouthOpen: 0.1, smile: 0.0}),
    pk(e1 - 0.3, SIT, {eyeOpen: 0.4, mouthOpen: 0.1, headX: 15, tired: 0.8}),
    pk(e1 + 5, SIT, {eyeOpen: 0.4, headX: 15, tired: 0.8}),
  ];
  const pose = samplePose(poseKeys, t);

  const shot = shotAt(
    [
      {t: 0, pos: [0.4, 4.6, 15.5], look: [0.3, 2.3, -1.6], fov: 40, lift: 0.04},
      {t: a0 - 0.5, pos: [0.2, 4.2, 13], look: [0.3, 2.3, -1.6], fov: 40, lift: 0.04},
      {t: a0 - 0.05, pos: [1.5, 3.9, 10], look: [0.8, 2.3, -1.8], fov: 38, e: 'inOut'},
      {t: a0 + 0.35, pos: [3.4, 3.6, 6.8], look: [3.9, 2.5, -2.2], fov: 34, e: 'out'},
      {t: w(0, 10) + 0.9, pos: [3.6, 3.6, 6.4], look: [3.9, 2.5, -2.2], fov: 34},
      {t: w(0, 11) + 0.3, pos: [-1.3, 3.5, 7.4], look: [-1.55, 2.4, -1.4], fov: 34, e: 'inOut'},
      {t: c + 0.3, pos: [-1.5, 3.3, 6.6], look: [-1.6, 2.4, -1.4], fov: 33, lift: 0.14},
      {t: e0, pos: [-1.5, 3.3, 6.4], look: [-1.6, 2.4, -1.4], fov: 33, lift: 0.14},
      {t: s1 + 1.6, pos: [0.2, 4.2, 12.5], look: [0.0, 2.4, -1.6], fov: 40, lift: 0.04},
      {t: e1, pos: [0.2, 3.7, 9.8], look: [0.2, 2.4, -1.2], fov: 38, lift: 0.08},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 2 : jam biologis ================= */
function scene2(t: number) {
  const s2 = sStart(2);
  const s3 = sStart(3);
  const world = baseWorld(t);
  world.night = 0.15;
  world.bg = '#F3DDBB';
  world.bedroom.night = 0.15;
  world.bedroom.curtain = 0.6;
  world.brain = {show: num([[s2 + 0.7, 0], [s2 + 1.2, 1, 'back']], t), pulse: 0.5 + 0.5 * Math.sin(t * 5) ** 2, calm: 0};
  world.bioClock = {show: num([[w(3, 3) - 0.1, 0], [w(3, 3) + 0.4, 1, 'back']], t), hour: num([[w(3, 3), 3], [sEnd(3), 33, 'linear']], t)};
  const sit = {...SIT, talk: 1, gesture: 0.55, eyeOpen: 0.85, smile: 0.5, tired: 0.2, headX: 0};
  const keys: PoseKey[] = [
    pk(s2 - 0.2, SIT, {eyeOpen: 0.4, headX: 15, tired: 0.8, talk: 0}),
    pk(s2 + 0.4, sit, {browRaise: 0.4, headY: -8}),
    pk(w(3, 0), sit, {browRaise: 0.1, headY: 6}),
    pk(w(3, 3) - 0.1, sit, {rShX: 20, rShZ: 12}),
    pk(w(3, 3) + 0.5, sit, {rShX: 150, rShZ: 22, rElb: 125, rHand: 1, browRaise: 0.4}),
    pk(w(3, 9), sit, {rShX: 150, rShZ: 22, rElb: 125, rHand: 1}),
    pk(w(3, 10), sit, {rShX: 40, rShZ: 30, rElb: 70, rHand: 3, lShX: 30, lShZ: 35, lElb: 60, smile: 0.8}),
    pk(sEnd(3) + 2, sit, {smile: 0.8}),
  ];
  const pose = samplePose(keys, t);
  const shot = shotAt(
    [
      {t: s2 - 0.3, pos: [0.2, 3.8, 12.0], look: [0.2, 2.9, -0.8], fov: 36},
      {t: s2 + 1.2, pos: [0.2, 3.7, 9.8], look: [0.2, 3.3, 0], fov: 36, e: 'out'},
      {t: w(3, 2), pos: [0.2, 3.7, 10.2], look: [0.2, 3.3, 0], fov: 36},
      {t: w(3, 4), pos: [0.2, 3.8, 11.6], look: [0.2, 3.2, -0.8], fov: 38, e: 'inOut'},
      {t: sEnd(3) + 2, pos: [0.2, 3.8, 11.0], look: [0.2, 3.2, -0.8], fov: 38},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 3 : ritme sirkadian ================= */
function scene3(t: number) {
  const s4 = sStart(4);
  const s5 = sStart(5);
  const angle = num(
    [
      [s4 - 0.5, 0],
      [w(4, 6), 0.35],
      [w(4, 7) + 0.4, Math.PI, 'inOut'],
      [w(4, 11), Math.PI * 1.15],
      [w(4, 12) + 0.6, Math.PI * 2, 'inOut'],
      [w(5, 3), Math.PI * 2.1],
      [w(5, 5) + 0.3, Math.PI * 3, 'inOut'],
      [w(5, 11), Math.PI * 3.1],
      [w(5, 14) + 0.5, Math.PI * 4, 'inOut'],
      [DURATION_SEC, Math.PI * 4.05],
    ],
    t,
  );
  const night = 0.5 - 0.5 * Math.cos(angle);
  const world = baseWorld(t);
  world.stage = 'sky';
  world.night = night * 0.9;
  world.bg = mix('#8FD3FF', '#141A4A', night);
  world.sky = {angle, night, time: t};
  const sit = {...SIT_SKY, talk: 1, gesture: 0.5, eyeOpen: 0.75, tired: 0.5, smile: 0.4};
  const yawn = (a: number, b: number) => [pk(a, sit, {mouthOpen: 0.1}), pk(a + 0.35, sit, {mouthOpen: 0.7, eyeOpen: 0.1, headX: -8, talk: 0}), pk(b, sit, {mouthOpen: 0.6, eyeOpen: 0.1, headX: -8, talk: 0}), pk(b + 0.4, sit, {mouthOpen: 0.05})];
  const keys: PoseKey[] = [
    pk(s4 - 0.2, sit),
    ...yawn(w(4, 7) - 0.1, w(4, 7) + 0.9),
    pk(w(4, 10), sit, {eyeOpen: 0.9, smile: 0.7, rShX: 60, rElb: 70}),
    pk(w(5, 0), sit, {eyeOpen: 0.6, tired: 0.7}),
    pk(w(5, 4), sit, {eyeOpen: 0.35, tired: 0.8, headX: 10}),
    pk(w(5, 10), sit, {eyeOpen: 0.25, tired: 0.9, headX: 22, headZ: 6}),
    ...yawn(w(5, 12) - 0.1, w(5, 13) + 0.6).map((k) => ({...k, pose: {...k.pose, tired: 0.9, headZ: 6}})),
    pk(DURATION_SEC, sit, {eyeOpen: 0.3, tired: 0.9}),
  ];
  const pose = samplePose(keys, t);
  const shot = shotAt(
    [
      {t: s4 - 0.3, pos: [70, 4.3, 14.5], look: [70, 4.8, -4], fov: 50, lift: 0.05},
      {t: w(5, 0), pos: [70, 4.2, 13.8], look: [70, 4.7, -4], fov: 50, lift: 0.05},
      {t: w(5, 2), pos: [70.3, 3.9, 11.8], look: [70.2, 3.4, 0], fov: 38, lift: 0.12, e: 'inOut'},
      {t: sEnd(5) + 1, pos: [70.3, 3.8, 10.8], look: [70.2, 3.4, 0], fov: 38, lift: 0.12},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 4 : sleep inertia ================= */
function scene4(t: number) {
  const s6 = sStart(6);
  const s7 = sStart(7);
  const s8 = sStart(8);
  const s9 = sStart(9);
  const world = baseWorld(t);
  world.night = 0.2;
  world.bg = '#EBD4B0';
  world.bedroom.night = 0.2;
  world.bedroom.curtain = 0.55;
  const slow = Math.sin(t * 1.1);
  world.brain = {show: num([[w(6, 5) - 0.1, 0], [w(6, 5) + 0.5, 1, 'back']], t), pulse: 0.5 + 0.5 * Math.sin(t * 1.4) ** 2 * 0.8, calm: 1};
  const dazed = {...SIT, eyeOpen: 0.5, tired: 0.8, mouthOpen: 0.12, smile: -0.1, headX: 8, talk: 0, lShX: -6, rShX: -6, lElb: 14, rElb: 14};
  const keys: PoseKey[] = [
    pk(s6 - 0.2, dazed),
    pk(w(6, 5), dazed, {browRaise: 0.4, eyeOpen: 0.6}),
    pk(s7, dazed, {eyeOpen: 0.45, headX: 12}),
    pk(w(7, 9), dazed, {eyeOpen: 0.7, browRaise: 0.6, browTilt: -0.5, mouthOpen: 0.25, pupilX: 0.5}),
    pk(w(7, 12), dazed, {eyeOpen: 0.35, headX: 14}),
    pk(s8, dazed, {eyeOpen: 0.95, browRaise: 0.4, mouthOpen: 0.1, headX: 0}),
    pk(w(8, 5), dazed, {eyeOpen: 0.85, torsoX: 10, headX: 8}),
    pk(w(8, 8), dazed, {eyeOpen: 0.3, torsoX: 32, headX: 26, lShX: -14, rShX: -14, mouthOpen: 0.2, smile: -0.4}),
    pk(s9, dazed, {eyeOpen: 0.3, torsoX: 30, headX: 24, smile: 0.2, mouthOpen: 0.1, browRaise: -0.3}),
    pk(w(9, 4), dazed, {eyeOpen: 0.15, torsoX: 24, headX: 24, smile: 0.5, browRaise: -0.4}),
    pk(w(9, 8), dazed, {eyeOpen: 0.05, torsoX: 28, headX: 28, smile: 0.7, mouthOpen: 0.05}),
    pk(sEnd(9) + 2, dazed, {eyeOpen: 0.05, torsoX: 28, headX: 28, smile: 0.7}),
  ];
  const p = samplePose(keys, t);
  const inSlow = clamp(1 - Math.abs(t - w(7, 8)) / 3);
  p.headY += slow * 14 * (0.5 + inSlow);
  p.headZ += Math.sin(t * 0.8 + 1) * 6;
  p.pupilX += Math.sin(t * 1.3) * 0.4;
  p.pupilY += Math.cos(t * 0.9) * 0.2;
  const shot = shotAt(
    [
      {t: s6 - 0.3, pos: [0.2, 3.7, 10.2], look: [0.2, 3.1, -0.6], fov: 36},
      {t: s8 - 0.5, pos: [0.2, 3.6, 8.8], look: [0.2, 3.1, -0.4], fov: 35},
      {t: s8 + 0.8, pos: [0.2, 3.3, 10.5], look: [0.2, 2.4, -0.5], fov: 40, e: 'inOut'},
      {t: s9 - 0.3, pos: [0.2, 3.3, 10.0], look: [0.2, 2.4, -0.5], fov: 40},
      {t: w(9, 3), pos: [0.2, 3.6, 9.4], look: [0.2, 3.0, -0.3], fov: 36, e: 'inOut'},
      {t: sEnd(9) + 2, pos: [0.2, 3.5, 9.0], look: [0.2, 3.0, -0.3], fov: 36},
    ],
    t,
  );
  return {world, pose: p, shot};
}

/* ================= ADEGAN 5 : bermain ponsel ================= */
function scene5(t: number) {
  const s10 = sStart(10);
  const s11 = sStart(11);
  const world = baseWorld(t);
  world.night = 1;
  world.bg = '#0E1230';
  world.bedroom.night = 1;
  world.bedroom.lamp = 0.25;
  world.bedroom.curtain = 0.1;
  world.bedroom.alarmHour = 6;
  world.phoneGlow = num([[s10, 0.6], [s11, 0.9], [sEnd(11), 1.1]], t);
  world.bioClock = {show: num([[w(11, 4), 0], [w(11, 4) + 0.5, 1, 'back']], t), hour: num([[w(11, 4), 22], [sEnd(11) + 1, 70, 'linear']], t)};
  const scroll = Math.sin(t * 2.2) * 6;
  const phone = {...SLEEP, phone: 1, rShX: 50, rShZ: 0, rElb: 10, rHand: 3, eyeOpen: 0.95, mouthOpen: 0.1, smile: 0.15, tired: 0.5, browRaise: 0.1, pupilY: -0.4, headX: 8, lShX: 20, lElb: 70};
  const keys: PoseKey[] = [
    pk(s10 - 0.3, phone, {phone: 0.1}),
    pk(s10 + 0.3, phone),
    pk(w(10, 4), phone, {eyeOpen: 0.75, tired: 0.7}),
    pk(w(10, 8), phone, {eyeOpen: 0.6, tired: 0.8, mouthOpen: 0.25, browTilt: -0.3}),
    pk(s11, phone, {eyeOpen: 0.85, tired: 0.7, pupilX: 0.2}),
    pk(w(11, 5), phone, {eyeOpen: 0.7, tired: 0.9, browTilt: -0.5, browRaise: 0.4, mouthOpen: 0.3}),
    pk(sEnd(11) + 2, phone, {eyeOpen: 0.55, tired: 0.9}),
  ];
  const pose = samplePose(keys, t);
  pose.rElb += scroll;
  pose.pupilX += Math.sin(t * 3) * 0.15;
  const shot = shotAt(
    [
      {t: s10 - 0.3, pos: [-0.2, 3.9, 8.5], look: [-1.1, 2.4, -1.2], fov: 36},
      {t: w(10, 4), pos: [-0.6, 3.7, 8.0], look: [-1.3, 2.6, -1.0], fov: 34, e: 'inOut'},
      {t: s11, pos: [0.4, 3.6, 8.6], look: [-1.2, 2.6, -1.0], fov: 35},
      {t: sEnd(11) + 1, pos: [1.2, 3.5, 9.2], look: [-1.0, 2.6, -1.0], fov: 36},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 6 : cara mengatasi ================= */
function scene6(t: number) {
  const s12 = sStart(12);
  const s13 = sStart(13);
  const wake = w(13, 3);
  const afterWake = t >= wake;
  const world = baseWorld(t);
  world.night = afterWake ? 0 : 1;
  world.bg = afterWake ? '#FBE7C8' : '#0E1230';
  world.bedroom.night = world.night;
  world.bedroom.lamp = num([[s12, 0.25], [w(12, 2), 0.25], [w(12, 2) + 0.2, 0]], t);
  world.bedroom.curtain = afterWake ? num([[w(13, 8), 0.15], [w(13, 8) + 1.2, 1, 'inOut']], t) : 0.1;
  world.bedroom.blanketLeft = afterWake ? 1.2 : -0.7;
  world.bedroom.blanketHeight = afterWake ? 0.8 : 1;
  world.phoneGlow = num([[s12, 1], [w(12, 1), 1], [w(12, 1) + 0.6, 0]], t);
  const phone = {...SLEEP, phone: 1, rShX: 50, rShZ: 0, rElb: 10, eyeOpen: 0.6, tired: 0.8, pupilY: -0.3, headX: 8, lShX: 20, lElb: 70};
  const wakeSit = {...SIT, talk: 0, eyeOpen: 0.1, tired: 0.6, torsoX: 4};
  const stretch = {...wakeSit, lShX: 172, rShX: 172, lShZ: 22, rShZ: 22, lElb: 8, rElb: 8, mouthOpen: 0.7, headX: -10, torsoX: -6};
  const talkSit = {...SIT, talk: 1, gesture: 0.5, eyeOpen: 1, smile: 0.9, tired: 0, blush: 0.4};
  const keys: PoseKey[] = [
    pk(s12 - 0.2, phone),
    pk(w(12, 1), phone, {phone: 1}),
    pk(w(12, 1) + 0.6, phone, {phone: 0, rShX: 15, rElb: 30, eyeOpen: 0.5}),
    pk(w(12, 3), SLEEP, {eyeOpen: 0.15, mouthOpen: 0.1}),
    pk(s13 + 0.4, SLEEP, {eyeOpen: 0.02, mouthOpen: 0.1}),
    pk(wake - 0.12, SLEEP, {eyeOpen: 0.02}),
    pk(wake + 0.02, wakeSit),
    pk(wake + 0.9, stretch, {}, 'out'),
    pk(w(13, 6), stretch, {mouthOpen: 0.6}),
    pk(w(13, 7), wakeSit, {eyeOpen: 0.9, mouthOpen: 0.1, smile: 0.8, torsoX: 0, tired: 0.1}),
    pk(w(13, 8), talkSit, {headY: 30}),
    pk(w(13, 10), talkSit, {headY: 0}),
    pk(sEnd(13) + 2, talkSit),
  ];
  const pose = samplePose(keys, t);
  const shot = shotAt(
    [
      {t: s12 - 0.3, pos: [-1.0, 3.7, 8.6], look: [-1.3, 2.5, -1.2], fov: 34},
      {t: w(12, 2), pos: [-1.3, 3.4, 7.2], look: [-1.5, 2.5, -1.4], fov: 33},
      {t: wake - 0.1, pos: [-1.4, 3.3, 7.0], look: [-1.55, 2.4, -1.4], fov: 33},
      {t: wake + 0.02, pos: [0.2, 3.5, 9.4], look: [0.3, 2.7, -0.6], fov: 38},
      {t: w(13, 7), pos: [0.2, 3.5, 8.6], look: [0.3, 2.8, -0.6], fov: 37},
      {t: w(13, 8) + 0.2, pos: [1.3, 3.9, 10.2], look: [1.4, 3.2, -1.0], fov: 38, e: 'inOut'},
      {t: w(13, 10), pos: [1.0, 3.8, 9.6], look: [1.0, 3.1, -1.0], fov: 38},
      {t: w(13, 12), pos: [0.2, 3.5, 8.6], look: [0.3, 2.8, -0.6], fov: 37, e: 'inOut'},
      {t: sEnd(13) + 2, pos: [0.2, 3.5, 7.4], look: [0.3, 2.9, -0.4], fov: 35},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 7 : penutup interaktif ================= */
function scene7(t: number) {
  const s14 = sStart(14);
  const s15 = sStart(15);
  const s16 = sStart(16);
  const s17 = sStart(17);
  const world = baseWorld(t);
  world.stage = 'studio';
  world.night = 0;
  world.bg = '#8B7BE0';
  world.studioPop = 1;
  const base = {...STAND_STUDIO};
  const point = {rShX: 95, rShZ: 4, rElb: 6, rHand: 1 as number};
  const sleepy = {...base, torsoZ: 10, headZ: 22, eyeOpen: 0.12, talk: 0.35, gesture: 0, mouthOpen: 0.1, smile: 0.2, rShX: 55, rElb: 115, lShX: 55, lElb: 115, rShZ: 12, lShZ: 12, tired: 0.7};
  const keys: PoseKey[] = [
    pk(s14 - 0.3, base, {lShX: 10, rShX: 10}),
    pk(s14 + 0.3, base, {lShX: 45, lShZ: 55, lElb: 50, rShX: 45, rShZ: 55, rElb: 50, browRaise: 0.6, smile: 1}),
    pk(w(14, 2), base, {lShX: 40, lShZ: 70, lElb: 40, rShX: 40, rShZ: 70, rElb: 40, browRaise: 0.7, smile: 1, mouthWide: 1.1}),
    pk(s15 - 0.1, base, {lShZ: 12, lShX: 5, ...point, browRaise: 0.2}),
    pk(w(15, 3), base, {...point, lShX: 5}),
    pk(w(15, 8), base, {...point, lShX: 5, headZ: -6}),
    pk(w(15, 11), base, {...point, lShX: 5, headZ: 8, smile: 0.6}),
    pk(s16 - 0.15, base, {...point, lShX: 5, headZ: 8}),
    pk(s16 + 0.5, sleepy),
    pk(sEnd(16) - 0.2, sleepy, {headZ: 28, torsoZ: 14}),
    pk(s17 - 0.05, sleepy, {eyeOpen: 0.3}),
    pk(s17 + 0.25, base, {...point, smile: 1, mouthOpen: 0.5, browRaise: 0.5, lShX: 5}),
    pk(sEnd(17) + 2, base, {...point, smile: 1, lShX: 5}),
  ];
  const pose = samplePose(keys, t);
  if (t >= s17 + 0.2) {
    // tertawa: badan bergoyang
    pose.torsoX += Math.sin(t * 14) * 3.5;
    pose.headX += Math.sin(t * 14 + 1) * 3;
    pose.mouthOpen = Math.max(pose.mouthOpen, 0.45 + 0.2 * Math.sin(t * 14));
  }
  const shot = shotAt(
    [
      {t: s14 - 0.3, pos: [-70, 3.3, 12.5], look: [-70, 2.7, 0], fov: 38},
      {t: w(15, 4), pos: [-70, 3.4, 10.8], look: [-70, 2.8, 0], fov: 37},
      {t: s16 + 0.2, pos: [-70, 3.7, 9.4], look: [-70, 3.3, 0], fov: 33, e: 'inOut'},
      {t: sEnd(16), pos: [-70, 3.7, 9.2], look: [-70, 3.3, 0], fov: 33},
      {t: s17 + 0.3, pos: [-70, 3.4, 11.5], look: [-70, 2.8, 0], fov: 38, e: 'out'},
      {t: sEnd(17) + 2, pos: [-70, 3.3, 10.8], look: [-70, 2.8, 0], fov: 37},
    ],
    t,
  );
  return {world, pose, shot};
}

/* ================= ADEGAN 8 : CTA + salam ================= */
function scene8(t: number) {
  const s18 = sStart(18);
  const s19 = sStart(19);
  const world = baseWorld(t);
  world.stage = 'studio';
  world.night = 0;
  world.bg = '#8B7BE0';
  world.studioPop = 1;
  const base = {...STAND_STUDIO, talk: 1, gesture: 0.3};
  const down = {rShX: 52, rShZ: 18, rElb: 8, rHand: 1 as number, headX: 12, smile: 1, browRaise: 0.4};
  const keys: PoseKey[] = [
    pk(s18 - 0.3, base, {rShX: 95, rElb: 6, rHand: 1}),
    pk(s18 + 0.35, base, down),
    pk(w(18, 8), base, down),
    pk(w(18, 9) + 0.3, base, {lShX: 72, lElb: 108, lShZ: 8, lHand: 2, rShX: 8, rShZ: 10, rElb: 10, rHand: 3, smile: 1, headX: 0, browRaise: 0.5}),
    pk(s19 - 0.05, base, {lShX: 72, lElb: 108, lShZ: 8, lHand: 2, rShX: 8, rShZ: 10, rElb: 10, smile: 1}),
    pk(s19 + 0.4, base, {lShX: 72, lElb: 108, lShZ: 8, lHand: 2, rShX: 168, rShZ: 16, rElb: 35, rHand: 3, smile: 1, browRaise: 0.6, mouthWide: 1.15}),
    pk(DURATION_SEC, base, {lShX: 72, lElb: 108, lShZ: 8, lHand: 2, rShX: 168, rShZ: 16, rElb: 35, rHand: 3, smile: 1, browRaise: 0.6}),
  ];
  const pose = samplePose(keys, t);
  if (t > s19 + 0.4) pose.rElb += Math.sin((t - s19) * 9) * 22;
  const shot = shotAt(
    [
      {t: s18 - 0.3, pos: [-70, 3.3, 10.8], look: [-70, 2.8, 0], fov: 37},
      {t: s19, pos: [-70, 3.4, 9.6], look: [-70, 2.9, 0], fov: 36},
      {t: DURATION_SEC, pos: [-70, 3.5, 8.8], look: [-70, 3.0, 0], fov: 35},
    ],
    t,
  );
  return {world, pose, shot};
}

const SCENE_FN: Record<SceneId, (t: number) => {world: WorldState; pose: Pose; shot: Shot}> = {
  1: scene1, 2: scene2, 3: scene3, 4: scene4, 5: scene5, 6: scene6, 7: scene7, 8: scene8,
};

export function direct(t: number): Frame {
  const sc = sceneAt(t);
  const r = SCENE_FN[sc.id](t);
  r.world.time = t;
  r.world.bedroom.time = t;
  return {t, scene: sc.id, shot: r.shot, pose: r.pose, world: r.world, anchors: rigAnchors(r.pose)};
}

