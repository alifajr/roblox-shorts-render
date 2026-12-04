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
import cuesData from '../data/hug-minutes-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const HUG_MINUTES_DURATION = cuesData.durationInFrames;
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
  const size = text.length > 5 ? 62 : text.length > 3 ? 88 : 120;
  ctx.font = `900 ${size}px "Segoe UI", Arial, sans-serif`;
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
  bg?: string;
  fg?: string;
  glow?: number;
}> = ({text, position, bg = '#141005', fg = '#ffd43b', glow = 0.8}) => {
  const tex = useMemo(() => makeTextTexture(text, bg, fg), [text, bg, fg]);
  return (
    <mesh position={position}>
      <planeGeometry args={[0.98, 0.49]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} />
    </mesh>
  );
};

/**
 * PHYSICAL chest counter (the law device): a brass plaque worn on a chest strap,
 * its minute count printed on the plaque itself. Never a floating counter.
 */
const ChestCounterDevice: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  label: string;
  color?: string;
  glow?: number;
}> = ({position, rotation = [0, 0, 0], label, color = '#ffd43b', glow = 1.0}) => {
  const frame = useCurrentFrame();
  const urgent = label === '2' || label === '0';
  const flicker = urgent ? (Math.floor(frame / 6) % 2 === 0 ? 1.5 : 0.3) : glow;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 4.02, 0.5]} castShadow>
        <boxGeometry args={[0.15, 0.9, 0.07]} />
        <NoiseMaterial kind="stucco" color="#5c3d1e" repeat={[1, 1]} bumpScale={0.03} roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.22, 0.62]} castShadow>
        <boxGeometry args={[1.22, 0.78, 0.16]} />
        <NoiseMaterial kind="metal" color="#8a6d1f" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
      </mesh>
      <TextPlane text={label} position={[0, 3.22, 0.72]} fg={color} glow={flicker} />
      <pointLight position={[0, 3.2, 1.25]} color={color} intensity={label === '0' ? 0.3 : 3.0} distance={3.2} />
    </group>
  );
};

/** Grandpa's walking cane (physical prop) */
const CaneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0, 0, 0.1]}>
    <mesh position={[0, 1.7, 0]} castShadow>
      <cylinderGeometry args={[0.055, 0.055, 3.4, 8]} />
      <NoiseMaterial kind="wood" color="#5b3a1a" repeat={[1, 2]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0.22, 3.42, 0]} castShadow>
      <boxGeometry args={[0.5, 0.11, 0.11]} />
      <NoiseMaterial kind="wood" color="#5b3a1a" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
  </group>
);

const ChairProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[1.3, 0.16, 1.3]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.05, -0.6]} castShadow>
      <boxGeometry args={[1.3, 2.2, 0.14]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.5, z]} castShadow>
        <boxGeometry args={[0.14, 1.0, 0.14]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Drawer unit with an open drawer full of unsent birthday cards (physical prop) */
const CardDrawerProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.4, 2.2, 1.6]} />
      <NoiseMaterial kind="wood" color="#74522c" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.9, 1.15]} castShadow>
      <boxGeometry args={[2.9, 0.5, 1.5]} />
      <NoiseMaterial kind="wood" color="#5f421f" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
      <mesh key={i} position={[x, 2.22, 1.2]} rotation={[0.12 * (i - 1.5), 0.15 * (i - 1), 0]} castShadow>
        <boxGeometry args={[0.52, 0.06, 0.78]} />
        <NoiseMaterial kind="stucco" color={i % 2 === 0 ? '#fff4e0' : '#ffe3ec'} repeat={[1, 1]} bumpScale={0.02} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

