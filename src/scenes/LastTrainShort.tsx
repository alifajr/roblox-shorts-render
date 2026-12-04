import React, {useLayoutEffect} from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import cuesData from '../data/the-last-train-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const LAST_TRAIN_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

interface ShotCamera {
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

const CameraController: React.FC<ShotCamera> = ({pos, lookAt, fov}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    if ('fov' in camera && typeof camera.fov === 'number') {
      (camera as {fov: number}).fov = fov;
    }
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }, [camera, gl, scene, pos[0], pos[1], pos[2], lookAt[0], lookAt[1], lookAt[2], fov]);
  return null;
};

function lerp(a: number, b: number, t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return a + (b - a) * c;
}

/** Stylised train made of boxes and cylinders with NoiseMaterial (physical 3D prop) */
const TrainProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
      <boxGeometry args={[26, 4.4, 3.4]} />
      <NoiseMaterial kind="metal" color="#364fc7" repeat={[8, 1]} metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0, 5.05, 0]} castShadow>
      <boxGeometry args={[26, 0.5, 3.7]} />
      <NoiseMaterial kind="metal" color="#212529" repeat={[8, 1]} metalness={0.6} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.55, 0]} castShadow>
      <boxGeometry args={[26, 0.7, 3.2]} />
      <NoiseMaterial kind="metal" color="#212529" repeat={[8, 1]} metalness={0.6} roughness={0.5} />
    </mesh>
    {[-9, -5.5, -2, 1.5, 5, 8.5].map((x, i) => (
      <mesh key={i} position={[x, 3.4, 1.73]}>
        <boxGeometry args={[2.4, 1.5, 0.06]} />
        <meshStandardMaterial color="#ffe8a3" emissive="#ffd97d" emissiveIntensity={1.5} />
      </mesh>
    ))}
    {[-10.5, -7, -3.5, 0, 3.5, 7, 10.5].map((x, i) => (
      <group key={i} position={[x, 0.05, 1.4]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.22, 14]} />
          <NoiseMaterial kind="metal" color="#14161a" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
    ))}
    <mesh position={[13.2, 2.4, 0]} castShadow>
      <sphereGeometry args={[0.5, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.4} />
    </mesh>
    <pointLight position={[13.4, 2.4, 0]} color="#ffd984" intensity={22} distance={18} />
  </group>
);

/** Platform bench (physical 3D prop) */
const BenchProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.6, 0.18, 1.0]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.0, -0.42]} castShadow>
      <boxGeometry args={[3.6, 1.1, 0.16]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[-1.5, 1.5].map((x, i) => (
      <mesh key={i} position={[x, 0.5, 0]} castShadow>
        <boxGeometry args={[0.18, 1.0, 0.8]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
    ))}
  </group>
);

/** Platform lamp (physical 3D prop) */
const PlatformLampProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const glow = 1.7 + Math.sin(frame * 0.2 + position[0]) * 0.2;
  return (
    <group position={position}>
      <mesh position={[0, 3.0, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 6.0, 10]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 6.2, 0]} castShadow>
        <sphereGeometry args={[0.4, 12, 12]} />
        <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={glow} />
      </mesh>
      <pointLight position={[0, 6.1, 0]} color="#ffd984" intensity={16} distance={14} />
    </group>
  );
};

/**
 * Inline train-station set.
 * mode 'platform': exterior platform, bench, lamp and the stylised train.
 * mode 'car': interior of the last train — floor, window wall, seat rows, aisle.
 */
