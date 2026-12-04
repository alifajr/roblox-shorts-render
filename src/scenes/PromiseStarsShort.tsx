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
import cuesData from '../data/promise-stars-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const PROMISE_STARS_DURATION = cuesData.durationInFrames;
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

/** Small glowing star pin physically pinned on a shirt chest (the law device) */
const PromiseStarPin: React.FC<{
  position: [number, number, number];
  scale?: number;
  color?: string;
  intensity?: number;
}> = ({position, scale = 1, color = '#ffe066', intensity = 1.8}) => (
  <group position={position}>
    <mesh castShadow>
      <octahedronGeometry args={[0.34 * scale, 0]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} roughness={0.3} />
    </mesh>
    <mesh scale={[1, 1, 0.35]}>
      <sphereGeometry args={[0.2 * scale, 10, 10]} />
      <meshStandardMaterial color="#fff9db" emissive="#fff3bf" emissiveIntensity={intensity} />
    </mesh>
    <pointLight color={color} intensity={5 * intensity} distance={4.5} />
  </group>
);

/** Flat black burn scar disc left on a chest where a star burned out */
const ScarDisc: React.FC<{position: [number, number, number]}> = ({position}) => (
  <mesh position={position}>
    <circleGeometry args={[0.22, 12]} />
    <meshStandardMaterial color="#1a1a1a" roughness={0.95} />
  </mesh>
);

/** Simple medicine box prop */
const MedicineBoxProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.9, 0.55, 0.6]} />
      <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.05, 0.31]}>
      <boxGeometry args={[0.5, 0.14, 0.02]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.05, 0.32]}>
      <boxGeometry args={[0.14, 0.42, 0.02]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
  </group>
);

/** Simple sofa prop for the living room */
const SofaProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.4, 1.1, 1.6]} />
      <NoiseMaterial kind="stucco" color="#5c7cfa" repeat={[3, 1]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[0, 1.45, -0.55]} castShadow>
      <boxGeometry args={[4.4, 1.4, 0.5]} />
      <NoiseMaterial kind="stucco" color="#4c6ef5" repeat={[3, 1]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </group>
);

