import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import cuesData from '../data/ant-sugar3d-cues.json';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {EggCharacter, type EggPose} from '../remake/EggCharacter';
import type {FaceKind} from '../remake/faces';
import {CameraController, sampleSmoothCam, type CamKey} from '../remake/CameraRig';
import {KaraokeHUD, type CapCue, type LineCue} from '../remake/Captions';
import {PainterlyLights, Room, WindowProp, DoorProp, SignProp} from '../remake/sets';

export const ANT_SUGAR_3D_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CapCue[];
const LINES = cuesData.lines as LineCue[];
const L = (id: string) => LINES.find((x) => x.id === id)!;

/* ---------------------------------- props ---------------------------------- */

const Ant: React.FC<{position: [number, number, number]; rotY?: number; scale?: number}> = ({
  position,
  rotY = 0,
  scale = 1,
}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <mesh position={[0, 0.09, 0]}>
      <sphereGeometry args={[0.11, 8, 8]} />
      <meshStandardMaterial color="#2b1a0e" roughness={0.6} />
    </mesh>
    <mesh position={[0.14, 0.1, 0]}>
      <sphereGeometry args={[0.075, 8, 8]} />
      <meshStandardMaterial color="#3a2413" roughness={0.6} />
    </mesh>
    <mesh position={[-0.13, 0.08, 0]}>
      <sphereGeometry args={[0.085, 8, 8]} />
      <meshStandardMaterial color="#241407" roughness={0.6} />
    </mesh>
  </group>
);

const AntMarch: React.FC<{
  from: [number, number];
  to: [number, number];
  y: number;
  count: number;
  speed?: number;
}> = ({from, to, y, count, speed = 0.0011}) => {
  const frame = useCurrentFrame();
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const rotY = Math.atan2(dx, dz) + Math.PI / 2;
  return (
    <>
      {Array.from({length: count}).map((_, i) => {
        const t = (i / count + frame * speed) % 1;
        return (
          <Ant
            key={i}
            position={[from[0] + dx * t, y + Math.abs(Math.sin(frame * 0.5 + i)) * 0.02, from[1] + dz * t]}
            rotY={rotY}
          />
        );
      })}
    </>
  );
};

const SugarJar: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.42, 0.46, 0.95, 16]} />
      <meshStandardMaterial color="#eef6f8" roughness={0.12} metalness={0.05} transparent opacity={0.9} />
    </mesh>
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.36, 0.4, 0.5, 12]} />
      <meshStandardMaterial color="#ffffff" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.55, 0]} castShadow>
      <cylinderGeometry args={[0.46, 0.46, 0.14, 16]} />
      <NoiseMaterial kind="metal" color="#b03a2e" metalness={0.5} roughness={0.4} />
    </mesh>
    <SignProp position={[0, 0, 0.47]} text="SUGAR" w={0.62} h={0.3} font={120} bg="#f7f2df" />
  </group>
);

const Vault: React.FC<{position: [number, number, number]; open: boolean}> = ({position, open}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[1.5, 1.35, 1.5]} />
      <NoiseMaterial kind="metal" color="#5d6a76" metalness={0.75} roughness={0.35} />
    </mesh>
    <group position={[-0.75, 0, 0.78]} rotation={[0, open ? -1.9 : 0, 0]}>
      <mesh position={[0.75, 0, 0]} castShadow>
        <boxGeometry args={[1.5, 1.35, 0.14]} />
        <NoiseMaterial kind="metal" color="#6d7b88" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.1, 20]} />
        <NoiseMaterial kind="metal" color="#39424c" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 0, 0.2]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshBasicMaterial color="#ffd94d" toneMapped={false} />
      </mesh>
    </group>
    {open && <SugarJar position={[0, 0.15, 0.1]} />}
  </group>
);

const MoatRing: React.FC<{w: number; d: number; cz: number}> = ({w, d, cz}) => {
  const t = 0.95;
  const strip = (x: number, z: number, sx: number, sz: number, key: number) => (
    <mesh key={key} position={[x, 0.07, z]} receiveShadow>
      <boxGeometry args={[sx, 0.14, sz]} />
      <meshStandardMaterial color="#2e6b99" roughness={0.12} metalness={0.1} />
    </mesh>
  );
  return (
    <group>
      {strip(0, cz - d / 2, w, t, 0)}
      {strip(0, cz + d / 2, w, t, 1)}
      {strip(-w / 2 + t / 2, cz, t, d - t * 2, 2)}
      {strip(w / 2 - t / 2, cz, t, d - t * 2, 3)}
    </group>
  );
};