const TrainStationSet: React.FC<{mode: 'platform' | 'car'; dawn?: boolean}> = ({mode, dawn = false}) => {
  if (mode === 'platform') {
    return (
      <group>
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[40, 0.1, 24]} />
          <NoiseMaterial kind="concrete" color={dawn ? '#7d7468' : '#3d4756'} repeat={[8, 5]} bumpScale={0.06} roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.06, -9.5]} receiveShadow>
          <boxGeometry args={[40, 0.14, 3.2]} />
          <NoiseMaterial kind="metal" color="#212529" repeat={[10, 1]} metalness={0.5} roughness={0.5} />
        </mesh>
        {[-14, 14].map((x, i) => (
          <mesh key={i} position={[x, 0.1, -9.5]}>
            <boxGeometry args={[3.2, 0.06, 0.5]} />
            <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        <TrainProp position={[0, 0.15, -13.2]} />
        <BenchProp position={[-4.5, 0, -2.5]} />
        <BenchProp position={[4.5, 0, -2.5]} />
        <PlatformLampProp position={[-8.5, 0, -4.5]} />
        <PlatformLampProp position={[8.5, 0, -4.5]} />
        {/* Station canopy */}
        <mesh position={[0, 8.6, -3]} castShadow>
          <boxGeometry args={[30, 0.35, 7]} />
          <NoiseMaterial kind="metal" color="#2b3442" repeat={[8, 2]} metalness={0.5} roughness={0.5} />
        </mesh>
        {[-12, 12].map((x, i) => (
          <mesh key={i} position={[x, 4.3, -5.8]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 8.6, 10]} />
            <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
          </mesh>
        ))}
        <pointLight position={[0, 7.5, 0]} color={dawn ? '#ffb37a' : '#9fc2ff'} intensity={dawn ? 55 : 38} distance={45} />
      </group>
    );
  }
  return (
    <group>
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[26, 0.1, 20]} />
        <NoiseMaterial kind="wood" color="#4a3b2c" repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
      </mesh>
      <mesh position={[0, 5, -6]} receiveShadow>
        <boxGeometry args={[26, 10, 0.4]} />
        <NoiseMaterial kind="metal" color="#2e4a6b" repeat={[6, 2]} metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[-9, 5, 0]} receiveShadow>
        <boxGeometry args={[0.4, 10, 20]} />
        <NoiseMaterial kind="metal" color="#274058" repeat={[4, 2]} metalness={0.35} roughness={0.55} />
      </mesh>
      {/* Lit windows along the car wall — night rushing past outside */}
      {[-6.5, -2.2, 2.2, 6.5].map((x, i) => (
        <group key={i} position={[x, 5.6, -5.75]}>
          <mesh castShadow>
            <boxGeometry args={[3.2, 2.6, 0.16]} />
            <NoiseMaterial kind="metal" color="#141c28" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[2.8, 2.2, 0.05]} />
            <meshStandardMaterial color="#0d1626" emissive="#31517d" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}
      {/* Seat rows on both sides of the aisle */}
      {[-5.6, 5.6].map((x, side) =>
        [-3.5, 0.5, 4.5].map((z, i) => (
          <group key={`${side}-${i}`} position={[x, 0, z - 2]}>
            <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.4, 0.35, 1.6]} />
              <NoiseMaterial kind="stucco" color="#7a2e35" repeat={[2, 1]} bumpScale={0.05} roughness={0.85} />
            </mesh>
            <mesh position={[0, 2.0, side === 0 ? -0.7 : 0.7]} castShadow>
              <boxGeometry args={[3.4, 1.9, 0.3]} />
              <NoiseMaterial kind="stucco" color="#66262c" repeat={[2, 1]} bumpScale={0.05} roughness={0.85} />
            </mesh>
          </group>
        )),
      )}
      {/* Hanging straps down the aisle */}
      {[-4, 0, 4].map((x, i) => (
        <group key={i} position={[x, 0, -1]}>
          <mesh position={[0, 8.2, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
            <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 7.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.3, 0.06, 8, 16]} />
            <NoiseMaterial kind="stucco" color="#e9c46a" repeat={[1, 1]} roughness={0.7} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 7.5, 1]} color="#ffd9a0" intensity={40} distance={32} />
    </group>
  );
};

