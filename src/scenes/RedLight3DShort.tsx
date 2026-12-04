import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import cuesData from '../data/red-light3d-cues.json';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {FlatCharacter} from '../remake/FlatCharacter';
import type {FaceKind} from '../remake/faces';
import type {EggPose} from '../remake/EggCharacter';
import {CameraController, sampleCutCam, type CamKey} from '../remake/CameraRig';
import {TwoLayerHUD, type CapCue, type LineCue} from '../remake/Captions';
import {PainterlyLights, Room, WindowProp, DoorProp, SignProp, SofaProp, TVProp, ShelfProp, BedProp} from '../remake/sets';

export const RED_LIGHT_3D_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CapCue[];
const LINES = cuesData.lines as LineCue[];
const L = (id: string) => LINES.find((x) => x.id === id)!;

/* ---------------------------------- props ---------------------------------- */

const Router: React.FC<{
  position: [number, number, number];
  body?: string;
  ledColor: string;
  ledOn: boolean;
  sleek?: boolean;
}> = ({position, body = '#2b2f38', ledColor, ledOn, sleek = false}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[1.7, 0.42, 1.15]} />
      <meshStandardMaterial color={body} roughness={sleek ? 0.15 : 0.45} metalness={sleek ? 0.4 : 0.1} />
    </mesh>
    {[-0.55, 0.55].map((x, i) => (
      <mesh key={i} position={[x, 0.75, -0.3]} rotation={[0.15, 0, i === 0 ? 0.12 : -0.12]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.15, 6]} />
        <meshStandardMaterial color="#1c1e24" roughness={0.5} />
      </mesh>
    ))}
    <mesh position={[0.45, 0.12, 0.6]}>
      <sphereGeometry args={[0.085, 10, 10]} />
      <meshBasicMaterial color={ledOn ? ledColor : '#3a2020'} toneMapped={false} />
    </mesh>
    <mesh position={[0.05, 0.12, 0.6]}>
      <sphereGeometry args={[0.06, 8, 8]} />
      <meshBasicMaterial color="#39d353" toneMapped={false} />
    </mesh>
  </group>
);

