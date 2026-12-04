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
import cuesData from '../data/nine-oclock-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const NINE_OCLOCK_DURATION = cuesData.durationInFrames;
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

/** Tiny golden bell held / resting on a surface (physical law prop) */
const BellProp: React.FC<{position: [number, number, number]; glow?: number}> = ({
  position,
  glow = 0.8,
}) => (
  <group position={position}>
    <mesh castShadow>
      <sphereGeometry args={[0.32, 12, 10]} />
      <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={glow} metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.09, 0.09, 0.22, 8]} />
      <meshStandardMaterial color="#e67700" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, -0.3, 0]}>
      <sphereGeometry args={[0.1, 8, 8]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd43b" emissiveIntensity={glow} />
    </mesh>
  </group>
);

/** Soft expanding ring of light at a character's ear when the bell rings (physical light prop) */
const ChimeRingProp: React.FC<{position: [number, number, number]; strength: number}> = ({
  position,
  strength,
}) => (
  <group position={position}>
    <mesh rotation={[0, 0.4, 0]}>
      <torusGeometry args={[0.55 + strength * 0.35, 0.045, 8, 24]} />
      <meshStandardMaterial color="#ffe9a8" emissive="#ffd43b" emissiveIntensity={strength * 2.2} transparent opacity={Math.max(0, 1 - strength * 0.55)} />
    </mesh>
    <pointLight position={[0, 0, 0.4]} intensity={strength * 7} distance={5} color="#ffd97d" />
  </group>
);

/** Wall clock with moving hands (physical prop) */
const ClockProp: React.FC<{position: [number, number, number]; hourAngle?: number}> = ({
  position,
  hourAngle = -Math.PI / 2,
}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[1.05, 1.05, 0.16, 24]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.9, 24]} />
      <meshStandardMaterial color="#fff9db" roughness={0.6} />
    </mesh>
    <group position={[0, 0, 0.16]} rotation={[0, 0, hourAngle]}>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.09, 0.62, 0.03]} />
        <meshStandardMaterial color="#212529" />
      </mesh>
    </group>
    <group position={[0, 0, 0.18]} rotation={[0, 0, hourAngle * 3.1]}>
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[0.06, 0.85, 0.03]} />
        <meshStandardMaterial color="#e03131" />
      </mesh>
    </group>
  </group>
);

/** Small phone lying on a surface (physical prop) */
const PhoneProp: React.FC<{position: [number, number, number]; lit?: boolean; rotY?: number}> = ({
  position,
  lit = false,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh castShadow>
      <boxGeometry args={[0.85, 0.12, 1.6]} />
      <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.08, 0]}>
      <boxGeometry args={[0.72, 0.03, 1.42]} />
      <meshStandardMaterial color={lit ? '#a5d8ff' : '#343a40'} emissive={lit ? '#74c0fc' : '#000000'} emissiveIntensity={lit ? 1.1 : 0} />
    </mesh>
  </group>
);

/** Simple bed (physical prop) */
const BedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.7, 0.5, 4.8]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 3]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.98, 0.15]} castShadow>
      <boxGeometry args={[2.45, 0.4, 4.3]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.08, 0.95]} castShadow>
      <boxGeometry args={[2.5, 0.28, 2.3]} />
      <NoiseMaterial kind="stucco" color="#748ffc" repeat={[2, 2]} bumpScale={0.06} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.25, -1.6]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Interior shell: bedroom (night, dim) or kitchen (morning, warm) */
const InteriorRoom: React.FC<{morning?: boolean; children?: React.ReactNode}> = ({
  morning = false,
  children,
}) => (
  <group>
    <ambientLight intensity={morning ? 0.85 : 0.4} />
    <pointLight position={[0, 7.5, 3]} intensity={morning ? 60 : 22} distance={26} color={morning ? '#ffe8cc' : '#91a7ff'} />
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[28, 0.1, 19]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[6, 4]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5.5, -6.5]} receiveShadow>
      <boxGeometry args={[28, 11, 0.4]} />
      <NoiseMaterial kind="stucco" color={morning ? '#f6e7c8' : '#2e3a55'} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-10, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 19]} />
      <NoiseMaterial kind="stucco" color={morning ? '#ecd9b0' : '#28324a'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {children}
  </group>
);

