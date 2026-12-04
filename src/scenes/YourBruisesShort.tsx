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
import cuesData from '../data/your-bruises-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const YOUR_BRUISES_DURATION = cuesData.durationInFrames;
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

/** Purple bruise patch physically on skin (flat disc) — storytelling via face/pose plus these marks */
const BruisePatch: React.FC<{position: [number, number, number]; scale?: number; opacity?: number}> = ({position, scale = 1, opacity = 0.9}) => (
  <mesh position={position}>
    <circleGeometry args={[0.2 * scale, 12]} />
    <meshStandardMaterial color="#5f3dc4" roughness={0.9} transparent opacity={opacity} />
  </mesh>
);

/** Simple skateboard prop */
const SkateboardProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh castShadow>
      <boxGeometry args={[1.9, 0.12, 0.55]} />
      <NoiseMaterial kind="wood" color="#e8590c" repeat={[2, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[-0.6, -0.18, 0]} castShadow>
      <sphereGeometry args={[0.16, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} bumpScale={0.02} roughness={0.8} />
    </mesh>
    <mesh position={[0.6, -0.18, 0]} castShadow>
      <sphereGeometry args={[0.16, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} bumpScale={0.02} roughness={0.8} />
    </mesh>
  </group>
);

/** Simple classroom / hospital desk prop */
const DeskProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.16, 1.3]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[2, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.4, 0]} castShadow>
      <boxGeometry args={[1.9, 0.8, 1.0]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
  </group>
);

/** Hospital bed prop */
const HospitalBedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 0.5, 4.4]} />
      <NoiseMaterial kind="metal" color="#ced4da" repeat={[2, 3]} metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.1, 0.1]} castShadow>
      <boxGeometry args={[2.2, 0.35, 4.0]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.2, 0.9]} castShadow>
      <boxGeometry args={[2.25, 0.25, 2.2]} />
      <NoiseMaterial kind="stucco" color="#ffa8a8" repeat={[2, 2]} bumpScale={0.05} roughness={0.88} />
    </mesh>
  </group>
);

