import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import cuesData from '../data/remote3d-cues.json';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {FlatCharacter} from '../remake/FlatCharacter';
import type {FaceKind} from '../remake/faces';
import type {EggPose} from '../remake/EggCharacter';
import {CameraController, sampleSmoothCam, type CamKey} from '../remake/CameraRig';
import {KaraokeHUD, type CapCue, type LineCue} from '../remake/Captions';
import {PainterlyLights, Room, SignProp, SofaProp, TVProp} from '../remake/sets';

export const REMOTE_3D_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CapCue[];
const LINES = cuesData.lines as LineCue[];
const L = (id: string) => LINES.find((x) => x.id === id)!;

/* ---------------------------------- props ---------------------------------- */

const Remote: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  ledOn?: boolean;
}> = ({position, rotation = [0, 0, 0], scale = 1, ledOn = false}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh castShadow>
      <boxGeometry args={[0.5, 1.15, 0.16]} />
      <meshStandardMaterial color="#22262e" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.38, 0.1]}>
      <cylinderGeometry args={[0.09, 0.09, 0.05, 10]} />
      <meshBasicMaterial color={ledOn ? '#ff3b30' : '#5a1f1f'} toneMapped={false} />
    </mesh>
    {[-0.12, 0.12].map((x, i) =>
      [-0.05, -0.28].map((y, j) => (
        <mesh key={`${i}-${j}`} position={[x, y, 0.09]}>
          <cylinderGeometry args={[0.055, 0.055, 0.04, 8]} />
          <meshStandardMaterial color="#4a5058" roughness={0.5} />
        </mesh>
      )),
    )}
  </group>
);

const CoffeeTable: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[4.4, 0.24, 2.2]} />
      <NoiseMaterial kind="wood" color="#4a3520" repeat={[3, 1]} roughness={0.8} />
    </mesh>
    {[
      [-1.95, -0.85],
      [1.95, -0.85],
      [-1.95, 0.85],
      [1.95, 0.85],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, -0.55, z]} castShadow>
        <boxGeometry args={[0.22, 0.9, 0.22]} />
        <NoiseMaterial kind="wood" color="#3c2a18" repeat={[1, 1]} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

const RescueFlag: React.FC<{position: [number, number, number]; color?: string}> = ({position, color = '#e23b3b'}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.035, 0.035, 1.5, 6]} />
      <meshStandardMaterial color="#5b3a1e" roughness={0.8} />
    </mesh>
    <mesh position={[0.3, 0.55, 0]}>
      <planeGeometry args={[0.6, 0.38]} />
      <meshBasicMaterial color={color} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  </group>
);

const HeadTorch: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh>
      <boxGeometry args={[1.15, 0.22, 0.1]} />
      <meshBasicMaterial color="#22262e" toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, 0.1]}>
      <circleGeometry args={[0.16, 12]} />
      <meshBasicMaterial color="#fff3b0" toneMapped={false} />
    </mesh>
    <pointLight position={[0, 0, 0.7]} color="#ffe9a0" intensity={5} distance={7} />
  </group>
);

/** Open-front sofa frame so the camera can see the under-sofa world. */
const SofaFrame: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {[-3.4, 3.4].map((x, i) => (
      <mesh key={i} position={[x, 1.15, 0]} castShadow>
        <boxGeometry args={[0.9, 2.3, 3.0]} />
        <NoiseMaterial kind="stucco" color="#b5563c" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
      </mesh>
    ))}
    <mesh position={[0, 2.5, -1.1]} castShadow>
      <boxGeometry args={[7.6, 2.2, 0.8]} />
      <NoiseMaterial kind="stucco" color="#b5563c" repeat={[3, 1]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[0, 2.15, 0.4]} castShadow>
      <boxGeometry args={[7.6, 0.5, 2.2]} />
      <NoiseMaterial kind="stucco" color="#c96a4e" repeat={[3, 1]} bumpScale={0.05} roughness={0.95} />
    </mesh>
  </group>
);

/* ---------------------------------- scene ---------------------------------- */