const PaperBoat: React.FC<{position: [number, number, number]; rotY?: number; big?: boolean}> = ({
  position,
  rotY = 0,
  big = false,
}) => {
  const s = big ? 2.1 : 1;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh castShadow rotation={[0, 0, 0]}>
        <coneGeometry args={[0.34, 0.5, 4]} />
        <meshStandardMaterial color="#f7f4ea" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.5, 6]} />
        <meshStandardMaterial color="#8a5a2b" roughness={0.8} />
      </mesh>
      <mesh position={[0.11, 0.42, 0]}>
        <planeGeometry args={[0.2, 0.14]} />
        <meshBasicMaterial color="#d64541" side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};

const Cockroach: React.FC<{position: [number, number, number]; rotY?: number; scale?: number}> = ({
  position,
  rotY = 0,
  scale = 1,
}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <mesh position={[0, 0.1, 0]} scale={[1, 0.55, 1.5]}>
      <sphereGeometry args={[0.16, 10, 8]} />
      <meshStandardMaterial color="#6e4520" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.11, 0.26]}>
      <sphereGeometry args={[0.09, 8, 8]} />
      <meshStandardMaterial color="#54341a" roughness={0.4} />
    </mesh>
    {[-0.5, 0.5].map((r, i) => (
      <mesh key={i} position={[i === 0 ? -0.08 : 0.08, 0.22, 0.36]} rotation={[0.5, 0, r]}>
        <cylinderGeometry args={[0.012, 0.012, 0.34, 4]} />
        <meshStandardMaterial color="#3a2410" roughness={0.5} />
      </mesh>
    ))}
  </group>
);

const Mug: React.FC<{position: [number, number, number]; color?: string}> = ({position, color = '#d64541'}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.16, 0.13, 0.34, 12]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
    <mesh position={[0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.11, 0.03, 8, 16]} />
      <meshStandardMaterial color={color} roughness={0.4} />
    </mesh>
  </group>
);

const Flag: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.035, 0.035, 1.7, 6]} />
      <meshStandardMaterial color="#5b3a1e" roughness={0.8} />
    </mesh>
    <mesh position={[0.3, 0.62, 0]}>
      <planeGeometry args={[0.6, 0.4]} />
      <meshBasicMaterial color="#d64541" side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  </group>
);

/* ---------------------------------- scene ---------------------------------- */

const CAM_KEYS: CamKey[] = [
  {frame: 0, pos: [7.5, 7.0, 11.5], lookAt: [0, 1.8, -0.8], fov: 47},
  {frame: L('L01').endFrame, pos: [2.2, 4.2, 6.0], lookAt: [0, 2.2, -0.8], fov: 46},
  {frame: L('L02').endFrame, pos: [-1.2, 3.9, 4.6], lookAt: [-2.6, 2.4, -0.6], fov: 46},
  {frame: L('L03').endFrame, pos: [2.6, 3.4, 3.0], lookAt: [0.2, 2.3, -0.9], fov: 45},
  {frame: L('L04').endFrame, pos: [1.5, 3.1, 1.9], lookAt: [0, 2.4, -0.8], fov: 44},
  {frame: L('L05').endFrame, pos: [2.4, 2.9, 2.6], lookAt: [0.9, 2.2, 0.2], fov: 45},
  {frame: 573, pos: [0.6, 3.3, 2.2], lookAt: [0.2, 2.3, -0.8], fov: 44},
  {frame: L('L06').endFrame, pos: [1.9, 3.0, 2.9], lookAt: [0.6, 2.2, 0.0], fov: 45},
  {frame: L('L07').endFrame, pos: [-3.9, 4.6, 5.2], lookAt: [0, 1.2, -0.4], fov: 47},
  {frame: L('L08').endFrame, pos: [3.4, 3.7, 3.6], lookAt: [1.8, 2.2, -0.2], fov: 45},
  {frame: L('L09').endFrame, pos: [2.5, 1.7, 3.6], lookAt: [0.8, 0.4, 1.2], fov: 46},
  {frame: L('L10').endFrame, pos: [6.0, 6.4, 7.2], lookAt: [0, 1.0, -0.6], fov: 48},
  {frame: L('L11').endFrame, pos: [-3.2, 2.3, 4.4], lookAt: [0.6, 0.5, 1.5], fov: 46},
  {frame: L('L12').endFrame, pos: [0.4, 4.8, 8.2], lookAt: [0, 1.9, -0.8], fov: 47},
  {frame: L('L13').endFrame, pos: [2.2, 3.6, 3.2], lookAt: [0.2, 2.4, -0.8], fov: 45},
  {frame: L('L14').endFrame, pos: [4.2, 3.9, 6.4], lookAt: [8.0, 2.4, 1.7], fov: 46},
  {frame: ANT_SUGAR_3D_DURATION, pos: [-2.2, 3.8, 5.2], lookAt: [-8.6, 3.2, -1.6], fov: 46},
];

