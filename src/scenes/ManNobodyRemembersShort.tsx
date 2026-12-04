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
import cuesData from '../data/the-man-nobody-remembers-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const MAN_NOBODY_REMEMBERS_DURATION = cuesData.durationInFrames;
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

/** One glowing footprint disc lying flat on the ground (physical law prop) */
const FootprintProp: React.FC<{
  position: [number, number, number];
  color?: string;
  intensity?: number;
  rotY?: number;
}> = ({position, color = '#ffd43b', intensity = 1.6, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.34, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} />
    </mesh>
    <mesh position={[0.05, 0, -0.42]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.13, 10]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} />
    </mesh>
  </group>
);

/** A short trail of glowing footprints (physical law prop) */
const FootprintTrailProp: React.FC<{
  position: [number, number, number];
  color?: string;
  intensity?: number;
  count?: number;
  spacing?: number;
}> = ({position, color = '#ffd43b', intensity = 1.6, count = 5, spacing = 0.95}) => (
  <group position={position}>
    {Array.from({length: count}).map((_, i) => (
      <FootprintProp
        key={i}
        position={[(i % 2 === 0 ? -0.28 : 0.28), 0.03, -i * spacing]}
        color={color}
        intensity={intensity * (1 - i * 0.1)}
        rotY={i % 2 === 0 ? 0.15 : -0.15}
      />
    ))}
  </group>
);

/** Simple park bench (physical prop) */
const BenchProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.9, 0]} castShadow>
      <boxGeometry args={[3.4, 0.18, 0.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.75, -0.42]} castShadow>
      <boxGeometry args={[3.4, 1.0, 0.16]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[3, 1]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[-1.4, 0.45, 0]} castShadow>
      <boxGeometry args={[0.22, 0.9, 0.7]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[1.4, 0.45, 0]} castShadow>
      <boxGeometry args={[0.22, 0.9, 0.7]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.5} />
    </mesh>
  </group>
);

/** Front door with frame and a small porch roof (physical prop) */
const PorchDoorProp: React.FC<{position: [number, number, number]; openAmount?: number}> = ({
  position,
  openAmount = 0,
}) => (
  <group position={position}>
    <mesh position={[0, 2.6, 0]} castShadow>
      <boxGeometry args={[2.2, 5.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[1, 3]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <group position={[-1.05, 2.6, 0.35]} rotation={[0, -openAmount * 0.9, 0]}>
      <mesh position={[1.0, 0, 0]} castShadow>
        <boxGeometry args={[2.0, 5.0, 0.16]} />
        <NoiseMaterial kind="wood" color="#5c3317" repeat={[1, 3]} bumpScale={0.07} roughness={0.8} />
      </mesh>
    </group>
    <mesh position={[0, 5.6, 0.9]} castShadow>
      <boxGeometry args={[4.6, 0.22, 2.6]} />
      <NoiseMaterial kind="roof" color="#8a3324" repeat={[3, 2]} bumpScale={0.09} roughness={0.9} />
    </mesh>
    <mesh position={[-2.1, 2.7, 1.9]} castShadow>
      <cylinderGeometry args={[0.12, 0.12, 5.4, 8]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 3]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[2.1, 2.7, 1.9]} castShadow>
      <cylinderGeometry args={[0.12, 0.12, 5.4, 8]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 3]} bumpScale={0.06} roughness={0.85} />
    </mesh>
  </group>
);

/** Thin walking cane leaning prop (physical prop) */
const CaneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0.18, 0, 0.12]}>
    <mesh position={[0, 1.5, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 3.0, 8]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 3]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0.18, 3.0, 0]} castShadow>
      <torusGeometry args={[0.2, 0.06, 8, 14, Math.PI]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
  </group>
);

/** Small notebook + thermos Max carries to the porch (physical props) */
const NotebookProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.35, 0]} castShadow>
      <boxGeometry args={[0.9, 0.7, 0.14]} />
      <NoiseMaterial kind="stucco" color="#fff9db" repeat={[1, 1]} bumpScale={0.03} roughness={0.8} />
    </mesh>
    <mesh position={[0.85, 0.55, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.14, 1.1, 10]} />
      <NoiseMaterial kind="metal" color="#74c0fc" metalness={0.6} roughness={0.35} />
    </mesh>
  </group>
);