// Method E "Hybrid + Moving Camera": billboard hero in 3D sets, continuous
// cinematic camera, single-layer karaoke captions.
const CAM_KEYS: CamKey[] = [
  {frame: 0, pos: [6.5, 6.2, 12.5], lookAt: [0, 2.2, 0], fov: 46},
  {frame: L('L01').endFrame, pos: [2.4, 4.4, 8.0], lookAt: [0.4, 2.6, 0.8], fov: 45},
  {frame: L('L02').endFrame, pos: [1.2, 3.8, 7.6], lookAt: [1.8, 2.4, 0.8], fov: 45},
  {frame: L('L03').endFrame, pos: [0.6, 2.2, 8.6], lookAt: [0, 1.0, 2.2], fov: 46},
  {frame: L('L04').endFrame, pos: [1.8, 4.0, 6.8], lookAt: [0.6, 2.6, 1.2], fov: 44},
  {frame: L('L05').endFrame, pos: [-1.5, 4.2, 9.0], lookAt: [-2.5, 2.8, -1.5], fov: 45},
  {frame: L('L06').startFrame + 37, pos: [-3.4, 4.0, 8.2], lookAt: [-5.5, 2.6, -2.2], fov: 45},
  {frame: L('L06').endFrame, pos: [-2.2, 3.8, 7.4], lookAt: [-5.8, 2.4, -2.2], fov: 45},
  {frame: L('L07').endFrame, pos: [1.4, 3.4, 5.6], lookAt: [0.3, 1.6, 3.0], fov: 42},
  {frame: L('L08').endFrame, pos: [2.8, 4.6, 9.4], lookAt: [0, 2.4, 0.8], fov: 46},
  {frame: L('L09').endFrame, pos: [1.6, 2.6, 8.6], lookAt: [0.9, 0.6, 0.6], fov: 47},
  {frame: L('L10').startFrame + 44, pos: [2.0, 3.6, 6.4], lookAt: [0.2, 1.7, 3.0], fov: 43},
  {frame: L('L10').startFrame + 88, pos: [1.2, 3.5, 5.8], lookAt: [0.2, 1.7, 3.0], fov: 43},
  {frame: L('L10').endFrame, pos: [2.6, 3.8, 6.8], lookAt: [0.4, 1.8, 3.0], fov: 44},
  {frame: L('L11').endFrame, pos: [4.6, 5.2, 10.5], lookAt: [0, 2.0, 0.8], fov: 47},
  {frame: L('L12').endFrame, pos: [0.8, 2.4, 8.0], lookAt: [0, 0.6, 0.4], fov: 47},
  {frame: L('L13').endFrame, pos: [2.2, 4.0, 8.6], lookAt: [0.2, 2.2, 0.6], fov: 45},
  {frame: L('L14').endFrame, pos: [-2.6, 3.4, 7.8], lookAt: [-3.4, 2.6, -2.6], fov: 44},
  {frame: L('L15').startFrame + 60, pos: [1.6, 3.9, 7.2], lookAt: [0.3, 2.6, 1.4], fov: 44},
  {frame: REMOTE_3D_DURATION, pos: [0.9, 3.6, 5.4], lookAt: [0.3, 2.7, 1.4], fov: 42},
];

