import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {VIDEO} from '../../config/theme';
import {lerp} from '../../lib/ease';
import {Character} from '../character/Character';
import type {Pose} from '../character/pose';
import {rigAnchors} from '../character/rig';
import type {Shot} from './camera';
import {Bedroom, BedroomState} from './Bedroom';
import {SkyStage, SkyState} from './SkyStage';
import {StudioStage} from './StudioStage';
import {Brain, BioClock} from './BrainClock';

export type Stage = 'bedroom' | 'sky' | 'studio';

export const STAGE_OFFSET: Record<Stage, [number, number, number]> = {
  bedroom: [0, 0, 0],
  sky: [70, 0, 0],
  studio: [-70, 0, 0],
};

export type WorldState = {
  stage: Stage;
  /** 0 = siang hangat … 1 = malam biru (pencahayaan) */
  night: number;
  bg: string;
  bedroom: BedroomState;
  sky: SkyState;
  studioPop: number;
  phoneGlow: number;
  /** otak melayang di atas kepala */
  brain: {show: number; pulse: number; calm: number};
  /** jam biologis melingkar di belakang kepala */
  bioClock: {show: number; hour: number};
  time: number;
};

const CameraRig: React.FC<{shot: Shot}> = ({shot}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...shot.pos);
  camera.up.set(0, 1, 0);
  camera.fov = shot.fov;
  camera.aspect = VIDEO.width / VIDEO.height;
  camera.lookAt(...shot.look);
  if (shot.roll) camera.rotateZ(shot.roll);
  const lift = shot.lift ?? 0;
  camera.setViewOffset(VIDEO.width, VIDEO.height, 0, lift * VIDEO.height, VIDEO.width, VIDEO.height);
  camera.updateProjectionMatrix();
  return null;
};

const c = (hex: string) => new THREE.Color(hex);

const KeyLight: React.FC<{
  offset: [number, number, number];
  color: THREE.Color;
  intensity: number;
}> = ({offset, color, intensity}) => {
  const ref = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    if (ref.current) ref.current.target = target;
  }, [target]);
  return (
    <group position={offset}>
      <directionalLight
        ref={ref}
        color={color}
        intensity={intensity}
        position={[5, 9, 8]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <primitive object={target} position={[0, 1, -1]} />
    </group>
  );
};

const Lights: React.FC<{state: WorldState; camPos: [number, number, number]}> = ({state, camPos}) => {
  const night = state.night;
  const off = STAGE_OFFSET[state.stage];
  const key = c('#FFE2B0').lerp(c('#7C9BFF'), night);
  const sky = c('#FFF4DE').lerp(c('#3B4C92'), night);
  const ground = c('#C9966A').lerp(c('#1E2442'), night);
  const inBedroom = state.stage === 'bedroom';
  return (
    <>
      <hemisphereLight args={[sky, ground, lerp(1.25, 0.95, night)]} />
      <KeyLight offset={off} color={key} intensity={lerp(2.4, 1.5, night)} />
      <directionalLight
        color={night > 0.5 ? '#B8C8FF' : '#FFF3E0'}
        intensity={lerp(0.5, 1.15, night)}
        position={camPos}
      />
      <pointLight
        color="#FFB75E"
        intensity={inBedroom ? night * 9 * (0.35 + 0.65 * state.bedroom.lamp) : 0}
        distance={11}
        decay={1.6}
        position={[4.6, 3.4, -4.0]}
      />
      <pointLight
        color={night > 0.5 ? '#7C9BFF' : '#FFD9A0'}
        intensity={lerp(3, 4.5, night)}
        distance={22}
        decay={1.6}
        position={[off[0] - 6, off[1] + 4, off[2] + 4]}
      />
    </>
  );
};

export const World: React.FC<{
  shot: Shot;
  pose: Pose;
  state: WorldState;
  voice: number;
}> = ({shot, pose, state, voice}) => {
  const bg = c(state.bg);
  const off = STAGE_OFFSET[state.stage];
  const anchors = useMemo(() => rigAnchors(pose), [pose]);
  const headPos = anchors.head;
  return (
    <ThreeCanvas
      width={VIDEO.width}
      height={VIDEO.height}
      shadows
      gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.28}}
      camera={{fov: 40, near: 0.1, far: 400, position: [0, 3, 10]}}
      style={{position: 'absolute', inset: 0}}
    >
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 40, 120]} />
      <CameraRig shot={shot} />
      <Lights state={state} camPos={shot.pos} />

      <group position={STAGE_OFFSET.bedroom} visible={state.stage === 'bedroom'}>
        <Bedroom s={state.bedroom} />
      </group>
      <group position={STAGE_OFFSET.sky} visible={state.stage === 'sky'}>
        <SkyStage s={state.sky} />
      </group>
      <group position={STAGE_OFFSET.studio} visible={state.stage === 'studio'}>
        <StudioStage time={state.time} pop={state.studioPop} />
      </group>

      <Character pose={pose} time={state.time} voice={voice} phoneGlow={state.phoneGlow} />

      {state.brain.show > 0.01 && (
        <group position={[headPos.x, headPos.y + 1.45 + Math.sin(state.time * 2) * 0.05, headPos.z + 0.1]} scale={state.brain.show * 0.68}>
          <Brain pulse={state.brain.pulse} calm={state.brain.calm} time={state.time} />
        </group>
      )}
      {state.bioClock.show > 0.01 && (
        <group position={[headPos.x, headPos.y + 0.25, headPos.z - 1.4]} scale={state.bioClock.show * 1.05}>
          <BioClock hour={state.bioClock.hour} time={state.time} />
        </group>
      )}
      <group position={off} />
    </ThreeCanvas>
  );
};
