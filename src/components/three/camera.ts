import * as THREE from 'three';
import {VIDEO} from '../../config/theme';

export type Shot = {
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** geser isi frame ke atas (fraksi tinggi) agar subjek tidak tertutup subtitle */
  lift?: number;
  roll?: number;
};

const cam = new THREE.PerspectiveCamera(40, VIDEO.width / VIDEO.height, 0.1, 300);

/** Proyeksikan titik dunia ke koordinat piksel frame 1080×1920 memakai shot kamera yang sama. */
export function projectToScreen(shot: Shot, p: THREE.Vector3 | [number, number, number]) {
  cam.fov = shot.fov;
  cam.aspect = VIDEO.width / VIDEO.height;
  cam.position.set(...shot.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(...shot.look);
  if (shot.roll) cam.rotateZ(shot.roll);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const v = Array.isArray(p) ? new THREE.Vector3(...p) : p.clone();
  v.project(cam);
  const lift = shot.lift ?? 0;
  return {
    x: ((v.x + 1) / 2) * VIDEO.width,
    y: ((1 - v.y) / 2 + -lift) * VIDEO.height,
    behind: v.z > 1,
  };
}
