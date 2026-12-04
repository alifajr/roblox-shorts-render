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
import cuesData from '../data/parent-battery-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const PARENT_BATTERY_DURATION = cuesData.durationInFrames;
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

const TextPlane: React.FC<{
  text: string;
  position: [number, number, number];
  width?: number;
  height?: number;
  bg?: string;
  fg?: string;
  glow?: number;
}> = ({text, position, width = 0.92, height = 0.46, bg = '#101820', fg = '#ffffff', glow = 0.7}) => {
  const tex = useMemo(() => makeTextTexture(text, bg, fg), [text, bg, fg]);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} />
    </mesh>
  );
};

/**
 * PHYSICAL chest-worn battery pack (the law device): a chunky pack strapped to the
 * parent's chest, with a fill bar and a tiny digit face ON the pack itself.
 * Never a floating bar over anyone's head.
 */
const BatteryChestDevice: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  level: number;
  label: string;
  color: string;
}> = ({position, rotation = [0, 0, 0], level, label, color}) => {
  const frame = useCurrentFrame();
  const blink = level <= 0.03 && level > 0 ? (Math.floor(frame / 6) % 2 === 0 ? 1.6 : 0.25) : 1.15;
  const fill = Math.max(0, Math.min(1, level));
  return (
    <group position={position} rotation={rotation}>
      {/* neck strap */}
      <mesh position={[0, 4.05, 0.5]} castShadow>
        <boxGeometry args={[0.16, 0.95, 0.07]} />
        <NoiseMaterial kind="stucco" color="#343a40" repeat={[1, 1]} bumpScale={0.03} roughness={0.8} />
      </mesh>
      {/* pack body on the chest */}
      <mesh position={[0, 3.2, 0.62]} castShadow>
        <boxGeometry args={[1.18, 0.92, 0.18]} />
        <NoiseMaterial kind="metal" color="#21262c" repeat={[1, 1]} metalness={0.5} roughness={0.5} />
      </mesh>
      <TextPlane text={label} position={[0, 3.38, 0.73]} bg="#0b1410" fg={color} glow={blink} />
      {/* fill bar window */}
      <mesh position={[0, 2.92, 0.72]}>
        <boxGeometry args={[0.94, 0.2, 0.04]} />
        <meshStandardMaterial color="#05070a" roughness={0.4} />
      </mesh>
      {fill > 0.005 && (
        <mesh position={[-0.47 + (0.94 * fill) / 2, 2.92, 0.75]}>
          <boxGeometry args={[0.94 * fill, 0.15, 0.03]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={blink} />
        </mesh>
      )}
      <pointLight position={[0, 3.2, 1.3]} color={color} intensity={fill > 0 ? 3.2 : 0.4} distance={3.4} />
    </group>
  );
};

/** Simple wooden bed (physical prop) */
const BedProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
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
      <NoiseMaterial kind="stucco" color="#9775fa" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Dining table with plates (physical prop) */
const TableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[5.4, 0.22, 2.6]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[3, 2]} bumpScale={0.08} roughness={0.75} />
    </mesh>
    {[[-2.4, -1.0], [2.4, -1.0], [-2.4, 1.0], [2.4, 1.0]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.7, z]} castShadow>
        <boxGeometry args={[0.24, 1.4, 0.24]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
    {[-1.7, 0, 1.7].map((x, i) => (
      <mesh key={i} position={[x, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.09, 16]} />
        <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, 1.85, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.4, 0.45, 12]} />
      <NoiseMaterial kind="stucco" color="#e9ecef" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
  </group>
);

const ChairProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[1.25, 0.16, 1.25]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.0, -0.58]} castShadow>
      <boxGeometry args={[1.25, 2.1, 0.14]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.5, z]} castShadow>
        <boxGeometry args={[0.14, 1.0, 0.14]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Inline family room: floor + back wall + side wall */
const RoomShell: React.FC<{night?: boolean}> = ({night = false}) => (
  <>
    <ambientLight intensity={night ? 0.35 : 0.75} />
    <pointLight position={[0, 6.5, 2.5]} color={night ? '#8ea2ff' : '#ffd9a0'} intensity={night ? 22 : 34} distance={26} />
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[19, 0.5, 15]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[6, 5]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6.2]} receiveShadow>
      <boxGeometry args={[19, 9.5, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#5b6478' : '#e8dcc8'} repeat={[6, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-8.2, 4.5, -1]} receiveShadow>
      <boxGeometry args={[0.4, 9.5, 11]} />
      <NoiseMaterial kind="stucco" color={night ? '#4c5468' : '#dccdb2'} repeat={[4, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </>
);

/**
 * "ONE PERCENT" — parent battery story. One shot per beat, boundaries exactly
 * from src/data/parent-battery-cues.json. The battery is a PHYSICAL chest pack
 * worn by each parent (digits + fill bar live ON the pack), never a floating bar.
 * Max look = the hero kid Milo (Street_Hoodie_Green / Brown_Floof / #F2CCA8, scale 0.72).
 */
export const ParentBatteryShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom =
    (frame >= 247 && frame < 363) || (frame >= 491 && frame < 1256) || frame >= 1386;
  const roomNight = (frame >= 247 && frame < 363) || (frame >= 1130 && frame < 1256) || (frame >= 1508 && frame < 2020);

  let mood: TownMood = 'day';
  if (frame >= 2020) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 6.5], lookAt: [0, 3.4, -6.2], fov: 48};

  if (frame < 119) {
    // Shot 1 (hook_1): Wide push-in — a parent on the street, chest battery pack glowing full
    const t = frame / 119;
    cam = {pos: [lerp(-1.2, 0.4, t), lerp(5.6, 5.0, t), lerp(7.2, 5.6, t)], lookAt: [0, 3.5, -6.2], fov: 48};
  } else if (frame < 247) {
    // Shot 2 (hook_2): MCU on the parent as the pack drains while the child cries
    const t = (frame - 119) / 128;
    cam = {pos: [lerp(-0.8, -1.3, t), 4.4, lerp(1.2, 0.4, t)], lookAt: [-1.7, 3.4, -6.2], fov: 44};
  } else if (frame < 363) {
    // Shot 3 (hook_3): Quiet bedroom — parent asleep in a chair, pack dark at zero
    const t = (frame - 247) / 116;
    cam = {pos: [lerp(1.6, 1.0, t), 3.6, lerp(4.6, 3.8, t)], lookAt: [-1.8, 2.9, -4.2], fov: 46};
  } else if (frame < 491) {
    // Shot 4 (world_1): Tracking Milo through the school gates, other parents' packs bright
    const t = (frame - 363) / 128;
    const mx = lerp(-5.2, -1.2, t);
    cam = {pos: [mx + 1.4, 3.9, 2.4], lookAt: [mx, 2.8, -5.9], fov: 47};
  } else if (frame < 619) {
    // Shot 5 (world_2): Kitchen — Mom's pack flickers weak orange at twelve percent
    const t = (frame - 491) / 128;
    cam = {pos: [lerp(2.4, 1.7, t), 3.8, lerp(3.4, 2.6, t)], lookAt: [-1.8, 3.2, -3.4], fov: 45};
  } else if (frame < 731) {
    // Shot 6 (world_3): MCU Milo making his promise, Mom's dim pack behind him
    const t = (frame - 619) / 112;
    cam = {pos: [lerp(0.9, 0.5, t), 3.1, lerp(3.4, 2.7, t)], lookAt: [0, 2.7, -2.8], fov: 44};
  } else if (frame < 872) {
    // Shot 7 (stakes_1): Milo hides the failed test under the mattress, forced grin
    const t = (frame - 731) / 141;
    cam = {pos: [lerp(-0.6, -1.2, t), 3.4, lerp(3.6, 2.8, t)], lookAt: [-1.9, 2.7, -3.0], fov: 45};
  } else if (frame < 998) {
    // Shot 8 (stakes_2): Dining table — fake soup love, fake laugh, brave grin
    const t = (frame - 872) / 126;
    cam = {pos: [lerp(3.4, 2.6, t), 4.0, lerp(2.8, 2.0, t)], lookAt: [0.4, 2.9, -3.6], fov: 47};
  } else if (frame < 1130) {
    // Shot 9 (stakes_3): Living room — Milo smiles harder, Mom's pack does not move
    const t = (frame - 998) / 132;
    cam = {pos: [lerp(0.8, 0.3, t), 3.9, lerp(3.2, 2.5, t)], lookAt: [-0.4, 3.1, -4.0], fov: 46};
  } else if (frame < 1256) {
    // Shot 10 (climax_1): Night kitchen — Mom crying alone, pack drops anyway; Milo peeks
    const t = (frame - 1130) / 126;
    cam = {pos: [lerp(3.6, 2.2, t), 3.7, lerp(2.6, 1.8, t)], lookAt: [-1.6, 3.1, -4.4], fov: 46};
  } else if (frame < 1386) {
    // Shot 11 (climax_2): Front yard goodbye — Milo bursts into real tears by the moving boxes
    const t = (frame - 1256) / 130;
    const sway = Math.sin(frame * 0.08) * 0.12;
    cam = {pos: [lerp(-0.4, -0.9, t) + sway, 3.8, lerp(2.6, 1.9, t)], lookAt: [-1.2, 2.8, -5.8], fov: 45};
  } else if (frame < 1508) {
    // Shot 12 (climax_3): Dinner table — the pack blinks, hits zero, Mom slumps asleep
    const t = (frame - 1386) / 122;
    cam = {pos: [lerp(1.8, 1.1, t), 3.9, lerp(3.0, 2.2, t)], lookAt: [-2.4, 3.1, -4.4], fov: 45};
  } else if (frame < 1643) {
    // Shot 13 (twist_1): Grandma explains beside the bed, Mom asleep nearby at zero
    const t = (frame - 1508) / 135;
    cam = {pos: [lerp(0.6, 0.1, t), 3.8, lerp(4.2, 3.5, t)], lookAt: [0.2, 2.9, -3.6], fov: 47};
  } else if (frame < 1764) {
    // Shot 14 (twist_2): Push toward Mom's empty pack, then Milo understanding
    const t = (frame - 1643) / 121;
    cam = {pos: [lerp(-1.4, -2.0, t), 3.7, lerp(2.4, 1.7, t)], lookAt: [-3.2, 3.1, -4.5], fov: 44};
  } else if (frame < 1897) {
    // Shot 15 (twist_3): Bedside confession — Milo tells her everything, honestly crying
    const t = (frame - 1764) / 133;
    cam = {pos: [lerp(0.7, 0.3, t), 3.4, lerp(3.4, 2.7, t)], lookAt: [-0.2, 2.8, -3.3], fov: 45};
  } else if (frame < 2020) {
    // Shot 16 (twist_4): MCU Milo laughing through tears — the pack flickers its first green
    const t = (frame - 1897) / 123;
    cam = {pos: [lerp(0.8, 0.4, t), 3.2, lerp(3.0, 2.4, t)], lookAt: [-1.5, 2.7, -3.0], fov: 44};
  } else if (frame < 2151) {
    // Shot 17 (finale_1): Dawn — the pack ticks to one percent and Mom opens her eyes
    const t = (frame - 2020) / 131;
    cam = {pos: [lerp(0.4, 1.4, t), lerp(3.6, 4.2, t), lerp(2.6, 4.2, t)], lookAt: [0, 3.0, -3.8], fov: 47};
  } else {
    // Shot 18 (finale_2): ACTIVE SPEAKER — Mom, awake, delivers the last line
    const t = (frame - 2151) / Math.max(1, PARENT_BATTERY_DURATION - 2151);
    cam = {pos: [lerp(1.5, 1.0, t), 3.9, lerp(2.2, 1.6, t)], lookAt: [1.9, 3.4, -3.8], fov: 44};
  }

  const walkX = lerp(-5.2, -1.2, Math.max(0, Math.min(1, (frame - 363) / 128)));
  const drainLevel = interpolate(frame, [140, 235], [1, 0.97], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const nightDrop = interpolate(frame, [1180, 1245], [0.11, 0.09], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const momSlump = interpolate(frame, [1462, 1500], [0, 0.28], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const flicker12 = 0.12 + Math.sin(frame * 0.7) * 0.008;

  const momFace: FaceId =
    frame >= 2151 ? 'calmSmile' : frame >= 2020 ? 'happy' : frame >= 1130 && frame < 1256 ? 'crying' : 'tired';
  const miloFace: FaceId =
    frame >= 2020
      ? 'bigSmile'
      : frame >= 1897
        ? 'laugh'
        : frame >= 1764
          ? 'crying'
          : frame >= 1256 && frame < 1386
            ? 'crying'
            : frame >= 998
              ? 'bigSmile'
              : frame >= 731
                ? 'bigSmile'
                : frame >= 619
                  ? 'simple'
                  : frame >= 491
                    ? 'confused'
                    : 'happy';

  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/parent-battery.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomShell night={roomNight} />
            {/* bedroom furniture for shots 3, 6, 13-18 */}
            {(frame >= 247 && frame < 363) || frame >= 1508 ? <BedProp position={[-5.6, 0, -4.4]} rotY={0.12} /> : null}
            {frame >= 619 && frame < 872 ? <BedProp position={[-5.4, 0, -4.6]} rotY={0.1} /> : null}
            {/* dining table for shots 8 and 12 */}
            {frame >= 872 && frame < 998 ? <TableProp position={[0, 0, -4.1]} /> : null}
            {frame >= 1386 && frame < 1508 ? <TableProp position={[0, 0, -4.6]} /> : null}
            {frame >= 1386 && frame < 1508 ? <ChairProp position={[-3.6, 0, -5.3]} /> : null}
            {frame >= 247 && frame < 363 ? <ChairProp position={[-1.8, 0, -4.0]} /> : null}
            {frame >= 1764 ? <ChairProp position={[2.0, 0, -4.3]} /> : null}

            {/* Shot 3: generic parent asleep in the chair, kid watching */}
            {frame >= 247 && frame < 363 && (
              <>
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="tired" skinColor="#F5DEC9" pose="idle" position={[-1.8, 0, -4.6]} rotation={[0.22, 0.1, 0]} />
                <BatteryChestDevice position={[-1.8, 0, -4.6]} rotation={[0.22, 0.1, 0]} level={0} label="0%" color="#868e96" />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="scared" skinColor="#E6B891" pose="idle" scale={0.62} position={[1.9, 0, -3.6]} rotation={[0, -0.3, 0]} />
              </>
            )}

            {/* Shots 5-10: Mom + Milo at home */}
            {frame >= 491 && frame < 1256 && (
              <>
                {frame < 1130 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Cute_Girl"
                      face={frame < 619 ? 'tired' : frame < 998 ? 'calmSmile' : 'confused'}
                      skinColor="#F5DEC9"
                      pose="idle"
                      position={frame < 619 ? [-1.8, 0, -3.4] : frame < 872 ? [3.8, 0, -4.9] : frame < 998 ? [-3.6, 0, -4.3] : [-1.9, 0, -4.3]}
                      rotation={[0, 0.15, 0]}
                    />
                    <BatteryChestDevice
                      position={frame < 619 ? [-1.8, 0, -3.4] : frame < 872 ? [3.8, 0, -4.9] : frame < 998 ? [-3.6, 0, -4.3] : [-1.9, 0, -4.3]}
                      rotation={[0, 0.15, 0]}
                      level={frame < 998 ? flicker12 : 0.11}
                      label={frame < 998 ? '12%' : '11%'}
                      color={frame < 998 ? '#ffa94d' : '#ffa94d'}
                    />
                  </>
                )}
                {frame >= 1130 && (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="crying" skinColor="#F5DEC9" pose="idle" position={[-1.6, 0, -4.4]} rotation={[0.12, 0.1, 0]} />
                    <BatteryChestDevice position={[-1.6, 0, -4.4]} rotation={[0.12, 0.1, 0]} level={nightDrop} label={frame < 1215 ? '11%' : '9%'} color="#ffa94d" />
                  </>
                )}
                {/* Milo (Max, kid scale) */}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={miloFace}
                  skinColor="#F2CCA8"
                  pose={frame >= 1130 ? 'shocked' : frame >= 731 ? 'talk' : frame >= 619 ? 'point' : 'idle'}
                  scale={0.72}
                  position={
                    frame < 619
                      ? [1.9, 0, -2.7]
                      : frame < 731
                        ? [0, 0, -2.8]
                        : frame < 872
                          ? [-1.9, 0, -3.0]
                          : frame < 998
                            ? [3.5, 0, -3.5]
                            : frame < 1130
                              ? [1.9, 0, -3.9]
                              : [3.3, 0, -1.7]
                  }
                  rotation={[0, frame >= 1130 ? -0.4 : -0.15, 0]}
                />
                {/* failed test paper on the floor (shot 7) */}
                {frame >= 731 && frame < 872 && (
                  <mesh position={[-3.4, 0.06, -3.4]} rotation={[-0.4, 0.3, 0]} castShadow>
                    <boxGeometry args={[0.9, 0.04, 1.2]} />
                    <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.02} roughness={0.7} />
                  </mesh>
                )}
              </>
            )}

            {/* Shot 12: dinner-table collapse */}
            {frame >= 1386 && frame < 1508 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face={frame < 1462 ? 'calmSmile' : 'tired'} skinColor="#F5DEC9" pose="idle" position={[-3.6, 0, -4.5]} rotation={[momSlump, 0.1, 0]} />
                <BatteryChestDevice position={[-3.6, 0, -4.5]} rotation={[momSlump, 0.1, 0]} level={frame < 1462 ? 0.03 : 0} label={frame < 1462 ? '3%' : '0%'} color={frame < 1462 ? '#ff6b6b' : '#868e96'} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="shocked" scale={0.72} position={[3.5, 0, -3.9]} rotation={[0, -0.2, 0]} />
              </>
            )}

            {/* Shots 13-18: bedroom — Grandma, bedside confession, waking */}
            {frame >= 1508 && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face={momFace}
                  skinColor="#F5DEC9"
                  pose={frame >= 2151 ? 'talk' : 'idle'}
                  position={frame >= 1764 ? [2.0, 0, -3.7] : [-3.3, 0, -4.6]}
                  rotation={[frame >= 2020 ? 0 : 0.18, -0.12, 0]}
                />
                <BatteryChestDevice
                  position={frame >= 1764 ? [2.0, 0, -3.7] : [-3.3, 0, -4.6]}
                  rotation={[frame >= 2020 ? 0 : 0.18, -0.12, 0]}
                  level={frame >= 2020 ? 0.06 : frame >= 1960 ? 0.02 : 0}
                  label={frame >= 2020 ? '1%' : '0%'}
                  color={frame >= 1960 ? '#69db7c' : '#868e96'}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={miloFace}
                  skinColor="#F2CCA8"
                  pose={frame >= 1764 && frame < 1897 ? 'talk' : frame >= 1897 && frame < 2020 ? 'idle' : frame >= 2020 ? 'wave' : 'idle'}
                  scale={0.72}
                  position={frame >= 1764 ? [-1.5, 0, -3.0] : [-1.3, 0, -2.3]}
                  rotation={[0, 0.25, 0]}
                />
                {frame < 1764 && (
                  <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="talk" phaseOffset={0.5} position={[1.7, 0, -3.4]} rotation={[0, -0.3, 0]} />
                )}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* Shots 1-2: generic parent + child on the north sidewalk */}
            {frame < 247 && (
              <>
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face={frame < 119 ? 'calmSmile' : 'confused'} skinColor="#F5DEC9" pose="idle" position={[-1.7, 0.2, -6.2]} />
                <BatteryChestDevice position={[-1.7, 0.2, -6.2]} level={frame < 119 ? 1 : drainLevel} label={frame < 180 ? '100%' : '97%'} color="#69db7c" />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face={frame < 119 ? 'happy' : 'crying'} skinColor="#E6B891" pose="idle" scale={0.62} position={[1.9, 0.2, -6.2]} rotation={[0, -0.2, 0]} />
                {frame < 119 && (
                  <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[5.4, 0.2, -5.7]} rotation={[0, -0.35, 0]} />
                )}
              </>
            )}
            {/* Shot 4: school gates — Milo walks, other parents glow bright */}
            {frame >= 363 && frame < 491 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="happy" skinColor="#F2CCA8" pose="walk" scale={0.72} position={[walkX, 0.2, -5.9]} rotation={[0, Math.PI / 2 - 0.25, 0]} />
                <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="idle" position={[-9.2, 0.2, -6.4]} />
                <BatteryChestDevice position={[-9.2, 0.2, -6.4]} level={0.97} label="97%" color="#69db7c" />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="calmSmile" skinColor="#D9A173" pose="idle" phaseOffset={0.9} position={[4.6, 0.2, -6.4]} />
                <BatteryChestDevice position={[4.6, 0.2, -6.4]} level={1} label="100%" color="#69db7c" />
              </>
            )}
            {/* Shot 11: front-yard goodbye with moving boxes */}
            {frame >= 1256 && frame < 1386 && (
              <>
                {[[4.2, -7.4], [5.1, -6.6], [4.6, -8.2]].map(([x, z], i) => (
                  <mesh key={i} position={[x, 0.75 + (i === 2 ? 1.3 : 0), z]} castShadow>
                    <boxGeometry args={[1.5, 1.3, 1.5]} />
                    <NoiseMaterial kind="stucco" color="#c8a165" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
                  </mesh>
                ))}
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-1.7, 0.2, -5.8]} rotation={[0, 0.3, 0]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="crying" skinColor="#C68659" pose="idle" scale={0.72} phaseOffset={0.6} position={[1.8, 0.2, -5.8]} rotation={[0, -0.3, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="tired" skinColor="#F5DEC9" pose="idle" position={[6.7, 0.2, -5.8]} rotation={[0, -0.3, 0]} />
                <BatteryChestDevice position={[6.7, 0.2, -5.8]} rotation={[0, -0.3, 0]} level={frame < 1330 ? 0.09 : 0.03} label={frame < 1330 ? '9%' : '3%'} color="#ff8787" />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
