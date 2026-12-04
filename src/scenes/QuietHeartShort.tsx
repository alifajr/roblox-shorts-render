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
import cuesData from '../data/the-girl-with-the-quiet-heart-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const QUIET_HEART_DURATION = cuesData.durationInFrames;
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

/** Flat glowing ring on the ground marking the 3-meter hearing radius (physical law prop) */
const HeartRingProp: React.FC<{position: [number, number, number]; pulse?: number}> = ({
  position,
  pulse = 0,
}) => (
  <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[3.0 + pulse * 0.12, 0.07, 8, 40]} />
      <meshStandardMaterial color="#ff8787" emissive="#fa5252" emissiveIntensity={0.7 + pulse * 1.3} transparent opacity={0.85} />
    </mesh>
    <pointLight position={[0, 1.2, 0]} intensity={3 + pulse * 9} distance={7} color="#ff6b6b" />
  </group>
);

/** Small pulsing heart glow at chest height (physical prop worn on the chest) */
const ChestHeartProp: React.FC<{position: [number, number, number]; rate?: number}> = ({
  position,
  rate = 0,
}) => {
  const frame = useCurrentFrame();
  const beat = 0.75 + Math.abs(Math.sin(frame * (0.08 + rate * 0.22))) * (0.5 + rate * 1.6);
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshStandardMaterial color="#ff6b6b" emissive="#e03131" emissiveIntensity={beat} />
      </mesh>
    </group>
  );
};

/** Old water tower with ladder (physical prop for the fair climax) */
const WaterTowerProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {[-1.8, 1.8].map((x) =>
      [-1.8, 1.8].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 5, z]} castShadow>
          <cylinderGeometry args={[0.22, 0.28, 10, 8]} />
          <NoiseMaterial kind="metal" color="#868e96" metalness={0.5} roughness={0.55} />
        </mesh>
      )),
    )}
    <mesh position={[0, 11.6, 0]} castShadow>
      <cylinderGeometry args={[3.1, 3.1, 3.6, 16]} />
      <NoiseMaterial kind="metal" color="#748ffc" metalness={0.35} roughness={0.6} />
    </mesh>
    <mesh position={[0, 13.9, 0]} castShadow>
      <coneGeometry args={[3.5, 1.4, 16]} />
      <NoiseMaterial kind="roof" color="#495057" repeat={[4, 1]} bumpScale={0.08} roughness={0.9} />
    </mesh>
    <mesh position={[2.6, 5, 1.2]} castShadow>
      <boxGeometry args={[0.14, 10, 0.7]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.55} roughness={0.5} />
    </mesh>
    {[1.2, 2.6, 4.0, 5.4, 6.8, 8.2].map((y) => (
      <mesh key={y} position={[2.6, y, 1.2]} castShadow>
        <boxGeometry args={[0.7, 0.1, 0.12]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.55} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

/** Small low-poly dog (physical prop) */
const DogProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.85, 0]} castShadow>
      <boxGeometry args={[1.5, 0.8, 0.7]} />
      <NoiseMaterial kind="stucco" color="#d9a066" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
    </mesh>
    <mesh position={[0.95, 1.15, 0]} castShadow>
      <boxGeometry args={[0.65, 0.6, 0.6]} />
      <NoiseMaterial kind="stucco" color="#e3b077" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
    </mesh>
    {[-0.5, 0.5].map((x) =>
      [-0.22, 0.22].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.3, z]} castShadow>
          <boxGeometry args={[0.22, 0.6, 0.22]} />
          <NoiseMaterial kind="stucco" color="#c68b4e" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
        </mesh>
      )),
    )}
    <mesh position={[-0.9, 1.15, 0]} rotation={[0, 0, 0.7]} castShadow>
      <boxGeometry args={[0.55, 0.16, 0.16]} />
      <NoiseMaterial kind="stucco" color="#c68b4e" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
    </mesh>
  </group>
);

