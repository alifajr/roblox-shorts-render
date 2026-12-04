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
import cuesData from '../data/birthday-thief-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const BIRTHDAY_THIEF_DURATION = cuesData.durationInFrames;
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

/** Birthday cake with lit candles (physical 3D prop — the law strikes at its midnight) */
const CakeProp: React.FC<{position: [number, number, number]; candles?: number}> = ({position, candles = 5}) => {
  const frame = useCurrentFrame();
  const flicker = 1.6 + Math.sin(frame * 0.5 + position[0]) * 0.4;
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[1.15, 1.25, 0.28, 18]} />
        <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 1]} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.95, 1.1, 0.5, 18]} />
        <NoiseMaterial kind="stucco" color="#ffa8c5" repeat={[2, 1]} bumpScale={0.04} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.82, 0]} castShadow>
        <cylinderGeometry args={[0.8, 0.92, 0.18, 18]} />
        <NoiseMaterial kind="stucco" color="#fff0f6" repeat={[2, 1]} roughness={0.7} />
      </mesh>
      {Array.from({length: candles}).map((_, i) => {
        const a = (i / candles) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.5, 1.05, Math.sin(a) * 0.5]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.34, 6]} />
              <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[1, 1]} roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial color="#ffe066" emissive="#ffa94d" emissiveIntensity={flicker} />
            </mesh>
          </group>
        );
      })}
      <pointLight position={[0, 1.6, 0]} color="#ffa94d" intensity={7} distance={8} />
    </group>
  );
};

/** Glowing year-wisp: a small orb of light that physically travels between two people (3D prop) */
const YearWispProp: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  progress: number;
}> = ({from, to, progress}) => (
  <group position={[lerp(from[0], to[0], progress), lerp(from[1], to[1], progress) + Math.sin(progress * Math.PI) * 0.8, lerp(from[2], to[2], progress)]}>
    <mesh>
      <sphereGeometry args={[0.34, 12, 12]} />
      <meshStandardMaterial color="#ffe066" emissive="#fab005" emissiveIntensity={2.6} transparent opacity={0.95} />
    </mesh>
    <mesh position={[-lerp(from[0], to[0], 0) * 0 + (from[0] > to[0] ? 0.55 : -0.55), -0.15, 0]} scale={0.6}>
      <sphereGeometry args={[0.3, 10, 10]} />
      <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={1.6} transparent opacity={0.55} />
    </mesh>
    <pointLight color="#ffd43b" intensity={10} distance={9} />
  </group>
);

/** Guitar leaning / standing (physical 3D prop) */
const GuitarProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.95, 0]} castShadow>
      <sphereGeometry args={[0.85, 12, 10]} />
      <NoiseMaterial kind="wood" color="#b06a2c" repeat={[1, 1]} bumpScale={0.05} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.95, 0.3]}>
      <sphereGeometry args={[0.34, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#2b1a0e" repeat={[1, 1]} roughness={0.9} />
    </mesh>
    <mesh position={[0.18, 2.2, 0]} rotation={[0, 0, -0.12]} castShadow>
      <boxGeometry args={[0.22, 1.9, 0.16]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 2]} roughness={0.75} />
    </mesh>
    <mesh position={[0.32, 3.25, 0]} rotation={[0, 0, -0.12]} castShadow>
      <boxGeometry args={[0.34, 0.5, 0.2]} />
      <NoiseMaterial kind="wood" color="#3d2412" repeat={[1, 1]} roughness={0.8} />
    </mesh>
  </group>
);

/** Alarm clock with two bells (physical 3D prop) */
const AlarmClockProp: React.FC<{position: [number, number, number]; scale?: number}> = ({position, scale = 1}) => (
  <group position={position} scale={scale}>
    <mesh castShadow>
      <cylinderGeometry args={[0.55, 0.55, 0.22, 20]} />
      <NoiseMaterial kind="metal" color="#c92a2a" metalness={0.4} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0, 0.13]}>
      <cylinderGeometry args={[0.44, 0.44, 0.03, 20]} />
      <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.17]} rotation={[0, 0, -2.2]}>
      <boxGeometry args={[0.05, 0.34, 0.02]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.17]} rotation={[0, 0, 0.6]}>
      <boxGeometry args={[0.05, 0.27, 0.02]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    {[-0.42, 0.42].map((x, i) => (
      <mesh key={i} position={[x, 0.62, 0]} castShadow>
        <sphereGeometry args={[0.17, 10, 10]} />
        <NoiseMaterial kind="metal" color="#e9c46a" metalness={0.7} roughness={0.3} />
      </mesh>
    ))}
  </group>
);

