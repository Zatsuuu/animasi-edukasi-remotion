import React from 'react';
import {Ball, Cyl, RBox} from './primitives';
import {Bed} from './Bed';
import {Star3D} from './BrainClock';

export type SkyState = {
  /** sudut lengan matahari/bulan (rad). 0 = matahari di puncak */
  angle: number;
  night: number;
  time: number;
};

const Cloud: React.FC<{p: [number, number, number]; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <Ball pos={[0, 0, 0]} r={0.9} color="#FFFFFF" cast={false} />
    <Ball pos={[0.9, -0.1, 0]} r={0.7} color="#FFFFFF" cast={false} />
    <Ball pos={[-0.9, -0.15, 0]} r={0.65} color="#FFFFFF" cast={false} />
    <Ball pos={[0.2, 0.5, -0.1]} r={0.65} color="#FFFFFF" cast={false} />
  </group>
);

const STAR_POS: [number, number, number][] = [
  [-9, 9, -14], [-4, 12, -16], [3, 10.5, -15], [8, 13, -15], [11, 8.5, -14], [-12, 5.5, -13], [-1, 7.2, -15], [6, 6, -15], [-7, 3, -14], [10, 3.5, -14],
];

export const SkyStage: React.FC<{s: SkyState}> = ({s}) => {
  const R = 6.6;
  const sunVis = 1;
  return (
    <group>
      {/* pulau */}
      <Cyl pos={[0, -0.2, 0]} rt={7} h={0.4} color="#7ED08A" seg={56} rough={0.95} />
      <Cyl pos={[0, -2.2, 0]} rt={7} rb={3.2} h={3.6} color="#9A6B46" seg={56} rough={0.95} />
      <Ball pos={[-4.8, 0.6, 1.6]} r={0.9} color="#47C37A" scale={[1, 1.1, 1]} />
      <Ball pos={[-5.6, 0.5, 0.6]} r={0.7} color="#3DB06C" />
      <Cyl pos={[5.2, 0.55, 2.2]} rt={0.12} h={1.1} color="#8A5A3A" />
      <Ball pos={[5.2, 1.5, 2.2]} r={0.7} color="#47C37A" />
      <group position={[0, 0.0, -0.6]}>
        <Bed blanketLeft={-0.7} blanketHeight={0.55} />
      </group>

      {/* langit */}
      <group position={[0, 3.4, -12]} rotation={[0, 0, s.angle]}>
        <group position={[0, R, 0]}>
          <Ball r={1.5} color="#FFD84A" basic />
          <Ball r={2.3} color="#FFE27A" basic opacity={0.28} />
          {Array.from({length: 10}).map((_, i) => {
            const a = (i / 10) * Math.PI * 2 + s.time * 0.4;
            return <RBox key={i} pos={[Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0]} size={[0.5, 0.14, 0.14]} color="#FFC83D" radius={0.06} rot={[0, 0, a]} cast={false} />;
          })}
          {/* wajah matahari */}
          <Ball pos={[-0.45, 0.15, 1.3]} r={0.12} scale={[1, 1.4, 0.5]} color="#6B4A1E" basic />
          <Ball pos={[0.45, 0.15, 1.3]} r={0.12} scale={[1, 1.4, 0.5]} color="#6B4A1E" basic />
          <mesh position={[0, -0.3, 1.32]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.3, 0.05, 8, 20, Math.PI]} />
            <meshBasicMaterial color="#6B4A1E" />
          </mesh>
        </group>
        <group position={[0, -R, 0]} rotation={[0, 0, -s.angle * 0]}>
          <Ball r={1.25} color="#EDEBFF" basic />
          <Ball pos={[-0.4, 0.4, 1.1]} r={0.22} color="#CFCBF0" basic />
          <Ball pos={[0.45, -0.3, 1.1]} r={0.3} color="#CFCBF0" basic />
          <Ball pos={[0.35, 0.55, 1.1]} r={0.14} color="#CFCBF0" basic />
          {/* mata tertutup bulan */}
          <mesh position={[-0.4, -0.05, 1.18]}>
            <torusGeometry args={[0.16, 0.035, 8, 16, Math.PI]} />
            <meshBasicMaterial color="#5B5A8C" />
          </mesh>
          <mesh position={[0.4, -0.05, 1.18]}>
            <torusGeometry args={[0.16, 0.035, 8, 16, Math.PI]} />
            <meshBasicMaterial color="#5B5A8C" />
          </mesh>
        </group>
      </group>
      <group position={[0, 0, 0]}>
        <Cloud p={[-2 + ((s.time * 0.25) % 2), 12.5, -10]} s={1.0} />
        <Cloud p={[5.5 - ((s.time * 0.2) % 2), 10, -12]} s={1.4} />
        <Cloud p={[-3, 12.5, -13]} s={0.9} />
      </group>
      {/* bukit */}
      <Ball pos={[-9, -2, -12]} r={7} color="#6FC97F" cast={false} />
      <Ball pos={[8, -3, -13]} r={8} color="#5DB96F" cast={false} />
      {/* bintang malam */}
      {s.night > 0.05 && (
        <group scale={s.night}>
          {STAR_POS.map((p, i) => (
            <group key={i} position={p} rotation={[0, 0, s.time * 0.5 + i]}>
              <Star3D scale={0.45 + (i % 3) * 0.15} color={i % 2 ? '#FFF3C4' : '#FFD84A'} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
};
