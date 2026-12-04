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
import cuesData from '../data/moon-rent-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const MOON_RENT_DURATION = cuesData.durationInFrames;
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

/** Giant glowing full moon (physical 3D prop) */
const MoonProp: React.FC<{position: [number, number, number]; scale?: number}> = ({position, scale = 1}) => (
  <group position={position} scale={scale}>
    <mesh castShadow>
      <sphereGeometry args={[2.2, 20, 20]} />
      <meshStandardMaterial color="#fdf6d8" emissive="#f5e6a8" emissiveIntensity={1.5} roughness={0.9} />
    </mesh>
    <mesh position={[-0.7, 0.6, 1.95]}>
      <sphereGeometry args={[0.38, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#e8dcc0" repeat={[1, 1]} roughness={0.95} />
    </mesh>
    <mesh position={[0.8, -0.5, 1.9]}>
      <sphereGeometry args={[0.5, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#e8dcc0" repeat={[1, 1]} roughness={0.95} />
    </mesh>
    <pointLight position={[0, 0, 3]} color="#ffeeb0" intensity={30} distance={40} />
  </group>
);

/** Thin silver rent thread rising from a sleeper head toward the moon (physical 3D prop) */
const SilverThreadProp: React.FC<{
  position: [number, number, number];
  length?: number;
  broken?: boolean;
}> = ({position, length = 7, broken = false}) => {
  const frame = useCurrentFrame();
  const shimmer = 1.1 + Math.sin(frame * 0.15 + position[0]) * 0.35;
  const len = broken ? length * 0.35 : length;
  return (
    <group position={position}>
      <mesh position={[0.25, len / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.035, len, 6]} />
        <meshStandardMaterial
          color="#e9ecef"
          emissive="#ced4da"
          emissiveIntensity={shimmer}
          transparent
          opacity={0.85}
        />
      </mesh>
      <mesh position={[0.25, 0.15, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#f1f3f5" emissive="#dee2e6" emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
};

/** Stack / shelf of old notebooks (physical 3D prop) */
const NotebookStackProp: React.FC<{
  position: [number, number, number];
  rotY?: number;
  count?: number;
}> = ({position, rotY = 0, count = 5}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {Array.from({length: count}).map((_, i) => (
      <mesh key={i} position={[0, 0.18 + i * 0.34, 0]} rotation={[0, (i % 3) * 0.12 - 0.12, 0]} castShadow>
        <boxGeometry args={[1.5, 0.3, 1.05]} />
        <NoiseMaterial
          kind="stucco"
          color={i % 3 === 0 ? '#7a4a2b' : i % 3 === 1 ? '#3f5d45' : '#5b4a7a'}
          repeat={[1, 1]}
          bumpScale={0.04}
          roughness={0.85}
        />
      </mesh>
    ))}
  </group>
);

/** Open notebook page with tiny star marks down its margin (physical 3D prop) */
const OpenNotebookProp: React.FC<{
  position: [number, number, number];
  rotY?: number;
  stars?: number;
}> = ({position, rotY = 0, stars = 3}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.3, 0.1, 1.6]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[-0.55, 0.14, 0]} rotation={[0, 0, 0.04]} castShadow>
      <boxGeometry args={[1.05, 0.05, 1.45]} />
      <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} bumpScale={0.02} roughness={0.9} />
    </mesh>
    <mesh position={[0.55, 0.14, 0]} rotation={[0, 0, -0.04]} castShadow>
      <boxGeometry args={[1.05, 0.05, 1.45]} />
      <NoiseMaterial kind="stucco" color="#fff8e6" repeat={[1, 1]} bumpScale={0.02} roughness={0.9} />
    </mesh>
    {Array.from({length: stars}).map((_, i) => (
      <mesh key={i} position={[0.18, 0.2, -0.55 + i * 0.5]} castShadow>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={0.9} />
      </mesh>
    ))}
    {Array.from({length: 3}).map((_, i) => (
      <mesh key={`l${i}`} position={[-0.55, 0.18, -0.4 + i * 0.4]}>
        <boxGeometry args={[0.8, 0.02, 0.07]} />
        <NoiseMaterial kind="stucco" color="#868e96" repeat={[1, 1]} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

/** Simple wooden bed with pillow and blanket (physical 3D prop) */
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
      <NoiseMaterial kind="stucco" color="#748ffc" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Wall calendar with a red-ringed full moon night (physical 3D prop, digits stay on the paper) */
const CalendarProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[1.7, 2.1, 0.1]} />
      <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} bumpScale={0.02} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.82, 0.07]}>
      <boxGeometry args={[1.7, 0.4, 0.04]} />
      <NoiseMaterial kind="stucco" color="#c92a2a" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0.35, -0.25, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.3, 0.05, 8, 20]} />
      <meshStandardMaterial color="#e03131" emissive="#c92a2a" emissiveIntensity={0.5} />
    </mesh>
    <mesh position={[0.35, -0.25, 0.06]}>
      <sphereGeometry args={[0.2, 10, 10]} />
      <meshStandardMaterial color="#fdf6d8" emissive="#f5e6a8" emissiveIntensity={0.8} />
    </mesh>
  </group>
);

/** Small table with a soup pot and bowls (physical 3D prop) */
const SoupTableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.6, 0.22, 2.4]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[[-2.0, -0.9], [2.0, -0.9], [-2.0, 0.9], [2.0, 0.9]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.65, z]} castShadow>
        <boxGeometry args={[0.22, 1.3, 0.22]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 1.75, 0]} castShadow>
      <cylinderGeometry args={[0.62, 0.5, 0.55, 14]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.65} roughness={0.35} />
    </mesh>
    {[-1.5, 1.5].map((x, i) => (
      <mesh key={i} position={[x, 1.58, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.24, 12]} />
        <NoiseMaterial kind="stucco" color="#ffe8cc" repeat={[1, 1]} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

/** Inline room: floor, back wall with a moon window, one side wall (interior set) */
const RoomSet: React.FC<{warm?: boolean; moonInWindow?: boolean}> = ({warm = false, moonInWindow = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[26, 0.1, 20]} />
      <NoiseMaterial kind="wood" color={warm ? '#8a6844' : '#6d7c8f'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5, -6]} receiveShadow>
      <boxGeometry args={[26, 10, 0.4]} />
      <NoiseMaterial kind="stucco" color={warm ? '#e9dcc3' : '#cfd8e3'} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-9, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 20]} />
      <NoiseMaterial kind="stucco" color={warm ? '#dccdb0' : '#bcc9d6'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {/* Window frame in the back wall */}
    <mesh position={[4.5, 5.4, -5.75]} castShadow>
      <boxGeometry args={[3.6, 3.6, 0.18]} />
      <NoiseMaterial kind="wood" color="#495057" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[4.5, 5.4, -5.62]}>
      <boxGeometry args={[3.1, 3.1, 0.08]} />
      <meshStandardMaterial color="#16233d" emissive="#1d3557" emissiveIntensity={0.55} />
    </mesh>
    <mesh position={[4.5, 5.4, -5.55]}>
      <boxGeometry args={[0.14, 3.1, 0.05]} />
      <NoiseMaterial kind="wood" color="#343a40" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[4.5, 5.4, -5.55]}>
      <boxGeometry args={[3.1, 0.14, 0.05]} />
      <NoiseMaterial kind="wood" color="#343a40" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    {moonInWindow && <MoonProp position={[4.5, 5.6, -8.6]} scale={0.55} />}
    <pointLight position={[0, 6.5, 2]} color={warm ? '#ffd9a0' : '#cfe4ff'} intensity={warm ? 42 : 30} distance={30} />
  </group>
);

