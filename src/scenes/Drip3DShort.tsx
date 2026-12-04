import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import cuesData from '../data/drip3d-cues.json';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {EggCharacter, type EggPose} from '../remake/EggCharacter';
import type {FaceKind} from '../remake/faces';
import {CameraController, sampleCutCam, type CamKey} from '../remake/CameraRig';
import {TwoLayerHUD, type CapCue, type LineCue} from '../remake/Captions';
import {GlossyLights, Room, WindowProp, BedProp, LampProp, SinkProp, SignProp} from '../remake/sets';

export const DRIP_3D_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CapCue[];
const LINES = cuesData.lines as LineCue[];
const L = (id: string) => LINES.find((x) => x.id === id)!;

/* ---------------------------------- props ---------------------------------- */

/** One drip every 4 s (120 frames), falling from the tap spout. */
const DripDrop: React.FC<{x: number; z: number; topY?: number; bottomY?: number; size?: number}> = ({
  x,
  z,
  topY = 3.1,
  bottomY = 2.45,
  size = 0.09,
}) => {
  const frame = useCurrentFrame();
  const t = (frame % 120) / 120;
  const y = topY - (topY - bottomY) * t * t;
  const stretch = 1 + t * 0.7;
  return (
    <mesh position={[x, y, z]} scale={[1, stretch, 1]}>
      <sphereGeometry args={[size, 10, 10]} />
      <meshStandardMaterial color="#57b6ff" roughness={0.05} metalness={0.1} transparent opacity={0.9} />
    </mesh>
  );
};

const Sponge: React.FC<{position: [number, number, number]; scale?: number}> = ({position, scale = 1}) => (
  <mesh position={position} scale={scale} castShadow>
    <boxGeometry args={[1.15, 0.5, 0.8]} />
    <NoiseMaterial kind="stucco" color="#ffd94d" repeat={[2, 1]} bumpScale={0.12} roughness={0.95} />
  </mesh>
);

const Bucket: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.85, 0.65, 1.25, 16, 1, true]} />
      <NoiseMaterial kind="metal" color="#9fb3c8" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.6, 0]}>
      <cylinderGeometry args={[0.8, 0.8, 0.06, 16]} />
      <meshStandardMaterial color="#57b6ff" roughness={0.1} />
    </mesh>
  </group>
);

const FoamPad: React.FC<{position: [number, number, number]; rotation?: [number, number, number]}> = ({
  position,
  rotation = [0, 0, 0],
}) => (
  <mesh position={position} rotation={rotation} castShadow receiveShadow>
    <boxGeometry args={[1.5, 1.5, 0.18]} />
    <NoiseMaterial kind="stucco" color="#4a4f57" repeat={[2, 2]} bumpScale={0.14} roughness={1} />
  </mesh>
);

const Nightstand: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[1.9, 1.5, 1.3]} />
      <NoiseMaterial kind="wood" color="#a9744f" repeat={[1, 1]} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.85, 0]} castShadow>
      <boxGeometry args={[0.85, 0.22, 0.6]} />
      <meshStandardMaterial color="#f4f7f8" roughness={0.4} />
    </mesh>
    <SignProp position={[0, 0.85, 0.32]} text="7:00" w={0.7} h={0.2} font={120} bg="#f4f7f8" />
  </group>
);

const Metronome: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const swing = Math.sin((frame / 120) * Math.PI * 2) * 0.5;
  return (
    <group position={position}>
      <mesh castShadow>
        <coneGeometry args={[0.42, 0.95, 4]} />
        <NoiseMaterial kind="wood" color="#6e4a26" repeat={[1, 1]} roughness={0.7} />
      </mesh>
      <group position={[0, 0.1, 0.3]} rotation={[0, 0, swing]}>
        <mesh position={[0, 0.34, 0]}>
          <boxGeometry args={[0.05, 0.72, 0.03]} />
          <meshStandardMaterial color="#d4a017" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

const Wrench: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0.4, 0, 0.9]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.09, 0.09, 2.3, 8]} />
      <NoiseMaterial kind="metal" color="#8b98a3" metalness={0.85} roughness={0.3} />
    </mesh>
    <mesh position={[0, 1.3, 0]} castShadow>
      <torusGeometry args={[0.34, 0.13, 8, 18]} />
      <NoiseMaterial kind="metal" color="#8b98a3" metalness={0.85} roughness={0.3} />
    </mesh>
  </group>
);