/** Drawer cabinet with a stack of unsent birthday cards (physical 3D prop) */
const CardDrawerProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.0, 0]} castShadow>
      <boxGeometry args={[3.2, 2.0, 1.4]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.45, 0.75]} rotation={[0.5, 0, 0]} castShadow>
      <boxGeometry args={[2.9, 0.12, 1.1]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} roughness={0.8} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <mesh key={i} position={[-0.7 + (i % 3) * 0.7, 2.12 + Math.floor(i / 3) * 0.09, 0.15]} rotation={[0, (i % 3) * 0.15 - 0.15, 0]} castShadow>
        <boxGeometry args={[0.85, 0.05, 0.6]} />
        <NoiseMaterial kind="stucco" color={i === 5 ? '#ffe066' : i % 2 === 0 ? '#dbeafe' : '#ffe8cc'} repeat={[1, 1]} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Simple bed (physical 3D prop) */
const BedProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.5, 4.6]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 3]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.95, 0.1]} castShadow receiveShadow>
      <boxGeometry args={[2.35, 0.42, 4.2]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.05, 0.85]} castShadow>
      <boxGeometry args={[2.42, 0.3, 2.4]} />
      <NoiseMaterial kind="stucco" color="#ffa8c5" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Wall calendar + wall clock pair (physical 3D props) */
const WallClockProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.85, 0.85, 0.14, 22]} />
      <NoiseMaterial kind="wood" color="#343a40" repeat={[1, 1]} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.72, 22]} />
      <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0, 0.13]} rotation={[0, 0, -0.2]}>
      <boxGeometry args={[0.07, 0.6, 0.03]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.13]} rotation={[0, 0, Math.PI / 2 + 0.1]}>
      <boxGeometry args={[0.07, 0.5, 0.03]} />
      <NoiseMaterial kind="stucco" color="#c92a2a" repeat={[1, 1]} roughness={0.8} />
    </mesh>
  </group>
);

/** Inline room: floor, back wall, side wall (interior set) */
const RoomSet: React.FC<{warm?: boolean; hospital?: boolean}> = ({warm = false, hospital = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[26, 0.1, 20]} />
      <NoiseMaterial kind="wood" color={hospital ? '#8fa3b5' : warm ? '#8a6844' : '#6d7c8f'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5, -6]} receiveShadow>
      <boxGeometry args={[26, 10, 0.4]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#e3edf5' : warm ? '#e9dcc3' : '#cfd8e3'} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-9, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 20]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#cfdde9' : '#dccdb0'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <pointLight position={[0, 6.5, 2]} color={warm ? '#ffd9a0' : '#d6ebff'} intensity={36} distance={30} />
  </group>
);

/** Small glowing phone (physical 3D prop) */
const PhoneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.62, 1.05, 0.1]} />
      <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.1, 0.06]}>
      <boxGeometry args={[0.5, 0.72, 0.03]} />
      <meshStandardMaterial color="#ffe066" emissive="#fab005" emissiveIntensity={1.3} />
    </mesh>
    <mesh position={[0, -0.32, 0.06]}>
      <boxGeometry args={[0.5, 0.14, 0.03]} />
      <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={1.1} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "The Birthday Thief" (R29)
 * One shot per beat; boundaries are the exact beatTimings startFrames from
 * src/data/birthday-thief-cues.json. Law device = the physical birthday cake
 * at midnight plus the glowing year-wisp that travels between people, and
 * Mr. Parks labelled alarm clock / unsent cards. Max plays Ren (the hero).
 */