/** Fridge with kid drawings pinned on it (physical prop, Noah's kitchen) */
const FridgeProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[2.4, 5.4, 1.4]} />
      <NoiseMaterial kind="metal" color="#ced4da" metalness={0.4} roughness={0.45} />
    </mesh>
    <mesh position={[-0.5, 0.7, 0.75]}>
      <boxGeometry args={[0.85, 1.1, 0.04]} />
      <meshStandardMaterial color="#fff9db" roughness={0.8} />
    </mesh>
    <mesh position={[0.55, 0.2, 0.75]} rotation={[0, 0, 0.12]}>
      <boxGeometry args={[0.8, 1.0, 0.04]} />
      <meshStandardMaterial color="#d3f9d8" roughness={0.8} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "Nine O'Clock" (R08)
 * Law device: a tiny physical golden bell; its ring is shown as a soft ring
 * of light at the listener's ear. One shot per beat; boundaries are the exact
 * beatTimings startFrames from src/data/nine-oclock-cues.json (5,110,299,494,
 * 655,825,994,1149,1341,1497,1682,1794,1911,2133,2252,2471,2553).
 */
export const NineOClockShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inNoahKitchen = (frame >= 1794 && frame < 2252) || (frame >= 2471 && frame < 2553);
  const inBedroom =
    (frame >= 994 && frame < 1794) || (frame >= 2252 && frame < 2471) || frame >= 2553;
  const inInterior = inNoahKitchen || inBedroom;

  let mood: TownMood = 'day';
  if (frame >= 299 && frame < 494) mood = 'golden';
  else if (frame >= 825 && frame < 994) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.0, 7.4], lookAt: [0, 3.5, -6.2], fov: 48};

  if (frame < 110) {
    // Shot 1 (hook_1): Library-quiet plaza - a woman smiles at nothing, her bell rang
    const t = frame / 110;
    cam = {pos: [lerp(-2.0, -0.6, t), 4.8, lerp(7.4, 6.2, t)], lookAt: [-2.6, 3.6, -6.1], fov: 47};
  } else if (frame < 299) {
    // Shot 2 (hook_2): Angry shout = silence; loving whisper = soft chime
    const t = (frame - 110) / 189;
    cam = {pos: [lerp(1.8, 0.8, t), 4.6, lerp(5.4, 4.4, t)], lookAt: [2.8, 3.5, -6.1], fov: 45};
  } else if (frame < 494) {
    // Shot 3 (world_1): ACTIVE SPEAKER Max (kid) - flashback mornings, bell ringing all day
    const t = (frame - 299) / 195;
    cam = {pos: [lerp(-1.4, -0.6, t), 4.2, lerp(4.6, 3.6, t)], lookAt: [-1.8, 2.9, -6.0], fov: 45};
  } else if (frame < 655) {
    // Shot 4 (world_2): Classroom street - teacher snaps his name, flat silence
    const t = (frame - 494) / 161;
    cam = {pos: [lerp(1.2, 0.4, t), 4.7, lerp(5.2, 4.2, t)], lookAt: [0.6, 3.6, -6.1], fov: 45};
  } else if (frame < 825) {
    // Shot 5 (world_3): Gag - little cousin in huge earmuffs at the table
    const t = (frame - 655) / 170;
    cam = {pos: [lerp(-1.8, -0.8, t), 4.5, lerp(6.6, 5.6, t)], lookAt: [-2.4, 3.0, -6.0], fov: 46};
  } else if (frame < 994) {
    // Shot 6 (stakes_1): Airport goodbye at the plaza - two twelve-year-olds hug
    const t = (frame - 825) / 169;
    cam = {pos: [lerp(2.2, 1.0, t), 4.8, lerp(7.2, 6.0, t)], lookAt: [0.4, 3.3, -6.1], fov: 47};
  } else if (frame < 1149) {
    // Shot 7 (stakes_2): Bedroom night - phone face-down, Max stares at the ceiling
    const t = (frame - 994) / 155;
    cam = {pos: [lerp(1.8, 1.0, t), 4.4, lerp(5.4, 4.4, t)], lookAt: [-0.8, 3.2, -3.4], fov: 45};
  } else if (frame < 1341) {
    // Shot 8 (clues_1): Clock hits 9:00 - one soft chime, Max sits up puzzled
    const t = (frame - 1149) / 192;
    cam = {pos: [lerp(-1.6, -0.8, t), 4.3, lerp(4.8, 3.8, t)], lookAt: [-0.8, 3.4, -3.4], fov: 44};
  } else if (frame < 1497) {
    // Shot 9 (clues_2): Max shrugs at himself, hand hovering at his ear, unconvinced
    const t = (frame - 1341) / 156;
    cam = {pos: [lerp(0.8, 0.2, t), 4.3, lerp(3.6, 2.8, t)], lookAt: [-0.8, 3.6, -3.4], fov: 44};
  } else if (frame < 1682) {
    // Shot 10 (climax_1): Seven silent 9:00s - night eight, Max awake by the phone at 8:59
    const t = (frame - 1497) / 185;
    cam = {pos: [lerp(-1.2, -0.4, t), 4.2, lerp(4.6, 3.6, t)], lookAt: [-0.8, 3.1, -3.4], fov: 45};
  } else if (frame < 1794) {
    // Shot 11 (climax_2): ACTIVE SPEAKER Max - thumb trembles, then presses call
    const t = (frame - 1682) / 112;
    cam = {pos: [lerp(0.6, 0.1, t), 4.1, lerp(3.0, 2.2, t)], lookAt: [-0.8, 3.5, -3.4], fov: 43};
  } else if (frame < 1911) {
    // Shot 12 (twist_1): Noah grabs his phone on the first ring, morning light
    const t = (frame - 1794) / 117;
    cam = {pos: [lerp(1.8, 1.0, t), 4.5, lerp(5.2, 4.2, t)], lookAt: [0.6, 3.6, -3.6], fov: 45};
  } else if (frame < 2133) {
    // Shot 13 (twist_2): ACTIVE SPEAKER Noah - breakfast story time for Mia
    const t = (frame - 1911) / 222;
    cam = {pos: [lerp(1.4, 0.6, t), 4.4, lerp(4.4, 3.4, t)], lookAt: [0.6, 3.6, -3.6], fov: 44};
  } else if (frame < 2252) {
    // Shot 14 (twist_3): ACTIVE SPEAKER Noah - Mia was sick, promise of double stories
    const t = (frame - 2133) / 119;
    cam = {pos: [lerp(0.8, 0.2, t), 4.3, lerp(3.8, 3.0, t)], lookAt: [0.6, 3.5, -3.6], fov: 44};
  } else if (frame < 2471) {
    // Shot 15 (twist_4): Max does the math - 9 PM here is breakfast there, laughing
    const t = (frame - 2252) / 219;
    cam = {pos: [lerp(-1.4, -0.6, t), 4.5, lerp(5.0, 4.0, t)], lookAt: [-0.8, 3.6, -4.6], fov: 45};
  } else if (frame < 2553) {
    // Shot 16 (finale_1): ACTIVE SPEAKER Noah - Mia waves shyly at the phone
    const t = (frame - 2471) / 82;
    cam = {pos: [lerp(1.2, 0.6, t), 4.2, lerp(4.0, 3.2, t)], lookAt: [1.4, 3.0, -3.6], fov: 44};
  } else {
    // Shot 17 (finale_2): ACTIVE SPEAKER Max - bell rings twice in the dark
    const t = (frame - 2553) / Math.max(1, NINE_OCLOCK_DURATION - 2553);
    cam = {pos: [lerp(0.8, 0.2, t), 4.2, lerp(4.2, 3.4, t)], lookAt: [-0.8, 3.3, -3.4], fov: 44};
  }

  const chimePulse = (start: number, len: number) =>
    interpolate(frame, [start, start + len * 0.4, start + len], [0, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const ring1 = chimePulse(1210, 90);
  const ringFinal1 = chimePulse(2590, 80);
  const ringFinal2 = chimePulse(2680, 70);

  const maxBedFace: FaceId =
    frame < 1149 ? 'tired' : frame < 1341 ? 'confused' : frame < 1497 ? 'neutral' : frame < 1682 ? 'scared' : 'happy';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/nine-oclock.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inNoahKitchen ? (
          <InteriorRoom morning={true}>
            <FridgeProp position={[-4.6, 2.7, -5.6]} />
            <mesh position={[0.8, 1.55, -3.4]} castShadow>
              <boxGeometry args={[5.6, 0.22, 2.4]} />
              <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
            </mesh>
            <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face={frame >= 2471 ? 'happy' : 'bigSmile'} skinColor="#E6B891" pose={frame >= 2133 && frame < 2252 ? 'talk' : 'talk'} position={[0.6, 0, -4.9]} rotation={[0, 0.15, 0]} />
            <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="happy" skinColor="#F2CCA8" pose={frame >= 2471 ? 'wave' : 'idle'} scale={0.55} phaseOffset={0.6} position={[3.4, 0, -4.6]} rotation={[0, -0.3, 0]} />
            <PhoneProp position={[1.9, 1.75, -3.2]} lit={true} rotY={0.4} />
            <BellProp position={[-1.8, 1.95, -3.6]} glow={0.7} />
            {frame >= 2133 && frame < 2252 && (
              <>
                <BedProp position={[-5.4, 0, 1.6]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="tired" skinColor="#F2CCA8" pose="sit" scale={0.55} position={[-5.4, 0.6, 1.2]} rotation={[0, 0.9, 0]} />
              </>
            )}
          </InteriorRoom>
        ) : inBedroom ? (
          <InteriorRoom morning={false}>
            <BedProp position={[-0.8, 0, -3.6]} />
            <group position={[3.4, 4.6, -6.2]} rotation={[Math.PI / 2, 0, 0]}>
              <ClockProp position={[0, 0, 0]} />
            </group>
            <PhoneProp position={[2.2, 0.35, -1.6]} lit={frame >= 1682} rotY={-0.3} />
            <RobloxSeedCharacter
              outfit="Street_Hoodie_Green"
              hair="Brown_Floof"
              face={frame >= 2553 ? 'bigSmile' : maxBedFace}
              skinColor="#F2CCA8"
              pose={frame >= 1682 && frame < 1794 ? 'talk' : frame >= 2252 && frame < 2471 ? 'talk' : 'idle'}
              position={[-0.8, 0, -1.2]}
              rotation={[0, 0.25, 0]}
            />
            {frame >= 1149 && frame < 1341 && <ChimeRingProp position={[-0.1, 3.9, -1.2]} strength={ring1} />}
            {frame >= 2553 && (
              <>
                <ChimeRingProp position={[-0.1, 3.9, -1.2]} strength={Math.max(ringFinal1, ringFinal2 * 0.7)} />
                <BellProp position={[2.2, 0.75, -2.6]} glow={0.5 + Math.max(ringFinal1, ringFinal2) * 1.4} />
              </>
            )}
            {frame >= 2252 && frame < 2471 && (
              <mesh position={[-0.8, 4.9, -6.15]}>
                <boxGeometry args={[4.6, 3.0, 0.06]} />
                <meshStandardMaterial color="#ffe9a8" emissive="#ffd43b" emissiveIntensity={0.35} roughness={0.8} />
              </mesh>
            )}
          </InteriorRoom>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {frame < 110 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="bigSmile" skinColor="#F5DEC9" pose="idle" position={[-2.6, 0.2, -6.1]} />
                <BellProp position={[-1.7, 3.9, -5.9]} glow={1.2} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[1.6, 0.2, -6.0]} rotation={[0, -0.3, 0]} />
                <RobloxSeedCharacter outfit="Security_Guard" hair="Black_Messy_Anime" face="happy" skinColor="#C68659" pose="idle" phaseOffset={1.0} position={[5.2, 0.2, -6.2]} rotation={[0, -0.4, 0]} />
              </>
            )}
            {frame >= 110 && frame < 299 && (
              <>
                <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Blonde_Bob" face="angry" skinColor="#F5DEC9" pose="point" position={[5.8, 0.2, -6.2]} rotation={[0, -0.5, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="scared" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[2.8, 0.2, -6.1]} rotation={[0, 0.2, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="idle" position={[-3.4, 0.2, -6.0]} rotation={[0, 0.4, 0]} />
                <BellProp position={[-2.5, 3.9, -5.8]} glow={1.4} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="simple" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-0.4, 0.2, 5.9]} rotation={[0, Math.PI, 0]} />
              </>
            )}
            {frame >= 299 && frame < 494 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose="talk" scale={0.72} position={[-1.8, 0.2, -6.0]} />
                <BellProp position={[-1.0, 3.1, -5.8]} glow={1.5} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="happy" skinColor="#F5DEC9" pose="talk" phaseOffset={0.5} position={[1.8, 0.2, -6.1]} rotation={[0, -0.25, 0]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="laugh" skinColor="#E6B891" pose="wave" scale={0.72} phaseOffset={1.2} position={[5.0, 0.2, -6.0]} rotation={[0, -0.4, 0]} />
              </>
            )}
            {frame >= 494 && frame < 655 && (
              <>
                <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Black_Messy_Anime" face="angry" skinColor="#F5DEC9" pose="point" position={[-3.2, 0.2, -6.2]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="tired" skinColor="#F2CCA8" pose="idle" position={[0.6, 0.2, -6.1]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="calmSmile" skinColor="#D9A173" pose="idle" phaseOffset={0.8} position={[4.0, 0.2, -6.0]} rotation={[0, -0.35, 0]} />
                <BellProp position={[4.8, 3.9, -5.8]} glow={1.0} />
              </>
            )}
            {frame >= 655 && frame < 825 && (
              <>
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="calmSmile" skinColor="#F2CCA8" pose="sit" scale={0.6} position={[-2.4, 0.2, -6.0]} />
                <mesh position={[-3.15, 3.35, -6.0]}>
                  <torusGeometry args={[0.42, 0.13, 8, 18]} />
                  <NoiseMaterial kind="stucco" color="#e8590c" repeat={[1, 1]} bumpScale={0.04} roughness={0.9} />
                </mesh>
                <mesh position={[-1.65, 3.35, -6.0]}>
                  <torusGeometry args={[0.42, 0.13, 8, 18]} />
                  <NoiseMaterial kind="stucco" color="#e8590c" repeat={[1, 1]} bumpScale={0.04} roughness={0.9} />
                </mesh>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="laugh" skinColor="#F2CCA8" pose="idle" position={[1.4, 0.2, -5.9]} rotation={[0, -0.4, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="happy" skinColor="#F5DEC9" pose="idle" phaseOffset={0.7} position={[4.8, 0.2, -6.1]} rotation={[0, -0.5, 0]} />
              </>
            )}
            {frame >= 825 && frame < 994 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" scale={0.78} position={[-1.4, 0.2, -6.1]} rotation={[0, 0.3, 0]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="crying" skinColor="#E6B891" pose="idle" scale={0.78} phaseOffset={0.6} position={[1.8, 0.2, -6.1]} rotation={[0, -0.3, 0]} />
                <PhoneProp position={[0.2, 0.35, -4.6]} lit={false} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