/* ---------------------------------- scene ---------------------------------- */

// Method C "Utopia": glossy pastel 3D, static shots, hard cuts.
const CAM_KEYS: CamKey[] = [
  {frame: 0, pos: [1.5, 4.6, 11], lookAt: [-1.2, 2.2, 0], fov: 44},
  {frame: L('L02').startFrame, pos: [2.5, 4.4, 11.5], lookAt: [-1.5, 2.2, 0], fov: 44},
  {frame: L('L03').startFrame, pos: [4.6, 4.0, 8.5], lookAt: [0.3, 2.4, -3], fov: 42},
  {frame: L('L04').startFrame, pos: [1.8, 3.6, 5.2], lookAt: [0.3, 2.4, -3.1], fov: 40},
  {frame: L('L05').startFrame, pos: [2.6, 3.8, 6.4], lookAt: [0.3, 2.2, -3.1], fov: 42},
  {frame: L('L06').startFrame, pos: [2.2, 3.6, 5.6], lookAt: [0.3, 2.3, -3.1], fov: 42},
  {frame: L('L06').startFrame + 42, pos: [1.5, 3.2, 7.5], lookAt: [0.2, 1.0, -0.5], fov: 42},
  {frame: L('L06').startFrame + 84, pos: [1.5, 4.6, 11], lookAt: [-1.2, 2.2, 0], fov: 44},
  {frame: L('L07').startFrame, pos: [3.4, 3.9, 6.8], lookAt: [0.6, 2.3, -2.6], fov: 42},
  {frame: L('L08').startFrame, pos: [1.8, 4.2, 10.5], lookAt: [-1.4, 2.0, 0], fov: 44},
  {frame: L('L09').startFrame, pos: [0.5, 4.0, 8.0], lookAt: [1.8, 2.8, -3.2], fov: 42},
  {frame: L('L10').startFrame, pos: [0.5, 4.4, 10], lookAt: [0, 3.0, -4], fov: 44},
  {frame: L('L10').startFrame + 46, pos: [0.5, 5.2, 9], lookAt: [0, 0.6, 1], fov: 44},
  {frame: L('L10').startFrame + 92, pos: [2.6, 3.8, 6.4], lookAt: [0.3, 2.2, -3.1], fov: 42},
  {frame: L('L11').startFrame, pos: [1.5, 4.6, 11], lookAt: [-1.2, 2.2, 0], fov: 44},
  {frame: L('L12').startFrame, pos: [1.5, 4.8, 11], lookAt: [-1.2, 2.6, 0], fov: 44},
  {frame: L('L13').startFrame, pos: [0, 3.4, 7.5], lookAt: [0, 2.6, -3], fov: 42},
  {frame: L('L14').startFrame, pos: [1.8, 4.2, 10.5], lookAt: [-1.2, 2.0, 0], fov: 44},
  {frame: L('L15').startFrame, pos: [0, 4.4, 12], lookAt: [0, 2.6, -1], fov: 44},
];

const BATHROOM_BEATS = ['L03', 'L04', 'L05', 'L06', 'L07'];