/** Simple kitchen interior: floor, back wall, side wall, table and window glow */
const KitchenRoom: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <group>
    <ambientLight intensity={0.75} />
    <pointLight position={[0, 7, 3]} intensity={55} distance={26} color="#ffe8cc" />
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[26, 0.1, 18]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[6, 4]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5, -6]} receiveShadow>
      <boxGeometry args={[26, 10, 0.4]} />
      <NoiseMaterial kind="stucco" color="#f1e3c6" repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-9, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 18]} />
      <NoiseMaterial kind="stucco" color="#e6d3ae" repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[3.5, 2.0, -5.6]} castShadow>
      <boxGeometry args={[5.2, 0.25, 2.2]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[1.2, 1.0, -5.6]} castShadow>
      <boxGeometry args={[0.25, 2.0, 1.8]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[5.8, 1.0, -5.6]} castShadow>
      <boxGeometry args={[0.25, 2.0, 1.8]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[-3.5, 5.6, -5.75]}>
      <boxGeometry args={[3.4, 3.6, 0.1]} />
      <meshStandardMaterial color="#ffe9a8" emissive="#ffdf7e" emissiveIntensity={0.9} />
    </mesh>
    {children}
  </group>
);

/**
 * Roblox Short: "The Man Nobody Remembers" (R06)
 * Law device: glowing footprints lying flat on the ground as physical props.
 * One shot per beat; boundaries are the exact beatTimings startFrames from
 * src/data/the-man-nobody-remembers-cues.json (5,140,302,553,780,967,1179,
 * 1277,1533,1666,1897,2090,2234,2448).
 */
