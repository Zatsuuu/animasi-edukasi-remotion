import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Ball, Cyl, RBox} from './primitives';

const BRAIN_BLOBS: [number, number, number, number][] = [
  // x, y, z, r  (belahan kanan; belahan kiri dicerminkan)
  [0.42, 0.0, 0.0, 0.5], [0.5, 0.22, 0.28, 0.38], [0.5, 0.18, -0.3, 0.4], [0.62, -0.08, 0.34, 0.32],
  [0.66, -0.06, -0.36, 0.3], [0.38, 0.32, 0.0, 0.36], [0.28, -0.22, 0.05, 0.34], [0.34, 0.12, 0.52, 0.28], [0.34, 0.1, -0.54, 0.28],
];

/** Otak 3D bergaya kartun. `pulse` 0..1 menyalakan kilau; `calm` membuatnya kebiruan/lesu. */
export const Brain: React.FC<{pulse?: number; calm?: number; time?: number}> = ({pulse = 0, calm = 0, time = 0}) => {
  const base = calm > 0.5 ? '#C79ACB' : '#F59BB4';
  const emis = calm > 0.5 ? '#6A5ACD' : '#FF4F86';
  return (
    <group rotation={[0, time * 0.5, 0]}>
      {[1, -1].map((m) =>
        BRAIN_BLOBS.map(([x, y, z, r], i) => (
          <Ball
            key={`${m}${i}`}
            pos={[x * m, y, z]}
            r={r}
            scale={[1, 0.9, 1.1]}
            color={i % 2 ? base : '#F7AEC2'}
            rough={0.55}
            emissive={emis}
            emissiveIntensity={pulse * 0.55}
          />
        )),
      )}
      <RBox pos={[0, 0.12, 0]} size={[0.05, 0.6, 1.0]} color="#C2688A" radius={0.02} cast={false} />
      <Cyl pos={[0, -0.55, -0.15]} rt={0.14} h={0.4} color="#F28BA8" cast={false} />
    </group>
  );
};

/** Cincin jam biologis (24 jam) — tegak menghadap kamera. */
export const BioClock: React.FC<{hour?: number; time?: number; hands?: boolean}> = ({hour = 6, time = 0, hands = true}) => {
  const hAng = -((hour % 24) / 24) * Math.PI * 2;
  const mAng = -((hour % 1)) * Math.PI * 2;
  const ticks = useMemo(() => Array.from({length: 24}), []);
  return (
    <group>
      <mesh castShadow>
        <torusGeometry args={[1.55, 0.09, 16, 72]} />
        <meshStandardMaterial color="#FFD84A" emissive="#FFB300" emissiveIntensity={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <circleGeometry args={[1.5, 64]} />
        <meshBasicMaterial color="#FFF8E6" transparent opacity={0.9} />
      </mesh>
      {ticks.map((_, i) => {
        const a = (i / 24) * Math.PI * 2;
        const big = i % 6 === 0;
        return (
          <RBox
            key={i}
            pos={[Math.sin(a) * 1.28, Math.cos(a) * 1.28, 0.02]}
            size={[big ? 0.09 : 0.05, big ? 0.28 : 0.15, 0.04]}
            color={big ? '#2A2D36' : '#8A8F9C'}
            radius={0.02}
            rot={[0, 0, -a]}
            cast={false}
          />
        );
      })}
      {hands && (
        <group position={[0, 0, 0.06]}>
          <group rotation={[0, 0, hAng]}>
            <RBox pos={[0, 0.4, 0]} size={[0.1, 0.9, 0.04]} color="#2A2D36" radius={0.04} cast={false} />
          </group>
          <group rotation={[0, 0, mAng]}>
            <RBox pos={[0, 0.58, 0.03]} size={[0.06, 1.25, 0.04]} color="#E5484D" radius={0.03} cast={false} />
          </group>
          <Ball r={0.1} color="#2A2D36" cast={false} />
        </group>
      )}
      {/* titik orbit kecil */}
      {[0, 1, 2].map((i) => {
        const a = time * 0.9 + (i * Math.PI * 2) / 3;
        return <Ball key={i} pos={[Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.1]} r={0.12} color={['#6EC1FF', '#47D68A', '#FF9A3D'][i]} basic />;
      })}
    </group>
  );
};

export const Heart: React.FC<{color?: string; scale?: number}> = ({color = '#FF5D6C', scale = 1}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.5);
    s.bezierCurveTo(-0.9, 0.1, -0.55, 0.75, 0, 0.35);
    s.bezierCurveTo(0.55, 0.75, 0.9, 0.1, 0, -0.5);
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.25, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 4, curveSegments: 18});
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geo} scale={scale} castShadow>
      <meshStandardMaterial color={color} roughness={0.35} emissive={color} emissiveIntensity={0.25} />
    </mesh>
  );
};

export const Star3D: React.FC<{color?: string; scale?: number}> = ({color = '#FFD84A', scale = 1}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const n = 5;
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.22;
      const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3});
    g.center();
    return g;
  }, []);
  return (
    <mesh geometry={geo} scale={scale} castShadow>
      <meshStandardMaterial color={color} roughness={0.35} emissive={color} emissiveIntensity={0.35} />
    </mesh>
  );
};
