import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import cuesData from '../data/cockroach3d-cues.json';
import {FlatCharacter} from '../remake/FlatCharacter';
import type {FaceKind} from '../remake/faces';
import type {EggPose} from '../remake/EggCharacter';
import {CameraController, sampleCutCam, type CamKey} from '../remake/CameraRig';
import {TwoLayerHUD, type CapCue, type LineCue} from '../remake/Captions';

export const COCKROACH_3D_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CapCue[];
const LINES = cuesData.lines as LineCue[];
const L = (id: string) => LINES.find((x) => x.id === id)!;

/* ------------------------- flat (unlit) prop helpers ------------------------ */

const Flat: React.FC<{
  position: [number, number, number];
  size: [number, number];
  color: string;
  circle?: boolean;
  rotationZ?: number;
}> = ({position, size, color, circle = false, rotationZ = 0}) => (
  <mesh position={position} rotation={[0, 0, rotationZ]}>
    {circle ? <circleGeometry args={[size[0] / 2, 24]} /> : <planeGeometry args={[size[0], size[1]]} />}
    <meshBasicMaterial color={color} toneMapped={false} />
  </mesh>
);

const FlatRoach: React.FC<{position: [number, number, number]; scale?: number; flip?: boolean}> = ({
  position,
  scale = 1,
  flip = false,
}) => (
  <group position={position} scale={[scale * (flip ? -1 : 1), scale, scale]}>
    <mesh position={[0, 0, 0]} scale={[1, 0.62, 1]}>
      <circleGeometry args={[0.42, 20]} />
      <meshBasicMaterial color="#7a4a1f" toneMapped={false} />
    </mesh>
    <mesh position={[0.42, 0.05, 0]}>
      <circleGeometry args={[0.2, 16]} />
      <meshBasicMaterial color="#5b3413" toneMapped={false} />
    </mesh>
    {[-0.5, 0.45].map((r, i) => (
      <mesh key={i} position={[0.55, 0.28, 0]} rotation={[0, 0, r]}>
        <planeGeometry args={[0.05, 0.55]} />
        <meshBasicMaterial color="#3a2410" toneMapped={false} />
      </mesh>
    ))}
    {[-0.25, 0, 0.25].map((x, i) => (
      <mesh key={i} position={[x, -0.3, 0]} rotation={[0, 0, i === 1 ? 0 : i === 0 ? 0.5 : -0.5]}>
        <planeGeometry args={[0.05, 0.4]} />
        <meshBasicMaterial color="#3a2410" toneMapped={false} />
      </mesh>
    ))}
  </group>
);

const Bottle: React.FC<{position: [number, number, number]; color: string; cap?: string}> = ({
  position,
  color,
  cap = '#ffffff',
}) => (
  <group position={position}>
    <Flat position={[0, 0, 0]} size={[0.55, 1.15]} color={color} />
    <Flat position={[0, 0.72, 0.01]} size={[0.3, 0.34]} color={cap} />
    <Flat position={[0, -0.05, 0.01]} size={[0.4, 0.55]} color="#ffffff" />
  </group>
);

const SprayCan: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <Flat position={[0, 0, 0]} size={[1.0, 1.9]} color="#d64541" />
    <Flat position={[0, 1.1, 0.01]} size={[1.0, 0.35]} color="#2b2b30" />
    <Flat position={[0, 0.25, 0.01]} size={[0.62, 0.62]} color="#ffffff" circle />
    <Flat position={[0, 0.32, 0.02]} size={[0.3, 0.22]} color="#191919" />
    <Flat position={[-0.14, 0.05, 0.02]} size={[0.11, 0.11]} color="#191919" circle />
    <Flat position={[0.14, 0.05, 0.02]} size={[0.11, 0.11]} color="#191919" circle />
  </group>
);

/* ---------------------------------- scene ---------------------------------- */

