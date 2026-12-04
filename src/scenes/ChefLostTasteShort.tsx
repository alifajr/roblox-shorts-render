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
import cuesData from '../data/the-chef-who-lost-his-taste-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const CHEF_LOST_TASTE_DURATION = cuesData.durationInFrames;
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

/** Birthday cake with candles (physical prop) */
const CakeProp: React.FC<{position: [number, number, number]; lit?: boolean}> = ({
  position,
  lit = true,
}) => {
  const frame = useCurrentFrame();
  const flicker = 1.2 + Math.sin(frame * 0.6) * 0.25;
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[1.15, 1.25, 0.8, 18]} />
        <NoiseMaterial kind="stucco" color="#f8f0fc" repeat={[2, 1]} bumpScale={0.04} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.85, 0.95, 0.35, 18]} />
        <NoiseMaterial kind="stucco" color="#e599f7" repeat={[2, 1]} bumpScale={0.04} roughness={0.7} />
      </mesh>
      {[-0.5, 0, 0.5].map((x) => (
        <group key={x} position={[x, 0.95, x === 0 ? 0.3 : -0.25]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.55, 8]} />
            <meshStandardMaterial color="#74c0fc" roughness={0.5} />
          </mesh>
          {lit && (
            <mesh position={[0, 0.42, 0]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshStandardMaterial color="#ffe9a8" emissive="#fab005" emissiveIntensity={flicker} />
            </mesh>
          )}
        </group>
      ))}
      {lit && <pointLight position={[0, 1.6, 0]} intensity={6} distance={6} color="#ffd97d" />}
    </group>
  );
};

/** Soup bowl with gentle steam discs (physical law prop - the second bowl) */
const SoupBowlProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const steamY = 0.55 + ((frame % 45) / 45) * 0.5;
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.52, 0.34, 0.42, 14]} />
        <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.46, 0.46, 0.06, 14]} />
        <meshStandardMaterial color="#e8590c" roughness={0.4} />
      </mesh>
      <mesh position={[0.15, steamY, 0]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial color="#ffffff" transparent opacity={0.35} roughness={1} />
      </mesh>
    </group>
  );
};

/** Big soup pot on a stove block (physical prop) */
const SoupPotProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.8, 0]} castShadow>
      <boxGeometry args={[2.4, 1.6, 2.0]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[0, 2.0, 0]} castShadow>
      <cylinderGeometry args={[0.95, 0.85, 1.1, 16]} />
      <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.65} roughness={0.35} />
    </mesh>
    <mesh position={[0, 2.58, 0]}>
      <cylinderGeometry args={[0.82, 0.82, 0.05, 16]} />
      <meshStandardMaterial color="#e8590c" roughness={0.35} />
    </mesh>
  </group>
);

/** Kitchen counter run along the back wall (physical prop) */
const CounterProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[11, 1.9, 1.9]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.45} roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[11.3, 0.18, 2.1]} />
      <NoiseMaterial kind="stucco" color="#e9ecef" repeat={[5, 1]} bumpScale={0.03} roughness={0.5} />
    </mesh>
  </group>
);

/** Small table set for two (physical prop) */
const TableForTwoProp: React.FC<{position: [number, number, number]; bothBowls?: boolean}> = ({
  position,
  bothBowls = true,
}) => (
  <group position={position}>
    <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.6, 0.2, 2.4]} />
      <NoiseMaterial kind="wood" color="#5c3317" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.7, 0]} castShadow>
      <cylinderGeometry args={[0.22, 0.3, 1.4, 10]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <SoupBowlProp position={[-0.95, 1.82, 0]} />
    {bothBowls && <SoupBowlProp position={[0.95, 1.82, 0]} />}
    <mesh position={[-0.95, 1.72, 1.05]} castShadow>
      <boxGeometry args={[0.9, 1.4, 0.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0.95, 1.72, -1.05]} castShadow>
      <boxGeometry args={[0.9, 1.4, 0.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
  </group>
);

/** Red apple (physical prop) */
const AppleProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <sphereGeometry args={[0.34, 12, 12]} />
      <meshStandardMaterial color="#e03131" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.38, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.05, 0.25, 6]} />
      <NoiseMaterial kind="wood" color="#4a2c14" repeat={[1, 1]} bumpScale={0.04} roughness={0.8} />
    </mesh>
  </group>
);