/** Simple hospital bed prop */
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
      <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[2, 2]} bumpScale={0.05} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.35, -1.5]} castShadow>
      <boxGeometry args={[1.4, 0.28, 0.85]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Inline family room: floor, back wall, side wall, sofa and table */
const FamilyRoom: React.FC<{warm?: boolean}> = ({warm = true}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[22, 0.1, 18]} />
      <NoiseMaterial kind="wood" color="#8a5a33" repeat={[6, 5]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[22, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={warm ? '#e9d8c3' : '#dbe4f0'} repeat={[6, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <mesh position={[-8, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 18]} />
      <NoiseMaterial kind="stucco" color={warm ? '#dcc7a8' : '#cbd8ea'} repeat={[5, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <SofaProp position={[3.8, 0, -5.2]} />
    <mesh position={[-3.6, 0.75, -3.4]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.18, 1.5]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[-3.6, 0.35, -3.4]} castShadow>
      <boxGeometry args={[2.3, 0.7, 1.2]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <pointLight position={[0, 6.5, 1]} color={warm ? '#ffd9a0' : '#cfe4ff'} intensity={warm ? 42 : 30} distance={22} />
  </group>
);

/**
 * Roblox Short: "Promise Stars" (R16)
 * One shot per beat, boundaries exactly from promise-stars-cues.json beatTimings.
 * Law device: small glowing star pins physically pinned on shirt chests; burned-out
 * promises are flat black scar discs on the chest. No floating UI, no emojis.
 * Hero is Max: Street_Hoodie_Green / Brown_Floof / #F2CCA8 (narrator Maya).
 */
export const PromiseStarsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inStreet = frame >= 1192 && frame < 1347;
  const inHospital = frame >= 1347;
  const inRoom = !inStreet && !inHospital;

  let mood: TownMood = 'night';
  if (frame >= 2132) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4.2, 6.5], lookAt: [0, 2.8, -3.5], fov: 48};

  if (frame < 141) {
    // Shot 1 (hook_1): Living room wide push-in, chest stars visible in frame 1
    const t = frame / 141;
    cam = {pos: [lerp(-1.5, 0.4, t), lerp(4.6, 4.0, t), lerp(7.6, 5.8, t)], lookAt: [0, 2.9, -3.6], fov: 48};
  } else if (frame < 250) {
    // Shot 2 (hook_2): Close on Max chest as a tiny star burns to a scar
    const t = (frame - 141) / 109;
    cam = {pos: [lerp(0.9, 0.3, t), 3.6, lerp(1.8, 1.0, t)], lookAt: [0, 2.9, -3.5], fov: 44};
  } else if (frame < 384) {
    // Shot 3 (hook_3): Two-shot, Max scars beside Eli one star
    const t = (frame - 250) / 134;
    cam = {pos: [lerp(-0.8, 0.2, t), 3.9, lerp(4.8, 4.0, t)], lookAt: [0.2, 2.8, -3.5], fov: 46};
  } else if (frame < 509) {
    // Shot 4 (world_1): Close on Eli enormous star, Max in doorway
    const t = (frame - 384) / 125;
    cam = {pos: [lerp(1.6, 0.9, t), 3.4, lerp(2.2, 1.4, t)], lookAt: [1.8, 2.4, -3.5], fov: 45};
  } else if (frame < 618) {
    // Shot 5 (world_2): Max laughing foreground, Eli guarding star behind
    const t = (frame - 509) / 109;
    cam = {pos: [lerp(-2.4, -1.6, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [-0.6, 2.7, -3.5], fov: 47};
  } else if (frame < 748) {
    // Shot 6 (world_3): Close two-shot, Eli covers chest and walks away
    const t = (frame - 618) / 130;
    cam = {pos: [lerp(0.6, 1.2, t), 3.7, lerp(3.6, 3.0, t)], lookAt: [0.6, 2.7, -3.5], fov: 45};
  } else if (frame < 893) {
    // Shot 7 (stakes_1): Close on Max chest, tiny star flickers and burns black
    const t = (frame - 748) / 145;
    cam = {pos: [lerp(-0.7, -0.2, t), 3.6, lerp(1.9, 1.2, t)], lookAt: [-1.4, 2.9, -3.5], fov: 44};
  } else if (frame < 1062) {
    // Shot 8 (stakes_2): Montage feel, slow drift across Max with friends then sofa
    const t = (frame - 893) / 169;
    cam = {pos: [lerp(-3.2, 1.8, t), 3.9, lerp(4.4, 3.6, t)], lookAt: [lerp(-1.4, 0.8, t), 2.7, -3.8], fov: 47};
  } else if (frame < 1192) {
    // Shot 9 (stakes_3): Night doorway, Eli dimmed star, Mom in bed area behind
    const t = (frame - 1062) / 130;
    cam = {pos: [lerp(1.4, 0.7, t), 3.5, lerp(3.2, 2.4, t)], lookAt: [1.6, 2.4, -3.6], fov: 45};
  } else if (frame < 1347) {
    // Shot 10 (climax_1): Tracking Eli running in the rain street, star flaring
    const t = (frame - 1192) / 155;
    const runX = lerp(-8.5, 2.5, t);
    cam = {pos: [runX + 1.4, 3.6, 2.8], lookAt: [runX, 2.4, -5.9], fov: 46};
  } else if (frame < 1469) {
    // Shot 11 (climax_2): Hospital wide push-in, Mom in bed, kids beside
    const t = (frame - 1347) / 122;
    cam = {pos: [lerp(-1.8, -0.6, t), lerp(4.4, 3.9, t), lerp(6.8, 5.4, t)], lookAt: [0, 2.4, -3.8], fov: 49};
  } else if (frame < 1616) {
    // Shot 12 (climax_3): Eli alone at home table, star flickering darker
    const t = (frame - 1469) / 147;
    cam = {pos: [lerp(2.8, 1.6, t), lerp(4.2, 3.6, t), lerp(4.8, 3.8, t)], lookAt: [0.4, 2.3, -3.6], fov: 47};
  } else if (frame < 1751) {
    // Shot 13 (twist_1): Hospital two-shot Mom and Max, Eli soft behind doorway
    const t = (frame - 1616) / 135;
    cam = {pos: [lerp(-1.2, -0.5, t), 3.8, lerp(3.4, 2.8, t)], lookAt: [-0.4, 2.7, -3.8], fov: 45};
  } else if (frame < 1865) {
    // Shot 14 (twist_2): Flashback front door, young Eli star ignites before Dad
    const t = (frame - 1751) / 114;
    cam = {pos: [lerp(0.8, 0.2, t), 3.4, lerp(3.6, 2.8, t)], lookAt: [0.4, 2.2, -3.6], fov: 45};
  } else if (frame < 2005) {
    // Shot 15 (twist_3): Warm montage drift, Eli steady star through chores
    const t = (frame - 1865) / 140;
    cam = {pos: [lerp(-3.0, 2.6, t), 3.8, lerp(4.6, 4.0, t)], lookAt: [lerp(-1.2, 1.2, t), 2.4, -3.6], fov: 48};
  } else if (frame < 2132) {
    // Shot 16 (twist_4): Close on Max looking at Eli star then her own scars
    const t = (frame - 2005) / 127;
    cam = {pos: [lerp(-0.9, -0.3, t), 3.7, lerp(2.6, 1.9, t)], lookAt: [-0.2, 2.7, -3.6], fov: 44};
  } else if (frame < 2269) {
    // Shot 17 (finale_1): Hospital close, Max new small star lights, Eli steadies
    const t = (frame - 2132) / 137;
    cam = {pos: [lerp(0.7, 0.2, t), 3.6, lerp(3.4, 2.7, t)], lookAt: [0.2, 2.6, -3.7], fov: 45};
  } else {
    // Shot 18 (finale_2): Dad doorway reveal, Eli star turns gold
    const t = (frame - 2269) / Math.max(1, PROMISE_STARS_DURATION - 2269);
    cam = {pos: [lerp(-1.6, -0.4, t), lerp(4.4, 3.9, t), lerp(6.6, 5.2, t)], lookAt: [0.4, 2.6, -3.8], fov: 48};
  }

  const eliRunX = lerp(-8.5, 2.5, Math.max(0, Math.min(1, (frame - 1192) / 155)));
  const eliWalkX = lerp(1.8, 5.2, Math.max(0, Math.min(1, (frame - 618) / 130)));
  const flicker = 0.7 + Math.abs(Math.sin(frame * 0.45)) * 0.9;
  const dimIntensity = interpolate(frame, [1062, 1189], [1.5, 0.35], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const flareIntensity = interpolate(frame, [1192, 1300, 1345], [0.4, 2.6, 2.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const mayaStarOn = frame >= 2132;
  const mayaStarIntensity = interpolate(frame, [2132, 2185], [0, 1.7], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const eliGold = frame >= 2269;

  const maxFace: FaceId =
    frame < 141 ? 'neutral' : frame < 250 ? 'simple' : frame < 384 ? 'smug' : frame < 509 ? 'neutral' : frame < 618 ? 'laugh' : frame < 748 ? 'smug' : frame < 893 ? 'neutral' : frame < 1062 ? 'happy' : frame < 1347 ? 'neutral' : frame < 1616 ? 'scared' : frame < 1751 ? 'shocked' : frame < 2005 ? 'neutral' : frame < 2132 ? 'crying' : 'calmSmile';
  const eliFace: FaceId =
    frame < 509 ? 'calmSmile' : frame < 618 ? 'neutral' : frame < 748 ? 'crying' : frame < 1062 ? 'neutral' : frame < 1192 ? 'scared' : frame < 1347 ? 'yeah' : frame < 1616 ? 'tired' : frame < 2132 ? 'neutral' : 'bigSmile';

  return (
    <AbsoluteFill style={{backgroundColor: inRoom || inHospital ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/promise-stars.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inStreet ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face={eliFace} skinColor="#F2CCA8" pose="run" scale={0.72} position={[eliRunX, 0.2, -5.9]} rotation={[0, Math.PI / 2 - 0.25, 0]} />
            <PromiseStarPin position={[eliRunX + 0.15, 2.15, -5.35]} scale={1.5} intensity={flareIntensity} />
            <MedicineBoxProp position={[eliRunX + 0.7, 1.15, -5.6]} />
          </>
        ) : (
          <>
            <FamilyRoom warm={!inHospital} />
            {inHospital && <HospitalBedProp position={[0, 0, -4.6]} />}
            {/* Max (hero, narrator Maya) */}
            {!(frame >= 1469 && frame < 1616) && !(frame >= 1751 && frame < 1865) && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={maxFace}
                  skinColor="#F2CCA8"
                  pose={frame >= 2132 && frame < 2269 ? 'talk' : frame >= 618 && frame < 748 ? 'point' : frame >= 509 && frame < 618 ? 'talk' : 'idle'}
                  position={frame >= 1347 ? [-3.4, 0, -3.4] : frame >= 748 && frame < 1062 ? [-1.4, 0, -3.5] : [ -1.6, 0, -3.5]}
                  rotation={[0, 0.15, 0]}
                />
                {/* Max chest scars (burned-out stars) */}
                <ScarDisc position={[-1.45, 3.05, -2.92]} />
                <ScarDisc position={[-1.85, 2.75, -2.92]} />
                <ScarDisc position={[-1.5, 2.45, -2.92]} />
                {frame >= 141 && frame < 250 && <PromiseStarPin position={[-1.6, 3.3, -2.9]} scale={0.55} intensity={flicker * 0.7} />}
                {frame >= 748 && frame < 893 && <PromiseStarPin position={[-1.4, 3.25, -2.9]} scale={0.5} intensity={flicker} />}
                {mayaStarOn && <PromiseStarPin position={[-1.6, 3.2, -2.9]} scale={0.6} intensity={mayaStarIntensity} color="#f8f9fa" />}
              </>
            )}
            {/* Eli (little brother, one enormous star) */}
            {!(frame >= 1616 && frame < 1751) && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face={eliFace}
                  skinColor="#F2CCA8"
                  pose={frame >= 618 && frame < 748 ? 'walk' : frame >= 1469 && frame < 1616 ? 'idle' : 'idle'}
                  scale={0.72}
                  position={
                    frame >= 618 && frame < 748
                      ? [eliWalkX, 0, -3.5]
                      : frame >= 1469 && frame < 1616
                        ? [0.4, 0, -3.6]
                        : frame >= 1347
                          ? [1.9, 0, -3.4]
                          : [1.8, 0, -3.5]
                  }
                  rotation={[0, -0.15, 0]}
                />
                <PromiseStarPin
                  position={
                    frame >= 618 && frame < 748
                      ? [eliWalkX + 0.1, 2.15, -2.95]
                      : frame >= 1469 && frame < 1616
                        ? [0.5, 2.15, -3.05]
                        : frame >= 1347
                          ? [2.0, 2.15, -2.85]
                          : [1.9, 2.15, -2.95]
                  }
                  scale={1.55}
                  color={eliGold ? '#ffd43b' : '#ffe066'}
                  intensity={frame >= 1062 && frame < 1192 ? dimIntensity : frame >= 1469 && frame < 1616 ? flicker * 0.6 : eliGold ? 2.6 : 2.0}
                />
              </>
            )}
            {/* Mom */}
            {((frame < 141) || (frame >= 748 && frame < 893) || (frame >= 1062 && frame < 1192) || (frame >= 1347 && frame < 1469) || (frame >= 1616 && frame < 1751) || frame >= 2132) && (
              <RobloxSeedCharacter
                outfit={inHospital ? 'Hospital_Patient' : 'Casual_GreyHoodie'}
                hair="Cute_Girl"
                face={frame >= 1062 && frame < 1192 ? 'crying' : inHospital ? 'tired' : 'calmSmile'}
                skinColor="#F5DEC9"
                pose="idle"
                position={inHospital ? [0, 0.55, -4.4] : [4.6, 0, -3.6]}
                rotation={inHospital ? [0, 0, 0] : [0, -0.3, 0]}
                phaseOffset={0.7}
              />
            )}
            {frame >= 1062 && frame < 1192 && <MedicineBoxProp position={[-3.6, 1.05, -3.4]} />}
            {frame >= 1469 && frame < 1616 && <MedicineBoxProp position={[-1.8, 1.05, -3.4]} />}
            {/* Flashback: young Eli with Dad at the front door */}
            {frame >= 1751 && frame < 1865 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="neutral" skinColor="#F2CCA8" pose="idle" scale={0.62} position={[0.2, 0, -3.6]} />
                <PromiseStarPin position={[0.3, 1.9, -3.05]} scale={1.3} intensity={flicker + 0.8} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="crying" skinColor="#F5DEC9" pose="idle" position={[3.6, 0, -3.6]} rotation={[0, -0.35, 0]} phaseOffset={0.4} />
              </>
            )}
            {/* Finale: Dad returns through the door */}
            {frame >= 2269 && (
              <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="bigSmile" skinColor="#F5DEC9" pose="wave" position={[5.0, 0, -3.8]} rotation={[0, -0.4, 0]} phaseOffset={0.4} />
            )}
            {/* Extra friends for the stakes montage */}
            {frame >= 893 && frame < 1062 && (
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="laugh" skinColor="#E6B891" pose="talk" position={[2.2, 0, -3.9]} rotation={[0, -0.3, 0]} phaseOffset={1.1} />
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