/** Desk lamp with a warm pool of light (physical 3D prop) */
const DeskLampProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.1, 0]} castShadow>
      <cylinderGeometry args={[0.45, 0.55, 0.2, 10]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.9, 0]} rotation={[0, 0, 0.35]} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 1.7, 8]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0.35, 1.75, 0]} castShadow>
      <sphereGeometry args={[0.32, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.2} />
    </mesh>
    <pointLight position={[0.35, 1.7, 0.4]} color="#ffd984" intensity={16} distance={10} />
  </group>
);

/**
 * Roblox Short: "Moon Rent" (R26)
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/moon-rent-cues.json. Law device = physical silver rent threads
 * rising from sleepers to a physical moon, plus Grandpa's physical notebooks.
 * Max (Street_Hoodie_Green / Brown_Floof / #F2CCA8, scale 0.72) plays young Nadia.
 */
export const MoonRentShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom =
    (frame >= 175 && frame < 303) || (frame >= 449 && frame < 2745);

  let mood: TownMood = 'day';
  if (frame < 175) mood = 'night';
  else if (frame >= 2745) mood = 'night';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 175) {
    // Shot 1 (hook_1): Night wide — silver rent threads rise from sleepers to the giant moon
    const t = frame / 175;
    cam = {pos: [lerp(-2.5, 0.8, t), lerp(6.2, 5.2, t), lerp(10.5, 7.5, t)], lookAt: [0, lerp(4.6, 4.0, t), -7.5], fov: 50};
  } else if (frame < 303) {
    // Shot 2 (hook_2): Morning kitchen — a man stares at an empty wall hook, untroubled
    const t = (frame - 175) / 128;
    cam = {pos: [lerp(2.6, 1.8, t), 4.2, lerp(6.4, 5.4, t)], lookAt: [0.4, 3.6, -3.4], fov: 45};
  } else if (frame < 449) {
    // Shot 3 (world_1): Morning town — everyone searching pockets, names, reasons
    const t = (frame - 303) / 146;
    cam = {pos: [lerp(-13.5, -12.2, t), 4.7, lerp(7.6, 6.6, t)], lookAt: [-13.8, 3.0, -6.1], fov: 50};
  } else if (frame < 654) {
    // Shot 4 (world_2): Kitchen — Mayor blank at a wedding photo while family tastes the soup
    const t = (frame - 449) / 205;
    cam = {pos: [lerp(-3.4, -2.4, t), 4.4, lerp(7.2, 6.2, t)], lookAt: [0, 3.2, -3.2], fov: 48};
  } else if (frame < 846) {
    // Shot 5 (stakes_1): Grandpa's study — shelves of sixty years of notebooks, he writes
    const t = (frame - 654) / 192;
    cam = {pos: [lerp(-4.6, -3.2, t), 4.5, lerp(6.8, 5.8, t)], lookAt: [0.6, 3.4, -3.6], fov: 48};
  } else if (frame < 1007) {
    // Shot 6 (stakes_2): Warm two-shot — Grandpa writes down his sandwich, Nadia rolls her eyes
    const t = (frame - 846) / 161;
    cam = {pos: [lerp(1.4, 0.8, t), 4.1, lerp(4.6, 3.8, t)], lookAt: [0, 3.3, -3.4], fov: 45};
  } else if (frame < 1204) {
    // Shot 7 (stakes_3): Over-the-shoulder — Grandpa recopies the special page in fresh ink
    const t = (frame - 1007) / 197;
    cam = {pos: [lerp(1.8, 1.2, t), lerp(5.0, 4.4, t), lerp(1.2, 0.4, t)], lookAt: [0, 2.2, -3.6], fov: 44};
  } else if (frame < 1431) {
    // Shot 8 (climax_1): Nadia reads the page by lamplight — margin stars, her face going pale
    const t = (frame - 1204) / 227;
    cam = {pos: [lerp(-1.6, -1.1, t), 4.0, lerp(2.6, 1.8, t)], lookAt: [-1.7, 3.5, -3.4], fov: 44};
  } else if (frame < 1668) {
    // Shot 9 (climax_2): Grandpa at his desk writes around the newest hole, Grandma memory beside him
    const t = (frame - 1431) / 237;
    cam = {pos: [lerp(3.6, 2.8, t), 4.4, lerp(5.4, 4.6, t)], lookAt: [0.8, 3.3, -3.4], fov: 46};
  } else if (frame < 1846) {
    // Shot 10 (climax_3): Hospital — tilt from the full-moon calendar down to Grandpa, weak in bed
    const t = (frame - 1668) / 178;
    cam = {pos: [lerp(2.8, 2.2, t), lerp(5.6, 4.4, t), lerp(5.8, 4.8, t)], lookAt: [1.2, lerp(4.6, 2.6, t), -4.2], fov: 47};
  } else if (frame < 1934) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — the Nurse leans in to Nadia in the ward
    const t = (frame - 1846) / 88;
    cam = {pos: [lerp(-0.6, -1.1, t), 4.0, lerp(2.4, 1.7, t)], lookAt: [-1.9, 3.5, -3.2], fov: 44};
  } else if (frame < 2086) {
    // Shot 12 (twist_1): Nadia at the ward window — the moon rising, the empty notebook waiting
    const t = (frame - 1934) / 152;
    cam = {pos: [lerp(-2.8, -2.2, t), 4.3, lerp(3.4, 2.6, t)], lookAt: [2.6, 4.2, -4.6], fov: 46};
  } else if (frame < 2300) {
    // Shot 13 (twist_2): Night ward orbit — Grandpa tells it all, young Grandma glimpsed, moon climbs
    const t = (frame - 2086) / 214;
    cam = {pos: [lerp(-3.8, 2.8, t), lerp(4.4, 4.0, t), lerp(5.6, 6.0, t)], lookAt: [0.4, 3.0, -3.4], fov: 48};
  } else if (frame < 2514) {
    // Shot 14 (finale_1): Morning — a silver thread snaps from Grandpa; he cannot recall her face
    const t = (frame - 2300) / 214;
    cam = {pos: [lerp(1.6, 1.0, t), 4.1, lerp(3.4, 2.6, t)], lookAt: [0.2, 3.4, -3.6], fov: 44};
  } else if (frame < 2745) {
    // Shot 15 (finale_2): Nadia tells it back word for word — and writes in the notebook herself
    const t = (frame - 2514) / 231;
    cam = {pos: [lerp(-1.8, -1.2, t), lerp(4.6, 4.0, t), lerp(2.2, 1.4, t)], lookAt: [-0.6, 2.8, -3.4], fov: 44};
  } else {
    // Shot 16 (finale_3): One month later — threads rise from two heads in one house, nothing taken
    const t = (frame - 2745) / Math.max(1, MOON_RENT_DURATION - 2745);
    cam = {pos: [lerp(1.5, -0.5, t), lerp(5.8, 6.4, t), lerp(9.0, 11.5, t)], lookAt: [0, 3.6, -7.2], fov: 50};
  }

  const threadSnap = interpolate(frame, [2300, 2360], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const grandpaFace: FaceId = frame < 2300 ? 'calmSmile' : frame < 2514 ? 'confused' : 'crying';
  const nadiaFace: FaceId =
    frame < 1204 ? 'calmSmile' : frame < 1431 ? 'woah' : frame < 2086 ? 'shocked' : frame < 2300 ? 'calmSmile' : 'happy';
  const nadiaPose: PoseName = frame < 2086 ? 'idle' : frame < 2300 ? 'talk' : frame < 2514 ? 'idle' : 'point';

  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/moon-rent.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomSet warm={frame >= 449 && frame < 1668} moonInWindow={frame >= 1934 && frame < 2514} />

            {/* Shot 2: man before the empty hook */}
            {frame >= 175 && frame < 303 && (
              <>
                <mesh position={[0.4, 4.1, -5.7]} castShadow>
                  <torusGeometry args={[0.28, 0.07, 8, 16]} />
                  <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
                </mesh>
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="confused" skinColor="#F5DEC9" pose="idle" position={[0.4, 0, -3.4]} rotation={[0, 0, 0]} />
              </>
            )}

            {/* Shot 4: soup kitchen — Mayor blank, Rosa family tasting */}
            {frame >= 449 && frame < 654 && (
              <>
                <SoupTableProp position={[0, 0, -3.0]} />
                <RobloxSeedCharacter outfit="Mayor_Tuxedo" hair="Bacon_Brown" face="confused" skinColor="#F5DEC9" pose="idle" position={[-3.4, 0, -3.2]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="talk" phaseOffset={0.6} position={[0.2, 0, -5.2]} rotation={[0, Math.PI, 0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="disgusted" skinColor="#E6B891" pose="idle" phaseOffset={1.1} position={[3.4, 0, -3.2]} rotation={[0, -0.4, 0]} />
              </>
            )}

            {/* Shots 5-9: study / kitchen — Grandpa and Nadia (Max) with the notebooks */}
            {frame >= 654 && frame < 1668 && (
              <>
                <NotebookStackProp position={[-4.6, 0, -5.2]} count={6} />
                <NotebookStackProp position={[-4.6, 0, -3.4]} count={4} />
                <NotebookStackProp position={[4.8, 0, -5.2]} count={5} />
                <mesh position={[0, 1.35, -3.6]} castShadow receiveShadow>
                  <boxGeometry args={[5.2, 0.22, 2.2]} />
                  <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
                </mesh>
                {frame >= 1007 && <CalendarProp position={[5.6, 4.6, -5.7]} />}
                {frame >= 1204 && frame < 1431 && <DeskLampProp position={[2.6, 1.45, -3.8]} />}
                <OpenNotebookProp
                  position={[0, 1.46, -3.6]}
                  stars={frame < 1007 ? 0 : frame < 1204 ? 2 : frame < 1431 ? 4 : 5}
                />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face={frame < 846 ? 'calmSmile' : frame < 1007 ? 'happy' : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame < 1204 ? 'talk' : 'idle'}
                  position={[1.9, 0, -3.5]}
                  rotation={[0, -0.5, 0]}
                />
                {(frame >= 846 || frame >= 1204) && frame >= 846 && (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face={nadiaFace}
                    skinColor="#F2CCA8"
                    pose={frame < 1204 ? 'idle' : 'point'}
                    scale={0.72}
                    position={[-1.9, 0, -3.4]}
                    rotation={[0, 0.5, 0]}
                  />
                )}
                {frame >= 1431 && (
                  <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="laugh" skinColor="#F5DEC9" pose="idle" phaseOffset={0.8} position={[-4.9, 0, -1.2]} rotation={[0, 0.9, 0]} />
                )}
              </>
            )}

            {/* Shots 10-15: hospital ward */}
            {frame >= 1668 && frame < 2745 && (
              <>
                <BedProp position={[1.6, 0, -4.4]} rotY={0.15} />
                <CalendarProp position={[-3.8, 4.8, -5.7]} />
                <NotebookStackProp position={[4.9, 0, -2.2]} count={1} />
                <OpenNotebookProp position={[4.9, 0.62, -2.2]} stars={frame >= 2514 ? 5 : 3} />
                <mesh position={[4.9, 0.3, -2.2]} castShadow>
                  <boxGeometry args={[2.2, 0.6, 1.6]} />
                  <NoiseMaterial kind="wood" color="#7a5230" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair={null}
                  face={grandpaFace}
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[1.6, 0.55, -4.6]}
                  rotation={[-0.35, 0, 0]}
                />
                {frame >= 2300 && <SilverThreadProp position={[1.6, 4.6, -4.6]} length={6} broken={threadSnap > 0.5} />}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={nadiaFace}
                  skinColor="#F2CCA8"
                  pose={nadiaPose}
                  scale={0.72}
                  position={[-1.7, 0, -3.2]}
                  rotation={[0, 0.65, 0]}
                />
                {frame >= 1846 && frame < 1934 && (
                  <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Cute_Girl" face="calmSmile" skinColor="#E6B891" pose="talk" phaseOffset={0.4} position={[-4.6, 0, -3.4]} rotation={[0, 0.8, 0]} />
                )}
                {frame >= 2086 && frame < 2300 && (
                  <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="laugh" skinColor="#F5DEC9" pose="wave" phaseOffset={0.9} position={[5.4, 0, -0.6]} rotation={[0, -0.9, 0]} />
                )}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {frame < 175 && (
              <>
                <MoonProp position={[6.5, 13.5, -22]} scale={1.4} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="closedSmile" skinColor="#F5DEC9" pose="idle" position={[-4.5, 0.2, -6.1]} />
                <SilverThreadProp position={[-4.5, 4.4, -6.1]} length={8} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="closedSmile" skinColor="#D9A173" pose="idle" phaseOffset={0.7} position={[-0.5, 0.2, -6.1]} />
                <SilverThreadProp position={[-0.5, 4.4, -6.1]} length={9} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="closedSmile" skinColor="#C68659" pose="idle" phaseOffset={1.3} position={[3.6, 0.2, -6.1]} />
                <SilverThreadProp position={[3.6, 4.4, -6.1]} length={8} />
              </>
            )}
            {frame >= 303 && frame < 449 && (
              <>
                <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="confused" skinColor="#F2CCA8" pose="idle" position={[-16.8, 0.2, -6.1]} rotation={[0, 0.2, 0]} />
                <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Black_Messy_Anime" face="confused" skinColor="#F5DEC9" pose="point" phaseOffset={0.6} position={[-13.8, 0.2, -6.1]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="woah" skinColor="#E6B891" pose="idle" phaseOffset={1.2} position={[-10.8, 0.2, -6.1]} rotation={[0, -0.2, 0]} />
              </>
            )}
            {frame >= 2745 && (
              <>
                <MoonProp position={[6.5, 13.5, -22]} scale={1.4} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="closedSmile" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-1.8, 0.2, -6.1]} />
                <SilverThreadProp position={[-1.8, 3.4, -6.1]} length={9} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair={null} face="closedSmile" skinColor="#F5DEC9" pose="idle" phaseOffset={0.8} position={[1.8, 0.2, -6.1]} />
                <SilverThreadProp position={[1.8, 4.4, -6.1]} length={9} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