/** Inline interior room (home / classroom / hospital share the shell, mood changes dressing) */
const InteriorRoom: React.FC<{hospital?: boolean}> = ({hospital = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[22, 0.1, 18]} />
      <NoiseMaterial kind={hospital ? 'concrete' : 'wood'} color={hospital ? '#dbe4ea' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[22, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#eef3f7' : '#e9d8c3'} repeat={[6, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <mesh position={[-8, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 18]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#d7e2ec' : '#dcc7a8'} repeat={[5, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <pointLight position={[0, 6.5, 1]} color={hospital ? '#e7f5ff' : '#ffd9a0'} intensity={hospital ? 36 : 40} distance={22} />
  </group>
);

/**
 * Roblox Short: "Your Bruises" (R17)
 * One shot per beat, boundaries exactly from your-bruises-cues.json beatTimings.
 * Bruises are shown via face/pose storytelling plus flat purple patches on the hero.
 * No floating counters, no floating UI, no emojis. Hero is Max (narrator Tom), kid scale.
 */
export const YourBruisesShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inTown = frame < 273 || (frame >= 382 && frame < 531) || (frame >= 666 && frame < 1105) || (frame >= 1559 && frame < 1720) || (frame >= 1990 && frame < 2133);
  const inHospital = frame >= 1720;

  let mood: TownMood = 'day';
  if (frame >= 1559 && frame < 1720) mood = 'alert';
  else if (frame >= 2261) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4.2, 7], lookAt: [0, 2.8, -6], fov: 48};

  if (frame < 142) {
    // Shot 1 (hook_1): Wide schoolyard, Milo wipes out and a bruise blooms on Max
    const t = frame / 142;
    cam = {pos: [lerp(-2, 0.5, t), lerp(5, 4.2, t), lerp(8, 6, t)], lookAt: [0, 2.6, -6.1], fov: 50};
  } else if (frame < 273) {
    // Shot 2 (hook_2): Max at home side of town, fresh bruise with no cause nearby
    const t = (frame - 142) / 131;
    cam = {pos: [lerp(1, 0.3, t), 3.8, lerp(2.4, 1.6, t)], lookAt: [0, 2.6, -6.1], fov: 45};
  } else if (frame < 382) {
    // Shot 3 (hook_3): Interior mirror close, Max covered in unearned bruises
    const t = (frame - 273) / 109;
    cam = {pos: [lerp(-0.8, -0.2, t), 3.6, lerp(2.6, 1.9, t)], lookAt: [-1.2, 2.6, -3.5], fov: 44};
  } else if (frame < 531) {
    // Shot 4 (world_1): Skate park tracking Milo toward the ramp, Max wary
    const t = (frame - 382) / 149;
    cam = {pos: [lerp(-4, -1, t), 3.9, lerp(5, 3.8, t)], lookAt: [lerp(-2, 0.5, t), 2.7, -6.1], fov: 47};
  } else if (frame < 666) {
    // Shot 5 (world_2): Home hall, stern parents flanking small Max
    const t = (frame - 531) / 135;
    cam = {pos: [lerp(-1, 0.2, t), lerp(4.3, 3.9, t), lerp(5.6, 4.6, t)], lookAt: [0, 2.5, -3.5], fov: 48};
  } else if (frame < 799) {
    // Shot 6 (world_3): Two-shot at skate park, Milo shrugs, new bruise on Max
    const t = (frame - 666) / 133;
    cam = {pos: [lerp(0.8, 0.1, t), 3.7, lerp(4, 3.2, t)], lookAt: [0.2, 2.5, -6.1], fov: 46};
  } else if (frame < 954) {
    // Shot 7 (stakes_1): Ramp montage drift, Max clutching arm then legs
    const t = (frame - 799) / 155;
    cam = {pos: [lerp(-3, 2, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [lerp(-1.5, 1, t), 2.5, -6.1], fov: 48};
  } else if (frame < 1105) {
    // Shot 8 (stakes_2): Hill crash cut to dinner pain (town side)
    const t = (frame - 954) / 151;
    cam = {pos: [lerp(-1.5, -0.4, t), 3.8, lerp(3.8, 3, t)], lookAt: [-0.6, 2.5, -6.1], fov: 46};
  } else if (frame < 1250) {
    // Shot 9 (stakes_3): Quiet interior close, new bruise blooms while Milo is away
    const t = (frame - 1105) / 145;
    cam = {pos: [lerp(0.7, 0.2, t), 3.5, lerp(2.2, 1.5, t)], lookAt: [-1.2, 2.5, -3.5], fov: 44};
  } else if (frame < 1405) {
    // Shot 10 (climax_1): Flashback interior, Milo hiding his rib side
    const t = (frame - 1250) / 155;
    cam = {pos: [lerp(-1.4, -0.6, t), 3.6, lerp(3.4, 2.6, t)], lookAt: [0.6, 2.5, -3.5], fov: 45};
  } else if (frame < 1559) {
    // Shot 11 (climax_2): Classroom push-in as Max collapses between desks
    const t = (frame - 1405) / 154;
    cam = {pos: [lerp(-1.2, -0.3, t), lerp(4.2, 3.4, t), lerp(4.8, 3.4, t)], lookAt: [-0.8, 2.2, -3.6], fov: 47};
  } else if (frame < 1720) {
    // Shot 12 (climax_3): Town street aftermath, Milo down beside broken board
    const t = (frame - 1559) / 161;
    cam = {pos: [lerp(1.8, 0.6, t), lerp(4.6, 3.8, t), lerp(6.4, 5, t)], lookAt: [0.6, 2.2, -6.1], fov: 49};
  } else if (frame < 1842) {
    // Shot 13 (twist_1): Hospital corridor two-shot, Milo's mom tells the truth
    const t = (frame - 1720) / 122;
    cam = {pos: [lerp(-1, -0.3, t), 3.7, lerp(3.6, 2.9, t)], lookAt: [0, 2.6, -3.6], fov: 45};
  } else if (frame < 1990) {
    // Shot 14 (twist_2): Push-in on Max as guilt dawns, flashback Milo behind
    const t = (frame - 1842) / 148;
    cam = {pos: [lerp(0.8, 0.2, t), 3.6, lerp(2.8, 2, t)], lookAt: [-1.2, 2.6, -3.5], fov: 44};
  } else if (frame < 2133) {
    // Shot 15 (twist_3): Town montage drift, Milo quietly taking marks
    const t = (frame - 1990) / 143;
    cam = {pos: [lerp(-3, 2.4, t), 3.9, lerp(5, 4.2, t)], lookAt: [lerp(-1.4, 1.4, t), 2.5, -6.1], fov: 48};
  } else if (frame < 2261) {
    // Shot 16 (twist_4): Hospital doorway wide, Max bruises beside Milo bed
    const t = (frame - 2133) / 128;
    cam = {pos: [lerp(-1.6, -0.6, t), lerp(4.4, 4, t), lerp(6.4, 5.4, t)], lookAt: [0.4, 2.3, -3.8], fov: 49};
  } else if (frame < 2394) {
    // Shot 17 (finale_1): Bedside mornings, Max bruises fading as Milo heals
    const t = (frame - 2261) / 133;
    cam = {pos: [lerp(1.2, 0.6, t), 3.7, lerp(3.8, 3.1, t)], lookAt: [0.6, 2.4, -3.7], fov: 46};
  } else {
    // Shot 18 (finale_2): Milo wakes, close on his grin then Max clear arm
    const t = (frame - 2394) / Math.max(1, YOUR_BRUISES_DURATION - 2394);
    cam = {pos: [lerp(0.9, 0.3, t), 3.6, lerp(3.2, 2.5, t)], lookAt: [0.7, 2.5, -3.7], fov: 45};
  }

  const fadeOpacity = interpolate(frame, [2261, 2392], [0.9, 0.05], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const collapseY = interpolate(frame, [1495, 1556], [0, -1.1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const bloomScale = interpolate(frame, [1105, 1160], [0.3, 1.15], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const maxFace: FaceId =
    frame < 142 ? 'tired' : frame < 273 ? 'hmph' : frame < 382 ? 'tired' : frame < 531 ? 'scared' : frame < 666 ? 'neutral' : frame < 799 ? 'hmph' : frame < 1105 ? 'scared' : frame < 1250 ? 'confused' : frame < 1405 ? 'neutral' : frame < 1559 ? 'scared' : frame < 1720 ? 'shocked' : frame < 1990 ? 'shocked' : frame < 2261 ? 'crying' : frame < 2394 ? 'calmSmile' : 'laugh';
  const maxPose: PoseName = frame >= 1405 && frame < 1559 ? 'shocked' : frame >= 531 && frame < 666 ? 'idle' : 'idle';

  // Bruise visibility: heavy until finale fade, clear in finale_2
  const showBruises = frame < 2394;
  const bruiseOpacity = frame >= 2261 ? fadeOpacity : 0.9;

  return (
    <AbsoluteFill style={{backgroundColor: inTown ? '#0b1026' : '#141a26'}}>
      <Audio src={staticFile('audio/your-bruises.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inTown && !inHospital ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* Max (hero, narrator Tom) on north sidewalk */}
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={maxFace} skinColor="#F2CCA8" pose={maxPose} scale={0.72} position={[-1.6, 0.2, -6.1]} rotation={[0, 0.15, 0]} />
            {showBruises && (
              <>
                <BruisePatch position={[-1.05, 2.05, -5.55]} opacity={bruiseOpacity} />
                <BruisePatch position={[-2.1, 1.7, -5.55]} scale={0.8} opacity={bruiseOpacity} />
                {frame >= 1105 && <BruisePatch position={[-1.45, 2.35, -5.55]} scale={bloomScale} opacity={bruiseOpacity} />}
              </>
            )}
            {/* Milo the daredevil */}
            {frame < 1559 || frame >= 1990 ? (
              <>
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face={frame < 799 ? 'bigSmile' : frame >= 1990 ? 'calmSmile' : 'yeah'} skinColor="#E6B891" pose={frame >= 382 && frame < 531 ? 'walk' : 'idle'} scale={0.72} position={[1.9, 0.2, -6.1]} rotation={[0, -0.2, 0]} phaseOffset={0.5} />
                <SkateboardProp position={[1.9, 0.45, -5.4]} />
              </>
            ) : (
              <>
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="tired" skinColor="#E6B891" pose="idle" scale={0.72} position={[1.9, -0.5, -6.1]} rotation={[0.5, -0.2, 0]} phaseOffset={0.5} />
                <SkateboardProp position={[4.6, 0.3, -5.6]} rotY={0.7} />
              </>
            )}
          </>
        ) : (
          <>
            <InteriorRoom hospital={inHospital} />
            {inHospital && <HospitalBedProp position={[1.8, 0, -4.4]} />}
            {inHospital && frame >= 2133 && (
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face={frame >= 2394 ? 'bigSmile' : 'tired'} skinColor="#E6B891" pose="idle" scale={0.72} position={[1.8, 0.55, -4.2]} rotation={[0, -0.2, 0]} phaseOffset={0.5} />
            )}
            {/* Max inside */}
            <RobloxSeedCharacter
              outfit="Street_Hoodie_Green"
              hair="Brown_Floof"
              face={maxFace}
              skinColor="#F2CCA8"
              pose={maxPose}
              scale={0.72}
              position={frame >= 1405 && frame < 1559 ? [-0.8, collapseY, -3.6] : [-1.4, 0, -3.5]}
              rotation={[0, 0.15, 0]}
            />
            {showBruises && (
              <>
                <BruisePatch position={[-0.9, 2.05, -2.95]} opacity={bruiseOpacity} />
                <BruisePatch position={[-1.85, 1.7, -2.95]} scale={0.85} opacity={bruiseOpacity} />
                <BruisePatch position={[-1.3, 2.4, -2.95]} scale={0.7} opacity={bruiseOpacity} />
                {frame >= 1105 && frame < 1250 && <BruisePatch position={[-1.55, 1.95, -2.95]} scale={bloomScale} opacity={bruiseOpacity} />}
                {frame >= 1405 && frame < 1720 && <BruisePatch position={[-1.1, 1.45, -2.95]} scale={1.2} opacity={bruiseOpacity} />}
              </>
            )}
            {/* Classroom desks */}
            {frame >= 1405 && frame < 1559 && (
              <>
                <DeskProp position={[-4.2, 0, -3.8]} />
                <DeskProp position={[2.4, 0, -3.8]} />
                <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Bacon_Brown" face="shocked" skinColor="#F5DEC9" pose="shocked" position={[4.8, 0, -3.7]} rotation={[0, -0.4, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="shocked" skinColor="#D9A173" pose="shocked" scale={0.72} position={[-4.6, 0, -1.2]} rotation={[0, 0.4, 0]} phaseOffset={0.8} />
              </>
            )}
            {/* Parents in world_2 */}
            {frame >= 531 && frame < 666 && (
              <>
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="angry" skinColor="#F5DEC9" pose="idle" position={[-4.6, 0, -3.5]} rotation={[0, 0.35, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="hmph" skinColor="#F5DEC9" pose="idle" position={[1.8, 0, -3.5]} rotation={[0, -0.35, 0]} phaseOffset={0.6} />
              </>
            )}
            {/* Flashback Milo hiding rib (climax_1 / twist_2) */}
            {(frame >= 1250 && frame < 1405) || (frame >= 1842 && frame < 1990) ? (
              <>
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="neutral" skinColor="#E6B891" pose="idle" scale={0.72} position={[1.9, 0, -3.5]} rotation={[0, -0.25, 0]} phaseOffset={0.5} />
                <BruisePatch position={[2.35, 1.95, -2.95]} scale={1.1} />
              </>
            ) : null}
            {/* Milo's mom in hospital beats */}
            {frame >= 1720 && frame < 1990 && (
              <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Cute_Girl" face="crying" skinColor="#F5DEC9" pose="talk" position={[1.9, 0, -3.5]} rotation={[0, -0.3, 0]} phaseOffset={0.3} />
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