const RoomShell: React.FC<{night?: boolean; warm?: boolean}> = ({night = false, warm = false}) => (
  <>
    <ambientLight intensity={night ? 0.32 : 0.72} />
    <pointLight position={[0, 6.5, 2.5]} color={night ? '#7d92e8' : warm ? '#ffc98a' : '#ffd9a0'} intensity={night ? 20 : 34} distance={26} />
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[19, 0.5, 15]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[6, 5]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6.2]} receiveShadow>
      <boxGeometry args={[19, 9.5, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#525b70' : '#e6dbc4'} repeat={[6, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-8.2, 4.5, -1]} receiveShadow>
      <boxGeometry args={[0.4, 9.5, 11]} />
      <NoiseMaterial kind="stucco" color={night ? '#454e61' : '#d8c9a9'} repeat={[4, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </>
);

/**
 * "38 MINUTES" — hug-minutes story. One shot per beat, boundaries exactly from
 * src/data/hug-minutes-cues.json. The life counter is a PHYSICAL brass plaque
 * worn on the chest. Max look = the hero kid Ana (scale 0.72).
 */
export const HugMinutesShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom =
    (frame >= 243 && frame < 375) ||
    (frame >= 880 && frame < 1257) ||
    (frame >= 1395 && frame < 1640) ||
    frame >= 1745;
  const roomNight = (frame >= 243 && frame < 375) || (frame >= 1130 && frame < 1257) || (frame >= 1395 && frame < 1640);

  let mood: TownMood = 'day';
  if (frame >= 1257 && frame < 1395) mood = 'night';
  else if (frame >= 1640 && frame < 1745) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 6.5], lookAt: [0, 3.4, -6.2], fov: 48};

  if (frame < 128) {
    // Shot 1 (hook_1): Town square wide — passers-by with glowing chest plaques
    const t = frame / 128;
    cam = {pos: [lerp(-1.4, 0.2, t), lerp(5.6, 5.0, t), lerp(7.4, 5.8, t)], lookAt: [0, 3.5, -6.2], fov: 48};
  } else if (frame < 243) {
    // Shot 2 (hook_2): Push in as two friends embrace and a plaque ticks up by one
    const t = (frame - 128) / 115;
    cam = {pos: [lerp(0.6, 0.1, t), 4.4, lerp(1.6, 0.8, t)], lookAt: [-1.5, 3.4, -6.2], fov: 44};
  } else if (frame < 375) {
    // Shot 3 (hook_3): Dark empty room — a lone figure, plaque dark at zero
    const t = (frame - 243) / 132;
    cam = {pos: [lerp(1.8, 1.2, t), 3.8, lerp(5.2, 4.4, t)], lookAt: [0, 3.0, -4.4], fov: 47};
  } else if (frame < 491) {
    // Shot 4 (world_1): Wide on Grandpa's street — Ana arrives, his plaque dim through the scene
    const t = (frame - 375) / 116;
    cam = {pos: [lerp(-2.2, -1.0, t), lerp(5.4, 5.0, t), lerp(7.6, 6.4, t)], lookAt: [0.5, 3.4, -6.3], fov: 49};
  } else if (frame < 613) {
    // Shot 5 (world_2): Porch two-shot — gruff Grandpa at 38, whispering neighbours behind
    const t = (frame - 491) / 122;
    cam = {pos: [lerp(1.2, 0.6, t), 4.3, lerp(2.2, 1.4, t)], lookAt: [-1.6, 3.4, -6.2], fov: 45};
  } else if (frame < 730) {
    // Shot 6 (world_3): Ana runs to the door and embraces him — plaque ticks 38 to 39
    const t = (frame - 613) / 117;
    cam = {pos: [lerp(2.6, 1.6, t), 3.9, lerp(2.4, 1.6, t)], lookAt: [0.2, 3.1, -6.0], fov: 45};
  } else if (frame < 880) {
    // Shot 7 (stakes_1): Locked-off porch montage — the count climbs across the seasons
    const t = (frame - 730) / 150;
    cam = {pos: [lerp(0.4, -0.4, t), 4.4, lerp(3.4, 2.8, t)], lookAt: [0, 3.3, -6.1], fov: 47};
  } else if (frame < 1018) {
    // Shot 8 (stakes_2): Living room — he lets go after one second, hands shaking
    const t = (frame - 880) / 138;
    cam = {pos: [lerp(1.4, 0.8, t), 3.9, lerp(3.0, 2.2, t)], lookAt: [-1.5, 3.3, -3.8], fov: 44};
  } else if (frame < 1130) {
    // Shot 9 (stakes_3): Ana finds the drawer of unsent birthday cards
    const t = (frame - 1018) / 112;
    cam = {pos: [lerp(0.8, 0.3, t), 3.6, lerp(3.6, 2.8, t)], lookAt: [-0.6, 2.2, -3.9], fov: 45};
  } else if (frame < 1257) {
    // Shot 10 (climax_1): Storm night — Grandpa alone, plaque blinking red at two
    const t = (frame - 1130) / 127;
    cam = {pos: [lerp(1.6, 0.9, t), 3.9, lerp(4.0, 3.0, t)], lookAt: [-1.4, 3.3, -4.2], fov: 45};
  } else if (frame < 1395) {
    // Shot 11 (climax_2): Tracking Ana running through the rainy night streets
    const t = (frame - 1257) / 138;
    const ax = lerp(-8.5, 1.5, t);
    cam = {pos: [ax + 1.6, 3.9, 2.6], lookAt: [ax, 2.8, -5.9], fov: 46};
  } else if (frame < 1515) {
    // Shot 12 (climax_3): She bursts in and embraces him — plaque ticks 2 to 3
    const t = (frame - 1395) / 120;
    cam = {pos: [lerp(1.8, 1.1, t), 3.8, lerp(3.2, 2.4, t)], lookAt: [-0.6, 3.2, -4.0], fov: 45};
  } else if (frame < 1640) {
    // Shot 13 (twist_1): The door flies open — the whole family piles in from the storm
    const t = (frame - 1515) / 125;
    cam = {pos: [lerp(0.8, -0.2, t), lerp(4.4, 4.8, t), lerp(4.6, 5.4, t)], lookAt: [0, 3.2, -4.2], fov: 49};
  } else if (frame < 1745) {
    // Shot 14 (twist_2): Golden flashback porch — he turns away to hide his tears
    const t = (frame - 1640) / 105;
    cam = {pos: [lerp(1.2, 0.6, t), 4.2, lerp(2.0, 1.3, t)], lookAt: [-1.5, 3.4, -6.2], fov: 45};
  } else if (frame < 1878) {
    // Shot 15 (twist_3): Slow orbit feel — everyone embraces him, the count leaps
    const t = (frame - 1745) / 133;
    cam = {pos: [lerp(-2.6, 2.6, t), 4.3, lerp(4.4, 4.4, t)], lookAt: [0, 3.2, -3.8], fov: 48};
  } else if (frame < 2006) {
    // Shot 16 (twist_4): MCU Grandpa laughing through tears at his bright plaque
    const t = (frame - 1878) / 128;
    cam = {pos: [lerp(0.9, 0.4, t), 4.1, lerp(1.8, 1.1, t)], lookAt: [0, 3.4, -3.8], fov: 44};
  } else if (frame < 2130) {
    // Shot 17 (finale_1): Quiet lamp light — he slowly opens his arms for the first time
    const t = (frame - 2006) / 124;
    cam = {pos: [lerp(1.0, 0.5, t), 3.9, lerp(3.0, 2.3, t)], lookAt: [-0.8, 3.2, -3.8], fov: 45};
  } else {
    // Shot 18 (finale_2): ACTIVE SPEAKER — Grandpa hugs her back and says the line
    const t = (frame - 2130) / Math.max(1, HUG_MINUTES_DURATION - 2130);
    cam = {pos: [lerp(1.4, 0.9, t), 4.0, lerp(2.4, 1.8, t)], lookAt: [-1.4, 3.4, -3.8], fov: 44};
  }

  const runX = lerp(-8.5, 1.5, Math.max(0, Math.min(1, (frame - 1257) / 138)));
  const anaRunIn = lerp(5.5, 1.9, Math.max(0, Math.min(1, (frame - 613) / 70)));
  const familyIn = lerp(7.5, 3.1, Math.max(0, Math.min(1, (frame - 1545) / 70)));
  const shake = interpolate(frame, [950, 985], [0, 0.07], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const grandpaLabel =
    frame < 375
      ? '38'
      : frame < 613
        ? '38'
        : frame < 680
          ? '38'
          : frame < 730
            ? '39'
            : frame < 790
              ? '38'
              : frame < 845
                ? '91'
                : frame < 1130
                  ? '400'
                  : frame < 1452
                    ? '2'
                    : frame < 1515
                      ? '3'
                      : frame < 1640
                        ? '4'
                        : frame < 1745
                          ? '39'
                          : frame < 1812
                            ? '4'
                            : frame < 1850
                              ? '58'
                              : '240';
  const grandpaColor = grandpaLabel === '2' ? '#ff6b6b' : '#ffd43b';
  const anaFace: FaceId =
    frame >= 1878 ? 'laugh' : frame >= 1395 ? 'crying' : frame >= 1257 ? 'scared' : frame >= 1018 ? 'shocked' : frame >= 880 ? 'confused' : 'happy';

  const grandpaChar = (pos: [number, number, number], face: FaceId, pose: 'idle' | 'talk' | 'wave', rotY = 0) => (
    <>
      <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face={face} skinColor="#F5DEC9" pose={pose} position={pos} rotation={[0, rotY, 0]} />
      <ChestCounterDevice position={pos} rotation={[0, rotY, 0]} label={grandpaLabel} color={grandpaColor} glow={frame >= 1878 ? 1.5 : 1.0} />
      <CaneProp position={[pos[0] + 1.05, pos[1], pos[2] + 0.25]} />
    </>
  );
  const anaChar = (pos: [number, number, number], face: FaceId, pose: 'idle' | 'talk' | 'wave' | 'run' | 'walk', rotY = 0) => (
    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={face} skinColor="#F2CCA8" pose={pose} scale={0.72} position={pos} rotation={[0, rotY, 0]} />
  );

  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/hug-minutes.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomShell night={roomNight} warm={frame >= 1745} />
            {frame >= 880 && frame < 1018 ? <ChairProp position={[-1.5, 0, -4.6]} /> : null}
            {frame >= 1018 && frame < 1130 ? <CardDrawerProp position={[-0.6, 0, -4.7]} /> : null}
            {frame >= 1130 && frame < 1257 ? <ChairProp position={[-1.4, 0, -4.8]} /> : null}
            {frame >= 1395 ? <ChairProp position={[-2.2, 0, -4.9]} /> : null}

            {/* Shot 3: lone figure at zero */}
            {frame >= 243 && frame < 375 && (
              <>
                <ChairProp position={[0, 0, -4.9]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="tired" skinColor="#D9A173" pose="idle" position={[0, 0, -4.3]} rotation={[0.2, 0, 0]} />
                <ChestCounterDevice position={[0, 0, -4.3]} rotation={[0.2, 0, 0]} label="0" color="#868e96" glow={0.25} />
              </>
            )}

            {/* Shot 8: living room let-go */}
            {frame >= 880 && frame < 1018 && (
              <>
                {grandpaChar([-1.5 + shake, 0, -3.8], 'neutral', 'idle', 0.35)}
                {anaChar([1.9, 0, -3.3], anaFace, 'idle', -0.35)}
              </>
            )}

            {/* Shot 9: the card drawer */}
            {frame >= 1018 && frame < 1130 && <>{anaChar([-0.5, 0, -2.6], 'shocked', 'idle', 0.1)}</>}

            {/* Shot 10: storm night, alone at two */}
            {frame >= 1130 && frame < 1257 && <>{grandpaChar([-1.4, 0, -4.2], 'scared', 'idle', 0.1)}</>}

            {/* Shot 12: the rescue embrace */}
            {frame >= 1395 && frame < 1515 && (
              <>
                {grandpaChar([-2.2, 0, -4.2], 'crying', 'idle', 0.4)}
                {anaChar([1.3, 0, -3.5], anaFace, 'idle', -0.45)}
              </>
            )}

            {/* Shot 13: family piles in */}
            {frame >= 1515 && frame < 1640 && (
              <>
                {grandpaChar([-2.4, 0, -4.2], 'shocked', 'idle', 0.3)}
                {anaChar([0.6, 0, -3.4], 'happy', 'idle', -0.3)}
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="scared" skinColor="#E6B891" pose="run" position={[familyIn, 0, -4.6]} rotation={[0, -Math.PI / 2 + 0.4, 0]} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair="Black_Messy_Anime" face="scared" skinColor="#D9A173" pose="run" phaseOffset={0.5} position={[familyIn + 0.6, 0, -1.6]} rotation={[0, -Math.PI / 2 + 0.2, 0]} />
              </>
            )}

            {/* Shots 15-18: group embrace, bright plaque, the hug back */}
            {frame >= 1745 && (
              <>
                {grandpaChar([0, 0, -3.9], frame >= 2130 ? 'calmSmile' : frame >= 1878 ? 'laugh' : 'crying', frame >= 2130 ? 'talk' : 'idle', 0)}
                {anaChar(
                  frame >= 2006 ? [3.0, 0, -3.3] : [-3.1, 0, -3.2],
                  frame >= 2006 ? 'bigSmile' : frame >= 1878 ? 'laugh' : 'happy',
                  'idle',
                  frame >= 2006 ? -0.5 : 0.5,
                )}
                {frame < 2006 && (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="laugh" skinColor="#E6B891" pose="idle" phaseOffset={0.4} position={[3.1, 0, -3.2]} rotation={[0, -0.5, 0]} />
                    <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair="Black_Messy_Anime" face="happy" skinColor="#D9A173" pose="idle" phaseOffset={1.0} position={[0.2, 0, -7.0]} rotation={[0, 0.1, 0]} />
                  </>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* Shots 1-2: town square plaques */}
            {frame < 243 && (
              <>
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="happy" skinColor="#F5DEC9" pose="walk" position={[-4.6, 0.2, -6.2]} rotation={[0, Math.PI / 2 - 0.2, 0]} />
                <ChestCounterDevice position={[-4.6, 0.2, -6.2]} rotation={[0, Math.PI / 2 - 0.2, 0]} label="4382910" />
                {frame < 128 ? (
                  <>
                    <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="calmSmile" skinColor="#F2CCA8" pose="idle" phaseOffset={0.7} position={[0.5, 0.2, -6.4]} />
                    <ChestCounterDevice position={[0.5, 0.2, -6.4]} label="2911447" />
                    <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="happy" skinColor="#C68659" pose="walk" phaseOffset={1.2} position={[5.2, 0.2, -5.9]} rotation={[0, -Math.PI / 2 + 0.2, 0]} />
                  </>
                ) : (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="bigSmile" skinColor="#E6B891" pose="idle" position={[-1.5, 0.2, -6.2]} rotation={[0, Math.PI / 2 - 0.5, 0]} />
                    <ChestCounterDevice position={[-1.5, 0.2, -6.2]} rotation={[0, Math.PI / 2 - 0.5, 0]} label={frame < 185 ? '4382910' : '4382911'} />
                    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="bigSmile" skinColor="#F5DEC9" pose="idle" phaseOffset={0.6} position={[1.9, 0.2, -6.2]} rotation={[0, -Math.PI / 2 + 0.5, 0]} />
                  </>
                )}
              </>
            )}
            {/* Shots 4-7: the porch (north sidewalk) */}
            {frame >= 375 && frame < 880 && (
              <>
                {grandpaChar([-1.6, 0.2, -6.2], frame >= 730 ? 'hmph' : frame >= 613 ? 'confused' : 'hmph', 'idle', 0.15)}
                {frame >= 491 && frame < 613 && (
                  <>
                    <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="smug" skinColor="#F5DEC9" pose="talk" position={[4.4, 0.2, -6.8]} rotation={[0, -0.4, 0]} />
                    <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="smug" skinColor="#D9A173" pose="idle" phaseOffset={0.8} position={[7.2, 0.2, -6.8]} rotation={[0, -0.5, 0]} />
                  </>
                )}
                {frame < 613
                  ? anaChar([1.4, 0.2, -5.4], 'happy', 'walk', -0.4)
                  : anaChar([anaRunIn, 0.2, -5.7], 'happy', frame < 680 ? 'run' : 'idle', -0.55)}
              </>
            )}
            {/* Shot 11: the rainy run */}
            {frame >= 1257 && frame < 1395 && <>{anaChar([runX, 0.2, -5.9], 'scared', 'run', Math.PI / 2 - 0.2)}</>}
            {/* Shot 14: golden flashback porch */}
            {frame >= 1640 && frame < 1745 && (
              <>
                {grandpaChar([-1.5, 0.2, -6.2], 'crying', 'idle', 0.55)}
                {anaChar([2.0, 0.2, -5.7], 'confused', 'idle', -0.5)}
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
