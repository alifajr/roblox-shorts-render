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
import cuesData from '../data/one-sentence-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const ONE_SENTENCE_DURATION = cuesData.durationInFrames;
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

/** Silver-framed photograph prop (the law device) with a warm portrait glow at sunrise */
const PhotoFrameProp: React.FC<{
  position: [number, number, number];
  rotY?: number;
  glow?: number;
  faceDown?: boolean;
}> = ({position, rotY = 0, glow = 0, faceDown = false}) => (
  <group position={position} rotation={[faceDown ? -Math.PI / 2.4 : 0, rotY, 0]}>
    <mesh castShadow>
      <boxGeometry args={[1.7, 2.1, 0.14]} />
      <NoiseMaterial kind="metal" color="#c0c6cc" repeat={[1, 1]} metalness={0.75} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0, 0.09]}>
      <boxGeometry args={[1.35, 1.75, 0.04]} />
      <meshStandardMaterial color="#f3e9d2" emissive="#ffd9a0" emissiveIntensity={glow} roughness={0.5} />
    </mesh>
    {/* Portrait head and shoulders inside the frame */}
    <mesh position={[0, 0.32, 0.12]}>
      <sphereGeometry args={[0.34, 12, 12]} />
      <meshStandardMaterial color="#f2cca8" roughness={0.7} />
    </mesh>
    <mesh position={[0, -0.42, 0.12]}>
      <boxGeometry args={[0.95, 0.65, 0.05]} />
      <meshStandardMaterial color="#2f9e44" roughness={0.8} />
    </mesh>
    {glow > 0.1 && <pointLight position={[0, 0, 0.9]} color="#ffd9a0" intensity={6 * glow} distance={5} />}
  </group>
);

/** Wooden shelf prop the frame sits on */
const ShelfProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[4.6, 0.22, 1.1]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
  </group>
);

/** Cardboard moving box prop */
const MovingBoxProp: React.FC<{position: [number, number, number]; open?: boolean}> = ({position, open = false}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[2.2, 1.7, 2.2]} />
      <NoiseMaterial kind="stucco" color="#c19a6b" repeat={[2, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.95, 0]} rotation={[open ? -0.7 : 0, 0, 0]} castShadow>
      <boxGeometry args={[2.2, 0.1, 1.05]} />
      <NoiseMaterial kind="stucco" color="#a97e50" repeat={[2, 1]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </group>
);

/** Drawer unit prop */
const DrawerProp: React.FC<{position: [number, number, number]; openAmount?: number}> = ({position, openAmount = 0}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[3.2, 2.4, 1.4]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 2]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.45, 0.75 + openAmount * 0.7]} castShadow>
      <boxGeometry args={[2.7, 0.75, 0.12]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
  </group>
);

