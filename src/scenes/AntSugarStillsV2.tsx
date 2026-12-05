import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import cuesData from '../data/ant-sugar-stills-cues.json';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {EggCharacter} from '../remake/EggCharacter';
import {Ant, AntMarch} from '../remake/Ant';
import {CameraController, type CamKey} from '../remake/CameraRig';
import {PainterlyLights, Room} from '../remake/sets';

export const ANT_SUGAR_STILLS_DURATION = cuesData.durationInFrames;

/**
 * QC stills for the v2 asset rebuild — two 30-frame plates:
 *  A (frames 0-29):  hero face close-up (the character complaint)
 *  B (frames 30-59): ant macro on a counter (the "ants are not ants" complaint)
 * Extract frame 15 and frame 45.
 */

const FacePlate: React.FC = () => {
  const cam: CamKey = {frame: 0, pos: [0.55, 3.75, 3.55], lookAt: [0, 3.25, 0.4], fov: 44};
  return (
    <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 44, near: 0.1, far: 120, position: cam.pos}}>
      <CameraController cam={cam} />
      <PainterlyLights />
      <fog attach="fog" args={['#e8cf9e', 26, 60]} />
      <Room floorColor="#7d5a34" wallColor="#dcb98a" width={24} depth={19} backZ={-6} />
      <EggCharacter
        position={[0, 0, 0.4]}
        rotationY={0.12}
        face="determined"
        pose="point"
        bodyColor="#7fb2e5"
        trimColor="#ffffff"
      />
    </ThreeCanvas>
  );
};

const AntPlate: React.FC = () => {
  const cam: CamKey = {frame: 0, pos: [1.5, 1.85, 1.85], lookAt: [-0.15, 1.02, 0], fov: 42};
  return (
    <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 42, near: 0.1, far: 120, position: cam.pos}}>
      <CameraController cam={cam} />
      <PainterlyLights />
      <fog attach="fog" args={['#e8cf9e', 26, 60]} />
      <Room floorColor="#7d5a34" wallColor="#dcb98a" width={24} depth={19} backZ={-6} />
      {/* counter block the ants march on */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 1.0, 2.6]} />
          <NoiseMaterial kind="wood" color="#96754a" repeat={[3, 1]} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.05, 0]} receiveShadow>
          <boxGeometry args={[5.8, 0.12, 3.0]} />
          <NoiseMaterial kind="stucco" color="#efe7d6" repeat={[3, 1]} bumpScale={0.03} roughness={0.45} />
        </mesh>
      </group>
      {/* hero ants, enlarged so every leg and antenna reads */}
      <AntMarch from={[-1.5, -0.25]} to={[1.3, 0.3]} y={1.12} count={3} speed={0.0028} scale={2.3} />
      <Ant position={[0.95, 1.12, -0.55]} rotY={-2.2} scale={2.3} />
      {/* the prize: a crumb + sugar crystals at the end of the trail */}
      <mesh position={[1.45, 1.16, -0.5]} rotation={[0.4, 1.1, 0.2]} castShadow>
        <icosahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial color="#d9b878" roughness={0.95} flatShading />
      </mesh>
      {[
        [1.25, 1.13, -0.2, 0.045],
        [1.6, 1.13, -0.75, 0.035],
        [1.1, 1.13, -0.7, 0.03],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[i * 1.3, i * 0.7, i * 2.1]}>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
      ))}
    </ThreeCanvas>
  );
};

export const AntSugarStillsV2: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: '#191410'}}>
    <Sequence from={0} durationInFrames={30}>
      <FacePlate />
    </Sequence>
    <Sequence from={30} durationInFrames={30}>
      <AntPlate />
    </Sequence>
  </AbsoluteFill>
);