export const Drip3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = sampleCutCam(CAM_KEYS, frame);
  const beat = (id: string) => frame >= L(id).startFrame && frame <= L(id).endFrame;
  const inBathroom = BATHROOM_BEATS.some(beat) || (beat('L10') && frame >= L('L10').startFrame + 92);
  const night = beat('L01') || beat('L08') || beat('L09') || beat('L11') || beat('L12') || beat('L14') || beat('L15');

  let face: FaceKind = 'neutral';
  let pose: EggPose = 'idle';
  let heroPos: [number, number, number] = [2.6, 0, 2.2];
  let heroRot = -0.4;
  let sweat = false;
  let zzz = false;
  if (beat('L01')) { face = 'shocked'; pose = 'idle'; heroPos = [-1.6, -1.15, 0.2]; heroRot = 0.25; sweat = true; }
  else if (beat('L02')) { face = 'happy'; pose = 'wave'; heroPos = [1.8, 0, 1.6]; heroRot = -0.7; }
  else if (beat('L03')) { face = 'tired'; pose = 'point'; heroPos = [4.4, 0, 1.4]; heroRot = -2.6; }
  else if (beat('L04')) { face = 'proud'; pose = 'hold'; heroPos = [2.9, 0, -0.6]; heroRot = Math.PI; }
  else if (beat('L05')) { face = 'shocked'; pose = 'point'; heroPos = [3.6, 0, 0.2]; heroRot = -2.4; }
  else if (beat('L06')) {
    const third = frame < L('L06').startFrame + 42 ? 0 : frame < L('L06').startFrame + 84 ? 1 : 2;
    if (third === 0) { face = 'unimpressed'; pose = 'hold'; heroPos = [3.2, 0, -0.4]; heroRot = Math.PI; }
    else if (third === 1) { face = 'tired'; pose = 'idle'; heroPos = [2.8, 0, 1.8]; heroRot = -1.2; }
    else { face = 'tired'; pose = 'facepalm'; heroPos = [-1.6, -1.3, 0.2]; heroRot = 0.25; }
  }
  else if (beat('L07')) { face = 'proud'; pose = 'hold'; heroPos = [4.1, 0, 0.6]; heroRot = -2.2; }
  else if (beat('L08')) { face = 'asleep'; pose = 'idle'; heroPos = [-1.6, -1.44, 0.2]; heroRot = 0.25; zzz = true; }
  else if (beat('L09')) { face = 'worried'; pose = 'idle'; heroPos = [1.9, 0, -1.4]; heroRot = Math.PI; sweat = true; }
  else if (beat('L10')) { face = 'angry'; pose = 'push'; heroPos = [3.4, 0, 1.2]; heroRot = -2.8; }
  else if (beat('L11')) { face = 'tired'; pose = 'wave'; heroPos = [-1.6, -1.3, 0.2]; heroRot = 0.25; }
  else if (beat('L12')) { face = 'deadpan'; pose = 'idle'; heroPos = [-1.6, -1.4, 0.2]; heroRot = 0.25; }
  else if (beat('L14')) { face = 'asleep'; pose = 'idle'; heroPos = [-1.6, -1.44, 0.2]; heroRot = 0.25; zzz = true; }
  else if (beat('L15')) { face = 'scared'; pose = 'idle'; heroPos = [0, 0, 1.2]; heroRot = Math.sin(frame * 0.045) * 0.85; sweat = true; }

  const dripPulse = frame % 120 < 8 ? 1 : 0.25;

  return (
    <AbsoluteFill style={{backgroundColor: night ? '#232946' : '#f3e5f5'}}>
      <Audio src={staticFile('audio/drip3d.wav')} />
      <Audio src={staticFile('audio/soft-bed.wav')} volume={0.13} />

      <ThreeCanvas width={1080} height={1920} shadows dpr={1} camera={{fov: 44, near: 0.1, far: 200, position: [1.5, 4.6, 11]}}>
        <CameraController cam={cam} />
        <GlossyLights />
        <fog attach="fog" args={[night ? '#2b3352' : '#f7e8f3', 30, 68]} />

        {!inBathroom && !beat('L13') && !beat('L15') && (
          <>
            <Room floorColor="#dcb98a" wallColor="#f7d9e8" width={26} depth={20} backZ={-6} glossy />
            <WindowProp position={[5.6, 6.8, -5.62]} night={night} glow="#ffe9f4" />
            <group position={[-3.1, 0, 0.2]} rotation={[0, Math.PI / 2, 0]}>
              <BedProp position={[0, 0, 0]} blanketColor="#a5c8f0" glossy />
            </group>
            <Nightstand position={[1.15, 0.75, -2.6]} />
            <LampProp position={[1.15, 1.55, -3.9]} on={!night || beat('L02')} />
            {beat('L14') && <Metronome position={[1.15, 1.95, -2.2]} />}

            {/* towel dam across the doorway (L01) */}
            {beat('L01') &&
              [0, 1, 2, 3].map((i) => (
                <mesh key={i} position={[5.4, 0.42 + (i > 1 ? 0.55 : 0), -1.6 + (i % 2) * 1.5]} rotation={[Math.PI / 2, 0, i * 0.5]} castShadow>
                  <cylinderGeometry args={[0.34, 0.34, 1.6, 10]} />
                  <NoiseMaterial kind="stucco" color={i % 2 ? '#a5c8f0' : '#f7a8c4'} repeat={[2, 1]} bumpScale={0.06} roughness={0.9} />
                </mesh>
              ))}
            {beat('L01') && <DripDrop x={4.4} z={3.6} topY={6.4} bottomY={1.2} size={0.16} />}

            {/* ear-to-wall pipe panel (L09) + foam escalation (L10) */}
            {(beat('L09') || beat('L11')) && (
              <group position={[0, 0, -5.6]}>
                {[0, 1, 2].map((i) => (
                  <mesh key={i} position={[-1.6 + i * 1.6, 3.4, 0.35]}>
                    <cylinderGeometry args={[0.13, 0.13, 6.4, 8]} />
                    <meshStandardMaterial color="#8b98a3" metalness={0.7} roughness={0.3} emissive="#57b6ff" emissiveIntensity={beat('L11') ? dripPulse * 0.9 : 0.25} />
                  </mesh>
                ))}
              </group>
            )}
            {beat('L10') && frame < L('L10').startFrame + 46 && (
              <>
                {[-3.4, -1.7, 0, 1.7, 3.4].map((x, i) => (
                  <FoamPad key={`w${i}`} position={[x, 2.2 + (i % 2) * 1.7, -5.55]} />
                ))}
                {[-1.7, 0, 1.7].map((x, i) => (
                  <FoamPad key={`w2${i}`} position={[x, 5.6 - (i % 2) * 1.7, -5.55]} />
                ))}
              </>
            )}
            {beat('L10') && frame >= L('L10').startFrame + 46 && frame < L('L10').startFrame + 92 && (
              <>
                {[-3.2, -1.1, 1.1, 3.2].map((x, i) => (
                  <FoamPad key={`f${i}`} position={[x, 0.12, 2.6 - (i % 2) * 2.2]} rotation={[-Math.PI / 2, 0, 0]} />
                ))}
              </>
            )}

            {/* mini weather system (L12) */}
            {beat('L12') && (
              <group position={[-1.6, 6.6, 0.2]}>
                {[
                  [0, 0, 0, 0.95],
                  [0.9, -0.15, 0.2, 0.7],
                  [-0.9, -0.12, -0.1, 0.75],
                  [0.2, 0.35, -0.3, 0.65],
                ].map(([x, y, z, r], i) => (
                  <mesh key={i} position={[x, y, z]} castShadow>
                    <sphereGeometry args={[r, 14, 12]} />
                    <meshStandardMaterial color="#8d99ae" roughness={0.9} />
                  </mesh>
                ))}
                <DripDrop x={-0.4} z={0.3} topY={6.2} bottomY={3.4} size={0.08} />
                <DripDrop x={0.5} z={0} topY={6.1} bottomY={3.4} size={0.08} />
              </group>
            )}
          </>
        )}

        {inBathroom && (
          <>
            <Room floorColor="#e6f2f5" wallColor="#cdeffd" width={24} depth={18} backZ={-6} glossy floorKind="concrete" />
            <SinkProp position={[0.3, 0, -3.4]} glossy />
            <WindowProp position={[-6.5, 6.6, -5.62]} w={3.4} h={4.2} glow="#eaf7ff" />
            {/* the tap drips through L03-L06 and again under the pads */}
            {(beat('L03') || beat('L04') || beat('L05') || beat('L06')) && <DripDrop x={0.3} z={-2.95} />}
            {beat('L04') && <Sponge position={[0.3, 2.32, -3.3]} />}
            {beat('L05') && (
              <>
                <Sponge position={[0.3, 2.75, -3.35]} scale={2.6} />
                <group position={[1.15, 3.3, -3.0]} rotation={[0.3, 0, 0.8]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.09, 0.95, 0.09]} />
                    <meshStandardMaterial color="#57b6ff" roughness={0.5} />
                  </mesh>
                  <mesh position={[0, 0.55, 0]}>
                    <boxGeometry args={[0.22, 0.3, 0.1]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.5} />
                  </mesh>
                </group>
              </>
            )}
            {beat('L06') && frame < L('L06').startFrame + 42 && (
              <mesh position={[0.3, 2.6, -3.15]} rotation={[0.15, 0, 0.1]} castShadow>
                <boxGeometry args={[1.7, 0.16, 1.1]} />
                <NoiseMaterial kind="stucco" color="#f7a8c4" repeat={[2, 1]} bumpScale={0.08} roughness={1} />
              </mesh>
            )}
            {beat('L06') && frame >= L('L06').startFrame + 42 && frame < L('L06').startFrame + 84 && (
              <>
                <Bucket position={[0.2, 0.05, -0.6]} />
                <DripDrop x={0.2} z={-0.6} topY={4.6} bottomY={0.8} size={0.08} />
              </>
            )}
            {beat('L07') && (
              <>
                <EggCharacter position={[0.1, 0, -1.1]} rotationY={Math.PI} face="determined" pose="push" bodyColor="#e2725b" trimColor="#37474f" hat="cap" hatColor="#37474f" scale={1.18} phase={2.2} glossy />
                <Wrench position={[0.75, 3.1, -2.2]} />
              </>
            )}
            {beat('L10') && frame >= L('L10').startFrame + 92 && (
              <>
                {[-2.6, -0.9, 0.9, 2.6].map((x, i) => (
                  <FoamPad key={`b${i}`} position={[x, 2.4 + (i % 2) * 1.7, -5.55]} />
                ))}
                {[-1.8, 0.4, 2.4].map((x, i) => (
                  <FoamPad key={`bf${i}`} position={[x, 0.12, 0.8 - i * 1.9]} rotation={[-Math.PI / 2, 0, 0]} />
                ))}
                <DripDrop x={0.3} z={-2.95} />
              </>
            )}
          </>
        )}

        {/* inside-the-wall orchestra (L13) */}
        {beat('L13') && (
          <>
            <Room floorColor="#3a3f4a" wallColor="#2b2f38" width={22} depth={14} backZ={-5} floorKind="concrete" wallKind="stucco" />
            {[2.6, 3.4, 4.3, 5.2, 4.3, 3.4, 2.6].map((h, i) => (
              <mesh key={i} position={[-4.8 + i * 1.6, h / 2, -3.4]} castShadow>
                <cylinderGeometry args={[0.42, 0.48, h, 12]} />
                <NoiseMaterial kind="metal" color={i % 2 ? '#b08d4f' : '#8b98a3'} metalness={0.8} roughness={0.35} repeat={[1, 2]} />
              </mesh>
            ))}
            <mesh position={[0, 0.55, -0.6]} castShadow>
              <cylinderGeometry args={[0.85, 1.05, 1.1, 12]} />
              <NoiseMaterial kind="wood" color="#6e4a26" repeat={[1, 1]} roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.35, -0.6]} scale={[1, 1.5, 1]}>
              <sphereGeometry args={[0.17, 12, 12]} />
              <meshStandardMaterial color="#57b6ff" roughness={0.05} emissive="#57b6ff" emissiveIntensity={dripPulse * 0.7} />
            </mesh>
          </>
        )}

        {/* hallway of two drips (L15) */}
        {beat('L15') && (
          <>
            <Room floorColor="#c9a876" wallColor="#e8dcc4" width={26} depth={18} backZ={-6} glossy />
            <group position={[-6.4, 0, -1]} rotation={[0, Math.PI / 2, 0]}>
              <SinkProp position={[0, 0, 0]} glossy />
            </group>
            <group position={[6.4, 0, -1]} rotation={[0, -Math.PI / 2, 0]}>
              <SinkProp position={[0, 0, 0]} glossy />
            </group>
            <DripDrop x={-5.35} z={-1} topY={3.1} bottomY={2.45} />
            <group position={[0, 0, 60]}>
              <DripDrop x={5.35} z={-61} topY={3.1} bottomY={2.45} />
            </group>
          </>
        )}

        {/* hero (not in the L13 orchestra shot) */}
        {!beat('L13') && (
          <EggCharacter
            position={heroPos}
            rotationY={heroRot}
            face={face}
            pose={pose}
            sweat={sweat}
            zzz={zzz}
            bodyColor="#7fb2e5"
            trimColor="#ffffff"
            glossy
          />
        )}
        {beat('L06') && frame >= L('L06').startFrame + 84 && (
          <mesh position={[-1.6, 3.32, 0.35]} rotation={[0.2, 0.25, 0]} castShadow>
            <boxGeometry args={[1.7, 0.55, 1.05]} />
            <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.9} />
          </mesh>
        )}
      </ThreeCanvas>

      <TwoLayerHUD lines={LINES} captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
