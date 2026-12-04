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
import cuesData from '../data/he-never-stops-complaining-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const NEVER_STOPS_COMPLAINING_DURATION = cuesData.durationInFrames;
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

/** Wooden door frame covered in pencil height marks (physical law prop) */
const DoorFrameProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[-1.1, 3.4, 0]} castShadow>
      <boxGeometry args={[0.35, 6.8, 0.5]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[1, 4]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[1.1, 3.4, 0]} castShadow>
      <boxGeometry args={[0.35, 6.8, 0.5]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[1, 4]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 6.9, 0]} castShadow>
      <boxGeometry args={[2.55, 0.35, 0.5]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[1.6, 2.3, 2.9, 3.8, 4.4, 5.3, 5.9].map((y, i) => (
      <mesh key={i} position={[1.1, y, 0.28]}>
        <boxGeometry args={[0.5, 0.05, 0.03]} />
        <meshStandardMaterial color={i % 2 === 0 ? '#343a40' : '#e03131'} />
      </mesh>
    ))}
    {[2.0, 3.1, 4.0, 5.0].map((y, i) => (
      <mesh key={`l${i}`} position={[-1.1, y, 0.28]}>
        <boxGeometry args={[0.42, 0.05, 0.03]} />
        <meshStandardMaterial color="#343a40" />
      </mesh>
    ))}
  </group>
);