export const AntSugar3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = sampleSmoothCam(CAM_KEYS, frame);
  const night = frame >= L('L15').startFrame;
  const beat = (id: string) => frame >= L(id).startFrame && frame <= L(id).endFrame;
  const after = (id: string) => frame > L(id).endFrame;

  let face: FaceKind = 'neutral';
  let pose: EggPose = 'idle';
  let heroPos: [number, number, number] = [2.8, 0, 1.8];
  let heroRot = -0.5;
  let sweat = false;
  if (beat('L01')) { face = 'determined'; pose = 'point'; }
  else if (beat('L02')) { face = 'tired'; pose = 'hold'; heroPos = [-3.4, 0, -0.2]; heroRot = 0.5; }
  else if (beat('L03')) { face = 'shocked'; pose = 'point'; heroPos = [2.2, 0, 1.6]; heroRot = -0.7; }
  else if (beat('L04')) { face = 'proud'; pose = 'hold'; heroPos = [0.9, 0, 0.95]; heroRot = Math.PI; }
  else if (beat('L05')) { face = 'worried'; pose = 'facepalm'; heroPos = [1.4, 0, 1.1]; heroRot = Math.PI; sweat = true; }
  else if (beat('L06')) { face = 'angry'; pose = 'hold'; heroPos = [1.2, 0, 1.05]; heroRot = Math.PI; }
  else if (beat('L07')) { face = 'proud'; pose = 'push'; heroPos = [-2.8, 0, 2.3]; heroRot = 2.6; }
  else if (beat('L08')) { face = 'happy'; pose = 'hold'; heroPos = [3.1, 0, 0.6]; heroRot = -1.9; }
  else if (beat('L09')) { face = 'shocked'; pose = 'point'; heroPos = [3.4, 0, 2.6]; heroRot = -2.4; }
  else if (beat('L10')) { face = 'angry'; pose = 'push'; heroPos = [-3.6, 0, 2.9]; heroRot = 2.8; }
  else if (beat('L11')) { face = 'unimpressed'; pose = 'armsCrossed'; heroPos = [4.6, 0, 2.7]; heroRot = -2.2; }
  else if (beat('L12')) { face = 'deadpan'; pose = 'hold'; heroPos = [0.5, 0, 3.6]; heroRot = Math.PI; }
  else if (beat('L13')) { face = 'unimpressed'; pose = 'hold'; heroPos = [3.8, 0, 3.3]; heroRot = -2.6; }
  else if (beat('L14')) { face = 'deadpan'; pose = 'hold'; heroPos = [8.2, 0, 1.8]; heroRot = -1.2; }
  else if (beat('L15')) { face = 'unimpressed'; pose = 'idle'; heroPos = [9.6, 0, 1.6]; heroRot = -1.4; }

  const moat1 = after('L06') || beat('L01');
  const moat2 = after('L09');
  const ferryX = beat('L11') ? -2.6 + ((frame - L('L11').startFrame) / 130) * 5.2 : 0;

  return (
    <AbsoluteFill style={{backgroundColor: night ? '#0d1322' : '#191410'}}>
      <Audio src={staticFile('audio/ant-sugar3d.wav')} />
      <Audio src={staticFile('audio/soft-bed.wav')} volume={0.13} />

      <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 47, near: 0.1, far: 220, position: [7.5, 7, 11.5]}}>
        <CameraController cam={cam} />
        <PainterlyLights night={night} />
        {night && <fog attach="fog" args={['#0d1322', 18, 46]} />}
        {!night && <fog attach="fog" args={['#e8cf9e', 26, 60]} />}

        <Room floorColor="#7d5a34" wallColor="#dcb98a" width={24} depth={19} backZ={-6} />

        {/* back counter run + cabinets */}
        <group position={[0, 0, -4.9]}>
          <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[17, 2.0, 1.9]} />
            <NoiseMaterial kind="wood" color="#8a6844" repeat={[6, 1]} roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.12, 0]} receiveShadow>
            <boxGeometry args={[17.4, 0.24, 2.2]} />
            <NoiseMaterial kind="stucco" color="#e9e2d2" repeat={[6, 1]} bumpScale={0.03} roughness={0.5} />
          </mesh>
          {[-5.5, 0, 5.5].map((x, i) => (
            <mesh key={i} position={[x, 6.4, -0.5]} castShadow>
              <boxGeometry args={[4.6, 2.6, 1.2]} />
              <NoiseMaterial kind="wood" color="#77572f" repeat={[2, 1]} roughness={0.8} />
            </mesh>
          ))}
        </group>
        <WindowProp position={[3.6, 6.6, -5.62]} night={night} />

        {/* island counter */}
        <group position={[0, 0, -0.8]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[5.4, 2.0, 2.6]} />
            <NoiseMaterial kind="wood" color="#96754a" repeat={[3, 1]} roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.1, 0]} receiveShadow>
            <boxGeometry args={[5.8, 0.2, 3.0]} />
            <NoiseMaterial kind="stucco" color="#efe7d6" repeat={[3, 1]} bumpScale={0.03} roughness={0.45} />
          </mesh>
        </group>

        {/* kettle */}
        <group position={[-1.9, 2.2, -0.9]}>
          <mesh castShadow>
            <sphereGeometry args={[0.34, 14, 12]} />
            <NoiseMaterial kind="metal" color="#aeb9c2" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0.36, 0.08, 0]} rotation={[0, 0, -0.7]}>
            <coneGeometry args={[0.09, 0.3, 8]} />
            <NoiseMaterial kind="metal" color="#8b98a3" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>

        {moat1 && <MoatRing w={8.6} d={5.8} cz={-0.8} />}
        {moat2 && <MoatRing w={11.6} d={8.6} cz={-0.8} />}

        {/* sugar jar pre-vault */}
        {(beat('L02') || beat('L03')) && <SugarJar position={[1.6, 2.2, -0.9]} />}
        {beat('L03') && (
          <>
            <AntMarch from={[-2.2, -0.9]} to={[2.2, -0.9]} y={2.22} count={9} />
            <mesh position={[0, 2.21, -0.9]}>
              <boxGeometry args={[4.6, 0.02, 0.3]} />
              <meshBasicMaterial color="#c9a86a" toneMapped={false} />
            </mesh>
          </>
        )}

        {/* vault era */}
        {after('L03') && !after('L13') && <Vault position={[0, 2.2, -0.8]} open={beat('L08')} />}
        {after('L13') && <SugarJar position={[0.4, 2.2, -0.8]} />}

        {/* hero + carried props */}
        <EggCharacter position={heroPos} rotationY={heroRot} face={face} pose={pose} sweat={sweat} bodyColor="#7fb2e5" trimColor="#ffffff" />
        {beat('L01') && <Flag position={[3.6, 1.0, 0.9]} />}
        {(beat('L02') || beat('L08') || beat('L12') || beat('L14')) && (
          <Mug position={[heroPos[0] + Math.sin(heroRot) * 0.75, 1.55, heroPos[2] + Math.cos(heroRot) * 0.75]} />
        )}
        {beat('L07') || beat('L10') ? (
          <group position={[heroPos[0] - 0.4, 0, heroPos[2] + 0.9]} rotation={[0.5, 0.4, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.05, 0.05, 2.0, 6]} />
              <meshStandardMaterial color="#8a5a2b" roughness={0.85} />
            </mesh>
            <mesh position={[0, -1.05, 0.1]} castShadow>
              <boxGeometry args={[0.55, 0.4, 0.08]} />
              <NoiseMaterial kind="metal" color="#7d8894" metalness={0.7} roughness={0.4} />
            </mesh>
          </group>
        ) : null}
        {beat('L13') && (
          <group position={[heroPos[0] - 0.75, 2.6, heroPos[2] - 0.5]}>
            {[0, 0.34].map((dx, i) => (
              <mesh key={i} position={[dx, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.13, 0.13, 0.5, 10]} />
                <meshStandardMaterial color="#22262e" roughness={0.5} />
              </mesh>
            ))}
          </group>
        )}

        {/* L01 hook: ant column on the island */}
        {beat('L01') && <AntMarch from={[-2.0, -0.9]} to={[2.0, -0.9]} y={2.22} count={10} />}
        {beat('L05') && (
          <>
            {[0, 1, 2].map((i) => (
              <Ant key={i} position={[-1.6 + i * 0.5, 2.22, -1.7]} rotY={0.4} />
            ))}
          </>
        )}

        {/* spaghetti bridge + crossing */}
        {after('L08') && (
          <mesh position={[0.8, 0.22, 1.35]} castShadow>
            <boxGeometry args={[0.5, 0.07, 2.1]} />
            <meshStandardMaterial color="#ecd28a" roughness={0.7} />
          </mesh>
        )}
        {beat('L09') && <AntMarch from={[0.8, 0.35]} to={[0.8, 2.2]} y={0.28} count={6} speed={0.0022} />}

        {/* paper boats */}
        {after('L09') &&
          !beat('L11') &&
          [
            [-2.8, 1.55],
            [2.4, -3.6],
            [3.9, 1.55],
          ].map(([x, z], i) => <PaperBoat key={i} position={[x, 0.22, z]} rotY={i * 1.1} />)}
        {beat('L11') && (
          <>
            <PaperBoat position={[ferryX, 0.22, 1.55]} big />
            <Ant position={[ferryX - 0.2, 0.42, 1.55]} scale={1.2} />
            <Cockroach position={[ferryX + 0.35, 0.4, 1.45]} rotY={-0.6} />
            <Cockroach position={[ferryX + 0.5, 0.4, 1.7]} rotY={-0.4} />
            <SignProp position={[ferryX, 1.15, 1.55]} text="FERRY 1 crumb" w={1.5} h={0.5} font={110} />
          </>
        )}

        {/* deck-chair ants */}
        {after('L12') && (
          <>
            {[-1.3, 0.2, 1.5].map((x, i) => (
              <group key={i} position={[x, 2.2, -1.5]} rotation={[0, i * 0.7, 0]}>
                <mesh position={[0, 0.16, 0]} rotation={[0.5, 0, 0]} castShadow>
                  <boxGeometry args={[0.55, 0.06, 0.8]} />
                  <meshStandardMaterial color={i % 2 ? '#e2725b' : '#5b8dd9'} roughness={0.8} />
                </mesh>
                <Ant position={[0, 0.3, 0]} rotY={2.8} />
              </group>
            ))}
          </>
        )}

        {/* shelf + tea tin finale */}
        <group position={[-10.2, 3.3, -1.6]} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[5.2, 0.22, 1.3]} />
            <NoiseMaterial kind="wood" color="#6e4a26" repeat={[3, 1]} roughness={0.85} />
          </mesh>
          <group position={[1.2, 0.45, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.55, 0.6, 0.95, 14]} />
              <NoiseMaterial kind="metal" color="#7a9e7e" metalness={0.4} roughness={0.45} />
            </mesh>
            <SignProp position={[0, 0, 0.58]} text="TEA" w={0.7} h={0.34} font={130} bg="#e8e0c8" />
          </group>
          <SignProp position={[1.2, 1.25, 0]} text="SOLD" w={0.85} h={0.4} font={130} bg="#f7f2df" color="#b03a2e" />
        </group>
        {beat('L15') && <AntMarch from={[-10.1, -3.4]} to={[-10.1, -2.2]} y={3.45} count={5} speed={0.0016} />}

        <DoorProp position={[10.65, 0, 1.6]} open={beat('L15')} />
      </ThreeCanvas>

      <KaraokeHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