/** Small black suitcase — the carried worst day (physical 3D prop) */
const BlackSuitcaseProp: React.FC<{
  position: [number, number, number];
  rotZ?: number;
  big?: boolean;
}> = ({position, rotZ = 0, big = false}) => (
  <group position={position} rotation={[0, 0, rotZ]} scale={big ? 1.45 : 1}>
    <mesh castShadow>
      <boxGeometry args={[1.5, 1.05, 0.55]} />
      <NoiseMaterial kind="stucco" color="#14161a" repeat={[1, 1]} bumpScale={0.04} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.68, 0]} castShadow>
      <boxGeometry args={[0.7, 0.14, 0.14]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.65} roughness={0.35} />
    </mesh>
    {[-0.45, 0.45].map((x, i) => (
      <mesh key={i} position={[x, 0, 0.29]}>
        <boxGeometry args={[0.12, 0.8, 0.04]} />
        <NoiseMaterial kind="metal" color="#c9a227" metalness={0.7} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

/** Carpet bag (physical 3D prop) */
const CarpetBagProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <sphereGeometry args={[0.75, 12, 10]} />
      <NoiseMaterial kind="stucco" color="#74518c" repeat={[2, 2]} bumpScale={0.08} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.72, 0]} castShadow>
      <boxGeometry args={[0.65, 0.13, 0.13]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} roughness={0.8} />
    </mesh>
  </group>
);

