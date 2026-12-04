import React, {useLayoutEffect, useMemo} from 'react';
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
import * as THREE from 'three';
import cuesData from '../data/shared-health-bar-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const SHARED_HEALTH_BAR_DURATION = cuesData.durationInFrames;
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

function makeTextTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = fg;
  ctx.font = '900 118px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const TextPlane: React.FC<{text: string; position: [number, number, number]; fg?: string; glow?: number}> = ({
  text,
  position,
  fg = '#69db7c',
  glow = 0.8,
}) => {
  const tex = useMemo(() => makeTextTexture(text, '#0b1410', fg), [text, fg]);
  return (
    <mesh position={position}>
      <planeGeometry args={[0.98, 0.49]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} />
    </mesh>
  );
};

function barColor(level: number): string {
  if (level <= 0.08) return '#ff6b6b';
  if (level <= 0.35) return '#ffa94d';
  if (level <= 0.65) return '#ffd43b';
  return '#69db7c';
}

/**
 * PHYSICAL shared health totem (the law device): a glowing bar unit mounted on
 * a wheeled stand placed BETWEEN the siblings — a real object in the world,
 * with its fill bar and digit face on the unit itself. Nothing floats.
 */
const HealthTotemProp: React.FC<{
  position: [number, number, number];
  level: number;
  label: string;
}> = ({position, level, label}) => {
  const frame = useCurrentFrame();
  const fill = Math.max(0, Math.min(1, level));
  const color = barColor(level);
  const blink = level <= 0.08 ? (Math.floor(frame / 6) % 2 === 0 ? 1.7 : 0.3) : 1.2;
  return (
    <group position={position}>
      {/* wheeled stand */}
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.72, 0.3, 12]} />
        <NoiseMaterial kind="metal" color="#495057" repeat={[1, 1]} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 3.4, 8]} />
        <NoiseMaterial kind="metal" color="#868e96" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
      </mesh>
      {/* the bar unit at chest height */}
      <mesh position={[0, 3.75, 0]} castShadow>
        <boxGeometry args={[2.5, 1.05, 0.3]} />
        <NoiseMaterial kind="metal" color="#21262c" repeat={[1, 1]} metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 4.02, 0.17]}>
        <boxGeometry args={[2.24, 0.34, 0.05]} />
        <meshStandardMaterial color="#05070a" roughness={0.4} />
      </mesh>
      {fill > 0.005 && (
        <mesh position={[-1.12 + (2.24 * fill) / 2, 4.02, 0.2]}>
          <boxGeometry args={[2.24 * fill, 0.27, 0.04]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={blink} />
        </mesh>
      )}
      <TextPlane text={label} position={[0, 3.48, 0.18]} fg={color} glow={blink} />
      <pointLight position={[0, 3.8, 0.9]} color={color} intensity={4.2} distance={4.6} />
    </group>
  );
};

/** Matching glowing wrist band worn by each sibling (physical, on the wrist) */
const WristBandProp: React.FC<{
  position: [number, number, number];
  level: number;
}> = ({position, level}) => {
  const frame = useCurrentFrame();
  const color = barColor(level);
  const blink = level <= 0.08 ? (Math.floor(frame / 6) % 2 === 0 ? 1.8 : 0.3) : 1.25;
  return (
    <group position={position}>
      <mesh position={[0.98, 2.05, 0.12]} castShadow>
        <boxGeometry args={[0.3, 0.42, 0.3]} />
        <NoiseMaterial kind="metal" color="#21262c" repeat={[1, 1]} metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0.98, 2.05, 0.29]}>
        <boxGeometry args={[0.22, 0.3, 0.04]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={blink} />
      </mesh>
    </group>
  );
};