/** Dining table (physical prop) */
const TableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[7.0, 0.22, 2.8]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[4, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[-3.1, 3.1].map((x) => (
      <mesh key={x} position={[x, 0.75, 0]} castShadow>
        <boxGeometry args={[0.3, 1.5, 2.3]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Hospital bed with bandaged-leg rest (physical prop) */
const HospitalBedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.45, 4.8]} />
      <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.3, 0.1]} castShadow>
      <boxGeometry args={[2.4, 0.4, 4.4]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.45, 0.9]} castShadow>
      <boxGeometry args={[2.45, 0.25, 2.2]} />
      <NoiseMaterial kind="stucco" color="#a5d8ff" repeat={[2, 2]} bumpScale={0.05} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.9, -2.3]} castShadow>
      <boxGeometry args={[2.6, 1.6, 0.25]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.45} roughness={0.5} />
    </mesh>
  </group>
);

/** Interior shell for dining room / hospital room */
const InteriorRoom: React.FC<{hospital?: boolean; children?: React.ReactNode}> = ({
  hospital = false,
  children,
}) => (
  <group>
    <ambientLight intensity={hospital ? 0.7 : 0.8} />
    <pointLight position={[0, 7.5, 3]} intensity={52} distance={27} color={hospital ? '#e7f5ff' : '#ffe8cc'} />
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[28, 0.1, 19]} />
      <NoiseMaterial kind={hospital ? 'concrete' : 'wood'} color={hospital ? '#868e96' : '#8a5a33'} repeat={[6, 4]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5.5, -6.5]} receiveShadow>
      <boxGeometry args={[28, 11, 0.4]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#dbe4e8' : '#f1e3c6'} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-10.5, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 19]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#ccd6da' : '#e6d3ae'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[6.8, 6.4, -6.2]}>
      <cylinderGeometry args={[0.95, 0.95, 0.14, 24]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    {children}
  </group>
);

/**
 * Roblox Short: "The Girl With The Quiet Heart" (R09)
 * Law device: a glowing ring on the ground marking the 3-meter hearing
 * radius plus a small pulsing heart prop at the chest. One shot per beat;
 * boundaries are the exact beatTimings startFrames from
 * src/data/the-girl-with-the-quiet-heart-cues.json (5,137,284,488,741,927,
 * 1068,1248,1437,1597,1811,2037,2243,2420).
 */
export const QuietHeartShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inDining = frame >= 284 && frame < 488;
  const inHospital = frame >= 2243;
  const inInterior = inDining || inHospital;

  let mood: TownMood = 'day';
  if (frame >= 1248 && frame < 1437) mood = 'golden';
  else if (frame >= 1437 && frame < 2243) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.0, 7.4], lookAt: [0, 3.5, -6.2], fov: 48};

  if (frame < 137) {
    // Shot 1 (hook_1): Cafe date on the plaza - his heart thumps inside the ring
    const t = frame / 137;
    cam = {pos: [lerp(-2.2, -0.8, t), 4.7, lerp(7.2, 6.0, t)], lookAt: [-1.6, 3.2, -6.1], fov: 47};
  } else if (frame < 284) {
    // Shot 2 (hook_2): Poker bluff - one heart booms, everyone folds laughing
    const t = (frame - 137) / 147;
    cam = {pos: [lerp(1.8, 0.8, t), 4.7, lerp(6.8, 5.6, t)], lookAt: [1.2, 3.2, -6.1], fov: 46};
  } else if (frame < 488) {
    // Shot 3 (world_1): Family dinner interior - Vera's heart barely a whisper
    const t = (frame - 284) / 204;
    cam = {pos: [lerp(-2.4, -1.2, t), 4.6, lerp(7.4, 6.4, t)], lookAt: [2.6, 3.2, -3.6], fov: 46};
  } else if (frame < 741) {
    // Shot 4 (world_2): Graduation / chess stills - Vera serene, pulse flat
    const t = (frame - 488) / 253;
    cam = {pos: [lerp(2.0, 0.8, t), lerp(5.2, 4.8, t), lerp(3.4, 2.2, t)], lookAt: [0, 4.0, -10.4], fov: 45};
  } else if (frame < 927) {
    // Shot 5 (stakes_1): Family photo moment - Vera apart, Max judging sideways
    const t = (frame - 741) / 186;
    cam = {pos: [lerp(-1.8, -0.8, t), 4.7, lerp(7.4, 6.4, t)], lookAt: [0.6, 3.4, -6.1], fov: 46};
  } else if (frame < 1068) {
    // Shot 6 (clues_1): Max watches Vera - slow, slow, then a sudden quickening
    const t = (frame - 927) / 141;
    cam = {pos: [lerp(1.4, 0.6, t), 4.5, lerp(4.6, 3.6, t)], lookAt: [2.8, 3.6, -6.1], fov: 44};
  } else if (frame < 1248) {
    // Shot 7 (clues_2): Dog on the stairs, baby by the pool - her heart races for others
    const t = (frame - 1068) / 180;
    cam = {pos: [lerp(-2.0, -1.0, t), 4.6, lerp(6.8, 5.8, t)], lookAt: [-2.2, 3.2, -6.0], fov: 46};
  } else if (frame < 1437) {
    // Shot 8 (clues_3): Evening couch - little Max asleep on her shoulder, she never moves
    const t = (frame - 1248) / 189;
    cam = {pos: [lerp(1.6, 0.8, t), 4.4, lerp(5.6, 4.6, t)], lookAt: [0.2, 3.2, -6.0], fov: 45};
  } else if (frame < 1597) {
    // Shot 9 (climax_1): Summer fair - Max clings to the tower, rung snapped
    const t = (frame - 1437) / 160;
    cam = {pos: [lerp(-3.0, -1.8, t), lerp(6.4, 7.4, t), lerp(7.6, 6.6, t)], lookAt: [-8.2, 6.4, -6.4], fov: 48};
  } else if (frame < 1811) {
    // Shot 10 (climax_2): Crowd shouting - one heartbeat grows closer under the noise
    const t = (frame - 1597) / 214;
    cam = {pos: [lerp(2.4, 1.2, t), 4.8, lerp(7.8, 6.8, t)], lookAt: [-6.4, 3.4, -6.2], fov: 47};
  } else if (frame < 2037) {
    // Shot 11 (climax_3): Vera climbing, heart the loudest thing in the county
    const t = (frame - 1811) / 226;
    cam = {pos: [lerp(-3.4, -4.4, t), lerp(5.4, 6.6, t), lerp(4.6, 3.6, t)], lookAt: [-5.6, 5.2, -5.2], fov: 46};
  } else if (frame < 2243) {
    // Shot 12 (twist_1): At the top - Vera knots the rope with shaking hands
    const t = (frame - 2037) / 206;
    cam = {pos: [lerp(-3.8, -4.6, t), lerp(7.8, 8.4, t), lerp(2.8, 1.8, t)], lookAt: [-5.8, 7.2, -5.4], fov: 45};
  } else if (frame < 2420) {
    // Shot 13 (finale_1): Hospital - Max sits inside the ring, timing her heartbeat
    const t = (frame - 2243) / 177;
    cam = {pos: [lerp(1.8, 1.0, t), 4.5, lerp(5.6, 4.6, t)], lookAt: [-1.4, 3.0, -3.6], fov: 45};
  } else {
    // Shot 14 (finale_2): ACTIVE SPEAKER Max - eleven minutes vs eleven seconds
    const t = (frame - 2420) / Math.max(1, QUIET_HEART_DURATION - 2420);
    cam = {pos: [lerp(0.8, 0.2, t), 4.4, lerp(4.2, 3.4, t)], lookAt: [1.8, 3.5, -3.4], fov: 44};
  }

  const pulseSlow = interpolate(Math.sin(frame * 0.05), [-1, 1], [0, 0.4]);
  const pulseFast = interpolate(Math.sin(frame * 0.35), [-1, 1], [0.2, 1]);
  const climbY = lerp(0.2, 3.2, Math.max(0, Math.min(1, (frame - 1811) / 226)));
  const veraTopY = lerp(5.4, 6.2, Math.max(0, Math.min(1, (frame - 2037) / 206)));

  const veraFace: FaceId =
    frame < 1437 ? 'neutral' : frame < 2037 ? 'scared' : frame < 2243 ? 'calmSmile' : 'calmSmile';
  const veraPose: PoseName = frame >= 2037 && frame < 2243 ? 'talk' : 'idle';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/the-girl-with-the-quiet-heart.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inDining ? (
          <InteriorRoom>
            <TableProp position={[0, 0, -3.4]} />
            <HeartRingProp position={[2.8, 0.06, -3.2]} pulse={pulseSlow} />
            <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="neutral" skinColor="#F5DEC9" pose="sit" position={[2.8, 0, -4.8]} rotation={[0, 0.1, 0]} />
            <ChestHeartProp position={[2.8, 2.9, -4.2]} rate={0} />
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="sit" position={[-0.6, 0, -1.9]} rotation={[0, Math.PI - 0.4, 0]} />
            <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Bacon_Brown" face="yeah" skinColor="#E6B891" pose="talk" phaseOffset={0.7} position={[-3.4, 0, -4.8]} rotation={[0, 0.3, 0]} />
            <ChestHeartProp position={[-3.4, 2.9, -4.2]} rate={0.5} />
          </InteriorRoom>
        ) : inHospital ? (
          <InteriorRoom hospital={true}>
            <HospitalBedProp position={[-1.6, 0, -3.6]} />
            <HeartRingProp position={[-1.6, 0.06, -3.4]} pulse={pulseSlow} />
            <RobloxSeedCharacter outfit="Hospital_Patient" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="sit" position={[-1.6, 0.9, -4.2]} rotation={[0.35, 0, 0]} />
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 2420 ? 'neutral' : 'calmSmile'} skinColor="#F2CCA8" pose={frame < 2420 ? 'idle' : 'talk'} position={[1.9, 0, -3.2]} rotation={[0, -0.45, 0]} />
            <ChestHeartProp position={[-1.6, 3.3, -3.7]} rate={frame < 2420 ? 0.3 : 0.05} />
          </InteriorRoom>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {frame < 137 && (
              <>
                <HeartRingProp position={[-1.6, 0.26, -6.1]} pulse={pulseFast} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="yeah" skinColor="#F5DEC9" pose="talk" position={[-2.8, 0.2, -6.1]} rotation={[0, 0.5, 0]} />
                <ChestHeartProp position={[-2.5, 3.1, -5.7]} rate={0.9} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="laugh" skinColor="#F2CCA8" pose="idle" phaseOffset={0.6} position={[0.1, 0.2, -6.1]} rotation={[0, -0.4, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="yeah" skinColor="#F2CCA8" pose="idle" position={[4.4, 0.2, -6.0]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {frame >= 137 && frame < 284 && (
              <>
                <HeartRingProp position={[1.2, 0.26, -6.1]} pulse={pulseFast} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair="Bacon_Brown" face="smug" skinColor="#E6B891" pose="idle" position={[1.2, 0.2, -6.1]} />
                <ChestHeartProp position={[1.2, 3.1, -5.6]} rate={1} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="laugh" skinColor="#F5DEC9" pose="point" phaseOffset={0.4} position={[-2.4, 0.2, -6.0]} rotation={[0, 0.55, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[5.2, 0.2, -6.0]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {frame >= 488 && frame < 741 && (
              <>
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="walk" position={[0, 1.0, -10.4]} />
                <HeartRingProp position={[0, 1.06, -10.4]} pulse={pulseSlow} />
                <ChestHeartProp position={[0, 4.0, -9.9]} rate={0} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="happy" skinColor="#F2CCA8" pose="wave" phaseOffset={0.6} position={[-3.8, 0.2, -6.6]} rotation={[0, 0.35, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="simple" skinColor="#F2CCA8" pose="idle" position={[3.8, 0.2, -6.6]} rotation={[0, -0.35, 0]} />
              </>
            )}

            {frame >= 741 && frame < 927 && (
              <>
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="neutral" skinColor="#F5DEC9" pose="idle" position={[3.2, 0.2, -6.1]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="hmph" skinColor="#F2CCA8" pose="idle" position={[-0.4, 0.2, -6.0]} rotation={[0, 0.45, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="laugh" skinColor="#D9A173" pose="wave" phaseOffset={0.8} position={[-3.8, 0.2, -6.1]} rotation={[0, 0.3, 0]} />
              </>
            )}

            {frame >= 927 && frame < 1068 && (
              <>
                <HeartRingProp position={[2.8, 0.26, -6.1]} pulse={frame > 1010 ? pulseFast : pulseSlow} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="neutral" skinColor="#F5DEC9" pose="idle" position={[2.8, 0.2, -6.1]} />
                <ChestHeartProp position={[2.8, 3.1, -5.6]} rate={frame > 1010 ? 0.8 : 0} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" position={[-0.8, 0.2, -6.0]} rotation={[0, 0.5, 0]} />
              </>
            )}

            {frame >= 1068 && frame < 1248 && (
              <>
                <DogProp position={[-4.6, 0.2, -5.6]} rotY={0.4} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="confused" skinColor="#F5DEC9" pose="idle" position={[-1.6, 0.2, -6.1]} rotation={[0, -0.4, 0]} />
                <ChestHeartProp position={[-1.6, 3.1, -5.6]} rate={0.85} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" position={[2.2, 0.2, -6.0]} rotation={[0, -0.4, 0]} />
              </>
            )}

            {frame >= 1248 && frame < 1437 && (
              <>
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="sit" position={[0.2, 0.2, -6.1]} />
                <ChestHeartProp position={[0.2, 3.1, -5.6]} rate={0.8} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="closedSmile" skinColor="#F2CCA8" pose="sit" scale={0.72} phaseOffset={0.5} position={[3.0, 0.2, -6.0]} rotation={[-0.2, -0.3, 0]} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Bacon_Brown" face="calmSmile" skinColor="#E6B891" pose="idle" position={[-3.4, 0.2, 5.9]} rotation={[0, Math.PI, 0]} />
              </>
            )}

            {frame >= 1437 && frame < 2243 && (
              <>
                <WaterTowerProp position={[-8.2, 0.2, -6.4]} />
                {frame < 2037 && (
                  <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="shocked" position={[-5.4, 6.4, -5.2]} rotation={[0, 0.5, 0]} />
                )}
                {frame >= 1597 && frame < 1811 && (
                  <>
                    <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="shocked" skinColor="#C68659" pose="point" position={[-1.8, 0.2, -5.8]} rotation={[0, -0.6, 0]} />
                    <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="shocked" skinColor="#F2CCA8" pose="point" phaseOffset={0.7} position={[1.8, 0.2, -5.8]} rotation={[0, -0.9, 0]} />
                    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="scared" skinColor="#F5DEC9" pose="walk" position={[-4.2, 0.2, 1.8]} rotation={[0, -1.1, 0]} />
                  </>
                )}
                {frame >= 1811 && frame < 2037 && (
                  <>
                    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face={veraFace} skinColor="#F5DEC9" pose="idle" position={[-6.1, climbY, -4.5]} rotation={[0, 0.6, 0]} />
                    <ChestHeartProp position={[-5.8, climbY + 2.9, -4.1]} rate={1} />
                    <HeartRingProp position={[-5.5, 0.26, -5.1]} pulse={pulseFast} />
                  </>
                )}
                {frame >= 2037 && (
                  <>
                    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face={veraFace} skinColor="#F5DEC9" pose={veraPose} position={[-5.6, veraTopY, -5.2]} rotation={[0, 0.55, 0]} />
                    <ChestHeartProp position={[-5.3, veraTopY + 2.9, -4.8]} rate={1} />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" position={[-8.6, 6.3, -5.6]} rotation={[0, 0.9, 0]} />
                    <mesh position={[-7.1, veraTopY + 2.2, -5.4]} rotation={[0, 0, 0.5]} castShadow>
                      <cylinderGeometry args={[0.07, 0.07, 2.6, 8]} />
                      <NoiseMaterial kind="stucco" color="#e8590c" repeat={[1, 2]} bumpScale={0.04} roughness={0.8} />
                    </mesh>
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