// Method B "Zebra": locked front camera, hard cuts only.
const CAM_KEYS: CamKey[] = [
  {frame: 0, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L02').startFrame, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L03').startFrame, pos: [1.8, 4.6, 8.5], lookAt: [1.8, 4.4, -2], fov: 38},
  {frame: L('L04').startFrame, pos: [0, 3.4, 13], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L05').startFrame, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L06').startFrame, pos: [-2.6, 3.2, 12], lookAt: [-2.6, 2.8, 0], fov: 40},
  {frame: L('L06').startFrame + 46, pos: [0.4, 2.6, 11], lookAt: [0.4, 1.6, 0], fov: 40},
  {frame: L('L06').startFrame + 92, pos: [3.0, 3.4, 12.5], lookAt: [3.0, 3.2, 0], fov: 40},
  {frame: L('L07').startFrame, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L08').startFrame, pos: [0, 3.0, 13.5], lookAt: [0, 2.2, 0], fov: 40},
  {frame: L('L09').startFrame, pos: [0.6, 2.8, 8.0], lookAt: [0.6, 2.2, 0], fov: 38},
  {frame: L('L10').startFrame, pos: [0, 3.4, 14], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L11').startFrame, pos: [-1.5, 3.2, 13], lookAt: [-1.5, 3.0, 0], fov: 40},
  {frame: L('L12').startFrame, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L13').startFrame, pos: [0, 3.4, 15.5], lookAt: [0, 3.0, 0], fov: 40},
  {frame: L('L14').startFrame, pos: [0.8, 1.8, 8.5], lookAt: [0.8, 0.9, 0], fov: 38},
  {frame: L('L15').startFrame, pos: [0, 3.2, 14.5], lookAt: [0, 2.6, 0], fov: 40},
];

export const Cockroach3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = sampleCutCam(CAM_KEYS, frame);
  const beat = (id: string) => frame >= L(id).startFrame && frame <= L(id).endFrame;
  const night = beat('L01') || beat('L11') || beat('L13') || beat('L15');

  const wall = night ? '#173f63' : '#1fb6a6';
  const floorC = night ? '#0f2c47' : '#ffd23f';
  const tile = night ? '#1d4e79' : '#7fe0d4';

  let face: FaceKind = 'neutral';
  let pose: EggPose = 'idle';
  let heroPos: [number, number, number] = [0, 0.55, 0.5];
  let heroBody = '#7fb2e5';
  let sweat = false;
  if (beat('L01')) { face = 'angry'; pose = 'point'; heroPos = [-1.8, 0.55, 0.5]; heroBody = '#f2f2f2'; }
  else if (beat('L02')) { face = 'happy'; pose = 'wave'; heroPos = [0.6, 0.55, 0.5]; }
  else if (beat('L03')) { face = 'shocked'; pose = 'idle'; heroPos = [-2.2, 0.55, 0.5]; }
  else if (beat('L04')) { face = 'determined'; pose = 'hold'; heroPos = [0, 0.55, 0.5]; }
  else if (beat('L05')) { face = 'scared'; pose = 'wave'; heroPos = [3.4, 0.55, 0.5]; sweat = true; }
  else if (beat('L06')) { face = 'tired'; pose = 'hold'; }
  else if (beat('L07')) { face = 'proud'; pose = 'point'; heroPos = [-2.4, 0.55, 0.5]; }
  else if (beat('L08')) { face = 'happy'; pose = 'idle'; heroPos = [0, 0.15, 0.5]; }
  else if (beat('L09')) { face = 'shocked'; pose = 'hold'; heroPos = [0.6, 0.55, 0.8]; }
  else if (beat('L10')) { face = 'angry'; pose = 'push'; heroPos = [1.6, 0.55, 0.5]; }
  else if (beat('L11')) { face = 'scared'; pose = 'idle'; heroPos = [-1.5, 0.75, 0.5]; sweat = true; }
  else if (beat('L12')) { face = 'deadpan'; pose = 'hold'; heroPos = [-2.2, 0.55, 0.5]; }
  else if (beat('L13')) { face = 'tired'; pose = 'hold'; heroPos = [2.8, 0.55, 0.5]; }
  else if (beat('L14')) { face = 'unimpressed'; pose = 'point'; heroPos = [2.6, 0.55, 0.5]; }
  else if (beat('L15')) { face = 'deadpan'; pose = 'hold'; heroPos = [4.3, 0.55, 0.5]; }

  const l06third = frame < L('L06').startFrame + 46 ? 0 : frame < L('L06').startFrame + 92 ? 1 : 2;
  const roachWalk09 = beat('L09') ? -1.6 + ((frame - L('L09').startFrame) / (L('L09').endFrame - L('L09').startFrame)) * 3.2 : 0;

  return (
    <AbsoluteFill style={{backgroundColor: night ? '#0d2138' : '#0e5f57'}}>
      <Audio src={staticFile('audio/cockroach3d.wav')} />
      <Audio src={staticFile('audio/soft-bed.wav')} volume={0.13} />

      <ThreeCanvas width={1080} height={1920} dpr={1} camera={{fov: 40, near: 0.1, far: 120, position: [0, 3.4, 15.5]}}>
        <CameraController cam={cam} />

        {/* flat stage: bold wall + floor band + tile grid */}
        <Flat position={[0, 6.4, -3]} size={[46, 15]} color={wall} />
        <Flat position={[0, 0.55, -2.6]} size={[46, 1.6]} color={floorC} />
        {[-9, -4.5, 0, 4.5, 9].map((x, i) => (
          <Flat key={`v${i}`} position={[x, 7.6, -2.95]} size={[0.14, 9.6]} color={tile} />
        ))}
        {[3.4, 6.2, 9.0, 11.8].map((y, i) => (
          <Flat key={`h${i}`} position={[0, y, -2.95]} size={[46, 0.14]} color={tile} />
        ))}

        {/* shower corner (left) */}
        {(beat('L01') || beat('L02') || beat('L03') || beat('L10')) && (
          <group position={[-6.4, 0, -1]}>
            <Flat position={[0, 8.6, 0]} size={[0.28, 3.4]} color="#dfe9ee" />
            <Flat position={[0.7, 10.1, 0]} size={[1.7, 0.28]} color="#dfe9ee" />
            <Flat position={[1.35, 9.7, 0]} size={[0.85, 0.6]} color="#b9cdd6" circle />
            {beat('L02') &&
              [0.9, 1.35, 1.8].map((x, i) => (
                <Flat
                  key={i}
                  position={[x, 8.6 - ((frame * 0.22 + i * 1.3) % 3.4), 0.05]}
                  size={[0.17, 0.3]}
                  color="#57b6ff"
                  circle
                />
              ))}
          </group>
        )}

        {/* shelf + shampoo bottles */}
        {(beat('L02') || beat('L03')) && (
          <group position={[1.8, 4.35, -1.6]}>
            <Flat position={[0, -0.62, 0]} size={[4.6, 0.22]} color="#8a5a2b" />
            <Bottle position={[-1.5, 0.1, 0.05]} color="#ff5d8f" />
            <Bottle position={[-0.45, 0.1, 0.05]} color="#57b6ff" cap="#ffd23f" />
            <Bottle position={[0.62, 0.1, 0.05]} color="#8be04e" cap="#ff5d8f" />
            <Bottle position={[1.65, 0.1, 0.05]} color="#ffb35c" cap="#57b6ff" />
          </group>
        )}
        {/* the tenant, tall behind the shampoo */}
        {beat('L03') && <FlatRoach position={[2.45, 4.6, -1.2]} scale={1.5} />}
        {beat('L01') && <FlatRoach position={[2.9, 1.15, -0.6]} scale={1.6} />}
        {beat('L02') && <FlatRoach position={[2.45, 4.6, -1.2]} scale={1.4} />}

        {/* door (right) + curfew sign */}
        {(beat('L01') || beat('L05') || beat('L07') || beat('L12') || beat('L13') || beat('L15')) && (
          <group position={[7.6, 0, -1.8]}>
            <Flat position={[0, 4.4, 0]} size={[4.4, 9.6]} color={night ? '#5b3a1e' : '#8a5a2b'} />
            <Flat position={[0, 4.4, 0.04]} size={[3.7, 8.8]} color={night ? '#6e4a26' : '#a06a35'} />
            <Flat position={[1.25, 4.3, 0.08]} size={[0.28, 0.28]} color="#ffd94d" circle />
            {beat('L01') && (
              <group position={[0, 6.9, 0.1]}>
                <Flat position={[0, 0, 0]} size={[3.1, 1.0]} color="#f7f2df" />
              </group>
            )}
          </group>
        )}

        {/* hazard tape + fumes (L05) */}
        {beat('L05') && (
          <group position={[7.6, 0, -1.2]}>
            {[2.2, 4.4, 6.6].map((y, i) => (
              <Flat key={i} position={[0, y, 0.1]} size={[4.5, 0.5]} color={i % 2 ? '#ffd23f' : '#e23b3b'} rotationZ={0.06} />
            ))}
            {[-1.4, 0, 1.4].map((x, i) => (
              <Flat
                key={`f${i}`}
                position={[x + Math.sin(frame * 0.05 + i * 2) * 0.3, 0.8 + ((frame * 0.03 + i * 0.9) % 2.2), 0.2]}
                size={[1.1, 1.1]}
                color="#7ee787"
                circle
              />
            ))}
          </group>
        )}
        {beat('L05') && <FlatRoach position={[6.6, 1.15, -0.8]} scale={1.3} />}

        {/* L06 three quick cuts */}
        {beat('L06') && l06third === 0 && (
          <group position={[-2.6, 0, -1]}>
            <Flat position={[0, 1.5, 0]} size={[5.2, 2.2]} color="#cfd8dc" />
            <Flat position={[0, 2.75, 0.05]} size={[1.5, 0.5]} color="#ffffff" circle />
            <Flat position={[0, 3.6, 0]} size={[0.2, 0.9]} color="#90a4ae" />
            <Flat position={[0.9, 3.95, 0]} size={[0.8, 0.18]} color="#90a4ae" />
          </group>
        )}
        {beat('L06') && l06third === 1 && (
          <group position={[0.4, 0, -1]}>
            <Flat position={[0, 0.95, 0]} size={[2.6, 1.9]} color="#57b6ff" />
            <Flat position={[0, 1.75, 0.05]} size={[2.3, 0.35]} color="#bfe3ef" />
            <Flat position={[-0.8, 2.6, 0]} size={[0.16, 1.1]} color="#90a4ae" />
            <Flat position={[0.8, 2.6, 0]} size={[0.16, 1.1]} color="#90a4ae" />
          </group>
        )}
        {beat('L06') && l06third === 2 && (
          <group position={[3.0, 0, -1]}>
            <Flat position={[0, 8.4, 0]} size={[0.24, 3.0]} color="#dfe9ee" />
            <Flat position={[0.55, 9.75, 0]} size={[1.4, 0.24]} color="#dfe9ee" />
            <Flat position={[1.05, 9.4, 0]} size={[0.7, 0.5]} color="#b9cdd6" circle />
            {[0.7, 1.05, 1.4].map((x, i) => (
              <Flat
                key={i}
                position={[x, 8.2 - ((frame * 0.22 + i * 1.2) % 3.2), 0.05]}
                size={[0.16, 0.28]}
                color="#57b6ff"
                circle
              />
            ))}
            <Flat position={[-1.5, 1.2, 0]} size={[1.1, 2.4]} color="#37474f" />
          </group>
        )}

        {/* exterminator (L07) */}
        {beat('L07') && (
          <>
            <group position={[1.9, 0.55, 0.4]}>
              <Flat position={[0, 3.1, -0.25]} size={[1.15, 1.7]} color="#546e7a" />
              <Flat position={[0, 4.15, -0.25]} size={[0.24, 0.5]} color="#37474f" />
            </group>
            <FlatCharacter position={[2.6, 0.55, 0.5]} face="determined" pose="hold" bodyColor="#78909c" stripeColor="#37474f" phase={2} />
          </>
        )}

        {/* bath calm (L08) */}
        {beat('L08') && (
          <group position={[0, 0, -0.8]}>
            <Flat position={[0, 1.05, 0]} size={[6.4, 2.1]} color="#ffffff" />
            <Flat position={[0, 2.0, 0.05]} size={[5.9, 0.35]} color="#bfe3ef" />
            <Flat position={[1.9, 2.35, 0.1]} size={[0.55, 0.4]} color="#ffd23f" circle />
            <Flat position={[2.15, 2.5, 0.1]} size={[0.16, 0.16]} color="#ff7043" circle />
            {[-2.6, 2.9].map((x, i) => (
              <group key={i} position={[x, 1.9, 0.1]}>
                <Flat position={[0, 0, 0]} size={[0.14, 0.7]} color="#fff3e0" />
                <Flat position={[0, 0.5, 0]} size={[0.3, 0.3]} color="#ffb35c" circle />
              </group>
            ))}
          </group>
        )}

        {/* the bill (L09) */}
        {beat('L09') && (
          <group position={[0.6, 1.1, 0.6]}>
            <Flat position={[0, 1.3, 0]} size={[3.6, 3.1]} color="#ffffff" />
            {[2.2, 1.75, 1.3, 0.85].map((y, i) => (
              <Flat key={i} position={[-0.3, y, 0.04]} size={[2.6, 0.13]} color="#b0bec5" />
            ))}
            <Flat position={[0.9, 0.35, 0.04]} size={[1.2, 0.3]} color="#e23b3b" />
            <FlatRoach position={[roachWalk09, 0.62, 0.15]} scale={1.15} />
          </group>
        )}

        {/* sealing frenzy (L10): foam strips over cracks, door, window */}
        {beat('L10') && (
          <>
            {[
              [-3.4, 5.4],
              [-1.2, 8.2],
              [2.2, 6.4],
            ].map(([x, y], i) => (
              <Flat key={i} position={[x, y, -2.8]} size={[1.7, 0.4]} color="#eceff1" rotationZ={0.4 - i * 0.3} />
            ))}
            <Flat position={[7.6, 4.4, -1.6]} size={[4.5, 9.7]} color="#eceff1" />
            <group position={[1.9, 2.6, 0.6]}>
              <Flat position={[0, 0, 0]} size={[0.35, 1.3]} color="#e23b3b" rotationZ={-0.5} />
              <Flat position={[0.35, 0.62, 0]} size={[0.7, 0.22]} color="#90a4ae" rotationZ={-0.5} />
            </group>
          </>
        )}

        {/* bedroom knock wall (L11) */}
        {beat('L11') && (
          <>
            <Flat position={[4.6, 4.2, -2.2]} size={[7.5, 10.5]} color="#26355c" />
            {[5.9, 6.7, 7.5].map((y, i) => (
              <Flat
                key={i}
                position={[3.4 + i * 0.85, y, -2.1]}
                size={[0.5, 0.14]}
                color={frame % 90 > i * 22 && frame % 90 < i * 22 + 14 ? '#ffd94d' : '#3d5484'}
                rotationZ={-0.5}
              />
            ))}
            <group position={[-1.5, 0.55, -0.6]}>
              <Flat position={[0, 0.75, 0]} size={[5.6, 1.5]} color="#5b3a1e" />
              <Flat position={[0, 1.6, 0.04]} size={[5.4, 0.5]} color="#8e24aa" />
            </group>
          </>
        )}

        {/* neighbour doorway (L12) */}
        {beat('L12') && (
          <FlatCharacter position={[3.1, 0.55, 0.5]} face="tired" pose="shrug" bodyColor="#a1887f" stripeColor="#5d4037" phase={3.4} />
        )}

        {/* TV glow window (L13): the tenant at home */}
        {beat('L13') && (
          <group position={[-3.4, 3.4, -2.4]}>
            <Flat position={[0, 0, 0]} size={[5.6, 4.6]} color="#0a1626" />
            <Flat position={[0, -0.4, 0.05]} size={[4.6, 2.6]} color="#27436e" />
            <Flat position={[0.8, 0.9, 0.06]} size={[2.2, 1.2]} color="#57b6ff" />
            <FlatRoach position={[-0.9, -1.15, 0.1]} scale={1.2} />
          </group>
        )}

        {/* welcome mat + rent jar (L14) */}
        {beat('L14') && (
          <group position={[0.8, 0.55, 0]}>
            <Flat position={[0, 0.32, 0]} size={[2.5, 0.65]} color="#8e24aa" />
            <Flat position={[0, 0.34, 0.03]} size={[2.2, 0.4]} color="#ce93d8" />
            <Flat position={[-0.9, 0.32, 0.02]} size={[0.9, 0.55]} color="#37474f" circle />
            <FlatRoach position={[-0.1, 0.62, 0.1]} scale={1.25} />
            <group position={[2.3, 0.55, 0]}>
              <Flat position={[0, 0.55, 0]} size={[1.0, 1.1]} color="#ffe082" />
              <Flat position={[0, 1.2, 0.02]} size={[1.05, 0.18]} color="#b03a2e" />
              {[0.35, 0.62, 0.85].map((y, i) => (
                <Flat key={i} position={[-0.2 + i * 0.2, y, 0.03]} size={[0.26, 0.26]} color="#d4a017" circle />
              ))}
            </group>
          </group>
        )}

        {/* roommate arrives (L15) */}
        {beat('L15') && (
          <>
            <FlatRoach position={[-1.7, 1.15, -0.4]} scale={1.45} />
            <FlatRoach position={[-0.5, 1.15, -0.4]} scale={1.45} flip />
            {[-2.6, 0.4].map((x, i) => (
              <group key={i} position={[x, 0.55, -0.2]}>
                <Flat position={[0, 0.5, 0]} size={[0.95, 1.0]} color={i ? '#57b6ff' : '#e2725b'} />
                <Flat position={[0, 1.12, 0.02]} size={[0.7, 0.24]} color="#5b3a1e" />
              </group>
            ))}
          </>
        )}

        {/* hero */}
        <FlatCharacter position={heroPos} face={face} pose={pose} bodyColor={heroBody} stripeColor="#ffffff" sweat={sweat} />
        {beat('L03') &&
          [-0.5, 0.1, 0.6].map((dx, i) => (
            <Flat key={i} position={[heroPos[0] + dx, 5.6 - i * 0.25, 0.9]} size={[0.55, 0.55]} color="#ffffff" circle />
          ))}
        {beat('L04') && <SprayCan position={[0, 2.35, 0.9]} />}
        {(beat('L12') || beat('L13') || beat('L15')) && (
          <group position={[heroPos[0] - 1.15, 1.5, 0.7]}>
            <Flat position={[0, 0, 0]} size={[0.85, 1.05]} color="#ff7043" />
            <Flat position={[-0.18, 0.25, 0.03]} size={[0.16, 0.6]} color="#57b6ff" />
            <Flat position={[0.2, 0.25, 0.03]} size={[0.16, 0.6]} color="#ffd23f" />
          </group>
        )}
      </ThreeCanvas>

      <TwoLayerHUD lines={LINES} captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
