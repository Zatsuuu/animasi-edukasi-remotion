import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type V3 = [number, number, number];

/** Kotak membulat (gaya kartun 3D). */
export const RBox: React.FC<{
  pos?: V3;
  size: V3;
  color: string;
  radius?: number;
  rot?: V3;
  rough?: number;
  emissive?: string;
  emissiveIntensity?: number;
  cast?: boolean;
  receive?: boolean;
  opacity?: number;
}> = ({pos = [0, 0, 0], size, color, radius = 0.08, rot = [0, 0, 0], rough = 0.7, emissive, emissiveIntensity = 0, cast = true, receive = true, opacity = 1}) => {
  const geo = useMemo(
    () => new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.min(radius, Math.min(...size) / 2 - 0.001)),
    [size[0], size[1], size[2], radius],
  );
  return (
    <mesh geometry={geo} position={pos} rotation={rot} castShadow={cast} receiveShadow={receive}>
      <meshStandardMaterial
        color={color}
        roughness={rough}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </mesh>
  );
};

export const Ball: React.FC<{
  pos?: V3;
  r?: number;
  scale?: V3;
  color: string;
  rough?: number;
  emissive?: string;
  emissiveIntensity?: number;
  basic?: boolean;
  cast?: boolean;
  opacity?: number;
}> = ({pos = [0, 0, 0], r = 1, scale = [1, 1, 1], color, rough = 0.6, emissive, emissiveIntensity = 0, basic, cast = true, opacity = 1}) => (
  <mesh position={pos} scale={scale} castShadow={cast && !basic} receiveShadow={!basic}>
    <sphereGeometry args={[r, 28, 20]} />
    {basic ? (
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} />
    ) : (
      <meshStandardMaterial
        color={color}
        roughness={rough}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1}
        opacity={opacity}
      />
    )}
  </mesh>
);

export const Cyl: React.FC<{
  pos?: V3;
  rt: number;
  rb?: number;
  h: number;
  color: string;
  rot?: V3;
  rough?: number;
  seg?: number;
  emissive?: string;
  emissiveIntensity?: number;
  cast?: boolean;
}> = ({pos = [0, 0, 0], rt, rb, h, color, rot = [0, 0, 0], rough = 0.7, seg = 32, emissive, emissiveIntensity = 0, cast = true}) => (
  <mesh position={pos} rotation={rot} castShadow={cast} receiveShadow>
    <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
    <meshStandardMaterial
      color={color}
      roughness={rough}
      emissive={emissive ?? '#000000'}
      emissiveIntensity={emissiveIntensity}
    />
  </mesh>
);

export const mix = (a: string, b: string, t: number): string => {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return '#' + ca.lerp(cb, Math.min(1, Math.max(0, t))).getHexString();
};