/** Sibling pair with their shared totem between them + wrist bands on both */
const SiblingPair: React.FC<{
  noraPos: [number, number, number];
  benPos: [number, number, number];
  noraFace: FaceId;
  benFace: FaceId;
  noraPose?: 'idle' | 'talk' | 'point' | 'walk' | 'shocked';
  benPose?: 'idle' | 'talk' | 'point' | 'walk' | 'run' | 'shocked' | 'wave';
  level: number;
  label: string;
  totem?: boolean;
  noraRotY?: number;
  benRotY?: number;
  benY?: number;
}> = ({noraPos, benPos, noraFace, benFace, noraPose = 'idle', benPose = 'idle', level, label, totem = true, noraRotY = 0.2, benRotY = -0.2, benY}) => (
  <>
    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={noraFace} skinColor="#F2CCA8" pose={noraPose} scale={0.72} position={noraPos} rotation={[0, noraRotY, 0]} />
    <WristBandProp position={noraPos} level={level} />
    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face={benFace} skinColor="#E6B891" pose={benPose} scale={0.62} position={[benPos[0], benY ?? benPos[1], benPos[2]]} rotation={[0, benRotY, 0]} />
    <WristBandProp position={[benPos[0], benY ?? benPos[1], benPos[2]]} level={level} />
    {totem && (
      <HealthTotemProp
        position={[(noraPos[0] + benPos[0]) / 2, noraPos[1], (noraPos[2] + benPos[2]) / 2 - 0.35]}
        level={level}
        label={label}
      />
    )}
  </>
);

const SofaProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
      <boxGeometry args={[6.4, 1.1, 2.2]} />
      <NoiseMaterial kind="stucco" color="#748ffc" repeat={[3, 1]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    <mesh position={[0, 2.1, -0.95]} castShadow>
      <boxGeometry args={[6.4, 2.6, 0.5]} />
      <NoiseMaterial kind="stucco" color="#5c7cfa" repeat={[3, 1]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    {[-3.1, 3.1].map((x, i) => (
      <mesh key={i} position={[x, 1.5, 0]} castShadow>
        <boxGeometry args={[0.6, 2.4, 2.2]} />
        <NoiseMaterial kind="stucco" color="#5c7cfa" repeat={[1, 1]} bumpScale={0.06} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const BedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.5, 4.6]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 3]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.05, -2.2]} castShadow>
      <boxGeometry args={[2.6, 1.7, 0.3]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.95, 0.1]} castShadow receiveShadow>
      <boxGeometry args={[2.35, 0.42, 4.2]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.05, 0.85]} castShadow>
      <boxGeometry args={[2.42, 0.3, 2.4]} />
      <NoiseMaterial kind="stucco" color="#a5d8ff" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
  </group>
);

/** Garden shed (physical prop Ben keeps jumping off) */
const ShedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.9, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.4, 3.8, 3.4]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 2]} bumpScale={0.09} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.05, 0]} castShadow>
      <boxGeometry args={[5.0, 0.35, 4.0]} />
      <NoiseMaterial kind="roof" color="#5a3a22" repeat={[3, 2]} bumpScale={0.1} roughness={0.9} />
    </mesh>
    <mesh position={[0, 1.6, 1.76]} castShadow>
      <boxGeometry args={[1.5, 3.1, 0.1]} />
      <NoiseMaterial kind="wood" color="#5f421f" repeat={[1, 2]} bumpScale={0.09} roughness={0.85} />
    </mesh>
  </group>
);