export const ManNobodyRemembersShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inKitchen = (frame >= 1179 && frame < 1277) || (frame >= 1533 && frame < 1666);

  let mood: TownMood = 'golden';
  if (frame >= 140 && frame < 967) mood = 'night';
  else if (frame >= 967 && frame < 1179) mood = 'day';
  else if (frame >= 1277 && frame < 1533) mood = 'golden';
  else if (frame >= 1666 && frame < 1897) mood = 'day';
  else if (frame >= 1897) mood = 'night';
  if (frame < 140) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.6, -6.2], fov: 48};

  if (frame < 140) {
    // Shot 1 (hook_1): Evening street, glowing trails behind every walker
    const t = frame / 140;
    cam = {pos: [lerp(-2.2, 0.4, t), lerp(5.4, 4.8, t), lerp(8.0, 6.2, t)], lookAt: [0, 3.4, -6.2], fov: 49};
  } else if (frame < 302) {
    // Shot 2 (hook_2): Bench where the last old footprints flicker out, Max watching
    const t = (frame - 140) / 162;
    cam = {pos: [lerp(1.4, 0.6, t), 4.3, lerp(3.4, 2.4, t)], lookAt: [-1.2, 2.6, -6.0], fov: 45};
  } else if (frame < 553) {
    // Shot 3 (world_1): Ferris porch at night, only a faint ring of prints left
    const t = (frame - 302) / 251;
    cam = {pos: [lerp(-13.2, -14.2, t), 4.6, lerp(6.4, 5.2, t)], lookAt: [-14.8, 3.2, -6.2], fov: 48};
  } else if (frame < 780) {
    // Shot 4 (stakes_1): Day - kids hurry past the gate, Max crosses away
    const t = (frame - 553) / 227;
    cam = {pos: [lerp(-16.5, -14.8, t), 4.7, lerp(7.6, 6.6, t)], lookAt: [-14.6, 3.2, -5.6], fov: 49};
  } else if (frame < 967) {
    // Shot 5 (stakes_2): Midnight - the faintest porch ring, one print missing
    const t = (frame - 780) / 187;
    cam = {pos: [lerp(-12.8, -13.8, t), 4.2, lerp(5.4, 4.4, t)], lookAt: [-14.8, 2.8, -6.2], fov: 46};
  } else if (frame < 1179) {
    // Shot 6 (clues_1): School crossing - one old pair blazes steady gold
    const t = (frame - 967) / 212;
    cam = {pos: [lerp(1.6, 0.8, t), lerp(4.4, 3.8, t), lerp(4.2, 3.2, t)], lookAt: [0, 2.4, -6.0], fov: 46};
  } else if (frame < 1277) {
    // Shot 7 (clues_2): Kitchen interior - Mom goes quiet, dish in hand
    const t = (frame - 1179) / 98;
    cam = {pos: [lerp(1.8, 1.0, t), 4.4, lerp(4.6, 3.8, t)], lookAt: [-1.6, 3.6, -4.6], fov: 44};
  } else if (frame < 1533) {
    // Shot 8 (twist_1): ACTIVE SPEAKER Mom (flashback crossing) - MCU on Mom telling it
    const t = (frame - 1277) / 256;
    cam = {pos: [lerp(-2.4, -3.0, t), 4.5, lerp(1.8, 1.0, t)], lookAt: [-4.2, 3.7, -6.0], fov: 44};
  } else if (frame < 1666) {
    // Shot 9 (twist_2): ACTIVE SPEAKER Mom - kitchen MCU, eyes wet at the memory
    const t = (frame - 1533) / 133;
    cam = {pos: [lerp(0.8, 0.2, t), 4.3, lerp(3.6, 2.8, t)], lookAt: [-1.6, 3.7, -4.6], fov: 44};
  } else if (frame < 1897) {
    // Shot 10 (climax_1): Council at City Hall steps - Mayor raises the plan
    const t = (frame - 1666) / 231;
    cam = {pos: [lerp(2.0, 0.8, t), lerp(5.4, 5.0, t), lerp(2.0, 0.6, t)], lookAt: [0, 4.2, -10.4], fov: 46};
  } else if (frame < 2090) {
    // Shot 11 (climax_2): ACTIVE SPEAKER Max - knocking on the door nobody knocks on
    const t = (frame - 1897) / 193;
    cam = {pos: [lerp(-12.6, -13.2, t), 4.4, lerp(2.2, 1.4, t)], lookAt: [-14.8, 3.7, -6.0], fov: 44};
  } else if (frame < 2234) {
    // Shot 12 (climax_3): Porch at dusk - Ferris alive again, Max writing furiously
    const t = (frame - 2090) / 144;
    cam = {pos: [lerp(-11.8, -12.8, t), 4.5, lerp(3.4, 2.6, t)], lookAt: [-14.6, 3.4, -6.2], fov: 47};
  } else if (frame < 2448) {
    // Shot 13 (finale_1): Night - old footprints flare back to life down the street
    const t = (frame - 2234) / 214;
    cam = {pos: [lerp(-6.0, -9.0, t), lerp(5.2, 5.8, t), lerp(7.4, 8.0, t)], lookAt: [-13.5, 2.6, -6.2], fov: 50};
  } else {
    // Shot 14 (finale_2): ACTIVE SPEAKER Max - walking the bright street with Ferris
    const t = (frame - 2448) / Math.max(1, MAN_NOBODY_REMEMBERS_DURATION - 2448);
    cam = {pos: [lerp(-9.5, -11.5, t), 4.4, lerp(3.2, 2.2, t)], lookAt: [-13.8, 3.4, -6.0], fov: 45};
  }

  const fadeOut = interpolate(frame, [215, 285], [1.5, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const doorOpen = interpolate(frame, [1960, 2010], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const porchBrighten = interpolate(frame, [2090, 2200], [0.35, 1.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const relight = interpolate(frame, [2234, 2420], [0.25, 1.8], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const walkX = lerp(-11.5, -15.5, Math.max(0, Math.min(1, (frame - 2448) / 182)));

  const ferrisFace: FaceId = frame < 1897 ? 'neutral' : frame < 2090 ? 'shocked' : frame < 2234 ? 'happy' : 'calmSmile';
  const ferrisPose: PoseName = frame < 2090 ? 'idle' : frame < 2234 ? 'talk' : 'walk';

  return (
    <AbsoluteFill style={{backgroundColor: inKitchen ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/the-man-nobody-remembers.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inKitchen ? (
          <KitchenRoom>
            {/* Mom - frozen mid-task, remembering (shots 7 and 9) */}
            <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face={frame < 1277 ? 'confused' : 'calmSmile'} skinColor="#F2CCA8" pose="idle" position={[-1.6, 0, -4.4]} rotation={[0, 0.2, 0]} />
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 1277 ? 'confused' : 'happy'} skinColor="#F2CCA8" pose={frame < 1277 ? 'talk' : 'idle'} position={[1.9, 0, -4.2]} rotation={[0, -0.3, 0]} />
            <mesh position={[-1.0, 2.2, -4.6]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 0.08, 14]} />
              <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
            </mesh>
          </KitchenRoom>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {frame < 140 && (
              <>
                <FootprintTrailProp position={[-3.4, 0.2, -3.4]} color="#ff8fab" intensity={2.0} count={6} />
                <FootprintTrailProp position={[0.2, 0.2, -3.0]} color="#ffd43b" intensity={1.7} count={5} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="bigSmile" skinColor="#F5DEC9" pose="walk" position={[-3.4, 0.2, -6.2]} rotation={[0, 0.2, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="happy" skinColor="#F2CCA8" pose="walk" phaseOffset={0.7} position={[0.4, 0.2, -6.0]} rotation={[0, -0.15, 0]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="walk" phaseOffset={1.4} position={[4.2, 0.2, -6.2]} rotation={[0, -0.3, 0]} />
              </>
            )}

            {frame >= 140 && frame < 302 && (
              <>
                <BenchProp position={[-2.6, 0.2, -6.4]} />
                <FootprintProp position={[-0.6, 0.22, -5.4]} intensity={fadeOut} />
                <FootprintProp position={[0.5, 0.22, -5.9]} intensity={fadeOut * 0.7} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="tired" skinColor="#F2CCA8" pose="idle" position={[2.2, 0.2, -5.8]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {frame >= 302 && frame < 553 && (
              <>
                <PorchDoorProp position={[-14.8, 0.2, -7.6]} />
                <FootprintTrailProp position={[-14.8, 0.2, -4.6]} color="#ffe9a8" intensity={0.4} count={4} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="neutral" skinColor="#F5DEC9" pose="sit" position={[-14.8, 0.2, -5.6]} rotation={[0, 0.1, 0]} />
                <CaneProp position={[-13.4, 0.2, -5.4]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[-10.6, 0.2, 5.6]} rotation={[0, Math.PI - 0.4, 0]} />
              </>
            )}

            {frame >= 553 && frame < 780 && (
              <>
                <PorchDoorProp position={[-14.8, 0.2, -7.6]} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="hmph" skinColor="#F5DEC9" pose="idle" position={[-14.8, 0.2, -6.9]} rotation={[0, 0.3, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="scared" skinColor="#F2CCA8" pose="walk" position={[-17.6, 0.2, 5.9]} rotation={[0, Math.PI / 2, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="walk" phaseOffset={0.8} position={[-11.8, 0.2, 6.1]} rotation={[0, Math.PI / 2 - 0.2, 0]} />
              </>
            )}

            {frame >= 780 && frame < 967 && (
              <>
                <PorchDoorProp position={[-14.8, 0.2, -7.6]} />
                <FootprintTrailProp position={[-14.8, 0.2, -4.6]} color="#ffe9a8" intensity={0.3} count={3} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" position={[-10.8, 0.2, 5.8]} rotation={[0, Math.PI - 0.3, 0]} />
              </>
            )}

            {frame >= 967 && frame < 1179 && (
              <>
                <FootprintProp position={[0, 0.24, -6.0]} color="#ffd43b" intensity={2.6} />
                <FootprintProp position={[0.7, 0.24, -6.5]} color="#ffd43b" intensity={2.6} />
                <FootprintTrailProp position={[3.6, 0.2, -3.6]} color="#a5d8ff" intensity={0.8} count={4} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" position={[-2.9, 0.2, -5.6]} rotation={[0, 0.6, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="simple" skinColor="#E6B891" pose="walk" phaseOffset={1.1} position={[3.8, 0.2, -6.1]} rotation={[0, -0.2, 0]} />
              </>
            )}

            {frame >= 1277 && frame < 1533 && (
              <>
                {/* Flashback crossing told by Mom: young Ferris holding kids' hands */}
                <FootprintTrailProp position={[-1.2, 0.2, -3.4]} color="#ffd43b" intensity={2.0} count={6} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="happy" skinColor="#F5DEC9" pose="walk" position={[-4.2, 0.2, -6.0]} rotation={[0, 0.25, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="happy" skinColor="#F2CCA8" pose="walk" scale={0.72} phaseOffset={0.5} position={[-1.4, 0.2, -6.1]} rotation={[0, 0.1, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="bigSmile" skinColor="#E6B891" pose="walk" scale={0.72} phaseOffset={1.2} position={[1.6, 0.2, -6.0]} rotation={[0, -0.1, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="calmSmile" skinColor="#F2CCA8" pose="talk" position={[-7.6, 0.2, 5.9]} rotation={[0, Math.PI - 0.3, 0]} />
              </>
            )}

            {frame >= 1666 && frame < 1897 && (
              <>
                <RobloxSeedCharacter outfit="Mayor_Tuxedo" hair="Bacon_Brown" face="smug" skinColor="#F5DEC9" pose="point" position={[0, 1.0, -10.4]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="idle" position={[3.6, 0.2, -6.4]} rotation={[0, -0.4, 0]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="neutral" skinColor="#E6B891" pose="idle" phaseOffset={0.6} position={[-3.6, 0.2, -6.4]} rotation={[0, 0.4, 0]} />
                <mesh position={[2.8, 3.4, -9.6]} castShadow>
                  <boxGeometry args={[2.4, 1.7, 0.1]} />
                  <NoiseMaterial kind="stucco" color="#e7f5ff" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>
              </>
            )}

            {frame >= 1897 && frame < 2234 && (
              <>
                <PorchDoorProp position={[-14.8, 0.2, -7.6]} openAmount={doorOpen} />
                <FootprintTrailProp position={[-14.8, 0.2, -4.4]} color="#ffe9a8" intensity={porchBrighten} count={4} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face={ferrisFace} skinColor="#F5DEC9" pose={ferrisPose} position={[-14.6, 0.2, -6.8]} rotation={[0, 0.35, 0]} />
                <CaneProp position={[-13.2, 0.2, -6.4]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 2090 ? 'happy' : 'bigSmile'} skinColor="#F2CCA8" pose={frame < 2090 ? 'talk' : 'idle'} position={[-11.4, 0.2, -5.9]} rotation={[0, -0.55, 0]} />
                <NotebookProp position={[-11.9, 0.2, -5.2]} />
              </>
            )}

            {frame >= 2234 && frame < 2448 && (
              <>
                <FootprintTrailProp position={[-8.0, 0.2, -3.8]} color="#ffd43b" intensity={relight} count={6} />
                <FootprintTrailProp position={[-12.5, 0.2, -3.8]} color="#ffd43b" intensity={relight * 0.9} count={6} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose="talk" position={[-4.5, 0.2, -6.0]} rotation={[0, 0.3, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="happy" skinColor="#F5DEC9" pose="talk" phaseOffset={0.9} position={[-1.2, 0.2, 5.9]} rotation={[0, Math.PI - 0.2, 0]} />
              </>
            )}

            {frame >= 2448 && (
              <>
                <FootprintTrailProp position={[walkX + 1.2, 0.2, -3.6]} color="#ffd43b" intensity={2.2} count={7} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="calmSmile" skinColor="#F2CCA8" pose="walk" position={[walkX, 0.2, -6.0]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="calmSmile" skinColor="#F5DEC9" pose="walk" phaseOffset={0.6} position={[walkX - 3.4, 0.2, -6.1]} rotation={[0, -0.1, 0]} />
                <CaneProp position={[walkX - 4.3, 0.2, -5.7]} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