/** Dining table with bowls (physical prop) */
const DiningTableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[6.4, 0.22, 2.6]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[4, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[-2.8, 2.8].map((x) => (
      <mesh key={x} position={[x, 0.75, 0]} castShadow>
        <boxGeometry args={[0.3, 1.5, 2.2]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
      </mesh>
    ))}
    {[-1.9, 0, 1.9].map((x) => (
      <mesh key={`b${x}`} position={[x, 1.85, 0.4]} castShadow>
        <cylinderGeometry args={[0.42, 0.3, 0.35, 12]} />
        <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/** Framed family photo hanging on a wall (physical prop) */
const PhotoFrameProp: React.FC<{position: [number, number, number]; tallJonah?: boolean}> = ({
  position,
  tallJonah = true,
}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[2.6, 2.0, 0.12]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[2, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.08]}>
      <boxGeometry args={[2.3, 1.7, 0.04]} />
      <meshStandardMaterial color={tallJonah ? '#ffe9a8' : '#ced4da'} roughness={0.7} />
    </mesh>
    <mesh position={[-0.6, -0.25, 0.12]}>
      <boxGeometry args={[0.4, 1.0, 0.03]} />
      <meshStandardMaterial color="#495057" />
    </mesh>
    <mesh position={[0.55, -0.25 + (tallJonah ? 0.22 : -0.12), 0.12]}>
      <boxGeometry args={[0.4, tallJonah ? 1.45 : 0.8, 0.03]} />
      <meshStandardMaterial color="#212529" />
    </mesh>
  </group>
);

/** School stage: raised platform, curtain sides, spotlight cone (physical set) */
const StageSetProp: React.FC = () => (
  <group>
    <mesh position={[0, 0.55, -3.5]} castShadow receiveShadow>
      <boxGeometry args={[20, 1.1, 7]} />
      <NoiseMaterial kind="wood" color="#5c3317" repeat={[6, 2]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[-8.6, 5, -6.4]} castShadow>
      <boxGeometry args={[2.2, 10, 0.5]} />
      <NoiseMaterial kind="stucco" color="#a61e4d" repeat={[1, 4]} bumpScale={0.08} roughness={0.95} />
    </mesh>
    <mesh position={[8.6, 5, -6.4]} castShadow>
      <boxGeometry args={[2.2, 10, 0.5]} />
      <NoiseMaterial kind="stucco" color="#a61e4d" repeat={[1, 4]} bumpScale={0.08} roughness={0.95} />
    </mesh>
    <mesh position={[0, 9.6, -6.4]} castShadow>
      <boxGeometry args={[19.5, 1.2, 0.5]} />
      <NoiseMaterial kind="stucco" color="#862e4d" repeat={[6, 1]} bumpScale={0.08} roughness={0.95} />
    </mesh>
    <pointLight position={[0, 9, 1]} intensity={70} distance={24} color="#fff3bf" />
  </group>
);

/** Generic home / hall interior shell */
const InteriorRoom: React.FC<{stage?: boolean; children?: React.ReactNode}> = ({stage = false, children}) => (
  <group>
    <ambientLight intensity={stage ? 0.45 : 0.8} />
    <pointLight position={[0, 8, 4]} intensity={stage ? 30 : 55} distance={28} color="#ffe8cc" />
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[30, 0.1, 20]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[7, 5]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5.5, -7]} receiveShadow>
      <boxGeometry args={[30, 11, 0.4]} />
      <NoiseMaterial kind="stucco" color={stage ? '#3b3050' : '#f1e3c6'} repeat={[7, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 20]} />
      <NoiseMaterial kind="stucco" color={stage ? '#332a45' : '#e6d3ae'} repeat={[5, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[11, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 20]} />
      <NoiseMaterial kind="stucco" color={stage ? '#332a45' : '#e6d3ae'} repeat={[5, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {stage && <StageSetProp />}
    {children}
  </group>
);

/**
 * Roblox Short: "He Never Stops Complaining" (R07)
 * Law device: the pencil-marked door frame (physical prop) plus Jonah's
 * visible scale shrinking with every complaint. One shot per beat; boundaries
 * are the exact beatTimings startFrames from
 * src/data/he-never-stops-complaining-cues.json (5,140,292,510,706,927,1153,
 * 1353,1442,1631,1801,2039,2235,2426).
 */
export const NeverStopsComplainingShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const onStage = frame >= 1442 && frame < 2426;

  let cam: ShotCamera = {pos: [0, 4.6, 8], lookAt: [0, 3.4, -3], fov: 47};

  if (frame < 140) {
    // Shot 1 (hook_1): Breakfast table - a man complains about toast and pops shorter
    const t = frame / 140;
    cam = {pos: [lerp(-2.0, -0.6, t), 4.5, lerp(7.6, 6.4, t)], lookAt: [-1.8, 3.2, -3.2], fov: 46};
  } else if (frame < 292) {
    // Shot 2 (hook_2): The door frame covered in height marks
    const t = (frame - 140) / 152;
    cam = {pos: [lerp(1.6, 0.8, t), 4.6, lerp(5.2, 4.2, t)], lookAt: [3.9, 3.8, -6.6], fov: 45};
  } else if (frame < 510) {
    // Shot 3 (world_1): Jonah complains about soup, rain, soup - pop, pop, pop
    const t = (frame - 292) / 218;
    cam = {pos: [lerp(-1.4, -0.4, t), 4.5, lerp(7.2, 6.2, t)], lookAt: [-2.2, 3.2, -3.2], fov: 46};
  } else if (frame < 706) {
    // Shot 4 (world_2): Photo wall and the zigzag door frame marks
    const t = (frame - 510) / 196;
    cam = {pos: [lerp(-3.4, 1.8, t), 4.7, lerp(4.8, 4.4, t)], lookAt: [lerp(-4.2, 3.9, t), 3.9, -6.7], fov: 47};
  } else if (frame < 927) {
    // Shot 5 (stakes_1): Morning chaos - Jonah complains, Max slumps over cereal
    const t = (frame - 706) / 221;
    cam = {pos: [lerp(1.8, 0.6, t), 4.5, lerp(7.4, 6.4, t)], lookAt: [0.4, 3.1, -3.2], fov: 46};
  } else if (frame < 1153) {
    // Shot 6 (clues_1): Max studies the calendar dates beside full-height marks
    const t = (frame - 927) / 226;
    cam = {pos: [lerp(2.6, 1.8, t), 4.4, lerp(4.6, 3.8, t)], lookAt: [3.9, 3.6, -6.6], fov: 44};
  } else if (frame < 1353) {
    // Shot 7 (clues_2): Flashback - cracked window, Jonah storms in complaining loudly
    const t = (frame - 1153) / 200;
    cam = {pos: [lerp(-2.4, -1.2, t), 4.6, lerp(7.6, 6.6, t)], lookAt: [-0.6, 3.3, -3.4], fov: 47};
  } else if (frame < 1442) {
    // Shot 8 (clues_3): Parents lecture a much shorter Jonah; little Max slips away
    const t = (frame - 1353) / 89;
    cam = {pos: [lerp(1.2, 0.4, t), 4.4, lerp(6.8, 6.0, t)], lookAt: [-0.8, 3.0, -3.4], fov: 45};
  } else if (frame < 1631) {
    // Shot 9 (climax_1): School stage - Max steps into the spotlight and freezes
    const t = (frame - 1442) / 189;
    cam = {pos: [lerp(-1.8, -0.8, t), 4.6, lerp(6.4, 5.2, t)], lookAt: [0, 3.9, -3.6], fov: 45};
  } else if (frame < 1801) {
    // Shot 10 (climax_2): ACTIVE SPEAKER focus - Max close-up, mind blank under lights
    const t = (frame - 1631) / 170;
    cam = {pos: [lerp(0.9, 0.4, t), 4.5, lerp(2.4, 1.6, t)], lookAt: [0, 3.8, -3.6], fov: 43};
  } else if (frame < 2039) {
    // Shot 11 (climax_3): Jonah stands in the front row ranting, shrinking pop by pop
    const t = (frame - 1801) / 238;
    cam = {pos: [lerp(-3.2, -2.2, t), 4.3, lerp(7.8, 6.8, t)], lookAt: [-3.6, 3.2, 1.8], fov: 46};
  } else if (frame < 2235) {
    // Shot 12 (twist_1): Max delivers his line while heads stay turned to Jonah
    const t = (frame - 2039) / 196;
    cam = {pos: [lerp(1.6, 0.8, t), 4.6, lerp(5.8, 4.8, t)], lookAt: [0, 3.8, -3.6], fov: 45};
  } else if (frame < 2426) {
    // Shot 13 (finale_1): Backstage family photo - Jonah shortest he has ever been
    const t = (frame - 2235) / 191;
    cam = {pos: [lerp(-1.6, -0.6, t), 4.5, lerp(7.0, 6.0, t)], lookAt: [0, 3.3, -4.4], fov: 46};
  } else {
    // Shot 14 (finale_2): ACTIVE SPEAKER Max - writing "worth it" by the lowest mark
    const t = (frame - 2426) / Math.max(1, NEVER_STOPS_COMPLAINING_DURATION - 2426);
    cam = {pos: [lerp(2.4, 1.7, t), 4.2, lerp(4.0, 3.2, t)], lookAt: [3.9, 3.2, -6.6], fov: 44};
  }

  // Jonah shrink steps: each complaint pops him a little shorter
  const jonahWorldScale = interpolate(frame, [330, 360, 420, 450, 480, 508], [1.1, 1.04, 1.1, 1.04, 1.1, 1.02], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const jonahStakesScale = interpolate(frame, [740, 770, 820, 850, 890, 920], [1.1, 1.05, 1.1, 1.04, 1.1, 1.03], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const jonahFlashScale = interpolate(frame, [1200, 1240, 1280, 1320, 1351], [1.08, 1.02, 0.97, 0.92, 0.9], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const jonahRantScale = interpolate(frame, [1850, 1900, 1950, 2000, 2037], [1.1, 1.04, 0.98, 0.92, 0.88], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const jonahFace: FaceId = frame < 1442 ? 'angry' : frame < 2235 ? 'yeah' : 'hmph';
  const jonahPose: PoseName = frame >= 1801 && frame < 2039 ? 'point' : frame >= 1153 && frame < 1442 ? 'point' : 'talk';

  return (
    <AbsoluteFill style={{backgroundColor: '#141a26'}}>
      <Audio src={staticFile('audio/he-never-stops-complaining.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        <InteriorRoom stage={onStage}>
          {!onStage && <DoorFrameProp position={[3.9, 0, -6.6]} />}

          {frame < 140 && (
            <>
              <DiningTableProp position={[0, 0, -3.2]} />
              <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="angry" skinColor="#F5DEC9" pose="talk" position={[-1.8, 0, -4.6]} rotation={[0, 0.15, 0]} scale={interpolate(frame, [60, 75], [1, 0.94], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="hmph" skinColor="#F2CCA8" pose="idle" phaseOffset={0.6} position={[1.8, 0, -4.6]} rotation={[0, -0.15, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[0, 0, -1.2]} rotation={[0, Math.PI, 0]} />
            </>
          )}

          {frame >= 140 && frame < 292 && (
            <>
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="idle" position={[1.2, 0, -4.6]} rotation={[0, -0.4, 0]} />
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="calmSmile" skinColor="#E6B891" pose="point" phaseOffset={0.4} position={[-2.2, 0, -4.8]} rotation={[0, 0.5, 0]} />
            </>
          )}

          {frame >= 292 && frame < 510 && (
            <>
              <DiningTableProp position={[0, 0, -3.2]} />
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="angry" skinColor="#E6B891" pose="talk" scale={jonahWorldScale} position={[-2.2, 0, -4.7]} rotation={[0, 0.2, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="hmph" skinColor="#F2CCA8" pose="idle" phaseOffset={0.8} position={[1.6, 0, -1.4]} rotation={[0, Math.PI - 0.3, 0]} />
              <mesh position={[5.2, 4.2, -6.7]}>
                <boxGeometry args={[2.6, 3.0, 0.1]} />
                <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={0.5} />
              </mesh>
            </>
          )}

          {frame >= 510 && frame < 706 && (
            <>
              <PhotoFrameProp position={[-4.4, 4.1, -6.7]} tallJonah={true} />
              <PhotoFrameProp position={[-1.2, 4.1, -6.7]} tallJonah={false} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="simple" skinColor="#F2CCA8" pose="idle" position={[0.4, 0, -3.4]} rotation={[0, -0.3, 0]} />
            </>
          )}

          {frame >= 706 && frame < 927 && (
            <>
              <DiningTableProp position={[0, 0, -3.2]} />
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="angry" skinColor="#E6B891" pose="talk" scale={jonahStakesScale} position={[-2.4, 0, -4.7]} rotation={[0, 0.25, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="tired" skinColor="#F2CCA8" pose="idle" phaseOffset={0.5} position={[1.8, 0, -4.5]} rotation={[0, -0.2, 0]} />
            </>
          )}

          {frame >= 927 && frame < 1153 && (
            <>
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="point" position={[1.4, 0, -4.4]} rotation={[0, -0.35, 0]} />
              <mesh position={[5.6, 3.6, -6.6]} castShadow>
                <boxGeometry args={[1.3, 1.7, 0.08]} />
                <NoiseMaterial kind="stucco" color="#fff9db" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
              </mesh>
            </>
          )}

          {frame >= 1153 && frame < 1442 && (
            <>
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face={jonahFace} skinColor="#E6B891" pose={jonahPose} scale={frame < 1353 ? jonahFlashScale : 0.88} position={[-0.6, 0, -4.8]} rotation={[0, 0.2, 0]} />
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="angry" skinColor="#E6B891" pose="point" phaseOffset={0.3} position={[-4.2, 0, -3.2]} rotation={[0, 0.7, 0]} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="angry" skinColor="#F2CCA8" pose="point" phaseOffset={0.9} position={[3.0, 0, -3.2]} rotation={[0, -0.7, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[5.6, 0, -5.6]} rotation={[0, -0.4, 0]} />
              <mesh position={[-6.4, 4.4, -6.7]}>
                <boxGeometry args={[2.2, 2.6, 0.08]} />
                <meshStandardMaterial color="#dbe4ff" roughness={0.3} transparent opacity={0.6} />
              </mesh>
            </>
          )}

          {frame >= 1442 && frame < 1801 && (
            <>
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 1631 ? 'neutral' : 'scared'} skinColor="#F2CCA8" pose={frame < 1631 ? 'idle' : 'shocked'} position={[0, 1.1, -3.6]} />
              <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Blonde_Bob" face="shocked" skinColor="#F5DEC9" pose="idle" position={[-6.8, 1.1, -5.2]} rotation={[0, 0.6, 0]} />
              <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="neutral" skinColor="#E6B891" pose="sit" phaseOffset={0.5} position={[-3.4, 0, 2.6]} rotation={[0, Math.PI, 0]} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="neutral" skinColor="#D9A173" pose="sit" phaseOffset={1.1} position={[3.4, 0, 2.6]} rotation={[0, Math.PI, 0]} />
            </>
          )}

          {frame >= 1801 && frame < 2235 && (
            <>
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 2039 ? 'scared' : 'happy'} skinColor="#F2CCA8" pose={frame < 2039 ? 'shocked' : 'talk'} position={[0, 1.1, -3.6]} />
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="angry" skinColor="#E6B891" pose="point" scale={jonahRantScale} position={[-3.6, 0, 1.9]} rotation={[0, Math.PI - 0.3, 0]} />
              <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Blonde_Bob" face="laugh" skinColor="#F5DEC9" pose="idle" phaseOffset={0.4} position={[5.8, 1.1, -5.0]} rotation={[0, -0.5, 0]} />
              <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Blonde" face="laugh" skinColor="#E6B891" pose="sit" phaseOffset={1.0} position={[3.2, 0, 2.8]} rotation={[0, Math.PI + 0.5, 0]} />
            </>
          )}

          {frame >= 2235 && frame < 2426 && (
            <>
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="bigSmile" skinColor="#E6B891" pose="wave" position={[-3.8, 0, -4.4]} rotation={[0, 0.3, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose="wave" phaseOffset={0.5} position={[0, 0, -4.4]} />
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="hmph" skinColor="#E6B891" pose="idle" scale={0.86} phaseOffset={1.0} position={[3.8, 0, -4.4]} rotation={[0, -0.3, 0]} />
            </>
          )}

          {frame >= 2426 && (
            <>
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="calmSmile" skinColor="#F2CCA8" pose="point" position={[1.5, 0, -4.6]} rotation={[0, -0.4, 0]} />
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="idle" scale={1.1} phaseOffset={0.7} position={[-2.6, 0, -5.2]} rotation={[0, 0.5, 0]} />
            </>
          )}
        </InteriorRoom>
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