/** Restaurant / kitchen interior shell */
const KitchenRoom: React.FC<{warm?: boolean; children?: React.ReactNode}> = ({warm = true, children}) => (
  <group>
    <ambientLight intensity={warm ? 0.8 : 0.6} />
    <pointLight position={[0, 8, 4]} intensity={warm ? 58 : 40} distance={28} color={warm ? '#ffe8cc' : '#ffe3b3'} />
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[30, 0.1, 20]} />
      <NoiseMaterial kind="concrete" color="#6c757d" repeat={[7, 5]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0, 5.5, -7]} receiveShadow>
      <boxGeometry args={[30, 11, 0.4]} />
      <NoiseMaterial kind="brick" color="#b08968" repeat={[7, 2]} bumpScale={0.09} roughness={0.9} />
    </mesh>
    <mesh position={[-11.5, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 20]} />
      <NoiseMaterial kind="stucco" color="#e6d3ae" repeat={[5, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[11.5, 5.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 11, 20]} />
      <NoiseMaterial kind="stucco" color="#e6d3ae" repeat={[5, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <CounterProp position={[0, 0, -5.6]} />
    {children}
  </group>
);

/**
 * Roblox Short: "The Chef Who Lost His Taste" (R10)
 * Law device: the second soup bowl on the table for two (physical prop),
 * plus the birthday cake whose candles trigger the sense swap. One shot per
 * beat; boundaries are the exact beatTimings startFrames from
 * src/data/the-chef-who-lost-his-taste-cues.json (5,157,384,583,821,1030,
 * 1193,1371,1561,1754,1935,2126,2263,2533,2767,2795).
 */
export const ChefLostTasteShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  let cam: ShotCamera = {pos: [0, 4.6, 8], lookAt: [0, 3.4, -3], fov: 47};

  if (frame < 157) {
    // Shot 1 (hook_1): Birthday party - candles blow out, senses swap
    const t = frame / 157;
    cam = {pos: [lerp(-2.0, -0.8, t), 4.5, lerp(7.4, 6.2, t)], lookAt: [-1.4, 3.2, -3.2], fov: 46};
  } else if (frame < 384) {
    // Shot 2 (hook_2): Montage feel - Max turns serious by the counter
    const t = (frame - 157) / 227;
    cam = {pos: [lerp(1.8, 0.8, t), 4.6, lerp(6.8, 5.8, t)], lookAt: [1.6, 3.4, -3.4], fov: 45};
  } else if (frame < 583) {
    // Shot 3 (world_1): Busy kitchen - young Ray tastes the sauce, tastes nothing
    const t = (frame - 384) / 199;
    cam = {pos: [lerp(-1.6, -0.6, t), 4.5, lerp(6.2, 5.2, t)], lookAt: [-1.8, 3.5, -4.6], fov: 45};
  } else if (frame < 821) {
    // Shot 4 (world_2): Ray cooks beautifully from memory, never tasting
    const t = (frame - 583) / 238;
    cam = {pos: [lerp(1.6, 0.6, t), 4.6, lerp(6.4, 5.4, t)], lookAt: [-1.2, 3.5, -4.6], fov: 45};
  } else if (frame < 1030) {
    // Shot 5 (stakes_1): Family table - whispers, Ray's smile tightens, Max ashamed
    const t = (frame - 821) / 209;
    cam = {pos: [lerp(-2.2, -1.0, t), 4.5, lerp(7.6, 6.6, t)], lookAt: [0.4, 3.2, -3.0], fov: 46};
  } else if (frame < 1193) {
    // Shot 6 (clues_1): Birthday night, closed early - Ray cooks the one soup, humming
    const t = (frame - 1030) / 163;
    cam = {pos: [lerp(1.4, 0.6, t), 4.5, lerp(5.8, 4.8, t)], lookAt: [-1.4, 3.4, -4.8], fov: 45};
  } else if (frame < 1371) {
    // Shot 7 (clues_2): Table for two - one chair empty, Ray eats facing it
    const t = (frame - 1193) / 178;
    cam = {pos: [lerp(-1.8, -0.8, t), 4.4, lerp(6.6, 5.6, t)], lookAt: [0, 3.0, -2.6], fov: 45};
  } else if (frame < 1561) {
    // Shot 8 (twist_1): Flashback - little Sofia pushes her cake around, tasting nothing
    const t = (frame - 1371) / 190;
    cam = {pos: [lerp(1.6, 0.8, t), 4.0, lerp(6.0, 5.0, t)], lookAt: [0.6, 2.6, -3.2], fov: 45};
  } else if (frame < 1754) {
    // Shot 9 (twist_2): The year of taste - Sofia lights up at cake, berries, soup
    const t = (frame - 1561) / 193;
    cam = {pos: [lerp(-1.4, -0.6, t), 4.0, lerp(5.6, 4.6, t)], lookAt: [0.6, 2.7, -3.2], fov: 45};
  } else if (frame < 1935) {
    // Shot 10 (twist_3): Sofia grows up in kitchens, determined at every age
    const t = (frame - 1754) / 181;
    cam = {pos: [lerp(1.8, 0.8, t), 4.5, lerp(6.2, 5.2, t)], lookAt: [0.4, 3.5, -4.6], fov: 45};
  } else if (frame < 2126) {
    // Shot 11 (climax_1): Ray's 50th - Sofia walks in, the room fades for Ray
    const t = (frame - 1935) / 191;
    cam = {pos: [lerp(-2.4, -1.2, t), 4.6, lerp(7.8, 6.8, t)], lookAt: [2.6, 3.5, -4.4], fov: 46};
  } else if (frame < 2263) {
    // Shot 12 (climax_2): ACTIVE SPEAKER Sofia - "I think I owe him a soup."
    const t = (frame - 2126) / 137;
    cam = {pos: [lerp(1.6, 1.0, t), 4.4, lerp(3.4, 2.6, t)], lookAt: [2.6, 3.7, -3.4], fov: 43};
  } else if (frame < 2533) {
    // Shot 13 (climax_3): Dawn flashback - Ray bites the apple and flavor explodes
    const t = (frame - 2263) / 270;
    cam = {pos: [lerp(-1.2, -0.4, t), 4.4, lerp(5.4, 4.4, t)], lookAt: [-1.6, 3.4, -3.4], fov: 44};
  } else if (frame < 2767) {
    // Shot 14 (finale_1): Both chairs filled - Ray lifts the spoon like it weighs tons
    const t = (frame - 2533) / 234;
    cam = {pos: [lerp(-1.6, -0.8, t), 4.4, lerp(6.2, 5.2, t)], lookAt: [0, 3.1, -2.6], fov: 45};
  } else if (frame < 2795) {
    // Shot 15 (finale_2): ACTIVE SPEAKER Ray - deadpan close-up: "It needs salt."
    const t = (frame - 2767) / 28;
    cam = {pos: [lerp(0.7, 0.4, t), 4.2, lerp(2.4, 2.0, t)], lookAt: [-1.3, 3.6, -2.8], fov: 42};
  } else {
    // Shot 16 (finale_3): ACTIVE SPEAKER Max - wide warm table, second bowl has a guest
    const t = (frame - 2795) / Math.max(1, CHEF_LOST_TASTE_DURATION - 2795);
    cam = {pos: [lerp(1.8, 0.6, t), lerp(5.0, 5.6, t), lerp(8.0, 9.0, t)], lookAt: [0, 3.0, -2.8], fov: 48};
  }

  const candlesLit = frame < 95;
  const tasteFreeze = interpolate(frame, [470, 500], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const rayFace: FaceId =
    frame < 583 ? 'confused' : frame < 821 ? 'calmSmile' : frame < 1030 ? 'hmph' : frame < 1935 ? 'calmSmile' : frame < 2263 ? 'shocked' : frame < 2533 ? 'laugh' : frame < 2767 ? 'closedSmile' : frame < 2795 ? 'crying' : 'bigSmile';

  return (
    <AbsoluteFill style={{backgroundColor: '#141a26'}}>
      <Audio src={staticFile('audio/the-chef-who-lost-his-taste.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        <KitchenRoom warm={frame < 1371 || frame >= 1561}>
          {frame < 157 && (
            <>
              <mesh position={[-1.4, 1.5, -3.2]} castShadow>
                <boxGeometry args={[4.4, 0.2, 2.6]} />
                <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
              </mesh>
              <CakeProp position={[-1.4, 1.95, -3.2]} lit={candlesLit} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face={candlesLit ? 'bigSmile' : 'shocked'} skinColor="#F2CCA8" pose="idle" scale={0.78} position={[-1.4, 0, -5.2]} rotation={[0, 0.1, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="idle" position={[2.4, 0, -3.4]} rotation={[0, -0.5, 0]} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="woah" skinColor="#F5DEC9" pose="idle" phaseOffset={0.8} position={[-5.2, 0, -3.2]} rotation={[0, 0.6, 0]} />
            </>
          )}

          {frame >= 157 && frame < 384 && (
            <>
              <RobloxSeedCharacter outfit="Waiter_Vest" hair="Black_Messy_Anime" face="confused" skinColor="#E6B891" pose="idle" position={[-2.6, 0, -4.4]} rotation={[0, 0.3, 0]} />
              <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="bigSmile" skinColor="#F5DEC9" pose="talk" phaseOffset={0.6} position={[1.6, 0, -4.6]} rotation={[0, -0.2, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="idle" position={[5.2, 0, -3.2]} rotation={[0, -0.6, 0]} />
            </>
          )}

          {frame >= 384 && frame < 821 && (
            <>
              <SoupPotProp position={[-1.8, 0, -4.4]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face={tasteFreeze > 0.5 && frame < 583 ? 'shocked' : rayFace} skinColor="#F5DEC9" pose={frame < 583 ? 'idle' : 'talk'} position={[-1.8, 0, -2.9]} rotation={[0, Math.PI - 0.15, 0]} />
              <RobloxSeedCharacter outfit="Waiter_Vest" hair="Black_Messy_Anime" face="happy" skinColor="#C68659" pose="walk" phaseOffset={0.9} position={[2.8, 0, -4.8]} rotation={[0, -0.4, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="simple" skinColor="#F2CCA8" pose="idle" position={[5.6, 0, -2.6]} rotation={[0, -0.7, 0]} />
            </>
          )}

          {frame >= 821 && frame < 1030 && (
            <>
              <TableForTwoProp position={[0.4, 0, -3.0]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face="hmph" skinColor="#F5DEC9" pose="idle" position={[0.4, 0, -5.4]} rotation={[0, 0.1, 0]} />
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="neutral" skinColor="#E6B891" pose="idle" phaseOffset={0.4} position={[-3.2, 0, -1.6]} rotation={[0, Math.PI - 0.6, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="tired" skinColor="#F2CCA8" pose="idle" position={[3.6, 0, -1.4]} rotation={[0, Math.PI + 0.5, 0]} />
            </>
          )}

          {frame >= 1030 && frame < 1193 && (
            <>
              <SoupPotProp position={[-1.4, 0, -4.6]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face="calmSmile" skinColor="#F5DEC9" pose="talk" position={[-1.4, 0, -3.0]} rotation={[0, Math.PI - 0.2, 0]} />
              <TableForTwoProp position={[3.4, 0, -2.4]} bothBowls={false} />
            </>
          )}

          {frame >= 1193 && frame < 1371 && (
            <>
              <TableForTwoProp position={[0, 0, -2.6]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face="calmSmile" skinColor="#F5DEC9" pose="sit" position={[-1.0, 0, -1.2]} rotation={[0, Math.PI - 0.2, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" position={[4.6, 0, -4.8]} rotation={[0, -0.6, 0]} />
            </>
          )}

          {frame >= 1371 && frame < 1754 && (
            <>
              <mesh position={[0.6, 1.5, -3.2]} castShadow>
                <boxGeometry args={[4.6, 0.2, 2.8]} />
                <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
              </mesh>
              <CakeProp position={[0.6, 1.95, -3.2]} lit={frame >= 1561} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face={frame < 1561 ? 'neutral' : 'bigSmile'} skinColor="#F2CCA8" pose="idle" scale={0.62} position={[0.6, 0, -5.3]} rotation={[0, 0.1, 0]} />
              <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face={frame < 1561 ? 'tired' : 'laugh'} skinColor="#F5DEC9" pose="idle" phaseOffset={0.7} position={[-3.0, 0, -3.4]} rotation={[0, 0.55, 0]} />
              <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face={frame < 1561 ? 'neutral' : 'happy'} skinColor="#E6B891" pose="idle" phaseOffset={1.3} position={[4.2, 0, -3.4]} rotation={[0, -0.55, 0]} />
              {frame >= 1561 && <SoupBowlProp position={[2.2, 1.7, -3.0]} />}
            </>
          )}

          {frame >= 1754 && frame < 1935 && (
            <>
              <SoupPotProp position={[1.8, 0, -4.6]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Cute_Girl" face="yeah" skinColor="#E6B891" pose="talk" position={[0.4, 0, -3.0]} rotation={[0, Math.PI - 0.2, 0]} />
              <mesh position={[-3.6, 3.8, -6.6]} castShadow>
                <boxGeometry args={[2.6, 2.0, 0.08]} />
                <NoiseMaterial kind="stucco" color="#d3f9d8" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
              </mesh>
            </>
          )}

          {frame >= 1935 && frame < 2263 && (
            <>
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Cute_Girl" face={frame < 2126 ? 'scared' : 'yeah'} skinColor="#E6B891" pose={frame < 2126 ? 'walk' : 'talk'} position={[2.6, 0, -3.4]} rotation={[0, -0.25, 0]} />
              <RobloxSeedCharacter outfit="Waiter_Vest" hair="Black_Messy_Anime" face="confused" skinColor="#C68659" pose="idle" phaseOffset={0.5} position={[-0.6, 0, -3.2]} rotation={[0, 0.5, 0]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face={frame < 2126 ? 'neutral' : 'shocked'} skinColor="#F5DEC9" pose="idle" position={[-3.8, 0, -4.8]} rotation={[0, 0.4, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="idle" position={[5.8, 0, -1.2]} rotation={[0, -0.8, 0]} />
            </>
          )}

          {frame >= 2263 && frame < 2533 && (
            <>
              <mesh position={[-1.6, 1.5, -3.4]} castShadow>
                <boxGeometry args={[3.8, 0.2, 2.4]} />
                <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
              </mesh>
              <AppleProp position={[-1.6, 1.95, -3.4]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face="laugh" skinColor="#F5DEC9" pose="idle" position={[-1.6, 0, -5.5]} rotation={[0, 0.1, 0]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Cute_Girl" face="happy" skinColor="#E6B891" pose="talk" phaseOffset={0.6} position={[2.4, 0, -3.6]} rotation={[0, -0.5, 0]} />
            </>
          )}

          {frame >= 2533 && (
            <>
              <TableForTwoProp position={[0, 0, -2.7]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Bacon_Brown" face={rayFace} skinColor="#F5DEC9" pose={frame >= 2795 ? 'talk' : 'idle'} position={[-1.3, 0, -1.3]} rotation={[0, Math.PI - 0.25, 0]} />
              <RobloxSeedCharacter outfit="Chef_Checkered" hair="Cute_Girl" face={frame < 2795 ? 'happy' : 'laugh'} skinColor="#E6B891" pose="idle" phaseOffset={0.5} position={[1.3, 0, -4.1]} rotation={[0, 0.25, 0]} />
              <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose={frame >= 2795 ? 'talk' : 'idle'} position={[4.8, 0, -4.6]} rotation={[0, -0.6, 0]} />
              <mesh position={[-0.2, 2.1, -1.6]} castShadow>
                <cylinderGeometry args={[0.16, 0.16, 0.5, 10]} />
                <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
              </mesh>
            </>
          )}
        </KitchenRoom>
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