/** Big climbing tree (physical prop) */
const TreeProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 3.4, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.85, 6.8, 10]} />
      <NoiseMaterial kind="bark" color="#6b4a2a" repeat={[2, 3]} bumpScale={0.12} roughness={0.95} />
    </mesh>
    <mesh position={[0.9, 5.6, 0.2]} rotation={[0, 0, -0.7]} castShadow>
      <cylinderGeometry args={[0.22, 0.34, 3.0, 8]} />
      <NoiseMaterial kind="bark" color="#6b4a2a" repeat={[1, 2]} bumpScale={0.12} roughness={0.95} />
    </mesh>
    <mesh position={[0, 8.6, 0]} castShadow>
      <boxGeometry args={[5.6, 3.4, 5.6]} />
      <NoiseMaterial kind="foliage" color="#2f9e44" repeat={[3, 2]} bumpScale={0.14} roughness={0.95} />
    </mesh>
    <mesh position={[2.6, 7.4, 1.2]} castShadow>
      <boxGeometry args={[3.2, 2.4, 3.2]} />
      <NoiseMaterial kind="foliage" color="#37b24d" repeat={[2, 2]} bumpScale={0.14} roughness={0.95} />
    </mesh>
    {/* the snagged kite, stuck in the branches (physical prop) */}
    <group position={[2.3, 6.6, 0.9]} rotation={[0.4, 0.3, 0.5]}>
      <mesh castShadow>
        <boxGeometry args={[1.15, 1.5, 0.06]} />
        <NoiseMaterial kind="stucco" color="#ff8787" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
      </mesh>
    </group>
  </group>
);

