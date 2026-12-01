import React from 'react';
import {Ball, Cyl, RBox} from './primitives';

/** Jam weker klasik dua lonceng. `hour` dalam jam desimal (6.5 = 06:30). */
export const AlarmClock: React.FC<{hour?: number; shake?: number; time?: number; glow?: number}> = ({
  hour = 6,
  shake = 0,
  time = 0,
  glow = 0,
}) => {
  const jx = shake * Math.sin(time * 70) * 0.025;
  const jr = shake * Math.sin(time * 63) * 0.12;
  const hAng = -((hour % 12) / 12) * Math.PI * 2;
  const mAng = -((hour % 1)) * Math.PI * 2;
  const bell = shake * Math.sin(time * 90) * 0.1;
  return (
    <group position={[jx, 0, 0]} rotation={[0, 0, jr]}>
      {/* kaki */}
      <Cyl pos={[-0.28, -0.32, 0]} rt={0.05} h={0.2} color="#B3303A" rot={[0, 0, 0.5]} />
      <Cyl pos={[0.28, -0.32, 0]} rt={0.05} h={0.2} color="#B3303A" rot={[0, 0, -0.5]} />
      {/* badan */}
      <Cyl pos={[0, 0, 0]} rt={0.46} h={0.28} color="#E5484D" rot={[Math.PI / 2, 0, 0]} seg={40} />
      {/* muka jam */}
      <Cyl pos={[0, 0, 0.145]} rt={0.37} h={0.02} color={glow > 0 ? '#FFF6D8' : '#FFFFFF'} rot={[Math.PI / 2, 0, 0]} seg={40} emissive="#FFE9A8" emissiveIntensity={glow * 0.6} />
      {Array.from({length: 12}).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <RBox key={i} pos={[Math.sin(a) * 0.3, Math.cos(a) * 0.3, 0.165]} size={[0.035, i % 3 === 0 ? 0.1 : 0.055, 0.02]} color="#2A2D36" radius={0.01} rot={[0, 0, -a]} cast={false} />;
      })}
      <group position={[0, 0, 0.18]}>
        <group rotation={[0, 0, hAng]}>
          <RBox pos={[0, 0.1, 0]} size={[0.05, 0.22, 0.02]} color="#2A2D36" radius={0.015} cast={false} />
        </group>
        <group rotation={[0, 0, mAng]}>
          <RBox pos={[0, 0.14, 0.015]} size={[0.035, 0.3, 0.02]} color="#2A2D36" radius={0.012} cast={false} />
        </group>
        <Ball r={0.035} color="#2A2D36" cast={false} />
      </group>
      {/* lonceng */}
      <group position={[-0.3, 0.42, 0]} rotation={[0, 0, 0.6 + bell]}>
        <mesh castShadow>
          <sphereGeometry args={[0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#F2C94C" roughness={0.3} metalness={0.5} />
        </mesh>
      </group>
      <group position={[0.3, 0.42, 0]} rotation={[0, 0, -0.6 - bell]}>
        <mesh castShadow>
          <sphereGeometry args={[0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#F2C94C" roughness={0.3} metalness={0.5} />
        </mesh>
      </group>
      <group position={[0, 0.58 + bell * 0.3, 0]} rotation={[0, 0, bell * 2]}>
        <Cyl rt={0.02} h={0.26} color="#555" rot={[0, 0, 0]} />
        <Ball pos={[0, 0.17, 0]} r={0.07} color="#555" />
      </group>
    </group>
  );
};