const Popcorn: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.72, 0.85, 0.72]} />
      <meshStandardMaterial color="#e23b3b" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.18, 0]}>
      <boxGeometry args={[0.74, 0.4, 0.74]} />
      <meshStandardMaterial color="#ffffff" roughness={0.7} />
    </mesh>
    {[
      [-0.2, 0.52, 0.1],
      [0.15, 0.58, -0.12],
      [0.02, 0.5, 0.22],
      [-0.12, 0.6, -0.2],
    ].map(([x, y, z], i) => (
      <mesh key={i} position={[x, y, z]}>
        <sphereGeometry args={[0.13, 8, 8]} />
        <meshStandardMaterial color="#fff6d8" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const Stand: React.FC<{position: [number, number, number]}> = ({position}) => (
  <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={[2.6, 2.0, 1.7]} />
    <NoiseMaterial kind="wood" color="#4a3520" repeat={[2, 1]} roughness={0.8} />
  </mesh>
);

/* ---------------------------------- scene ---------------------------------- */

// Method D "Hybrid": flat characters in 3D sets, static cuts + ONE eased
// tracking move (into the L13 lighthouse shot).
const CAM_KEYS: CamKey[] = [
  {frame: 0, pos: [0.5, 3.6, 11.5], lookAt: [1.2, 1.8, -2], fov: 44},
  {frame: L('L02').startFrame, pos: [0, 3.8, 12.5], lookAt: [0, 2.4, -1], fov: 44},
  {frame: L('L03').startFrame, pos: [2.2, 3.2, 6.2], lookAt: [4.1, 2.6, -3.2], fov: 40},
  {frame: L('L04').startFrame, pos: [2.4, 3.0, 5.4], lookAt: [4.1, 2.5, -3.2], fov: 40},
  {frame: L('L05').startFrame, pos: [0.5, 3.8, 11], lookAt: [1.5, 2.2, -2], fov: 44},
  {frame: L('L06').startFrame, pos: [2.2, 3.2, 6.2], lookAt: [4.1, 2.6, -3.2], fov: 40},
  {frame: L('L06').startFrame + 36, pos: [2.6, 2.8, 5.6], lookAt: [4.1, 2.3, -3.2], fov: 40},
  {frame: L('L06').startFrame + 72, pos: [1.8, 3.4, 5.0], lookAt: [4.1, 2.7, -3.2], fov: 38},
  {frame: L('L07').startFrame, pos: [0, 3.8, 11], lookAt: [0.5, 2.6, -0.5], fov: 44},
  {frame: L('L08').startFrame, pos: [0, 3.8, 12.5], lookAt: [0, 2.4, -1], fov: 44},
  {frame: L('L09').startFrame, pos: [0.5, 3.6, 11.5], lookAt: [1.2, 2.0, -2], fov: 44},
  {frame: L('L10').startFrame, pos: [1.0, 3.8, 10.5], lookAt: [3.4, 2.6, -3], fov: 42},
  {frame: L('L10').startFrame + 49, pos: [1.4, 3.6, 9.5], lookAt: [3.4, 2.5, -3], fov: 42},
  {frame: L('L10').startFrame + 98, pos: [1.8, 3.4, 8.5], lookAt: [3.4, 2.4, -3], fov: 42},
  {frame: L('L11').startFrame, pos: [0, 3.8, 12], lookAt: [2.5, 3.0, -3], fov: 44},
  {frame: L('L12').startFrame, pos: [0.5, 3.8, 10], lookAt: [1.0, 3.2, -4.5], fov: 42},
  {frame: L('L13').startFrame, pos: [-4.5, 5.5, 13], lookAt: [2.5, 2.5, -3], fov: 46, ease: true},
  {frame: L('L14').startFrame, pos: [1.5, 4.2, 10.5], lookAt: [-1.5, 2.4, 0], fov: 44},
  {frame: L('L14').startFrame + 74, pos: [0, 3.8, 10.5], lookAt: [0.5, 2.6, -1], fov: 44},
  {frame: L('L15').startFrame, pos: [0.5, 3.8, 10.5], lookAt: [0.8, 3.0, -3], fov: 42},
];

export const RedLight3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = sampleCutCam(CAM_KEYS, frame);
  const beat = (id: string) => frame >= L(id).startFrame && frame <= L(id).endFrame;
  const night = beat('L01') || beat('L03') || beat('L09') || beat('L11') || beat('L13') || beat('L15') || (beat('L14') && frame < L('L14').startFrame + 74);

  const redOn = frame % 46 < 23;
  const blueOn = frame % 60 < 30;
  const syncOn = frame % 52 < 26;

  let face: FaceKind = 'neutral';
  let pose: EggPose = 'idle';
  let heroPos: [number, number, number] = [0, 0, 2.2];
  let heroRot = 0;
  let sweat = false;
  let heroBody = '#7fb2e5';
  let heroStripe = '#ffffff';
  if (beat('L01')) { face = 'unimpressed'; pose = 'armsCrossed'; heroPos = [-1.8, 0, 1.6]; heroRot = 0.5; }
  else if (beat('L02')) { face = 'happy'; pose = 'hold'; heroPos = [0, 0, 1.8]; }
  else if (beat('L03')) { face = 'worried'; pose = 'idle'; heroPos = [1.7, 0, -0.6]; heroRot = 0.65; }
  else if (beat('L04')) { face = 'proud'; pose = 'hold'; heroPos = [2.2, 0, -0.9]; heroRot = 0.8; }
  else if (beat('L05')) { face = 'scared'; pose = 'wave'; heroPos = [0.5, 0, 1.6]; heroRot = 0.4; sweat = true; }
  else if (beat('L06')) { face = 'angry'; pose = 'point'; heroPos = [2.0, 0, -0.8]; heroRot = 0.8; }
  else if (beat('L07')) { face = 'proud'; pose = 'hold'; heroPos = [0.5, 0, 0.8]; heroRot = 0.15; }
  else if (beat('L08')) { face = 'happy'; pose = 'wave'; heroPos = [0, 0, 1.8]; }
  else if (beat('L09')) { face = 'scared'; pose = 'facepalm'; heroPos = [0, 0, 1.8]; sweat = true; }
  else if (beat('L10')) { face = 'determined'; pose = 'push'; heroPos = [1.2, 0, -0.6]; heroRot = 0.6; }
  else if (beat('L11')) { face = 'tired'; pose = 'idle'; heroPos = [-0.8, 0, 2.0]; heroRot = 0.3; }
  else if (beat('L12')) { face = 'deadpan'; pose = 'armsCrossed'; heroPos = [-1.6, 0, 1.4]; heroRot = 0.25; }
  else if (beat('L13')) { face = 'determined'; pose = 'hold'; heroPos = [-2.6, 0, 1.2]; heroRot = 0.7; heroBody = '#f2c230'; heroStripe = '#8a6d1f'; }
  else if (beat('L14')) {
    if (frame < L('L14').startFrame + 74) { face = 'asleep'; pose = 'idle'; heroPos = [1.9, 0, 1.2]; heroRot = -0.3; }
    else { face = 'mocking'; pose = 'hold'; heroPos = [2.2, 0, 1.4]; heroRot = -0.4; }
  }
  else if (beat('L15')) { face = 'shocked'; pose = 'idle'; heroPos = [0.6, 0, 0.6]; heroRot = 0.2; sweat = true; }

  const l10third = frame < L('L10').startFrame + 49 ? 0 : frame < L('L10').startFrame + 98 ? 1 : 2;
  const beamRot = (frame * 0.02) % (Math.PI * 2);

  return (
    <AbsoluteFill style={{backgroundColor: night ? '#101623' : '#1d1710'}}>
      <Audio src={staticFile('audio/red-light3d.wav')} />
      <Audio src={staticFile('audio/soft-bed.wav')} volume={0.13} />

      <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 44, near: 0.1, far: 200, position: [0.5, 3.6, 11.5]}}>
        <CameraController cam={cam} />
        <PainterlyLights night={night} />
        <fog attach="fog" args={[night ? '#101623' : '#e8cf9e', night ? 16 : 26, night ? 44 : 60]} />

        {!beat('L13') && !beat('L15') && (
          <Room floorColor="#7d5a34" wallColor="#dcb98a" width={26} depth={20} backZ={-6} />
        )}

        {/* living-room furniture */}
        {!beat('L13') && !beat('L15') && !(beat('L14') && frame >= L('L14').startFrame + 74) && (
          <>
            <SofaProp position={[0, 0, 0.6]} color="#b5563c" />
            {(beat('L02') || beat('L08')) && (
              <TVProp position={[-0.5, 0, -4.6]} label={beat('L08') ? 'CHASE!' : 'FILM'} screenColor="#27436e" />
            )}
            {beat('L05') && <TVProp position={[-0.5, 0, -4.6]} label="PAUSED" screenColor="#3a3f4a" />}
          </>
        )}

        {/* router on its stand (corner) */}
        {!beat('L07') && !beat('L09') && !beat('L10') && !beat('L12') && !beat('L13') && !beat('L15') && (
          <>
            <Stand position={[4.2, 1.0, -3.4]} />
            <Router position={[4.2, 2.25, -3.4]} ledColor="#ff3b30" ledOn={redOn} />
            {night && <pointLight position={[4.2, 2.8, -2.6]} color="#ff3b30" intensity={redOn ? 7 : 1.2} distance={9} />}
          </>
        )}

        {/* L01: the bunker */}
        {beat('L01') && (
          <group position={[4.2, 0, -3.2]}>
            {[
              [-1.3, 0.35, 0.6, 0.2],
              [0, 0.35, 0.95, 0],
              [1.3, 0.35, 0.6, -0.2],
              [-0.7, 0.95, 0.8, 0.1],
              [0.7, 0.95, 0.8, -0.1],
            ].map(([x, y, z, r], i) => (
              <mesh key={i} position={[x, y, z]} rotation={[0, r, 0]} castShadow>
                <boxGeometry args={[1.35, 0.62, 0.6]} />
                <NoiseMaterial kind="stucco" color="#b8a888" repeat={[1, 1]} bumpScale={0.08} roughness={1} />
              </mesh>
            ))}
            <mesh position={[0, 2.85, 0]} scale={[1, 0.6, 1]} castShadow>
              <sphereGeometry args={[0.5, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <NoiseMaterial kind="metal" color="#5d6a76" metalness={0.7} roughness={0.4} repeat={[1, 1]} />
            </mesh>
          </group>
        )}

        {/* L04: tape strip on the light */}
        {beat('L04') && (
          <mesh position={[4.62, 2.38, -2.72]} rotation={[0, 0, 0.06]}>
            <boxGeometry args={[0.34, 0.3, 0.04]} />
            <meshStandardMaterial color="#15161a" roughness={0.6} />
          </mesh>
        )}

        {/* L05: smoke wisps */}
        {beat('L05') &&
          [0, 1, 2].map((i) => {
            const t = ((frame * 0.012 + i * 0.37) % 1) as number;
            return (
              <mesh key={i} position={[4.2 + Math.sin(frame * 0.05 + i * 2) * 0.2, 2.9 + t * 1.6, -3.3]}>
                <sphereGeometry args={[0.22 + t * 0.3, 8, 8]} />
                <meshStandardMaterial color="#9aa3ab" transparent opacity={0.4 * (1 - t)} roughness={1} />
              </mesh>
            );
          })}

        {/* L07: the sleek new router, trophy-style */}
        {beat('L07') && (
          <>
            <Router position={[0.55, 2.15, 1.15]} body="#101216" ledColor="#39d353" ledOn sleek />
            <group position={[1.6, 3.1, 1.2]} rotation={[0, -0.3, 0.15]}>
              <SignProp position={[0, 0, 0]} text="2x PRICE" w={1.15} h={0.55} font={110} bg="#ffd94d" />
            </group>
          </>
        )}

        {/* L08: popcorn celebration */}
        {beat('L08') &&
          [0, 1, 2, 3].map((i) => {
            const t = ((frame * 0.02 + i * 0.27) % 1) as number;
            return (
              <mesh key={i} position={[-0.7 + i * 0.45, 2.4 + Math.sin(t * Math.PI) * 1.1, 2.3]}>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshStandardMaterial color="#fff6d8" roughness={0.9} />
              </mesh>
            );
          })}

        {/* L09: the blue beacon */}
        {beat('L09') && (
          <>
            <Stand position={[4.2, 1.0, -3.4]} />
            <Router position={[4.2, 2.25, -3.4]} body="#101216" ledColor="#3fa9ff" ledOn={blueOn} sleek />
            <pointLight position={[4.2, 2.9, -2.8]} color="#3fa9ff" intensity={blueOn ? 26 : 4} distance={20} />
            <group position={[4.2, 2.6, -3.4]} rotation={[0, beamRot, 0]}>
              <mesh position={[2.6, 0.3, 0]} rotation={[0, 0, Math.PI / 2.25]}>
                <coneGeometry args={[1.1, 5.6, 16, 1, true]} />
                <meshBasicMaterial color="#3fa9ff" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
          </>
        )}

        {/* L10: cupboard -> box -> box in cupboard */}
        {beat('L10') && (
          <group position={[3.6, 0, -3.2]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[3.4, 4.6, 2.2]} />
              <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 2]} roughness={0.85} />
            </mesh>
            {l10third >= 1 && (
              <mesh position={[0, 1.0, 1.35]} castShadow>
                <boxGeometry args={[1.9, 1.9, 1.7]} />
                <NoiseMaterial kind="stucco" color="#b08954" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
              </mesh>
            )}
            {l10third === 2 && (
              <mesh position={[0, 0.65, 2.6]} castShadow>
                <boxGeometry args={[1.15, 1.15, 1.05]} />
                <NoiseMaterial kind="stucco" color="#c49a68" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
              </mesh>
            )}
            <pointLight position={[0, 2.2, 1.2]} color="#3fa9ff" intensity={l10third === 0 ? 7 : l10third === 1 ? 4 : 2} distance={7} />
          </group>
        )}

        {/* L11: the glowing cupboard, hallway night */}
        {beat('L11') && (
          <>
            <group position={[3.4, 0, -3.4]}>
              <mesh castShadow>
                <boxGeometry args={[3.6, 6.8, 0.5]} />
                <NoiseMaterial kind="wood" color="#54381d" repeat={[2, 3]} roughness={0.85} />
              </mesh>
              {[
                [0, 6.85, 0.3, 3.7, 0.1],
                [0, 0.05, 0.3, 3.7, 0.1],
                [-1.82, 3.4, 0.3, 0.1, 6.8],
                [1.82, 3.4, 0.3, 0.1, 6.8],
              ].map(([x, y, z, w, h], i) => (
                <mesh key={i} position={[x, y, z]}>
                  <boxGeometry args={[w, h, 0.06]} />
                  <meshBasicMaterial color="#3fa9ff" toneMapped={false} transparent opacity={blueOn ? 0.95 : 0.4} />
                </mesh>
              ))}
              <pointLight position={[0, 3.2, 1.4]} color="#3fa9ff" intensity={blueOn ? 12 : 4} distance={11} />
            </group>
            <DoorProp position={[-5.6, 0, -2.2]} />
            <FlatCharacter position={[-4.4, 0, 0.8]} face="worried" pose="idle" bodyColor="#a1887f" stripeColor="#5d4037" phase={3.1} />
          </>
        )}

        {/* L12: the whole shelf blinks in formation */}
        {beat('L12') && (
          <>
            <ShelfProp position={[0.8, 0, -4.9]} />
            <Router position={[0.8, 7.05, -4.7]} body="#101216" ledColor="#3fa9ff" ledOn={syncOn} sleek />
            {[
              [-0.9, 4.85, '#ff3b30'],
              [1.1, 4.85, '#3fa9ff'],
              [-0.6, 2.75, '#ffd94d'],
              [0.9, 2.75, '#ff3b30'],
            ].map(([x, y, c], i) => (
              <group key={i} position={[x as number, 0, -4.7]}>
                <mesh position={[0, (y as number) - 0.35, 0]} castShadow>
                  <boxGeometry args={[1.15, 0.7, 0.8]} />
                  <meshStandardMaterial color="#22262e" roughness={0.4} />
                </mesh>
                <mesh position={[0.3, y as number, 0.42]}>
                  <sphereGeometry args={[0.07, 8, 8]} />
                  <meshBasicMaterial color={syncOn ? (c as string) : '#33272a'} toneMapped={false} />
                </mesh>
              </group>
            ))}
          </>
        )}

        {/* L13: the lighthouse (fantasy coast) */}
        {beat('L13') && (
          <>
            <Room floorColor="#33506b" wallColor="#1d2c47" width={34} depth={24} backZ={-8} floorKind="concrete" wallKind="stucco" />
            <mesh position={[3.2, 0.8, -3]} castShadow receiveShadow>
              <dodecahedronGeometry args={[2.3, 0]} />
              <NoiseMaterial kind="concrete" color="#5d6a76" repeat={[2, 2]} bumpScale={0.15} roughness={1} />
            </mesh>
            <Router position={[3.2, 3.15, -3]} body="#101216" ledColor="#3fa9ff" ledOn={blueOn} sleek />
            <group position={[3.2, 3.5, -3]} rotation={[0, beamRot, 0]}>
              <mesh position={[3.4, 0.4, 0]} rotation={[0, 0, Math.PI / 2.2]}>
                <coneGeometry args={[1.5, 7.4, 16, 1, true]} />
                <meshBasicMaterial color="#bfe0ff" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
              </mesh>
            </group>
            <pointLight position={[3.2, 3.8, -2.4]} color="#bfe0ff" intensity={14} distance={16} />
            {/* signal lamp in hero's hands */}
            <group position={[-1.7, 1.7, 1.6]}>
              <mesh castShadow>
                <boxGeometry args={[0.55, 0.75, 0.55]} />
                <NoiseMaterial kind="metal" color="#39424c" metalness={0.7} roughness={0.4} repeat={[1, 1]} />
              </mesh>
              <mesh position={[0, 0, 0.3]}>
                <planeGeometry args={[0.4, 0.55]} />
                <meshBasicMaterial color={frame % 70 < 35 ? '#ffd94d' : '#6b5a1e'} toneMapped={false} />
              </mesh>
            </group>
          </>
        )}

        {/* L14a: bedroom + eye mask */}
        {beat('L14') && frame < L('L14').startFrame + 74 && (
          <>
            <group position={[-3.4, 0, -0.5]} rotation={[0, Math.PI / 2, 0]}>
              <BedProp position={[0, 0, 0]} blanketColor="#7fb2e5" />
            </group>
            <mesh position={[heroPos[0], 3.78, heroPos[2] + 0.14]} rotation={[0, heroRot, 0]}>
              <boxGeometry args={[1.55, 0.42, 0.06]} />
              <meshBasicMaterial color="#101014" toneMapped={false} />
            </mesh>
          </>
        )}
        {/* L14b: office download */}
        {beat('L14') && frame >= L('L14').startFrame + 74 && (
          <>
            <Room floorColor="#5d5148" wallColor="#9db4c6" width={26} depth={20} backZ={-6} floorKind="concrete" />
            <group position={[-1.8, 0, -1.5]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[5.6, 0.28, 2.2]} />
                <NoiseMaterial kind="wood" color="#4a3520" repeat={[3, 1]} roughness={0.8} />
              </mesh>
              <mesh position={[0, -0.05, 0]}>
                <boxGeometry args={[5.2, 1.5, 1.9]} />
                <NoiseMaterial kind="wood" color="#3c2a18" repeat={[3, 1]} roughness={0.85} />
              </mesh>
              <mesh position={[-0.8, 1.55, -0.4]} castShadow>
                <boxGeometry args={[2.6, 1.7, 0.14]} />
                <meshStandardMaterial color="#14161c" roughness={0.4} />
              </mesh>
              <SignProp position={[-0.8, 1.55, -0.31]} text="87%" w={2.3} h={1.45} font={150} bg="#1d2c47" color="#7ee787" />
            </group>
          </>
        )}

        {/* L15: the fridge blinks back */}
        {beat('L15') && (
          <>
            <Room floorColor="#6b5a44" wallColor="#a8b8a0" width={26} depth={20} backZ={-6} floorKind="concrete" />
            <group position={[1.2, 0, -3.6]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[3.6, 6.8, 2.4]} />
                <NoiseMaterial kind="metal" color="#cfd8dc" metalness={0.55} roughness={0.35} repeat={[2, 3]} />
              </mesh>
              <mesh position={[0, 4.6, 1.22]}>
                <boxGeometry args={[3.62, 0.07, 0.03]} />
                <meshStandardMaterial color="#90a4ae" roughness={0.4} />
              </mesh>
              <mesh position={[1.35, 5.3, 1.1]} rotation={[0.5, 0, 0]}>
                <cylinderGeometry args={[0.06, 0.06, 1.1, 8]} />
                <NoiseMaterial kind="metal" color="#78909c" metalness={0.7} roughness={0.3} repeat={[1, 1]} />
              </mesh>
              <mesh position={[-0.7, 5.6, 1.24]}>
                <planeGeometry args={[1.15, 0.6]} />
                <meshBasicMaterial color="#101623" toneMapped={false} />
              </mesh>
              <mesh position={[-0.45, 5.6, 1.26]}>
                <circleGeometry args={[0.09, 10]} />
                <meshBasicMaterial color={redOn ? '#ff3b30' : '#3a2020'} toneMapped={false} />
              </mesh>
              <pointLight position={[-0.4, 5.4, -1.6]} color="#ff3b30" intensity={redOn ? 6 : 1} distance={8} />
            </group>
            <WindowProp position={[-6.8, 6.4, -5.62]} w={3.6} h={4.4} night />
          </>
        )}

        {/* hero + hand props */}
        <FlatCharacter position={heroPos} rotationY={heroRot} face={face} pose={pose} bodyColor={heroBody} stripeColor={heroStripe} sweat={sweat} />
        {(beat('L02') || beat('L08')) && <Popcorn position={[heroPos[0] + 0.1, 1.35, heroPos[2] + 0.55]} />}
      </ThreeCanvas>

      <TwoLayerHUD lines={LINES} captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