export const Remote3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = sampleSmoothCam(CAM_KEYS, frame);
  const beat = (id: string) => frame >= L(id).startFrame && frame <= L(id).endFrame;
  const after = (id: string) => frame > L(id).endFrame;
  const night = beat('L09') || beat('L12') || beat('L15');

  let face: FaceKind = 'neutral';
  let pose: EggPose = 'idle';
  let heroPos: [number, number, number] = [0.4, 0, 1.6];
  let heroRot = 0;
  let sweat = false;
  let glasses = false;
  if (beat('L01')) { face = 'determined'; pose = 'point'; heroPos = [0.6, 0, 2.2]; }
  else if (beat('L02')) { face = 'tired'; pose = 'point'; heroPos = [0.9, 0, 1.9]; heroRot = 0.55; }
  else if (beat('L03')) { face = 'worried'; pose = 'point'; heroPos = [1.9, 0, 3.6]; heroRot = -0.5; }
  else if (beat('L04')) { face = 'worried'; pose = 'hold'; heroPos = [0.6, 0, 1.4]; glasses = true; }
  else if (beat('L05')) { face = 'shocked'; pose = 'point'; heroPos = [0.8, 0, 1.6]; heroRot = -0.4; }
  else if (beat('L06')) { face = 'mocking'; pose = 'point'; heroPos = [-1.2, 0, 1.6]; heroRot = -0.8; }
  else if (beat('L07')) { face = 'proud'; pose = 'hold'; heroPos = [1.6, 0, 1.6]; heroRot = -0.5; }
  else if (beat('L08')) { face = 'proud'; pose = 'armsCrossed'; heroPos = [0.2, 0, 1.7]; }
  else if (beat('L09')) { face = 'scared'; pose = 'point'; heroPos = [2.9, 0, 2.8]; heroRot = -1.0; sweat = true; }
  else if (beat('L10')) { face = 'tired'; pose = 'hold'; heroPos = [1.8, 0, 1.2]; heroRot = -0.5; }
  else if (beat('L11')) { face = 'shocked'; pose = 'hold'; heroPos = [0.4, 0, 1.8]; }
  else if (beat('L12')) { face = 'deadpan'; pose = 'idle'; heroPos = [0, -3.05, -1.5]; }
  else if (beat('L13')) { face = 'unimpressed'; pose = 'hold'; heroPos = [1.9, 0, 1.5]; heroRot = -0.6; }
  else if (beat('L14')) { face = 'proud'; pose = 'point'; heroPos = [-1.1, 0, -0.6]; heroRot = -0.9; }
  else if (beat('L15')) { face = 'shocked'; pose = 'facepalm'; heroPos = [0.3, 0, 1.5]; }

  const garageOpen = (() => {
    if (beat('L05')) return Math.sin(Math.min(1, (frame - L('L05').startFrame) / 130) * Math.PI) > 0.45;
    if (beat('L06')) {
      const t = (frame - L('L06').startFrame) / (L('L06').endFrame - L('L06').startFrame);
      return t < 0.33 ? true : t < 0.66 ? false : true;
    }
    return false;
  })();
  const receiptCount = beat('L10')
    ? frame < L('L10').startFrame + 44
      ? 1
      : frame < L('L10').startFrame + 88
        ? 2
        : 3
    : 0;
  const trackerOn = frame % 50 < 25;

  return (
    <AbsoluteFill style={{backgroundColor: night ? '#0d1322' : '#191410'}}>
      <Audio src={staticFile('audio/remote3d.wav')} />
      <Audio src={staticFile('audio/soft-bed.wav')} volume={0.13} />

      <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 220, position: [6.5, 6.2, 12.5]}}>
        <CameraController cam={cam} />
        <PainterlyLights night={night} />
        <fog attach="fog" args={[night ? '#0d1322' : '#e8cf9e', night ? 17 : 27, night ? 46 : 62]} />

        <Room floorColor="#7d5a34" wallColor="#dcb98a" width={26} depth={20} backZ={-6} />

        {/* sofa: full prop, or open frame for the under-sofa beats */}
        {beat('L09') || beat('L12') ? (
          <SofaFrame position={[0, 0, 0.2]} />
        ) : (
          <SofaProp position={[0, 0, 0.2]} color="#b5563c" cushionsOut={beat('L01') || beat('L11')} />
        )}
        {(beat('L01') || beat('L11')) &&
          [
            [-4.6, 0.5, 2.6, 0.4],
            [4.8, 0.5, 2.2, -0.3],
            [-3.9, 1.4, 2.9, 0.9],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[0.15, r, 0.1]} castShadow>
              <boxGeometry args={[3.2, 0.55, 2.3]} />
              <NoiseMaterial kind="stucco" color="#c96a4e" repeat={[2, 1]} bumpScale={0.06} roughness={0.95} />
            </mesh>
          ))}

        {!(beat('L09') || beat('L12')) && <CoffeeTable position={[0.2, 1.05, 3.4]} />}
        <TVProp position={[-0.6, 0, -4.4]} label={beat('L02') ? 'NEWS' : beat('L05') ? 'CH 9' : undefined} screenColor="#27436e" />

        {/* side table (L02) */}
        <group position={[3.6, 0, 1.1]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.95, 0.95, 0.16, 16]} />
            <NoiseMaterial kind="wood" color="#4a3520" repeat={[1, 1]} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.6, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 1.1, 8]} />
            <NoiseMaterial kind="wood" color="#3c2a18" repeat={[1, 1]} roughness={0.85} />
          </mesh>
        </group>

        {/* L01: rescue HQ dressing */}
        {beat('L01') && (
          <>
            <HeadTorch position={[heroPos[0], 4.42, heroPos[2] + 0.18]} />
            <group position={[-3.3, 0, 3.1]} rotation={[0, 0.35, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.16, 2.4, 0.16]} />
                <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[1, 1]} roughness={0.85} />
              </mesh>
              <SignProp position={[0, 2.9, 0]} text="SOFA MAP" w={2.3} h={1.05} font={105} bg="#f7f2df" />
              <SignProp position={[0.35, 2.75, 0.06]} text="X" w={0.5} h={0.5} font={150} bg="#f7f2df" color="#b03a2e" />
            </group>
            <RescueFlag position={[-2.2, 2.2, 0.9]} />
            <RescueFlag position={[2.6, 2.2, 1.4]} color="#ffd94d" />
            <RescueFlag position={[0.4, 0.1, 4.6]} color="#57b6ff" />
          </>
        )}

        {/* L03: the cushion-gap underworld */}
        {beat('L03') && (
          <>
            <mesh position={[0, 0.32, 2.42]}>
              <boxGeometry args={[6.4, 0.6, 0.25]} />
              <meshBasicMaterial color="#0a0a0c" toneMapped={false} />
            </mesh>
            {[-2.2, -1.4, 1.8].map((x, i) => (
              <mesh key={i} position={[x, 0.42, 2.62]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.21, 0.21, 0.07, 14]} />
                <NoiseMaterial kind="metal" color="#d4a017" metalness={0.8} roughness={0.3} repeat={[1, 1]} />
              </mesh>
            ))}
            {[-0.6, 0.3, 1.1].map((x, i) => (
              <mesh key={i} position={[x, 0.4, 2.66]}>
                <sphereGeometry args={[0.11, 8, 8]} />
                <meshStandardMaterial color="#c9a86a" roughness={1} />
              </mesh>
            ))}
            <mesh position={[2.9, 0.42, 2.6]} rotation={[0.2, 0.6, 0.15]} castShadow>
              <boxGeometry args={[0.55, 0.3, 1.15]} />
              <meshStandardMaterial color="#eef2f4" roughness={0.95} />
            </mesh>
            <group position={[heroPos[0] - 0.4, 4.3, heroPos[2] + 0.2]} rotation={[0.5, 0, -0.25]}>
              <mesh position={[0, 0, 1.6]}>
                <coneGeometry args={[0.85, 3.4, 14, 1, true]} />
                <meshBasicMaterial color="#ffe9a0" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
            <HeadTorch position={[heroPos[0] - 0.4, 4.42, heroPos[2] + 0.18]} />
          </>
        )}

        {/* L04: the paperback-sized universal remote */}
        {beat('L04') && (
          <group position={[heroPos[0] + 0.1, 2.0, heroPos[2] + 0.75]} rotation={[0.12, 0, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.75, 2.7, 0.3]} />
              <meshStandardMaterial color="#2b2f38" roughness={0.4} />
            </mesh>
            {[-0.55, -0.18, 0.18, 0.55].map((x, i) =>
              [-0.85, -0.4, 0.05, 0.5, 0.95].map((y, j) => (
                <mesh key={`${i}-${j}`} position={[x, y, 0.17]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.06, 8]} />
                  <meshStandardMaterial color={i === 0 && j === 0 ? '#e23b3b' : '#4a5058'} roughness={0.5} />
                </mesh>
              )),
            )}
          </group>
        )}

        {/* garage facade (L05/L06) + AC unit */}
        {(beat('L05') || beat('L06')) && (
          <>
            <group position={[-6.9, 0, -2.4]} rotation={[0, Math.PI / 2.3, 0]}>
              <mesh castShadow>
                <boxGeometry args={[5.4, 5.6, 0.4]} />
                <NoiseMaterial kind="stucco" color="#a8b8a0" repeat={[3, 3]} bumpScale={0.05} roughness={0.9} />
              </mesh>
              <mesh position={[0, garageOpen ? 4.35 : 1.85, 0.35]} castShadow>
                <boxGeometry args={[4.2, garageOpen ? 1.1 : 3.9, 0.18]} />
                <NoiseMaterial kind="metal" color="#cfd8dc" metalness={0.4} roughness={0.5} repeat={[3, 2]} />
              </mesh>
              <mesh position={[0, 0.5, 0.8]}>
                <boxGeometry args={[4.4, 0.35, 1.2]} />
                <meshStandardMaterial color="#37474f" roughness={0.8} />
              </mesh>
            </group>
            <group position={[5.6, 5.6, -5.5]}>
              <mesh castShadow>
                <boxGeometry args={[2.2, 1.15, 0.7]} />
                <meshStandardMaterial color="#eef2f4" roughness={0.5} />
              </mesh>
              <mesh position={[0.6, 0, 0.4]}>
                <circleGeometry args={[0.11, 8]} />
                <meshBasicMaterial color={frame % 40 < 20 ? '#39d353' : '#1d4023'} toneMapped={false} />
              </mesh>
            </group>
          </>
        )}
        {beat('L06') && (
          <FlatCharacter position={[-5.6, 0, 1.8]} rotationY={1.1} face="worried" pose="shrug" bodyColor="#a1887f" stripeColor="#5d4037" phase={2.6} />
        )}

        {/* L07: tracker fitting on the coffee table */}
        {beat('L07') && (
          <>
            <Remote position={[0.2, 1.75, 3.4]} rotation={[Math.PI / 2, 0, 0.4]} ledOn={trackerOn} />
            <mesh position={[0.55, 1.86, 3.15]}>
              <cylinderGeometry args={[0.21, 0.21, 0.09, 14]} />
              <meshStandardMaterial color="#e8e8ec" roughness={0.3} metalness={0.3} />
            </mesh>
            <mesh position={[0.55, 1.94, 3.15]}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color={trackerOn ? '#3fa9ff' : '#1d2c47'} toneMapped={false} />
            </mesh>
            <group position={[-1.15, 1.55, 3.7]} rotation={[0, 0.3, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.62, 1.15, 0.1]} />
                <meshStandardMaterial color="#14161c" roughness={0.35} />
              </mesh>
              <SignProp position={[0, 0.05, 0.07]} text="PING" w={0.5} h={0.62} font={92} bg="#1d2c47" color="#7ee787" />
            </group>
          </>
        )}

        {/* L08: the sceptre on its cushion */}
        {beat('L08') && (
          <>
            <mesh position={[2.6, 1.15, 1.9]} castShadow>
              <boxGeometry args={[1.5, 0.5, 1.5]} />
              <NoiseMaterial kind="stucco" color="#8e24aa" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
            </mesh>
            <Remote position={[2.6, 1.75, 1.9]} rotation={[0, 0.4, 0]} ledOn />
          </>
        )}

        {/* L09: under the frame — dust and the lost one */}
        {beat('L09') && (
          <>
            {[
              [-1.8, 1.2, 1.15],
              [0.9, 0.4, 0.95],
              [2.2, 0.3, 1.3],
            ].map(([x, r, z], i) => (
              <mesh key={i} position={[x, 0.06, z]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[r, 16]} />
                <meshStandardMaterial color="#4c4238" roughness={1} transparent opacity={0.75} />
              </mesh>
            ))}
            <Remote position={[0.1, 0.22, 1.15]} rotation={[Math.PI / 2, 0, 1.2]} />
            <pointLight position={[0, 1.1, 2.4]} color="#ffd9a0" intensity={9} distance={9} />
            <mesh position={[0.42, 0.3, 0.72]}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color="#2a2d33" toneMapped={false} />
            </mesh>
          </>
        )}

        {/* L10: unboxing escalation */}
        {after('L09') && beat('L10') && (
          <>
            {[0, 1, 2].slice(0, receiptCount).map((i) => (
              <group key={i} position={[-1.3 + i * 1.35, 1.32, 3.35]} rotation={[0, i * 0.25, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[1.15, 0.3, 0.65]} />
                  <NoiseMaterial kind="stucco" color="#b08954" repeat={[1, 1]} bumpScale={0.04} roughness={0.95} />
                </mesh>
                <Remote position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0.2]} />
              </group>
            ))}
            {[0, 1, 2, 3].slice(0, receiptCount + 1).map((i) => (
              <mesh key={`r${i}`} position={[2.15, 1.3 + i * 0.07, 3.8]} rotation={[0, i * 0.3, 0]}>
                <boxGeometry args={[0.62, 0.035, 0.85]} />
                <meshStandardMaterial color="#f4f1e8" roughness={0.9} />
              </mesh>
            ))}
          </>
        )}

        {/* L11: the empty eleven-slot caddy */}
        {beat('L11') && (
          <group position={[heroPos[0] + 0.15, 1.7, heroPos[2] + 0.7]} rotation={[0.1, 0, frame > L('L11').startFrame + 55 ? 2.9 : 0]}>
            <mesh castShadow>
              <boxGeometry args={[2.3, 0.95, 0.5]} />
              <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 1]} roughness={0.85} />
            </mesh>
            <SignProp position={[0, 0, 0.27]} text="R1 - R11" w={1.9} h={0.6} font={120} bg="#6e4a26" color="#f7f2df" />
          </group>
        )}

        {/* L12: the under-sofa village */}
        {beat('L12') && (
          <>
            {[-2.6, -1.6, -0.6, 0.5, 1.5, 2.5].map((x, i) => (
              <Remote key={i} position={[x, 0.24, 1.1]} rotation={[Math.PI / 2, 0, (i % 3) * 0.22]} ledOn={i === 3 && trackerOn} />
            ))}
            {[-2.0, -0.1, 1.9].map((x, i) => (
              <Remote key={`b${i}`} position={[x, 0.24, 1.85]} rotation={[Math.PI / 2, 0, -0.15 + i * 0.2]} />
            ))}
            <pointLight position={[0, 1.1, 2.6]} color="#ffd9a0" intensity={10} distance={10} />
            {[-1.2, 0.8].map((x, i) => (
              <mesh key={`c${i}`} position={[x, 0.16, 1.45]}>
                <sphereGeometry args={[0.09, 8, 8]} />
                <meshStandardMaterial color="#c9a86a" roughness={1} />
              </mesh>
            ))}
          </>
        )}

        {/* L13: the sofa collects its rent */}
        {beat('L13') && (
          <>
            <group position={[0.1, 0, 3.1]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[3.6, 1.5, 1.6]} />
                <NoiseMaterial kind="wood" color="#4a3520" repeat={[2, 1]} roughness={0.8} />
              </mesh>
              <mesh position={[-0.7, 1.85, 0]} castShadow>
                <boxGeometry args={[1.5, 0.42, 1.1]} />
                <NoiseMaterial kind="stucco" color="#7a4a24" repeat={[1, 1]} bumpScale={0.04} roughness={0.9} />
              </mesh>
              {frame > L('L13').startFrame + 70 && (
                <SignProp position={[0.85, 2.0, 0.35]} text="RECEIVED" w={1.7} h={0.55} font={105} bg="#f7f2df" color="#b03a2e" />
              )}
            </group>
            <Remote position={[1.15, 1.85, 2.35]} rotation={[0, -0.5, 0]} />
          </>
        )}

        {/* L14: caveman at the TV buttons */}
        {beat('L14') && (
          <mesh position={[-0.15, 0.28, -2.2]} rotation={[0.3, 0.8, 0]} castShadow>
            <boxGeometry args={[0.7, 0.5, 1.6]} />
            <NoiseMaterial kind="stucco" color="#b08954" repeat={[1, 1]} bumpScale={0.04} roughness={0.95} />
          </mesh>
        )}

        {/* L15: it was in his hand all along */}
        {beat('L15') && <Remote position={[heroPos[0] - 1.02, 1.02, heroPos[2] + 0.3]} rotation={[0, 0, 0.15]} />}

        {/* hero */}
        <FlatCharacter position={heroPos} rotationY={heroRot} face={face} pose={pose} bodyColor="#7fb2e5" stripeColor="#ffffff" sweat={sweat} glasses={glasses} />
      </ThreeCanvas>

      <KaraokeHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
