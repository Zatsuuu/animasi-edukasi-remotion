import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Ball, Cyl, RBox} from './primitives';
import {Heart, Star3D} from './BrainClock';
import {AlarmClock} from './AlarmClock';

function gradientTexture(top: string, bottom: string) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const Bubble: React.FC<{p: [number, number, number]; s?: number; dots?: boolean; color?: string}> = ({p, s = 1, dots = true, color = '#FFFFFF'}) => (
  <group position={p} scale={s}>
    <RBox size={[1.7, 1.05, 0.35]} color={color} radius={0.4} rough={0.4} />
    <mesh position={[-0.5, -0.62, 0]} rotation={[0, 0, 0.6]}>
      <coneGeometry args={[0.2, 0.4, 3]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
    {dots && [-0.4, 0, 0.4].map((x, i) => <Ball key={i} pos={[x, 0, 0.2]} r={0.11} color="#6B7280" basic />)}
  </group>
);

/** Studio berwarna pastel untuk adegan penutup & ajakan komentar/follow. */
export const StudioStage: React.FC<{time: number; pop: number}> = ({time, pop}) => {
  const tex = useMemo(() => gradientTexture('#7C6BD6', '#FFB38A'), []);
  return (
    <group>
      {/* latar melengkung */}
      <mesh position={[0, 6, -2]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[15, 15, 22, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} />
      </mesh>
      <Cyl pos={[0, -0.15, 0]} rt={7.5} h={0.3} color="#FFF1E0" seg={64} rough={0.5} />
      <Cyl pos={[0, 0.02, 0]} rt={5.4} h={0.06} color="#FFD84A" seg={64} rough={0.5} cast={false} />
      <Cyl pos={[0, 0.05, 0]} rt={4.8} h={0.06} color="#FFF1E0" seg={64} rough={0.5} cast={false} />

      {/* properti melayang */}
      <group position={[-3.6, 5.6 + Math.sin(time * 1.4) * 0.18, -3]} rotation={[0, 0.5, 0.15]}>
        <Bubble p={[0, 0, 0]} s={1.25} color="#FFFFFF" />
      </group>
      <group position={[3.7, 6.3 + Math.sin(time * 1.2 + 1) * 0.2, -3.2]} rotation={[0, -0.5, -0.1]}>
        <Bubble p={[0, 0, 0]} s={1.15} color="#FFE9A8" />
      </group>
      <group position={[-4.2, 1.8, -2.4]} scale={0.9} rotation={[0, 0.5, 0]}>
        <RBox pos={[0, 0, 0]} size={[2.1, 0.75, 1.6]} color="#FFF6E9" radius={0.3} rough={0.95} />
        <RBox pos={[0, 0.0, 0]} size={[2.14, 0.2, 1.64]} color="#9BD5F4" radius={0.1} rough={0.95} />
      </group>
      <group position={[4.3, 1.5 + Math.sin(time * 2) * 0.05, -2.2]} scale={1.0} rotation={[0, -0.4, 0]}>
        <AlarmClock hour={6.0} />
      </group>
      {[[-2.4, 8.2, -4, '#FF5D6C'], [2.2, 8.8, -4.5, '#FF8FA3'], [0.3, 9.8, -5, '#FF5D6C']].map(([x, y, z, c], i) => (
        <group key={i} position={[x as number, (y as number) + Math.sin(time * 1.6 + i) * 0.25, z as number]} rotation={[0, Math.sin(time + i) * 0.5, 0]}>
          <Heart color={c as string} scale={0.85 + pop * 0.0} />
        </group>
      ))}
      {[[-5.4, 4.2, -3.5], [5.5, 3.8, -3.4], [-1.8, 11, -6], [4.2, 10.4, -6]].map(([x, y, z], i) => (
        <group key={i} position={[x, y + Math.sin(time * 1.3 + i * 2) * 0.2, z]} rotation={[0, time * 0.8 + i, 0.2]}>
          <Star3D scale={0.9} color={i % 2 ? '#FFD84A' : '#FFFFFF'} />
        </group>
      ))}
    </group>
  );
};