/** The conductors great ledger on its stand (physical 3D prop) */
const LedgerProp: React.FC<{position: [number, number, number]; openPage?: boolean}> = ({position, openPage = false}) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[0.5, 2.1, 0.5]} />
      <NoiseMaterial kind="wood" color="#3d2412" repeat={[1, 1]} roughness={0.85} />
    </mesh>
    <group position={[0, 2.25, 0]} rotation={[-0.32, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.7, 0.18, 1.9]} />
        <NoiseMaterial kind="stucco" color="#1f2a44" repeat={[1, 1]} roughness={0.75} />
      </mesh>
      <mesh position={[-0.65, 0.12, 0]}>
        <boxGeometry args={[1.2, 0.04, 1.7]} />
        <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} roughness={0.95} />
      </mesh>
      <mesh position={[0.65, 0.12, 0]}>
        <boxGeometry args={[1.2, 0.04, 1.7]} />
        <NoiseMaterial kind="stucco" color={openPage ? '#f3ead2' : '#fff8e6'} repeat={[1, 1]} roughness={0.95} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.65, 0.15, -0.5 + i * 0.5]}>
          <boxGeometry args={[0.95, 0.02, 0.09]} />
          <NoiseMaterial kind="stucco" color="#868e96" repeat={[1, 1]} roughness={0.9} />
        </mesh>
      ))}
      {/* The volunteer column on the right page: ruled lines, and (until the finale) nothing else */}
      {[0, 1, 2].map((i) => (
        <mesh key={`v${i}`} position={[0.65, 0.15, -0.5 + i * 0.5]}>
          <boxGeometry args={[0.02, 0.02, 0.09]} />
          <NoiseMaterial kind="stucco" color="#868e96" repeat={[1, 1]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  </group>
);

/** Scattered little black tickets across the car floor (physical 3D props) */
const TicketScatterProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {Array.from({length: 14}).map((_, i) => {
      const x = ((i * 37) % 10) - 5 + (i % 3) * 0.4;
      const z = ((i * 53) % 6) - 3;
      return (
        <mesh key={i} position={[x * 0.55, 0.06 + (i % 3) * 0.02, z * 0.55]} rotation={[0, i * 0.7, 0]} castShadow>
          <boxGeometry args={[0.55, 0.04, 0.32]} />
          <NoiseMaterial kind="stucco" color={i % 4 === 0 ? '#343a40' : '#14161a'} repeat={[1, 1]} roughness={0.8} />
        </mesh>
      );
    })}
  </group>
);

/** Grey day-weight: a heavy stone slab resting on a passengers shoulders (physical 3D prop) */
const DayWeightProp: React.FC<{position: [number, number, number]; lift?: number}> = ({position, lift = 0}) => (
  <group position={[position[0], position[1] + lift, position[2]]}>
    <mesh castShadow>
      <boxGeometry args={[1.7, 0.5, 1.0]} />
      <NoiseMaterial kind="concrete" color="#596273" repeat={[2, 1]} bumpScale={0.09} roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.32, 0]} castShadow>
      <boxGeometry args={[1.3, 0.16, 0.7]} />
      <NoiseMaterial kind="concrete" color="#49536a" repeat={[2, 1]} bumpScale={0.09} roughness={0.95} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "The Last Train" (R30)
 * One shot per beat; boundaries are the exact beatTimings startFrames from
 * src/data/the-last-train-cues.json. Law device = the conductors physical
 * ledger and the small black suitcase set beside the volunteers seat.
 * Set = inline train-station interior/exterior built above (platform with
 * bench + stylised NoiseMaterial train; car interior with seat rows).
 * Max (Street_Hoodie_Green / Brown_Floof / #F2CCA8) plays Kit, the hero.
 */
export const LastTrainShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const onPlatform = (frame >= 294 && frame < 648) || frame >= 2913;

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 163) {
    // Shot 1 (hook_1): Inside the lit car — a passengers grey day-weight lifts away and drifts off
    const t = frame / 163;
    cam = {pos: [lerp(-3.4, -2.4, t), 4.3, lerp(6.6, 5.6, t)], lookAt: [-1.2, 3.4, -3.6], fov: 48};
  } else if (frame < 294) {
    // Shot 2 (hook_2): Down the aisle — the Conductor points: the day can only move to a volunteer
    const t = (frame - 163) / 131;
    cam = {pos: [lerp(0.6, 0.2, t), 4.4, lerp(7.4, 6.4, t)], lookAt: [0, 3.4, -4.0], fov: 49};
  } else if (frame < 457) {
    // Shot 3 (world_1): Dawn platform — silent passengers step off still carrying their weights
    const t = (frame - 294) / 163;
    cam = {pos: [lerp(-3.5, -2.0, t), 4.6, lerp(8.0, 7.0, t)], lookAt: [0.5, 3.0, -4.5], fov: 50};
  } else if (frame < 648) {
    // Shot 4 (world_2): The doors moment — Mrs. Vale arrives on time, the Conductor nods to her
    const t = (frame - 457) / 191;
    cam = {pos: [lerp(3.2, 2.4, t), 4.2, lerp(5.6, 4.8, t)], lookAt: [1.2, 3.4, -5.6], fov: 46};
  } else if (frame < 834) {
    // Shot 5 (stakes_1): Slow pan — the fired businessman, Mrs. Vale raises her hand, suitcase set down
    const t = (frame - 648) / 186;
    cam = {pos: [lerp(-4.6, 1.8, t), 4.2, lerp(5.2, 4.6, t)], lookAt: [lerp(-3.4, 2.8, t), 3.2, -3.8], fov: 47};
  } else if (frame < 1091) {
    // Shot 6 (stakes_2): Matched nights — bride, then soldier; each time the suitcase by her seat
    const t = (frame - 834) / 257;
    cam = {pos: [lerp(-2.8, -1.8, t), 4.2, lerp(5.6, 4.8, t)], lookAt: [1.6, 3.1, -3.8], fov: 47};
  } else if (frame < 1286) {
    // Shot 7 (stakes_3): Long lens down the car — passengers whisper, Kit watches her with respect
    const t = (frame - 1091) / 195;
    cam = {pos: [lerp(0.8, 0.4, t), 4.3, lerp(7.6, 6.6, t)], lookAt: [0.6, 3.2, -4.2], fov: 46};
  } else if (frame < 1461) {
    // Shot 8 (climax_1): Floor level — her suitcase tips and hundreds of black tickets spill out
    const t = (frame - 1286) / 175;
    cam = {pos: [lerp(1.8, 1.2, t), lerp(2.4, 1.9, t), lerp(3.4, 2.6, t)], lookAt: [0.4, 0.8, -2.6], fov: 45};
  } else if (frame < 1661) {
    // Shot 9 (climax_2): Over the Conductors shoulder — her name once, the volunteer column empty
    const t = (frame - 1461) / 200;
    cam = {pos: [lerp(1.7, 1.1, t), lerp(5.0, 4.4, t), lerp(2.8, 2.0, t)], lookAt: [0, 2.6, -3.2], fov: 44};
  } else if (frame < 1908) {
    // Shot 10 (climax_3): Friday — Kit boards hunched under his own grey weight, and sits
    const t = (frame - 1661) / 247;
    cam = {pos: [lerp(-2.2, -1.5, t), 4.1, lerp(4.4, 3.4, t)], lookAt: [-1.6, 3.3, -3.6], fov: 44};
  } else if (frame < 1963) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — the Conductor asks the silent car who volunteers
    const t = (frame - 1908) / 55;
    cam = {pos: [lerp(0.8, 0.5, t), 4.2, lerp(3.2, 2.6, t)], lookAt: [0, 3.6, -3.4], fov: 43};
  } else if (frame < 2323) {
    // Shot 12 (twist_1): Mrs. Vale stands, same as always — Kit catches her sleeve and asks why
    const t = (frame - 1963) / 360;
    cam = {pos: [lerp(2.6, 1.9, t), 4.1, lerp(4.2, 3.4, t)], lookAt: [1.4, 3.4, -3.8], fov: 45};
  } else if (frame < 2520) {
    // Shot 13 (twist_2): Intimate two-shot — she tells it plainly, passengers around them crying
    const t = (frame - 2323) / 197;
    cam = {pos: [lerp(-2.0, -1.4, t), 4.0, lerp(3.0, 2.3, t)], lookAt: [0.6, 3.4, -3.8], fov: 44};
  } else if (frame < 2705) {
    // Shot 14 (finale_1): Close on the ledger — Kit puts his own name in the volunteer column
    const t = (frame - 2520) / 185;
    cam = {pos: [lerp(1.8, 1.2, t), lerp(4.9, 4.3, t), lerp(3.0, 2.2, t)], lookAt: [0.2, 2.5, -3.2], fov: 44};
  } else if (frame < 2913) {
    // Shot 15 (finale_2): Her empty hands at last — the great black suitcase now stands by Kits seat
    const t = (frame - 2705) / 208;
    cam = {pos: [lerp(-2.4, -1.7, t), 3.9, lerp(3.6, 2.8, t)], lookAt: [0.8, 2.9, -3.8], fov: 45};
  } else {
    // Shot 16 (finale_3): Dawn platform wide — Kit carries the heavy case; she walks into sunrise empty-handed
    const t = (frame - 2913) / Math.max(1, LAST_TRAIN_DURATION - 2913);
    cam = {pos: [lerp(-1.5, -0.5, t), lerp(5.2, 5.8, t), lerp(8.6, 10.6, t)], lookAt: [0.5, 3.2, -5.5], fov: 51};
  }

  const weightLift = interpolate(frame, [20, 140], [0, 3.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const suitcaseTip = interpolate(frame, [1300, 1360], [0, 1.1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const kitFace: FaceId = frame < 1091 ? 'calmSmile' : frame < 1286 ? 'neutral' : frame < 1661 ? 'confused' : frame < 1908 ? 'tired' : frame < 2520 ? 'shocked' : 'happy';
  const valeFace: FaceId = frame < 1286 ? 'calmSmile' : frame < 2323 ? 'neutral' : frame < 2520 ? 'crying' : 'happy';
  const valePose: PoseName = frame < 648 ? 'idle' : frame < 834 ? 'wave' : frame < 1963 ? 'idle' : frame < 2323 ? 'idle' : frame < 2520 ? 'talk' : 'wave';
  const conductorPose: PoseName = frame < 294 ? 'point' : frame < 1908 ? 'idle' : frame < 1963 ? 'talk' : 'idle';

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      <Audio src={staticFile('audio/the-last-train.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        <TrainStationSet mode={onPlatform ? 'platform' : 'car'} dawn={frame >= 2913 || (frame >= 294 && frame < 457)} />

        {onPlatform ? (
          <>
            {/* Shot 3: dawn passengers, weights still on their shoulders */}
            {frame >= 294 && frame < 457 && (
              <>
                <DayWeightProp position={[-3.4, 4.55, -4.2]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="tired" skinColor="#F5DEC9" pose="walk" position={[-3.4, 0, -4.2]} rotation={[0, Math.PI / 2, 0]} />
                <DayWeightProp position={[0.6, 4.55, -4.6]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="tired" skinColor="#D9A173" pose="walk" phaseOffset={0.8} position={[0.6, 0, -4.6]} rotation={[0, Math.PI / 2, 0]} />
                <DayWeightProp position={[4.6, 4.55, -4.2]} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="tired" skinColor="#C68659" pose="walk" phaseOffset={1.5} position={[4.6, 0, -4.2]} rotation={[0, Math.PI / 2, 0]} />
              </>
            )}
            {/* Shot 4: Mrs. Vale arrives */}
            {frame >= 457 && frame < 648 && (
              <>
                <CarpetBagProp position={[2.6, 0.55, -4.4]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="idle" position={[1.2, 0, -5.4]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="Police_Dark" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="idle" phaseOffset={0.5} position={[-2.2, 0, -5.2]} rotation={[0, 0.5, 0]} />
                <LedgerProp position={[-2.2, 0, -3.4]} />
              </>
            )}
            {/* Shot 16: dawn finale */}
            {frame >= 2913 && (
              <>
                <BlackSuitcaseProp position={[-2.9, 0.6, -4.0]} big />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="tired" skinColor="#F2CCA8" pose="walk" position={[-1.6, 0, -4.4]} rotation={[0, Math.PI / 2 - 0.2, 0]} />
                <CarpetBagProp position={[3.9, 0.55, -4.8]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="happy" skinColor="#F5DEC9" pose="walk" phaseOffset={0.7} position={[2.6, 0, -5.2]} rotation={[0, Math.PI / 2 - 0.2, 0]} />
              </>
            )}
          </>
        ) : (
          <>
            {/* Shot 1: the weight lifts away */}
            {frame < 163 && (
              <>
                <DayWeightProp position={[-1.2, 4.55, -3.6]} lift={weightLift} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="sit" position={[-1.2, 0, -3.6]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="sit" phaseOffset={0.6} position={[2.8, 0, -3.8]} rotation={[0, -0.3, 0]} />
              </>
            )}

            {/* Shot 2: conductor down the aisle */}
            {frame >= 163 && frame < 294 && (
              <>
                <LedgerProp position={[0, 0, -5.6]} />
                <RobloxSeedCharacter outfit="Police_Dark" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="point" position={[0, 0, -4.0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="tired" skinColor="#E6B891" pose="sit" phaseOffset={0.7} position={[-3.6, 0, -2.2]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="tired" skinColor="#F2CCA8" pose="sit" phaseOffset={1.2} position={[3.6, 0, -2.2]} rotation={[0, -0.4, 0]} />
              </>
            )}

            {/* Shots 5-7: Mrs. Vale in the car, Kit watching */}
            {frame >= 648 && frame < 1286 && (
              <>
                <BlackSuitcaseProp position={[4.1, 0.55, -3.0]} />
                <CarpetBagProp position={[1.5, 0.55, -2.4]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face={valeFace} skinColor="#F5DEC9" pose={valePose} position={[2.8, 0, -3.8]} rotation={[0, -0.25, 0]} />
                {frame < 834 && (
                  <>
                    <DayWeightProp position={[-3.4, 4.55, -3.8]} lift={frame > 760 ? 1.2 : 0} />
                    <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="crying" skinColor="#F5DEC9" pose="sit" position={[-3.4, 0, -3.8]} rotation={[0, 0.3, 0]} />
                  </>
                )}
                {frame >= 834 && frame < 1091 && (
                  <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="crying" skinColor="#F2CCA8" pose="sit" phaseOffset={0.5} position={[-3.4, 0, -3.8]} rotation={[0, 0.3, 0]} />
                )}
                {frame >= 1091 && (
                  <>
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={kitFace} skinColor="#F2CCA8" pose="sit" position={[-0.6, 0, -1.2]} rotation={[0, 0.45, 0]} />
                    <RobloxSeedCharacter outfit="Security_Guard" hair="Bacon_Brown" face="hmph" skinColor="#C68659" pose="sit" phaseOffset={1.0} position={[-4.2, 0, -3.6]} rotation={[0, 0.5, 0]} />
                  </>
                )}
              </>
            )}

            {/* Shot 8: the tipped suitcase and the tickets */}
            {frame >= 1286 && frame < 1461 && (
              <>
                <BlackSuitcaseProp position={[0.4, 0.55, -2.6]} rotZ={suitcaseTip} />
                <TicketScatterProp position={[0.4, 0, -1.2]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="point" position={[-2.6, 0, -1.6]} rotation={[0, 0.7, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="ohMy" skinColor="#F5DEC9" pose="shocked" phaseOffset={0.6} position={[3.4, 0, -3.4]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {/* Shot 9: the ledger, her name once */}
            {frame >= 1461 && frame < 1661 && (
              <>
                <LedgerProp position={[0, 0, -3.2]} openPage />
                <RobloxSeedCharacter outfit="Police_Dark" hair="Black_Messy_Anime" face="neutral" skinColor="#E6B891" pose="idle" position={[-3.1, 0, -3.4]} rotation={[0, 0.6, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" phaseOffset={0.4} position={[3.1, 0, -3.0]} rotation={[0, -0.6, 0]} />
              </>
            )}

            {/* Shots 10-11: Kit brings his day; the Conductor asks */}
            {frame >= 1661 && frame < 1963 && (
              <>
                {frame < 1908 && <DayWeightProp position={[-1.6, 4.55, -3.6]} />}
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={kitFace} skinColor="#F2CCA8" pose={frame < 1908 ? 'sit' : 'idle'} position={[-1.6, 0, -3.6]} rotation={[0, 0.2, 0]} />
                {frame >= 1908 && (
                  <>
                    <LedgerProp position={[0, 0, -5.4]} />
                    <RobloxSeedCharacter outfit="Police_Dark" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose={conductorPose} position={[0, 0, -3.8]} />
                    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="neutral" skinColor="#E6B891" pose="sit" phaseOffset={0.9} position={[3.8, 0, -2.4]} rotation={[0, -0.5, 0]} />
                  </>
                )}
              </>
            )}

            {/* Shots 12-13: she stands, she tells it plainly */}
            {frame >= 1963 && frame < 2520 && (
              <>
                <BlackSuitcaseProp position={[4.3, 0.55, -2.8]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face={valeFace} skinColor="#F5DEC9" pose={valePose} position={[2.9, 0, -3.8]} rotation={[0, -0.35, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={kitFace} skinColor="#F2CCA8" pose={frame < 2323 ? 'point' : 'talk'} phaseOffset={0.3} position={[-0.6, 0, -3.4]} rotation={[0, 0.55, 0]} />
                {frame >= 2323 && (
                  <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="crying" skinColor="#F2CCA8" pose="sit" phaseOffset={1.1} position={[-4.3, 0, -3.8]} rotation={[0, 0.5, 0]} />
                )}
              </>
            )}

            {/* Shot 14: Kit signs the volunteer column */}
            {frame >= 2520 && frame < 2705 && (
              <>
                <LedgerProp position={[0, 0, -3.2]} openPage />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="calmSmile" skinColor="#F2CCA8" pose="point" position={[-2.9, 0, -2.8]} rotation={[0, 0.65, 0]} />
                <RobloxSeedCharacter outfit="Police_Dark" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="idle" phaseOffset={0.5} position={[3.1, 0, -3.4]} rotation={[0, -0.6, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="shocked" skinColor="#F5DEC9" pose="shocked" phaseOffset={0.9} position={[0.4, 0, 1.6]} rotation={[0, Math.PI, 0]} />
              </>
            )}

            {/* Shot 15: her empty hands, his heavy suitcase */}
            {frame >= 2705 && frame < 2913 && (
              <>
                <BlackSuitcaseProp position={[-3.2, 0.6, -2.6]} big />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="calmSmile" skinColor="#F2CCA8" pose="sit" position={[-1.4, 0, -3.8]} rotation={[0, 0.3, 0]} />
                <CarpetBagProp position={[3.6, 0.55, -2.8]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="happy" skinColor="#F5DEC9" pose="sit" phaseOffset={0.6} position={[2.4, 0, -4.0]} rotation={[0, -0.3, 0]} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