export const BirthdayThiefShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inTown = (frame >= 351 && frame < 574) || (frame >= 933 && frame < 1329) || frame >= 2777;

  let mood: TownMood = 'night';
  if (frame >= 351 && frame < 574) mood = 'day';
  else if (frame >= 933 && frame < 1329) mood = 'day';
  else if (frame >= 2777) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 176) {
    // Shot 1 (hook_1): Midnight cake — a year of light drains from a sleeping stranger to Ren
    const t = frame / 176;
    cam = {pos: [lerp(-3.2, -2.4, t), 4.2, lerp(6.2, 5.2, t)], lookAt: [0.4, 2.8, -3.4], fov: 47};
  } else if (frame < 351) {
    // Shot 2 (hook_2): A family birthday table — midnight passes and nothing is taken
    const t = (frame - 176) / 175;
    cam = {pos: [lerp(2.8, 2.0, t), 4.5, lerp(7.0, 6.0, t)], lookAt: [0, 3.0, -3.4], fov: 49};
  } else if (frame < 574) {
    // Shot 3 (world_1): Ren the street musician plays in the plaza, paper crown, strangers around
    const t = (frame - 351) / 223;
    cam = {pos: [lerp(-4.2, -3.0, t), 4.6, lerp(7.4, 6.4, t)], lookAt: [-2.6, 3.3, -6.0], fov: 49};
  } else if (frame < 706) {
    // Shot 4 (world_2): Six calendar pages on the wall — six birthdays away, six years taken
    const t = (frame - 574) / 132;
    cam = {pos: [lerp(1.6, 1.0, t), lerp(4.9, 4.4, t), lerp(3.0, 2.2, t)], lookAt: [0.2, 4.2, -5.6], fov: 44};
  } else if (frame < 933) {
    // Shot 5 (stakes_1): Ren stares at his phone — Moms messages short, Hanas a single cake glyph
    const t = (frame - 706) / 227;
    cam = {pos: [lerp(-1.4, -1.0, t), 4.0, lerp(2.6, 1.9, t)], lookAt: [-1.5, 3.2, -3.2], fov: 44};
  } else if (frame < 1113) {
    // Shot 6 (stakes_2): Funeral-quiet street — Ren sees Mr. Park, far older than he should be
    const t = (frame - 933) / 180;
    cam = {pos: [lerp(-6.5, -5.2, t), 4.5, lerp(7.2, 6.4, t)], lookAt: [2.5, 3.2, -6.1], fov: 49};
  } else if (frame < 1329) {
    // Shot 7 (stakes_3): Neighbours joke at the fence; push-in on Ren as the math lands
    const t = (frame - 1113) / 216;
    cam = {pos: [lerp(-3.8, -2.6, t), 4.2, lerp(4.8, 3.4, t)], lookAt: [-3.0, 3.5, -5.6], fov: 45};
  } else if (frame < 1539) {
    // Shot 8 (climax_1): Flashback — Parks kitchen at midnight, his alarm set, the wisp leaves him
    const t = (frame - 1329) / 210;
    cam = {pos: [lerp(2.6, 1.9, t), 4.2, lerp(5.4, 4.6, t)], lookAt: [0.4, 3.0, -3.6], fov: 46};
  } else if (frame < 1717) {
    // Shot 9 (climax_2): Ren opens the drawer — six unsent cards, the last one in gold paper
    const t = (frame - 1539) / 178;
    cam = {pos: [lerp(-1.8, -1.2, t), lerp(4.7, 4.1, t), lerp(3.0, 2.2, t)], lookAt: [-0.4, 2.4, -3.4], fov: 44};
  } else if (frame < 1928) {
    // Shot 10 (climax_3): Hospital — tilt from the circled birthday calendar down to Park in bed
    const t = (frame - 1717) / 211;
    cam = {pos: [lerp(2.8, 2.2, t), lerp(5.5, 4.4, t), lerp(5.8, 4.8, t)], lookAt: [1.0, lerp(4.6, 2.6, t), -4.2], fov: 47};
  } else if (frame < 2033) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — Park on the phone, gruff: Dont come home for an alarm clock
    const t = (frame - 1928) / 105;
    cam = {pos: [lerp(-1.2, -1.6, t), 4.0, lerp(2.0, 1.4, t)], lookAt: [-2.2, 3.5, -3.2], fov: 43};
  } else if (frame < 2219) {
    // Shot 12 (twist_1): Ren looks up at the hospital wall clock — midnight is coming for Park
    const t = (frame - 2033) / 186;
    cam = {pos: [lerp(-1.6, -1.1, t), lerp(4.2, 4.6, t), lerp(2.8, 2.0, t)], lookAt: [0.6, lerp(3.4, 4.8, t), -5.4], fov: 44};
  } else if (frame < 2446) {
    // Shot 13 (twist_2): Town hall desk at 11:58 — the pen signs, the clerk stamps, Park watches
    const t = (frame - 2219) / 227;
    cam = {pos: [lerp(2.4, 1.7, t), lerp(4.8, 4.2, t), lerp(4.2, 3.4, t)], lookAt: [0, 2.3, -3.4], fov: 45};
  } else if (frame < 2623) {
    // Shot 14 (finale_1): Midnight in the hospital room — the whole family, Park holding the pen high
    const t = (frame - 2446) / 177;
    cam = {pos: [lerp(-3.0, -2.0, t), 4.5, lerp(6.8, 5.8, t)], lookAt: [0.6, 3.0, -4.0], fov: 49};
  } else if (frame < 2777) {
    // Shot 15 (finale_2): Quiet dawn — family asleep in chairs, Ren watching the sunrise window
    const t = (frame - 2623) / 154;
    cam = {pos: [lerp(2.6, 3.6, t), lerp(4.6, 5.2, t), lerp(6.4, 7.6, t)], lookAt: [0.4, 2.8, -4.2], fov: 50};
  } else {
    // Shot 16 (finale_3): Spring golden wide — Parks 80th on the porch, Ren playing beside him
    const t = (frame - 2777) / Math.max(1, BIRTHDAY_THIEF_DURATION - 2777);
    cam = {pos: [lerp(-1.6, -0.6, t), lerp(5.4, 6.0, t), lerp(9.2, 11.0, t)], lookAt: [0, 3.4, -7.2], fov: 51};
  }

  const wispHook = interpolate(frame, [30, 160], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wispPark = interpolate(frame, [1380, 1520], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const renFace: FaceId = frame < 706 ? 'calmSmile' : frame < 933 ? 'neutral' : frame < 1113 ? 'shocked' : frame < 1329 ? 'confused' : frame < 2033 ? 'crying' : frame < 2446 ? 'calmSmile' : 'happy';
  const parkFace: FaceId = frame < 1928 ? 'calmSmile' : frame < 2033 ? 'calmSmile' : frame < 2623 ? 'bigSmile' : 'laugh';
  const parkPose: PoseName = frame < 1717 ? 'idle' : frame < 2446 ? 'idle' : 'wave';

  return (
    <AbsoluteFill style={{backgroundColor: inTown ? '#0b1026' : '#141a26'}}>
      <Audio src={staticFile('audio/birthday-thief.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inTown ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {frame >= 351 && frame < 574 && (
              <>
                <GuitarProp position={[-3.9, 0.2, -5.2]} rotY={0.5} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="happy" skinColor="#F2CCA8" pose="talk" position={[-2.6, 0.2, -6.0]} />
                <CakeProp position={[0.6, 0.2, -5.0]} candles={3} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="laugh" skinColor="#D9A173" pose="wave" phaseOffset={0.7} position={[3.2, 0.2, -6.0]} rotation={[0, -0.4, 0]} />
              </>
            )}
            {frame >= 933 && frame < 1113 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="idle" position={[-4.6, 0.2, -3.2]} rotation={[0, 0.7, 0]} />
                <GuitarProp position={[-5.8, 0.2, -2.4]} rotY={-0.4} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="calmSmile" skinColor="#F5DEC9" pose="idle" phaseOffset={0.6} position={[3.2, 0.2, -6.1]} rotation={[0, -0.3, 0]} />
                <mesh position={[3.9, 1.6, -5.2]} rotation={[0, 0, 0.5]} castShadow>
                  <cylinderGeometry args={[0.06, 0.06, 3.0, 8]} />
                  <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 2]} roughness={0.8} />
                </mesh>
              </>
            )}
            {frame >= 1113 && frame < 1329 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[-3.0, 0.2, -4.4]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="laugh" skinColor="#C68659" pose="talk" phaseOffset={0.5} position={[0.4, 0.2, -6.1]} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="smug" skinColor="#F5DEC9" pose="wave" phaseOffset={1.1} position={[3.8, 0.2, -6.1]} rotation={[0, -0.4, 0]} />
              </>
            )}
            {frame >= 2777 && (
              <>
                <mesh position={[0, 1.35, -5.2]} castShadow receiveShadow>
                  <boxGeometry args={[5.0, 0.22, 2.4]} />
                  <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
                </mesh>
                <CakeProp position={[0, 1.46, -5.2]} candles={7} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="laugh" skinColor="#F5DEC9" pose="wave" position={[-3.4, 0.2, -6.0]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose="talk" phaseOffset={0.4} position={[3.4, 0.2, -6.0]} rotation={[0, -0.4, 0]} />
                <GuitarProp position={[4.8, 0.2, -5.2]} rotY={-0.5} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="happy" skinColor="#E6B891" pose="wave" scale={0.72} phaseOffset={1.0} position={[0.2, 0.2, -2.2]} />
              </>
            )}
          </>
        ) : (
          <>
            <RoomSet warm={frame >= 176 && frame < 574} hospital={frame >= 1717} />

            {/* Shot 1: midnight cake, sleeping stranger, the wisp travels */}
            {frame < 176 && (
              <>
                <mesh position={[0.4, 1.3, -3.4]} castShadow>
                  <boxGeometry args={[3.4, 0.2, 2.0]} />
                  <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} roughness={0.8} />
                </mesh>
                <CakeProp position={[0.4, 1.4, -3.4]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="closedSmile" skinColor="#F2CCA8" pose="idle" position={[-2.8, 0, -3.2]} rotation={[0, 0.5, 0]} />
                <BedProp position={[4.6, 0, -4.6]} rotY={-0.2} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="closedSmile" skinColor="#F5DEC9" pose="idle" phaseOffset={0.8} position={[4.6, 0.55, -4.8]} rotation={[-0.3, 0, 0]} />
                <YearWispProp from={[4.6, 4.6, -4.8]} to={[-2.8, 4.6, -3.2]} progress={wispHook} />
              </>
            )}

            {/* Shot 2: family table, nothing taken */}
            {frame >= 176 && frame < 351 && (
              <>
                <mesh position={[0, 1.3, -3.4]} castShadow receiveShadow>
                  <boxGeometry args={[5.4, 0.2, 2.4]} />
                  <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
                </mesh>
                <CakeProp position={[0, 1.4, -3.4]} candles={6} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="happy" skinColor="#F5DEC9" pose="wave" position={[-3.4, 0, -3.4]} rotation={[0, 0.5, 0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="bigSmile" skinColor="#E6B891" pose="wave" phaseOffset={0.6} position={[0, 0, -5.6]} rotation={[0, Math.PI, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="laugh" skinColor="#D9A173" pose="wave" scale={0.72} phaseOffset={1.1} position={[3.4, 0, -3.4]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {/* Shot 4: six calendar pages */}
            {frame >= 574 && frame < 706 && (
              <>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <mesh key={i} position={[-3.2 + i * 1.3, 4.4 - (i % 2) * 0.25, -5.72]} rotation={[0, 0, (i % 3) * 0.05 - 0.05]} castShadow>
                    <boxGeometry args={[1.05, 1.35, 0.05]} />
                    <NoiseMaterial kind="stucco" color={i === 5 ? '#ffe066' : '#fffdf2'} repeat={[1, 1]} roughness={0.9} />
                  </mesh>
                ))}
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="idle" position={[0.2, 0, -3.0]} rotation={[0, 0.1, 0]} />
              </>
            )}

            {/* Shot 5: Ren and his phone */}
            {frame >= 706 && frame < 933 && (
              <>
                <PhoneProp position={[-0.6, 2.2, -2.5]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={renFace} skinColor="#F2CCA8" pose="idle" position={[-1.5, 0, -3.2]} rotation={[0, 0.35, 0]} />
                <GuitarProp position={[2.2, 0, -4.6]} rotY={-0.6} />
              </>
            )}

            {/* Shot 8: Park's midnight alarm */}
            {frame >= 1329 && frame < 1539 && (
              <>
                <mesh position={[0.4, 1.3, -3.6]} castShadow>
                  <boxGeometry args={[3.6, 0.2, 2.0]} />
                  <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} roughness={0.8} />
                </mesh>
                <group position={[0.4, 1.95, -3.6]} rotation={[Math.PI / 2, 0, 0]}>
                  <AlarmClockProp position={[0, 0, 0]} scale={1.15} />
                </group>
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="calmSmile" skinColor="#F5DEC9" pose="idle" position={[0.4, 0, -5.0]} rotation={[0, Math.PI, 0]} />
                <YearWispProp from={[0.4, 4.4, -5.0]} to={[5.5, 5.0, -2.0]} progress={wispPark} />
              </>
            )}

            {/* Shot 9: the drawer of unsent cards */}
            {frame >= 1539 && frame < 1717 && (
              <>
                <CardDrawerProp position={[0.2, 0, -3.8]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="point" position={[-2.9, 0, -2.8]} rotation={[0, 0.6, 0]} />
              </>
            )}

            {/* Shots 10-15: hospital */}
            {frame >= 1717 && frame < 2777 && (
              <>
                <BedProp position={[1.6, 0, -4.4]} rotY={0.15} />
                <WallClockProp position={[frame >= 2219 && frame < 2446 ? -4.4 : 0.6, 4.9, -5.68]} />
                <RobloxSeedCharacter outfit="Hospital_Patient" hair={null} face={parkFace} skinColor="#F5DEC9" pose={parkPose} position={[1.6, 0.55, -4.6]} rotation={[-0.3, 0, 0]} />
                {frame < 2219 && (
                  <>
                    <PhoneProp position={[-1.3, 2.3, -2.4]} />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={renFace} skinColor="#F2CCA8" pose="talk" position={[-2.2, 0, -3.2]} rotation={[0, 0.5, 0]} />
                  </>
                )}
                {frame >= 2219 && frame < 2446 && (
                  <>
                    <mesh position={[0, 1.35, -3.4]} castShadow receiveShadow>
                      <boxGeometry args={[4.6, 0.2, 2.2]} />
                      <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 1.55, -3.4]} rotation={[-0.15, 0, 0]} castShadow>
                      <boxGeometry args={[1.7, 0.06, 1.15]} />
                      <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} roughness={0.9} />
                    </mesh>
                    <mesh position={[0.5, 1.72, -3.2]} castShadow>
                      <sphereGeometry args={[0.16, 10, 10]} />
                      <NoiseMaterial kind="metal" color="#c92a2a" metalness={0.4} roughness={0.4} />
                    </mesh>
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="calmSmile" skinColor="#F2CCA8" pose="point" position={[-2.9, 0, -3.0]} rotation={[0, 0.6, 0]} />
                    <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Bacon_Brown" face="neutral" skinColor="#E6B891" pose="idle" phaseOffset={0.7} position={[3.4, 0, -3.4]} rotation={[0, -0.6, 0]} />
                  </>
                )}
                {frame >= 2446 && (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="happy" skinColor="#F5DEC9" pose="wave" position={[-3.6, 0, -3.6]} rotation={[0, 0.6, 0]} />
                    <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="bigSmile" skinColor="#E6B891" pose="wave" scale={0.72} phaseOffset={0.8} position={[-0.9, 0, -1.6]} rotation={[0, 0.3, 0]} />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="happy" skinColor="#F2CCA8" pose="idle" phaseOffset={0.3} position={[4.9, 0, -2.6]} rotation={[0, -0.7, 0]} />
                  </>
                )}
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
