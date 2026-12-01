import React from 'react';
import {Ball, Cyl, RBox} from './primitives';
import {Bed} from './Bed';
import {AlarmClock} from './AlarmClock';
import {inv} from '../../lib/ease';

export type BedroomState = {
  night: number; // 0 siang … 1 malam
  blanketLeft: number;
  blanketHeight: number;
  curtain: number; // 0 tertutup … 1 terbuka
  lamp: number; // 0 mati … 1 menyala
  alarmShake: number;
  alarmHour: number;
  time: number;
};

const Star: React.FC<{p: [number, number, number]; s: number}> = ({p, s}) => (
  <Ball pos={p} r={s} color="#FFFFFF" basic />
);

const STARS: [number, number, number, number][] = [
  [-0.7, 1.0, 0, 0.035], [0.5, 0.4, 0, 0.03], [-0.2, -0.2, 0, 0.04], [0.8, -0.6, 0, 0.03],
  [-0.5, -1.0, 0, 0.03], [0.1, 1.15, 0, 0.025], [0.75, 0.9, 0, 0.03],
];

export const Bedroom: React.FC<{s: BedroomState}> = ({s}) => {
  const night = s.night;
  const sunny = 1 - night;
  return (
    <group>
      {/* lantai */}
      <RBox pos={[0, -0.2, -0.5]} size={[18, 0.4, 13]} color="#C48F5B" radius={0.05} rough={0.8} />
      {Array.from({length: 18}).map((_, i) => (
        <RBox key={i} pos={[-8.5 + i, 0.012, -0.5]} size={[0.025, 0.01, 12.8]} color="#A97444" radius={0.004} cast={false} />
      ))}
      {/* karpet */}
      <Cyl pos={[0.6, 0.035, 1.6]} rt={3.2} h={0.07} color="#E4755F" seg={48} rough={0.95} />
      <Cyl pos={[0.6, 0.075, 1.6]} rt={2.5} h={0.03} color="#F6B78C" seg={48} rough={0.95} cast={false} />
      <Cyl pos={[0.6, 0.095, 1.6]} rt={1.5} h={0.03} color="#E4755F" seg={48} rough={0.95} cast={false} />

      {/* dinding */}
      <RBox pos={[0, 3.4, -4.3]} size={[18, 7.4, 0.3]} color="#F4DFC0" radius={0.04} rough={0.95} />
      <RBox pos={[0, 0.85, -4.12]} size={[18, 1.7, 0.1]} color="#4FA7A0" radius={0.03} rough={0.9} cast={false} />
      <RBox pos={[0, 1.72, -4.1]} size={[18, 0.1, 0.14]} color="#F8F1E4" radius={0.03} cast={false} />
      <RBox pos={[-8.8, 3.4, -0.5]} size={[0.3, 7.4, 13]} color="#EBD2AE" radius={0.04} rough={0.95} />
      <RBox pos={[8.8, 3.4, -0.5]} size={[0.3, 7.4, 13]} color="#EBD2AE" radius={0.04} rough={0.95} />
      <RBox pos={[0, 7.2, -0.5]} size={[18, 0.3, 13]} color="#F4DFC0" radius={0.04} />

      {/* jendela */}
      <group position={[4.6, 4.1, -4.05]}>
        <RBox size={[2.9, 3.3, 0.25]} color="#F8F1E4" radius={0.08} />
        <mesh position={[0, 0, 0.14]}>
          <planeGeometry args={[2.5, 2.9]} />
          <meshBasicMaterial color={night > 0.5 ? '#101845' : '#BFE6FF'} />
        </mesh>
        {/* langit siang/malam (cross-fade) */}
        <mesh position={[0, 0, 0.145]}>
          <planeGeometry args={[2.5, 2.9]} />
          <meshBasicMaterial color={night > 0.5 ? '#101845' : '#9CD7FF'} transparent opacity={0.0} />
        </mesh>
        {night > 0.4 && (
          <group position={[0, 0, 0.16]} scale={inv(0.4, 0.7, night)}>
            {STARS.map(([x, y, z, r], i) => <Star key={i} p={[x, y, z]} s={r} />)}
            <Ball pos={[0.55, 0.85, 0]} r={0.26} color="#FFF3C4" basic />
            <Ball pos={[0.66, 0.92, 0.01]} r={0.22} color="#101845" basic />
          </group>
        )}
        {night <= 0.4 && sunny > 0.5 && (
          <group position={[0.55, 0.85, 0.16]}>
            <Ball r={0.3} color="#FFE27A" basic />
            <Ball r={0.45} color="#FFE27A" basic opacity={0.25} />
          </group>
        )}
        {/* kusen silang */}
        <RBox pos={[0, 0, 0.2]} size={[0.08, 2.9, 0.06]} color="#F8F1E4" radius={0.02} cast={false} />
        <RBox pos={[0, 0, 0.2]} size={[2.5, 0.08, 0.06]} color="#F8F1E4" radius={0.02} cast={false} />
        {/* tirai */}
        <group position={[0, 0.1, 0.3]}>
          <RBox pos={[-1.15 - 0.55 * (1 - s.curtain) * 0, 0, 0]} size={[0.9 + 1.0 * (1 - s.curtain), 3.5, 0.2]} color="#E9A6A0" radius={0.1} rough={0.95}
            rot={[0, 0, 0]}
          />
          <RBox pos={[1.15, 0, 0]} size={[0.9 + 1.0 * (1 - s.curtain), 3.5, 0.2]} color="#E9A6A0" radius={0.1} rough={0.95} />
        </group>
      </group>

      {/* rak & dekor dinding */}
      <RBox pos={[-5.2, 4.2, -3.9]} size={[2.6, 0.12, 0.7]} color="#8A5A3A" radius={0.04} />
      {[[-5.9, '#E5484D'], [-5.6, '#4F8EF7'], [-5.3, '#F2C94C']].map(([x, c], i) => (
        <RBox key={i} pos={[x as number, 4.62, -3.9]} size={[0.24, 0.75 + i * 0.05, 0.5]} color={c as string} radius={0.03} />
      ))}
      <Cyl pos={[-4.4, 4.5, -3.9]} rt={0.28} rb={0.2} h={0.55} color="#F4EBDD" />
      <Ball pos={[-4.4, 4.95, -3.9]} r={0.38} color="#47D68A" />
      <Ball pos={[-4.25, 5.12, -3.85]} r={0.28} color="#2FAE6A" />
      <RBox pos={[-1.2, 5.0, -4.1]} size={[1.9, 1.4, 0.1]} color="#F8F1E4" radius={0.04} />
      <RBox pos={[-1.2, 5.0, -4.03]} size={[1.6, 1.1, 0.04]} color="#8FD3E8" radius={0.03} cast={false} />
      <Ball pos={[-1.5, 5.2, -3.98]} r={0.2} color="#FFE27A" basic />
      <RBox pos={[-1.2, 4.7, -4.0]} size={[1.6, 0.4, 0.03]} color="#47D68A" radius={0.02} cast={false} />

      {/* kasur */}
      <group position={[0, 0, -1.6]}>
        <Bed blanketLeft={s.blanketLeft} blanketHeight={s.blanketHeight} />
      </group>

      {/* nakas */}
      <group position={[4.1, 0, -2.4]}>
        <RBox pos={[0, 0.7, 0]} size={[1.5, 1.4, 1.3]} color="#9B6B43" radius={0.1} />
        <RBox pos={[0, 0.95, 0.66]} size={[1.2, 0.5, 0.04]} color="#7A4E30" radius={0.02} cast={false} />
        <Cyl pos={[0, 0.95, 0.7]} rt={0.05} h={0.06} color="#F2C94C" rot={[Math.PI / 2, 0, 0]} />
        <group position={[-0.15, 1.95, 0.05]} scale={0.95}>
          <AlarmClock hour={s.alarmHour} shake={s.alarmShake} time={s.time} glow={night} />
        </group>
        {/* lampu meja */}
        <group position={[0.48, 1.4, -0.2]}>
          <Cyl pos={[0, 0.06, 0]} rt={0.24} h={0.12} color="#F8F1E4" />
          <Cyl pos={[0, 0.5, 0]} rt={0.04} h={0.9} color="#F8F1E4" />
          <mesh position={[0, 1.08, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.42, 0.45, 28, 1, true]} />
            <meshStandardMaterial color="#FFE9B8" side={2} emissive="#FFC864" emissiveIntensity={s.lamp * 1.1} roughness={0.9} />
          </mesh>
          <Ball pos={[0, 1.02, 0]} r={0.14} color="#FFF2C9" basic opacity={s.lamp} />
        </group>
      </group>

      {/* sandal & tanaman */}
      <RBox pos={[-1.2, 0.1, 1.0]} size={[0.5, 0.18, 0.95]} color="#E8D9C3" radius={0.09} rot={[0, 0.2, 0]} />
      <RBox pos={[-0.6, 0.1, 1.15]} size={[0.5, 0.18, 0.95]} color="#E8D9C3" radius={0.09} rot={[0, 0.1, 0]} />
      <group position={[-6.4, 0, -2.9]}>
        <Cyl pos={[0, 0.5, 0]} rt={0.65} rb={0.5} h={1.0} color="#E4755F" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Ball key={i} pos={[Math.sin(i * 1.7) * 0.5, 1.6 + (i % 3) * 0.45, Math.cos(i * 2.1) * 0.4]} r={0.55 - (i % 3) * 0.06} color={i % 2 ? '#2FAE6A' : '#47D68A'} />
        ))}
      </group>
    </group>
  );
};
