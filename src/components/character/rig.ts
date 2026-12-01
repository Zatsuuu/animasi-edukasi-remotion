import * as THREE from 'three';
import type {Pose} from './pose';

/** Konstanta rangka karakter (dipakai Character & perhitungan anchor 2D). */
export const RIG = {
  torsoH: 1.1,
  torsoW: 0.95,
  torsoD: 0.64,
  neckY: 1.12,
  headR: 0.62,
  headCenterY: 0.6,
  shoulderX: 0.66,
  shoulderY: 0.95,
  upperArm: 0.58,
  foreArm: 0.52,
  hipX: 0.27,
  thigh: 0.62,
  shin: 0.58,
} as const;

const D2R = Math.PI / 180;

export function applyRoot(g: THREE.Object3D, p: Pose) {
  g.position.set(p.x, p.y, p.z);
  g.rotation.set(p.rx * D2R, p.ry * D2R, p.rz * D2R, 'YXZ');
  g.scale.setScalar(p.scale);
}

const root = new THREE.Object3D();
const torso = new THREE.Object3D();
const head = new THREE.Object3D();
const armR = new THREE.Object3D();
const foreR = new THREE.Object3D();
const handR = new THREE.Object3D();
root.add(torso);
torso.add(head);
torso.add(armR);
armR.add(foreR);
foreR.add(handR);
head.position.set(0, RIG.neckY, 0);
armR.position.set(RIG.shoulderX, RIG.shoulderY, 0);
foreR.position.set(0, -RIG.upperArm, 0);
handR.position.set(0, -RIG.foreArm - 0.08, 0.02);

export type Anchors = {
  head: THREE.Vector3;
  mouth: THREE.Vector3;
  top: THREE.Vector3;
  handR: THREE.Vector3;
  chest: THREE.Vector3;
};

/** Hitung posisi dunia titik penting karakter dari pose (forward kinematics). */
export function rigAnchors(p: Pose): Anchors {
  applyRoot(root, p);
  torso.rotation.set(p.torsoX * D2R, p.torsoY * D2R, p.torsoZ * D2R);
  head.rotation.set(p.headX * D2R, p.headY * D2R, p.headZ * D2R, 'YXZ');
  armR.rotation.set(-p.rShX * D2R, 0, p.rShZ * D2R);
  foreR.rotation.set(-p.rElb * D2R, 0, 0);
  root.updateMatrixWorld(true);
  const v = (o: THREE.Object3D, off: [number, number, number] = [0, 0, 0]) =>
    o.localToWorld(new THREE.Vector3(...off));
  return {
    head: v(head, [0, RIG.headCenterY, 0]),
    mouth: v(head, [0, RIG.headCenterY - 0.28, 0.55]),
    top: v(head, [0, RIG.headCenterY + 0.85, 0]),
    handR: v(handR),
    chest: v(torso, [0, 0.65, 0]),
  };
}
