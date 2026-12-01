import React, {useMemo} from 'react';
import * as THREE from 'three';
import {COLORS} from '../../config/theme';
import {clamp, wobble} from '../../lib/ease';
import {applyRoot, RIG} from './rig';
import type {Pose} from './pose';

const D2R = Math.PI / 180;

type Props = {
  pose: Pose;
  /** waktu dalam detik (untuk gerak sekunder: napas, kedip, goyang) */
  time: number;
  /** level suara narator 0..1 (lip-sync) */
  voice: number;
  /** pencahayaan layar ponsel pada wajah */
  phoneGlow?: number;
};

const mat = (color: string, rough = 0.62, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0.0, ...extra});

/** Kedipan deterministik: jadwal tetap berdasarkan waktu. */
function blinkAmount(time: number): number {
  const period = 3.4;
  const phase = (time + 0.9 * Math.sin(Math.floor(time / period) * 7.3)) % period;
  const d = 0.17;
  if (phase > d) return 0;
  const u = phase / d;
  return Math.sin(u * Math.PI);
}

export const Character: React.FC<Props> = ({pose, time, voice, phoneGlow = 0}) => {
  const M = useMemo(
    () => ({
      skin: mat(COLORS.skin, 0.55),
      skinShade: mat(COLORS.skinShade, 0.6),
      hair: mat(COLORS.hair, 0.5),
      hoodie: mat(COLORS.hoodie, 0.8),
      hoodieDark: mat(COLORS.hoodieDark, 0.85),
      pants: mat(COLORS.pants, 0.85),
      sock: mat(COLORS.sock, 0.9),
      sole: mat('#E9E3D8', 0.7),
      white: mat('#FFFFFF', 0.3),
      pupil: new THREE.MeshBasicMaterial({color: '#100A08'}),
      shine: new THREE.MeshBasicMaterial({color: '#FFFFFF'}),
      mouth: mat('#5E1B26', 0.6),
      tongue: mat('#E8707F', 0.6),
      lash: mat('#2A1A12', 0.7),
      blush: new THREE.MeshBasicMaterial({color: '#FF7A8A', transparent: true, opacity: 0.4}),
      bag: new THREE.MeshBasicMaterial({color: '#8E5F6E', transparent: true, opacity: 0.5}),
      phone: mat('#1B1F2A', 0.35),
      screen: new THREE.MeshBasicMaterial({color: '#DDF0FF'}),
    }),
    [],
  );

  const G = useMemo(
    () => ({
      head: new THREE.SphereGeometry(RIG.headR, 48, 32),
      torso: new THREE.CapsuleGeometry(0.46, 0.5, 12, 24),
      cap: new THREE.CapsuleGeometry(1, 1, 10, 20),
      sphere: new THREE.SphereGeometry(1, 24, 18),
      hemi: new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      ring: new THREE.TorusGeometry(1, 0.06, 10, 40),
      foot: new THREE.CapsuleGeometry(0.17, 0.3, 8, 14),
      box: new THREE.BoxGeometry(1, 1, 1),
    }),
    [],
  );

  // --- gerak sekunder -------------------------------------------------
  const asleep = pose.eyeOpen < 0.15 && pose.mouthOpen < 0.2 ? 1 : 0;
  const breathe = Math.sin(time * (asleep ? 1.6 : 2.3));
  const blink = pose.eyeOpen > 0.35 ? blinkAmount(time) : 0;
  const eyeOpen = clamp(pose.eyeOpen * (1 - blink), 0, 1);
  const talk = pose.talk;
  const lvl = clamp(voice, 0, 1);
  const lip = clamp(Math.pow(lvl, 0.8) * 1.15, 0, 1) * talk;
  const mouthOpen = clamp(pose.mouthOpen + lip * 0.85, 0, 1);
  const g = pose.gesture;
  const w = (s: number, sp = 1) => wobble(time * sp, s);

  const headX = pose.headX + talk * (lvl - 0.25) * 5 + w(1, 0.6) * 1.2;
  const headY = pose.headY + talk * w(2, 0.7) * 4 + w(3, 0.4) * 1.2;
  const headZ = pose.headZ + talk * w(4, 0.5) * 2;

  const lShX = pose.lShX + g * (w(5, 1.1) * 10 + lvl * 8);
  const rShX = pose.rShX + g * (w(6, 1.0) * 10 + lvl * 8);
  const lShZ = pose.lShZ + g * w(7, 0.9) * 6;
  const rShZ = pose.rShZ + g * w(8, 0.8) * 6;
  const lElb = pose.lElb + g * (w(9, 1.2) * 10 + lvl * 10);
  const rElb = pose.rElb + g * (w(10, 1.1) * 10 + lvl * 10);

  // mata
  const lidAngle = (-Math.PI / 2) * 0.96 + (1 - eyeOpen) * (Math.PI * 0.96); // buka → tutup

  const rootRef = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => {
    if (rootRef.current) applyRoot(rootRef.current, pose);
  });

  const Eye = ({x}: {x: number}) => (
    <group position={[x, 0.09, 0.47]}>
      <mesh geometry={G.sphere} material={M.white} scale={[0.155, 0.17, 0.13]} />
      {/* Pupil mengecil mengikuti bukaan mata dan benar-benar hilang saat mata tertutup. */}
      {eyeOpen > 0.12 && (
        <group
          position={[pose.pupilX * 0.05, pose.pupilY * 0.05, 0.145]}
          scale={[1, clamp(eyeOpen, 0.08, 1), 1]}
        >
          <mesh geometry={G.sphere} material={M.pupil} scale={[0.098, 0.108, 0.052]} />
          <mesh geometry={G.sphere} material={M.shine} scale={[0.024, 0.024, 0.018]} position={[0.025, 0.035, 0.048]} />
        </group>
      )}
      {/* kelopak */}
      <group rotation={[lidAngle, 0, 0]}>
        <mesh geometry={G.hemi} material={M.skin} scale={[0.178, 0.192, 0.165]} />
        {eyeOpen < 0.7 && (
          <mesh geometry={G.ring} material={M.lash} scale={[0.176, 0.176, 0.176]} rotation={[Math.PI / 2, 0, 0]} />
        )}
      </group>
      {/* kantung mata */}
      {pose.tired > 0.05 && (
        <mesh
          geometry={G.sphere}
          material={M.bag}
          scale={[0.15, 0.04 * pose.tired + 0.001, 0.04]}
          position={[0, -0.2, 0.08]}
          rotation={[-0.2, 0, 0]}
        />
      )}
    </group>
  );

  const Brow = ({x, side}: {x: number; side: 1 | -1}) => (
    <mesh
      geometry={G.cap}
      material={M.hair}
      position={[x, 0.335 + pose.browRaise * 0.07, 0.5]}
      rotation={[0.2, 0, Math.PI / 2 + side * pose.browTilt * 0.4 + (pose.browRaise < 0 ? side * 0.1 : 0)]}
      scale={[0.026, 0.07, 0.028]}
    />
  );

  const smile = pose.smile;
  const openH = 0.02 + mouthOpen * 0.17;

  const Arm = ({side}: {side: 1 | -1}) => {
    const sh = side < 0 ? lShX : rShX;
    const shz = side < 0 ? lShZ : rShZ;
    const elb = side < 0 ? lElb : rElb;
    const hand = side < 0 ? pose.lHand : pose.rHand;
    return (
      <group
        position={[side * RIG.shoulderX, RIG.shoulderY, 0]}
        rotation={[-sh * D2R, 0, side * shz * D2R]}
      >
        <mesh geometry={G.sphere} material={M.hoodie} scale={[0.22, 0.22, 0.22]} />
        <mesh geometry={G.cap} material={M.hoodie} position={[0, -RIG.upperArm / 2 + 0.02, 0]} scale={[0.19, 0.15 + RIG.upperArm * 0.5 - 0.1, 0.19]} />
        <group position={[0, -RIG.upperArm, 0]} rotation={[-elb * D2R, 0, 0]}>
          <mesh geometry={G.sphere} material={M.hoodie} scale={[0.17, 0.17, 0.17]} />
          <mesh geometry={G.cap} material={M.hoodie} position={[0, -RIG.foreArm / 2, 0]} scale={[0.165, 0.12 + RIG.foreArm * 0.5 - 0.08, 0.165]} />
          {/* cuff */}
          <mesh geometry={G.cap} material={M.hoodieDark} position={[0, -RIG.foreArm - 0.02, 0]} scale={[0.17, 0.06, 0.17]} />
          <group position={[0, -RIG.foreArm - 0.1, 0.02]}>
            <mesh geometry={G.sphere} material={M.skin} scale={[0.17, hand === 3 ? 0.15 : 0.17, hand === 3 ? 0.1 : 0.17]} />
            {hand === 1 && (
              <mesh geometry={G.cap} material={M.skin} position={[0, -0.24, 0.03]} scale={[0.055, 0.11, 0.055]} />
            )}
            {hand === 2 && (
              <mesh geometry={G.cap} material={M.skin} position={[0.05, -0.2, 0.07]} scale={[0.075, 0.09, 0.075]} />
            )}
            {side > 0 && pose.phone > 0.01 && (
              <group scale={pose.phone * 0.8} position={[0, -0.12, 0.12]} rotation={[0.2, 0.9, 0]}>
                <mesh material={M.phone}>
                  <boxGeometry args={[0.46, 0.9, 0.06]} />
                </mesh>
                <mesh material={M.screen} position={[0, 0, 0.034]}>
                  <planeGeometry args={[0.4, 0.82]} />
                </mesh>
              </group>
            )}
          </group>
        </group>
      </group>
    );
  };

  const Leg = ({side}: {side: 1 | -1}) => {
    const hip = side < 0 ? pose.lHip : pose.rHip;
    const knee = side < 0 ? pose.lKnee : pose.rKnee;
    return (
      <group
        position={[side * RIG.hipX, -0.05, 0]}
        rotation={[-hip * D2R, 0, side * pose.legSpread * D2R]}
      >
        <mesh geometry={G.cap} material={M.pants} position={[0, -RIG.thigh / 2, 0]} scale={[0.225, 0.14 + RIG.thigh * 0.5 - 0.06, 0.225]} />
        <group position={[0, -RIG.thigh, 0]} rotation={[knee * D2R, 0, 0]}>
          <mesh geometry={G.sphere} material={M.pants} scale={[0.2, 0.2, 0.2]} />
          <mesh geometry={G.cap} material={M.pants} position={[0, -RIG.shin / 2, 0]} scale={[0.2, 0.12 + RIG.shin * 0.5 - 0.07, 0.2]} />
          <mesh geometry={G.cap} material={M.sock} position={[0, -RIG.shin + 0.05, 0]} scale={[0.19, 0.12, 0.19]} />
          <group position={[0, -RIG.shin - 0.05, 0.08]}>
            <mesh geometry={G.foot} material={M.sole} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 1.0, 0.8]} />
          </group>
        </group>
      </group>
    );
  };

  return (
    <group ref={rootRef}>
      {/* badan */}
      <group
        rotation={[pose.torsoX * D2R, pose.torsoY * D2R, pose.torsoZ * D2R]}
        scale={[1, 1 + breathe * 0.012, 1 + breathe * 0.012]}
      >
        <mesh geometry={G.torso} material={M.hoodie} position={[0, 0.56, 0]} scale={[1, 1, 0.78]} />
        {/* kantong hoodie */}
        <mesh geometry={G.box} material={M.hoodieDark} position={[0, 0.18, 0.34]} scale={[0.6, 0.22, 0.06]} />
        {/* tudung di belakang leher */}
        <mesh geometry={G.ring} material={M.hoodieDark} position={[0, RIG.neckY - 0.08, -0.08]} rotation={[Math.PI / 2 - 0.3, 0, 0]} scale={[0.42, 0.42, 1.8]} />
        <mesh geometry={G.sphere} material={M.skinShade} position={[0, RIG.neckY - 0.02, 0.04]} scale={[0.17, 0.17, 0.17]} />
        {/* tali hoodie */}
        <mesh geometry={G.cap} material={M.sock} position={[-0.14, 0.88, 0.38]} scale={[0.022, 0.12, 0.022]} />
        <mesh geometry={G.cap} material={M.sock} position={[0.14, 0.88, 0.38]} scale={[0.022, 0.12, 0.022]} />

        {Arm({side: -1})}
        {Arm({side: 1})}

        {/* kepala */}
        <group
          position={[0, RIG.neckY, 0]}
          rotation={[headX * D2R, headY * D2R, headZ * D2R, 'YXZ']}
        >
          <group position={[0, RIG.headCenterY, 0]}>
            <mesh geometry={G.head} material={M.skin} scale={[1.0, 0.96, 0.97]} />
            {/* telinga */}
            <mesh geometry={G.sphere} material={M.skin} position={[-0.6, -0.02, -0.02]} scale={[0.1, 0.14, 0.09]} />
            <mesh geometry={G.sphere} material={M.skin} position={[0.6, -0.02, -0.02]} scale={[0.1, 0.14, 0.09]} />
            {/* rambut */}
            <group rotation={[-0.62, 0, 0]} position={[0, 0.05, -0.04]}>
              <mesh geometry={G.hemi} material={M.hair} scale={[0.67, 0.67, 0.67]} />
            </group>
            <mesh geometry={G.sphere} material={M.hair} position={[0, 0.66, 0.16]} rotation={[-0.5, 0, 0]} scale={[0.46, 0.2, 0.34]} />
            <mesh geometry={G.sphere} material={M.hair} position={[-0.31, 0.56, 0.3]} rotation={[0, 0, 0.5]} scale={[0.22, 0.13, 0.15]} />
            <mesh geometry={G.sphere} material={M.hair} position={[0.28, 0.58, 0.3]} rotation={[0, 0, -0.5]} scale={[0.2, 0.12, 0.14]} />
            <mesh geometry={G.sphere} material={M.hair} position={[-0.58, 0.18, -0.02]} scale={[0.1, 0.22, 0.2]} />
            <mesh geometry={G.sphere} material={M.hair} position={[0.58, 0.18, -0.02]} scale={[0.1, 0.22, 0.2]} />

            {/* wajah */}
            {Eye({x: -0.225})}
            {Eye({x: 0.225})}
            {Brow({x: -0.225, side: -1})}
            {Brow({x: 0.225, side: 1})}
            <mesh geometry={G.sphere} material={M.skinShade} position={[0, -0.06, 0.58]} scale={[0.065, 0.055, 0.05]} />
            <mesh geometry={G.sphere} material={M.blush} position={[-0.36, -0.14, 0.43]} scale={[0.12 * (0.5 + pose.blush), 0.07 * (0.5 + pose.blush), 0.02]} rotation={[0, -0.6, 0]} />
            <mesh geometry={G.sphere} material={M.blush} position={[0.36, -0.14, 0.43]} scale={[0.12 * (0.5 + pose.blush), 0.07 * (0.5 + pose.blush), 0.02]} rotation={[0, 0.6, 0]} />

            {/* mulut */}
            <group position={[0, -0.27, 0.5]} scale={[pose.mouthWide, 1, 1]}>
              {mouthOpen > 0.06 ? (
                <group>
                  <mesh geometry={G.sphere} material={M.mouth} scale={[0.15 + smile * 0.04, openH, 0.05]} position={[0, -openH * 0.35, 0.02]} />
                  <mesh geometry={G.sphere} material={M.tongue} scale={[0.09, openH * 0.45, 0.03]} position={[0, -openH * 0.8, 0.045]} />
                  {smile > 0.4 && (
                    <mesh geometry={G.box} material={M.white} scale={[0.17, 0.03, 0.02]} position={[0, 0.0, 0.05]} />
                  )}
                </group>
              ) : (
                <mesh
                  material={M.mouth}
                  position={[0, smile > 0 ? 0.05 : -0.02, 0.03]}
                  rotation={[0, 0, smile >= 0 ? Math.PI : 0]}
                  scale={[1, Math.max(0.15, Math.abs(smile)), 1]}
                >
                  <torusGeometry args={[0.13, 0.022, 8, 24, Math.PI]} />
                </mesh>
              )}
            </group>
          </group>
          {phoneGlow > 0 && <pointLight color="#9fd0ff" intensity={phoneGlow * 2.6} distance={3.5} decay={2} position={[0, 0.6, 1.4]} />}
        </group>

        {/* kaki (diikat ke pelvis → di luar rotasi torso) */}
      </group>
      {Leg({side: -1})}
      {Leg({side: 1})}
      {/* pelvis */}
      <mesh geometry={G.sphere} material={M.pants} position={[0, 0.05, 0]} scale={[0.5, 0.3, 0.36]} />
    </group>
  );
};