const RoomShell: React.FC<{hospital?: boolean; harsh?: boolean}> = ({hospital = false, harsh = false}) => (
  <>
    <ambientLight intensity={harsh ? 0.85 : 0.72} />
    <pointLight position={[0, 6.5, 2.5]} color={hospital ? '#dff3ff' : '#ffd9a0'} intensity={32} distance={27} />
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[19, 0.5, 15]} />
      <NoiseMaterial kind={hospital || harsh ? 'concrete' : 'wood'} color={hospital || harsh ? '#b9c4cc' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6.2]} receiveShadow>
      <boxGeometry args={[19, 9.5, 0.4]} />
      <NoiseMaterial kind="stucco" color={hospital || harsh ? '#eef4f6' : '#e8dcc8'} repeat={[6, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-8.2, 4.5, -1]} receiveShadow>
      <boxGeometry args={[0.4, 9.5, 11]} />
      <NoiseMaterial kind="stucco" color={hospital || harsh ? '#dde8ec' : '#dccdb2'} repeat={[4, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </>
);

/**
 * "ONE HEALTH BAR" — shared-health story. One shot per beat, boundaries exactly
 * from src/data/shared-health-bar-cues.json. The shared bar is a PHYSICAL glowing
 * totem on a stand placed between the siblings, backed by matching wrist bands
 * worn by both children — never a floating bar over their heads.
 * Max look = the hero kid Nora (scale 0.72); Ben is her little brother.
 */
export const SharedHealthBarShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom = (frame >= 270 && frame < 407) || (frame >= 699 && frame < 838) || (frame >= 1263 && frame < 1415) || frame >= 1700;
  const hospital = frame >= 1700 && frame < 1950 ? true : frame >= 2087;

  let mood: TownMood = 'day';
  if (frame >= 2243) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.0, 6.5], lookAt: [0, 3.2, -6.2], fov: 48};

  if (frame < 147) {
    // Shot 1 (hook_1): Sunny garden wide — siblings either side of their glowing totem at 100
    const t = frame / 147;
    cam = {pos: [lerp(-1.4, 0.2, t), lerp(5.6, 5.0, t), lerp(7.6, 6.0, t)], lookAt: [0, 3.3, -6.2], fov: 48};
  } else if (frame < 270) {
    // Shot 2 (hook_2): Ben trips on the ball — both wince the same instant, totem drops
    const t = (frame - 147) / 123;
    cam = {pos: [lerp(0.8, 0.3, t), 4.5, lerp(3.4, 2.6, t)], lookAt: [0, 3.1, -6.1], fov: 46};
  } else if (frame < 407) {
    // Shot 3 (hook_3): Sofa evening — both resting, the totem slowly refills
    const t = (frame - 270) / 137;
    cam = {pos: [lerp(1.0, 0.5, t), 4.2, lerp(4.2, 3.4, t)], lookAt: [0, 3.0, -4.2], fov: 47};
  } else if (frame < 560) {
    // Shot 4 (world_1): Morning doorway — careful Nora checks the totem, bruised Ben whistles
    const t = (frame - 407) / 153;
    cam = {pos: [lerp(1.2, 0.7, t), 4.0, lerp(3.2, 2.5, t)], lookAt: [-0.4, 3.1, -6.0], fov: 46};
  } else if (frame < 699) {
    // Shot 5 (world_2): Garden stunt — parents shake their heads as the totem drains
    const t = (frame - 560) / 139;
    cam = {pos: [lerp(-1.8, -0.8, t), lerp(5.2, 4.8, t), lerp(7.0, 6.0, t)], lookAt: [0.8, 3.2, -6.6], fov: 49};
  } else if (frame < 838) {
    // Shot 6 (world_3): Kitchen morning — resentful Nora alone with the totem at eighty
    const t = (frame - 699) / 139;
    cam = {pos: [lerp(0.9, 0.5, t), 3.8, lerp(3.0, 2.3, t)], lookAt: [-1.5, 3.0, -3.6], fov: 44};
  } else if (frame < 967) {
    // Shot 7 (stakes_1): Shed jump, then the chilli dare — the totem pays for both
    const t = (frame - 838) / 129;
    cam = {pos: [lerp(-1.4, -0.6, t), 4.9, lerp(6.4, 5.4, t)], lookAt: [1.0, 3.2, -6.8], fov: 48};
  } else if (frame < 1120) {
    // Shot 8 (stakes_2): Tracking Ben racing downhill, Nora rubbing her own arms
    const t = (frame - 967) / 153;
    const bx = lerp(-7.5, 0.5, t);
    cam = {pos: [bx + 1.8, 4.0, 2.8], lookAt: [bx + 0.6, 2.9, -5.9], fov: 47};
  } else if (frame < 1263) {
    // Shot 9 (stakes_3): School gates — quiet Ben, no stunt, yet the totem still drops
    const t = (frame - 1120) / 143;
    cam = {pos: [lerp(1.0, 0.5, t), 3.9, lerp(2.8, 2.0, t)], lookAt: [1.6, 2.8, -6.0], fov: 45};
  } else if (frame < 1415) {
    // Shot 10 (climax_1): Nora's room — she pieces it together: bruises only on school days
    const t = (frame - 1263) / 152;
    cam = {pos: [lerp(0.8, 0.4, t), 3.7, lerp(3.2, 2.5, t)], lookAt: [-1.2, 2.9, -3.6], fov: 44};
  } else if (frame < 1567) {
    // Shot 11 (climax_2): Low angle up the big tree — Ben climbing for the stuck kite
    const t = (frame - 1415) / 152;
    cam = {pos: [lerp(-0.6, -1.1, t), lerp(3.4, 3.0, t), lerp(3.4, 2.8, t)], lookAt: [1.2, 4.6, -7.4], fov: 50};
  } else if (frame < 1700) {
    // Shot 12 (climax_3): The branch snaps — Ben falls, the totem crashes to three
    const t = (frame - 1567) / 133;
    cam = {pos: [lerp(-0.8, -0.4, t), lerp(4.4, 3.8, t), lerp(3.0, 2.4, t)], lookAt: [0.6, 2.8, -6.6], fov: 47};
  } else if (frame < 1822) {
    // Shot 13 (twist_1): Hospital two-shot — Ben whispers the truth under the dim totem
    const t = (frame - 1700) / 122;
    cam = {pos: [lerp(0.9, 0.5, t), 3.9, lerp(3.6, 2.8, t)], lookAt: [0.4, 3.0, -4.1], fov: 46};
  } else if (frame < 1950) {
    // Shot 14 (twist_2): MCU Ben — he invented every daredevil story to protect her
    const t = (frame - 1822) / 128;
    cam = {pos: [lerp(1.6, 1.2, t), 3.6, lerp(2.2, 1.6, t)], lookAt: [2.3, 2.9, -4.1], fov: 44};
  } else if (frame < 2087) {
    // Shot 15 (twist_3): Harsh corridor flashback — Ben shielding his bag from older kids
    const t = (frame - 1950) / 137;
    cam = {pos: [lerp(-1.2, -0.6, t), 4.1, lerp(3.6, 2.9, t)], lookAt: [0.2, 3.0, -4.4], fov: 47};
  } else if (frame < 2243) {
    // Shot 16 (twist_4): Push in on their joined hands as the totem rises, parents entering
    const t = (frame - 2087) / 156;
    cam = {pos: [lerp(0.7, 0.3, t), 3.8, lerp(3.4, 2.6, t)], lookAt: [0.2, 3.0, -4.1], fov: 45};
  } else if (frame < 2398) {
    // Shot 17 (finale_1): Sunny ward — terrible jokes, shared laughs, the totem climbing
    const t = (frame - 2243) / 155;
    cam = {pos: [lerp(-1.2, 0.4, t), 4.2, lerp(4.4, 3.6, t)], lookAt: [0.2, 3.0, -4.1], fov: 47};
  } else {
    // Shot 18 (finale_2): ACTIVE SPEAKER — Nora delivers the last line, totem at 34 and rising
    const t = (frame - 2398) / Math.max(1, SHARED_HEALTH_BAR_DURATION - 2398);
    cam = {pos: [lerp(-1.2, -1.6, t), 3.7, lerp(2.2, 1.7, t)], lookAt: [-2.3, 2.9, -4.0], fov: 44};
  }

  const crashLevel = interpolate(frame, [1610, 1665], [0.59, 0.03], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const benFallY = interpolate(frame, [1600, 1652], [2.6, 0.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const refillLevel = interpolate(frame, [2260, 2390], [0.07, 0.28], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const raceX = lerp(-7.5, 0.5, Math.max(0, Math.min(1, (frame - 967) / 153)));

  const level =
    frame < 147
      ? 1
      : frame < 270
        ? frame < 205
          ? 1
          : 0.92
        : frame < 407
          ? 0.925
          : frame < 560
            ? 0.88
            : frame < 699
              ? frame < 632
                ? 0.88
                : 0.8
              : frame < 838
                ? 0.8
                : frame < 967
                  ? frame < 885
                    ? 0.8
                    : frame < 928
                      ? 0.72
                      : 0.67
                  : frame < 1120
                    ? 0.64
                    : frame < 1567
                      ? frame < 1195
                        ? 0.61
                        : 0.59
                      : frame < 1700
                        ? crashLevel
                        : frame < 1822
                          ? 0.03
                          : frame < 1950
                            ? 0.035
                            : frame < 2087
                              ? 0.5
                              : frame < 2243
                                ? 0.06
                                : frame < 2398
                                  ? refillLevel
                                  : 0.34;
  const label = `${Math.round(level * 100)}%`;

  const noraFace: FaceId =
    frame >= 2398
      ? 'laugh'
      : frame >= 2243
        ? 'laugh'
        : frame >= 2087
          ? 'crying'
          : frame >= 1700
            ? 'shocked'
            : frame >= 1567
              ? 'scared'
              : frame >= 1263
                ? 'confused'
                : frame >= 1120
                  ? 'confused'
                  : frame >= 560
                    ? 'angry'
                    : frame >= 407
                      ? 'hmph'
                      : 'happy';
  const benFace: FaceId =
    frame >= 2243
      ? 'laugh'
      : frame >= 1950 && frame < 2087
        ? 'scared'
        : frame >= 1700
          ? 'crying'
          : frame >= 1567
            ? 'scared'
            : frame >= 1120
              ? 'neutral'
              : frame >= 407
                ? 'smug'
                : 'bigSmile';

  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/shared-health-bar.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomShell hospital={hospital} harsh={frame >= 1950 && frame < 2087} />
            {frame >= 270 && frame < 407 ? <SofaProp position={[0, 0, -5.1]} /> : null}
            {frame >= 1700 && frame !== 1950 && !(frame >= 1950 && frame < 2087) ? <BedProp position={[5.9, 0, -5.2]} /> : null}

            {/* Shot 3: resting together on the sofa */}
            {frame >= 270 && frame < 407 && (
              <SiblingPair noraPos={[-2.0, 0, -3.8]} benPos={[2.0, 0, -3.8]} noraFace="tired" benFace="tired" level={level} label={label} />
            )}
            {/* Shot 6: Nora alone in the kitchen with the totem */}
            {frame >= 699 && frame < 838 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="angry" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-1.6, 0, -3.5]} rotation={[0, 0.3, 0]} />
                <WristBandProp position={[-1.6, 0, -3.5]} level={level} />
                <HealthTotemProp position={[1.9, 0, -3.9]} level={level} label={label} />
              </>
            )}
            {/* Shot 10: Nora piecing it together */}
            {frame >= 1263 && frame < 1415 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="point" scale={0.72} position={[-1.3, 0, -3.5]} rotation={[0, 0.25, 0]} />
                <WristBandProp position={[-1.3, 0, -3.5]} level={level} />
                <HealthTotemProp position={[2.2, 0, -4.0]} level={level} label={label} />
                {/* calendar pages on the desk (physical prop) */}
                <mesh position={[2.2, 1.15, -2.6]} rotation={[-0.5, 0, 0]} castShadow>
                  <boxGeometry args={[1.6, 0.08, 2.0]} />
                  <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.02} roughness={0.7} />
                </mesh>
              </>
            )}
            {/* Shots 13-14, 16-18: the hospital ward */}
            {((frame >= 1700 && frame < 1950) || frame >= 2087) && (
              <>
                <SiblingPair
                  noraPos={[-2.4, 0, -3.9]}
                  benPos={[2.4, 0, -4.1]}
                  noraFace={noraFace}
                  benFace={benFace}
                  noraPose={frame >= 2398 ? 'talk' : frame >= 2087 && frame < 2243 ? 'point' : 'idle'}
                  level={level}
                  label={label}
                />
                {frame >= 2087 && frame < 2243 && (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="crying" skinColor="#F5DEC9" pose="idle" phaseOffset={0.4} position={[-5.9, 0, -5.6]} rotation={[0, 0.5, 0]} />
                    <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="neutral" skinColor="#D9A173" pose="idle" phaseOffset={0.9} position={[6.3, 0, -1.5]} rotation={[0, -0.5, 0]} />
                  </>
                )}
              </>
            )}
            {/* Shot 15: corridor flashback — older kids, Ben shielding his bag */}
            {frame >= 1950 && frame < 2087 && (
              <>
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="scared" skinColor="#E6B891" pose="idle" scale={0.62} position={[-0.6, 0, -4.2]} rotation={[0, 0.3, 0]} />
                <WristBandProp position={[-0.6, 0, -4.2]} level={0.5} />
                {/* his backpack, held in front of him (physical prop) */}
                <mesh position={[-0.15, 2.0, -3.55]} castShadow>
                  <boxGeometry args={[0.95, 1.25, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#1971c2" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
                </mesh>
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="angry" skinColor="#C68659" pose="point" scale={1.05} position={[3.1, 0, -4.6]} rotation={[0, -0.6, 0]} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face="smug" skinColor="#8D5524" pose="idle" scale={1.05} phaseOffset={0.7} position={[6.5, 0, -3.1]} rotation={[0, -0.9, 0]} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* Shots 1-2: garden pair + totem */}
            {frame < 270 && (
              <>
                <SiblingPair noraPos={[-2.1, 0.2, -6.1]} benPos={[2.1, 0.2, -6.1]} noraFace={frame < 147 ? 'happy' : 'shocked'} benFace={frame < 147 ? 'bigSmile' : 'scared'} level={level} label={label} />
                {/* the garden ball Ben tripped on */}
                <mesh position={[3.1, 0.55, -4.9]} castShadow>
                  <sphereGeometry args={[0.42, 14, 14]} />
                  <NoiseMaterial kind="stucco" color="#ff8787" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>
              </>
            )}
            {/* Shot 4: morning pair on the street */}
            {frame >= 407 && frame < 560 && (
              <SiblingPair noraPos={[-2.0, 0.2, -6.0]} benPos={[2.0, 0.2, -6.0]} noraFace="hmph" benFace="smug" level={level} label={label} />
            )}
            {/* Shot 5: shed stunt with the parents watching */}
            {frame >= 560 && frame < 699 && (
              <>
                <ShedProp position={[6.4, 0.2, -8.6]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="bigSmile" skinColor="#E6B891" pose="wave" scale={0.62} position={[6.4, 4.35, -8.4]} rotation={[0, -0.3, 0]} />
                <WristBandProp position={[6.4, 4.35, -8.4]} level={level} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="angry" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-2.2, 0.2, -6.0]} rotation={[0, 0.3, 0]} />
                <WristBandProp position={[-2.2, 0.2, -6.0]} level={level} />
                <HealthTotemProp position={[0.4, 0.2, -6.5]} level={level} label={label} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="hmph" skinColor="#F5DEC9" pose="idle" phaseOffset={0.5} position={[-5.6, 0.2, -6.3]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="hmph" skinColor="#D9A173" pose="idle" phaseOffset={1.0} position={[2.6, 0.2, -6.4]} rotation={[0, -0.3, 0]} />
              </>
            )}
            {/* Shot 7: shed jump + chilli dare, Nora feeling every drop */}
            {frame >= 838 && frame < 967 && (
              <>
                <ShedProp position={[6.6, 0.2, -8.8]} />
                <SiblingPair noraPos={[-2.2, 0.2, -6.0]} benPos={[1.9, 0.2, -6.0]} noraFace="shocked" benFace={frame < 928 ? 'bigSmile' : 'disgusted'} benPose={frame < 885 ? 'wave' : 'idle'} level={level} label={label} />
              </>
            )}
            {/* Shot 8: the downhill race — wrist bands only, both moving */}
            {frame >= 967 && frame < 1120 && (
              <>
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="bigSmile" skinColor="#E6B891" pose="run" scale={0.62} position={[raceX, 0.2, -5.9]} rotation={[0, Math.PI / 2 - 0.25, 0]} />
                <WristBandProp position={[raceX, 0.2, -5.9]} level={level} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="angry" skinColor="#F2CCA8" pose="walk" scale={0.72} position={[raceX + 4.6, 0.2, -6.3]} rotation={[0, Math.PI / 2 - 0.2, 0]} />
                <WristBandProp position={[raceX + 4.6, 0.2, -6.3]} level={level} />
              </>
            )}
            {/* Shot 9: school gates — quiet Ben */}
            {frame >= 1120 && frame < 1263 && (
              <SiblingPair noraPos={[-1.9, 0.2, -6.0]} benPos={[1.9, 0.2, -6.0]} noraFace="confused" benFace="neutral" level={level} label={label} />
            )}
            {/* Shots 11-12: the big tree, the climb, the fall */}
            {frame >= 1415 && frame < 1700 && (
              <>
                <TreeProp position={[1.6, 0.2, -8.2]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1567 ? 'scared' : 'shocked'}
                  skinColor="#F2CCA8"
                  pose={frame < 1567 ? 'point' : 'shocked'}
                  scale={0.72}
                  position={[-2.0, 0.2, -5.9]}
                  rotation={[0, 0.45, 0]}
                />
                <WristBandProp position={[-2.0, 0.2, -5.9]} level={level} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face={frame < 1567 ? 'simple' : 'scared'}
                  skinColor="#E6B891"
                  pose="idle"
                  scale={0.62}
                  position={[1.35, frame < 1567 ? lerp(1.2, 2.6, Math.max(0, Math.min(1, (frame - 1415) / 152))) : benFallY, -7.3]}
                  rotation={[0, -0.3, 0]}
                />
                <WristBandProp position={[1.35, frame < 1567 ? lerp(1.2, 2.6, Math.max(0, Math.min(1, (frame - 1415) / 152))) : benFallY, -7.3]} level={level} />
                <HealthTotemProp position={[-0.3, 0.2, -6.7]} level={level} label={label} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
