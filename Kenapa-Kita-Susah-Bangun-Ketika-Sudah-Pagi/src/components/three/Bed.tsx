import React from 'react';
import {RBox, Cyl} from './primitives';

export type BedProps = {
  /** tepi kiri selimut (x lokal). -0.7 = menutupi dari dada; -2.6 = menutupi kepala */
  blanketLeft?: number;
  /** tinggi selimut (1 = normal) */
  blanketHeight?: number;
  blanketWobble?: number;
};

/** Kasur + bantal + selimut. Pusat kasur di (0, 0, 0); permukaan kasur di y=1.25. */
export const Bed: React.FC<BedProps> = ({blanketLeft = -0.7, blanketHeight = 1, blanketWobble = 0}) => {
  const right = 2.85;
  const w = right - blanketLeft;
  const cx = (right + blanketLeft) / 2;
  const h = 1.05 * blanketHeight;
  return (
    <group>
      {/* rangka */}
      <RBox pos={[0, 0.55, 0]} size={[5.5, 0.5, 3.05]} color="#8A5A3A" radius={0.1} />
      {[-2.55, 2.55].flatMap((x) => [-1.35, 1.35].map((z) => (
        <Cyl key={`${x}${z}`} pos={[x, 0.15, z]} rt={0.14} h={0.5} color="#6E4529" seg={14} />
      )))}
      {/* papan kepala */}
      <RBox pos={[-2.78, 1.55, 0]} size={[0.28, 2.1, 3.1]} color="#7A4E30" radius={0.12} />
      <RBox pos={[2.78, 0.95, 0]} size={[0.24, 1.0, 3.05]} color="#7A4E30" radius={0.1} />
      {/* kasur & seprai */}
      <RBox pos={[0, 1.0, 0]} size={[5.25, 0.55, 2.85]} color="#CFE2F4" radius={0.2} rough={0.9} />
      {/* bantal */}
      <RBox pos={[-1.95, 1.5, -0.05]} size={[1.6, 0.46, 1.35]} color="#FFF6E9" radius={0.22} rough={0.95} />
      {/* selimut */}
      <group position={[cx, 1.78 + (h - 1.05) / 2, 0.05 + blanketWobble * 0.05]}>
        <RBox size={[w, h, 2.35]} color="#F29A4B" radius={0.34} rough={0.95} />
        {[-0.3, 0.55, 1.4].map((o, i) => (
          <RBox
            key={i}
            pos={[Math.min(w / 2 - 0.5, Math.max(-w / 2 + 0.5, o * (w / 3.6))), 0.02, 0]}
            size={[0.17, h + 0.03, 2.4]}
            color="#FFD7A8"
            radius={0.07}
            rough={0.95}
            cast={false}
          />
        ))}
      </group>
    </group>
  );
};