/** Inline home room (living room / bedroom / new house hallway share the shell) */
const HomeRoom: React.FC<{dark?: boolean; golden?: boolean}> = ({dark = false, golden = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[22, 0.1, 18]} />
      <NoiseMaterial kind="wood" color={dark ? '#4a3520' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[22, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={dark ? '#5a6678' : golden ? '#f0dcbc' : '#e9d8c3'} repeat={[6, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <mesh position={[-8, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 18]} />
      <NoiseMaterial kind="stucco" color={dark ? '#4c586a' : '#dcc7a8'} repeat={[5, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <ShelfProp position={[0, 2.1, -5.4]} />
    <pointLight position={[0, 6.5, 1]} color={golden ? '#ffd9a0' : dark ? '#8fb8ff' : '#ffe3b3'} intensity={dark ? 16 : 38} distance={22} />
  </group>
);

/** Dark truck interior: floor, low walls and stacked boxes */
const TruckInterior: React.FC = () => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[16, 0.1, 16]} />
      <NoiseMaterial kind="metal" color="#3a4149" repeat={[4, 4]} metalness={0.4} roughness={0.6} />
    </mesh>
    <mesh position={[0, 4, -6]} receiveShadow>
      <boxGeometry args={[16, 8, 0.4]} />
      <NoiseMaterial kind="metal" color="#2f363e" repeat={[4, 2]} metalness={0.4} roughness={0.6} />
    </mesh>
    <mesh position={[-7, 4, 0]} receiveShadow>
      <boxGeometry args={[0.4, 8, 16]} />
      <NoiseMaterial kind="metal" color="#2f363e" repeat={[4, 2]} metalness={0.4} roughness={0.6} />
    </mesh>
    <mesh position={[7, 4, 0]} receiveShadow>
      <boxGeometry args={[0.4, 8, 16]} />
      <NoiseMaterial kind="metal" color="#2f363e" repeat={[4, 2]} metalness={0.4} roughness={0.6} />
    </mesh>
    <pointLight position={[0, 5.5, 2]} color="#9ec5ff" intensity={12} distance={16} />
  </group>
);

/**
 * Roblox Short: "One Sentence a Day" (R18)
 * One shot per beat, boundaries exactly from one-sentence-cues.json beatTimings.
 * Law device: a physical silver-framed photograph on a shelf / in a drawer / in a
 * moving box / in the truck / hung by the new front door. No floating counters or
 * speech bubbles. Hero is Max (narrator Deniz).
 */
export const OneSentenceShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inTruck = frame >= 1420 && frame < 2254;
  const inNewHouse = frame >= 2254;

  let cam: ShotCamera = {pos: [0, 4, 5.5], lookAt: [0, 3, -5.2], fov: 48};

  if (frame < 146) {
    // Shot 1 (hook_1): Pre-dawn push-in on the silver frame on the shelf
    const t = frame / 146;
    cam = {pos: [lerp(-1.2, 0.2, t), lerp(4.2, 3.6, t), lerp(3.4, 2.2, t)], lookAt: [0, 3.2, -5.3], fov: 46};
  } else if (frame < 277) {
    // Shot 2 (hook_2): Sunrise close on the frame, glow fading unheard
    const t = (frame - 146) / 131;
    cam = {pos: [lerp(0.7, 0.25, t), 3.7, lerp(1.6, 1.0, t)], lookAt: [0, 3.2, -5.3], fov: 44};
  } else if (frame < 396) {
    // Shot 3 (hook_3): Gentle pull-back, empty room, frame waiting
    const t = (frame - 277) / 119;
    cam = {pos: [lerp(0.2, -0.6, t), lerp(3.8, 4.3, t), lerp(2.4, 4.6, t)], lookAt: [0, 3.1, -5.3], fov: 48};
  } else if (frame < 555) {
    // Shot 4 (world_1): Max tiptoes in before sunrise toward the shelf
    const t = (frame - 396) / 159;
    cam = {pos: [lerp(-3.4, -2.2, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [lerp(-2.6, -1.4, t), 2.8, -4.6], fov: 47};
  } else if (frame < 671) {
    // Shot 5 (world_2): Low angle, Max seated on floor listening to the frame
    const t = (frame - 555) / 116;
    cam = {pos: [lerp(-1, -0.4, t), 2.6, lerp(2.2, 1.6, t)], lookAt: [0, 3.1, -5.3], fov: 45};
  } else if (frame < 828) {
    // Shot 6 (stakes_1): Same framing each morning, Max confused then laughing
    const t = (frame - 671) / 157;
    cam = {pos: [lerp(0.9, 0.3, t), 3.4, lerp(2.6, 2, t)], lookAt: [0, 3, -5.2], fov: 45};
  } else if (frame < 991) {
    // Shot 7 (stakes_2): Close on hand turning frame face-down, drawer shut
    const t = (frame - 828) / 163;
    cam = {pos: [lerp(-1.4, -0.7, t), 3.5, lerp(3, 2.3, t)], lookAt: [-0.8, 2.4, -4.4], fov: 45};
  } else if (frame < 1266) {
    // Shot 8 (stakes_3): Two-shot, little sister whispers, Max freezes stunned
    const t = (frame - 991) / 275;
    cam = {pos: [lerp(1.2, 0.4, t), lerp(3.8, 3.5, t), lerp(4.4, 3.4, t)], lookAt: [0.2, 2.6, -3.6], fov: 46};
  } else if (frame < 1420) {
    // Shot 9 (climax_1): Tracking the packed box from shelf toward the truck door
    const t = (frame - 1266) / 154;
    cam = {pos: [lerp(-2.2, 0.8, t), lerp(4.2, 3.8, t), lerp(5.4, 4.4, t)], lookAt: [lerp(-1, 1, t), 2.2, -4.2], fov: 48};
  } else if (frame < 1565) {
    // Shot 10 (climax_2): Dark truck, closed box alone under a shaft of light
    const t = (frame - 1420) / 145;
    cam = {pos: [lerp(-1.6, -0.6, t), lerp(3.6, 3.1, t), lerp(4.6, 3.8, t)], lookAt: [0, 1.4, -3.8], fov: 47};
  } else if (frame < 1699) {
    // Shot 11 (climax_3): Empty old bedroom, Max awake guilty staring up
    const t = (frame - 1565) / 134;
    cam = {pos: [lerp(0.8, 0.2, t), lerp(3.9, 3.4, t), lerp(4.2, 3.4, t)], lookAt: [-0.6, 2.5, -3.8], fov: 46};
  } else if (frame < 1840) {
    // Shot 12 (twist_1): Truck search, ending still close on the found frame
    const t = (frame - 1699) / 141;
    cam = {pos: [lerp(-2.4, -0.4, t), lerp(4, 3.4, t), lerp(5, 3, t)], lookAt: [lerp(-1.4, 0.2, t), 2.4, -3.8], fov: 47};
  } else if (frame < 1957) {
    // Shot 13 (twist_2): Truck doorway sunrise, Max holds frame and asks
    const t = (frame - 1840) / 117;
    cam = {pos: [lerp(0.9, 0.3, t), 3.6, lerp(2.8, 2.1, t)], lookAt: [0, 2.9, -3.4], fov: 44};
  } else if (frame < 2114) {
    // Shot 14 (twist_3): Locked close on glowing frame, cut feel to Max reaction
    const t = (frame - 1957) / 157;
    cam = {pos: [lerp(0.6, 0.15, t), 3.5, lerp(1.9, 1.3, t)], lookAt: [0, 2.9, -3.4], fov: 43};
  } else if (frame < 2254) {
    // Shot 15 (twist_4): Slow pull-back, Max hugging the photograph
    const t = (frame - 2114) / 140;
    cam = {pos: [lerp(0.2, -0.8, t), lerp(3.5, 4.1, t), lerp(2.2, 4.4, t)], lookAt: [0, 2.7, -3.5], fov: 47};
  } else if (frame < 2441) {
    // Shot 16 (finale_1): New house hallway wide, frame hung by the front door
    const t = (frame - 2254) / 187;
    cam = {pos: [lerp(-1.8, -0.6, t), lerp(4.4, 4, t), lerp(6.2, 5.2, t)], lookAt: [0.2, 3, -5.2], fov: 49};
  } else {
    // Shot 17 (finale_2): Next morning, Max already awake waiting by the frame
    const t = (frame - 2441) / Math.max(1, ONE_SENTENCE_DURATION - 2441);
    cam = {pos: [lerp(0.8, 0.3, t), 3.6, lerp(3.6, 3, t)], lookAt: [0.1, 2.9, -5.1], fov: 45};
  }

  const sunriseGlow = interpolate(frame, [146, 210, 270], [0, 1.4, 0.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const truckGlow = interpolate(frame, [1840, 1920, 1957, 2040, 2112], [0, 0.7, 1.6, 1.2, 0.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const walkX = lerp(-2.6, -1.2, Math.max(0, Math.min(1, (frame - 396) / 159)));
  const boxX = lerp(-0.6, 2.2, Math.max(0, Math.min(1, (frame - 1266) / 154)));

  const maxFace: FaceId =
    frame < 396 ? 'calmSmile' : frame < 555 ? 'tired' : frame < 671 ? 'woah' : frame < 828 ? 'laugh' : frame < 991 ? 'neutral' : frame < 1266 ? 'shocked' : frame < 1420 ? 'scared' : frame < 1699 ? 'crying' : frame < 1840 ? 'scared' : frame < 1957 ? 'crying' : frame < 2114 ? 'shocked' : frame < 2254 ? 'crying' : 'calmSmile';
  const maxPose: PoseName = frame >= 555 && frame < 671 ? 'sit' : frame >= 2254 ? 'idle' : frame >= 1840 && frame < 2254 ? 'idle' : 'idle';

  const frameGlow = frame >= 1840 && frame < 2254 ? truckGlow : frame >= 146 && frame < 277 ? sunriseGlow : frame >= 555 && frame < 828 ? 0.5 : 0.15;
  const frameFaceDown = frame >= 828 && frame < 991;
  const frameInDrawer = frame >= 900 && frame < 1266;
  const frameInBox = frame >= 1266 && frame < 1840;

  return (
    <AbsoluteFill style={{backgroundColor: '#141a26'}}>
      <Audio src={staticFile('audio/one-sentence.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inTruck ? (
          <>
            <TruckInterior />
            <MovingBoxProp position={[-3.2, 0.85, -3.8]} open />
            <MovingBoxProp position={[3.4, 0.85, -4.2]} />
            <MovingBoxProp position={[0.2, 0.85, -4.6]} open={frame >= 1699} />
            {frame >= 1565 && frame < 1699 && (
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" position={[-0.8, 0, -1.8]} rotation={[0, 0.2, 0]} />
            )}
            {frame >= 1699 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={maxFace} skinColor="#F2CCA8" pose={maxPose} position={[0, 0, -1.6]} rotation={[0, 0.1, 0]} />
                <PhotoFrameProp position={[0, 2.9, -3.3]} glow={frameGlow} />
              </>
            )}
            {frame >= 1420 && frame < 1565 && <PhotoFrameProp position={[0.2, 1.9, -4.6]} glow={0} />}
          </>
        ) : (
          <>
            <HomeRoom dark={frame < 396 && !inNewHouse} golden={inNewHouse} />
            {/* The silver frame: on shelf, face-down, in drawer, in box, or hung by door */}
            {!frameInDrawer && !frameInBox && (
              <PhotoFrameProp
                position={inNewHouse ? [0.2, 3.2, -5.55] : frameFaceDown ? [0, 2.35, -5.2] : [0, 3.25, -5.3]}
                glow={frameGlow}
                faceDown={frameFaceDown}
              />
            )}
            {frame >= 828 && frame < 1266 && <DrawerProp position={[-1.6, 1.2, -4.6]} openAmount={frame >= 991 ? 0.15 : 0} />}
            {frame >= 1266 && <MovingBoxProp position={[boxX, 0.85, -4.2]} />}
            {/* Max (hero, narrator Deniz) */}
            {frame >= 396 && (
              <RobloxSeedCharacter
                outfit="Street_Hoodie_Green"
                hair="Brown_Floof"
                face={maxFace}
                skinColor="#F2CCA8"
                pose={maxPose}
                position={frame >= 991 && frame < 1266 ? [1.6, 0, -3.4] : frame >= 555 && frame < 671 ? [0, 0, -3.2] : frame >= 396 && frame < 555 ? [walkX, 0, -3.8] : [-1.5, 0, -3.4]}
                rotation={[0, 0.2, 0]}
              />
            )}
            {/* Little sister */}
            {frame >= 991 && frame < 1266 && (
              <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="neutral" skinColor="#F5DEC9" pose="talk" scale={0.72} position={[-1.9, 0, -3.4]} rotation={[0, 0.35, 0]} phaseOffset={0.6} />
            )}
            {/* Mom packing the box */}
            {frame >= 1266 && frame < 1420 && (
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="neutral" skinColor="#F5DEC9" pose="idle" position={[-2.6, 0, -3.6]} rotation={[0, 0.4, 0]} phaseOffset={0.4} />
            )}
            {/* Friends in background for stakes_2 */}
            {frame >= 828 && frame < 991 && (
              <>
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="laugh" skinColor="#E6B891" pose="talk" position={[2.6, 0, -3.8]} rotation={[0, -0.3, 0]} phaseOffset={0.9} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="happy" skinColor="#C68659" pose="idle" position={[5.2, 0, -3.8]} rotation={[0, -0.3, 0]} phaseOffset={1.3} />
              </>
            )}
            {/* Vase of flowers beside the frame in hook_3 */}
            {frame >= 277 && frame < 396 && (
              <group position={[2.2, 2.2, -5.3]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.28, 0.4, 0.8, 10]} />
                  <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.75, 0]} castShadow>
                  <sphereGeometry args={[0.42, 10, 10]} />
                  <meshStandardMaterial color="#ff8fab" roughness={0.7} />
                </mesh>
              </group>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
