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
import cuesData from '../data/memory-trade-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const MEMORY_TRADE_DURATION = cuesData.durationInFrames;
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

/**
 * PHYSICAL memory orb (the law device): a glass sphere resting in a brass bowl
 * on a small stand. Its glow IS the traded memory — it never floats freely.
 */
const MemoryOrbStandProp: React.FC<{
  position: [number, number, number];
  color?: string;
  glow?: number;
  orbScale?: number;
}> = ({position, color = '#74c0fc', glow = 1.2, orbScale = 1}) => (
  <group position={position}>
    <mesh position={[0, 0.7, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.1, 1.4, 8]} />
      <NoiseMaterial kind="metal" color="#8a6d1f" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.06, 0]} castShadow>
      <cylinderGeometry args={[0.5, 0.62, 0.12, 12]} />
      <NoiseMaterial kind="metal" color="#6e5518" repeat={[1, 1]} metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.48, 0]} castShadow>
      <cylinderGeometry args={[0.52, 0.3, 0.24, 12]} />
      <NoiseMaterial kind="metal" color="#a8842a" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
    </mesh>
    <mesh position={[0, 1.86, 0]} scale={orbScale} castShadow>
      <sphereGeometry args={[0.42, 18, 18]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.15} transparent opacity={0.92} />
    </mesh>
    <pointLight position={[0, 1.95, 0.4]} color={color} intensity={glow * 3.2} distance={4.2} />
  </group>
);

/** Two orbs swapping bowls on one stand — the one-for-one trade, physical (hook) */
const MemorySwapProp: React.FC<{position: [number, number, number]; progress: number}> = ({position, progress}) => {
  const arc = Math.sin(progress * Math.PI) * 0.55;
  const ax = lerp(-0.85, 0.85, progress);
  const bx = lerp(0.85, -0.85, progress);
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.18, 0.9]} />
        <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
      </mesh>
      {[[-1.05, -0.32], [1.05, -0.32], [-1.05, 0.32], [1.05, 0.32]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.36, z]} castShadow>
          <boxGeometry args={[0.14, 0.72, 0.14]} />
          <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
        </mesh>
      ))}
      {[-0.85, 0.85].map((x, i) => (
        <mesh key={i} position={[x, 0.92, 0]} castShadow>
          <cylinderGeometry args={[0.4, 0.24, 0.2, 12]} />
          <NoiseMaterial kind="metal" color="#a8842a" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[ax, 1.28 + arc, 0]} castShadow>
        <sphereGeometry args={[0.36, 18, 18]} />
        <meshStandardMaterial color="#74c0fc" emissive="#74c0fc" emissiveIntensity={1.5} roughness={0.15} transparent opacity={0.92} />
      </mesh>
      <mesh position={[bx, 1.28 + arc, 0]} castShadow>
        <sphereGeometry args={[0.36, 18, 18]} />
        <meshStandardMaterial color="#ffa94d" emissive="#ffa94d" emissiveIntensity={1.5} roughness={0.15} transparent opacity={0.92} />
      </mesh>
      <pointLight position={[0, 1.7, 0.5]} color="#a5d8ff" intensity={5} distance={4.5} />
    </group>
  );
};

/** Mom's notebook (physical prop): dark cover, pale pages, a pen beside it */
const NotebookProp: React.FC<{position: [number, number, number]; rotY?: number; big?: boolean}> = ({position, rotY = 0, big = false}) => {
  const s = big ? 1.7 : 1;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.09, 0]} castShadow>
        <boxGeometry args={[1.7, 0.16, 2.3]} />
        <NoiseMaterial kind="stucco" color="#3b2f4f" repeat={[1, 1]} bumpScale={0.04} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[1.55, 0.1, 2.15]} />
        <NoiseMaterial kind="stucco" color="#fff9e8" repeat={[1, 1]} bumpScale={0.02} roughness={0.65} />
      </mesh>
      {[-0.6, -0.25, 0.1, 0.45].map((z, i) => (
        <mesh key={i} position={[0, 0.26, z]}>
          <boxGeometry args={[1.25, 0.015, 0.07]} />
          <meshStandardMaterial color="#868e96" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[1.25, 0.14, 0.3]} rotation={[0, 0, 1.35]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.1, 8]} />
        <NoiseMaterial kind="stucco" color="#1971c2" repeat={[1, 1]} bumpScale={0.02} roughness={0.6} />
      </mesh>
    </group>
  );
};

const BedProp: React.FC<{position: [number, number, number]; rotY?: number; blanket?: string}> = ({position, rotY = 0, blanket = '#4dabf7'}) => (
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
      <NoiseMaterial kind="stucco" color={blanket} repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

const SmallTableProp: React.FC<{position: [number, number, number]; wide?: boolean}> = ({position, wide = false}) => (
  <group position={position}>
    <mesh position={[0, 1.42, 0]} castShadow receiveShadow>
      <boxGeometry args={[wide ? 5.6 : 3.2, 0.2, 2.0]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[3, 1]} bumpScale={0.08} roughness={0.75} />
    </mesh>
    {[[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]].map(([fx, z], i) => (
      <mesh key={i} position={[fx * (wide ? 2.5 : 1.35), 0.68, z]} castShadow>
        <boxGeometry args={[0.22, 1.36, 0.22]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Upright piano (physical prop for the forgotten recital) */
const PianoProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.9, 0]} castShadow>
      <boxGeometry args={[3.6, 3.8, 1.1]} />
      <NoiseMaterial kind="wood" color="#212429" repeat={[2, 2]} bumpScale={0.05} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.28, 0.72]} castShadow>
      <boxGeometry args={[3.3, 0.32, 0.5]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[4, 1]} bumpScale={0.02} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.55, 1.15]} castShadow>
      <boxGeometry args={[1.6, 0.14, 0.7]} />
      <NoiseMaterial kind="wood" color="#17191d" repeat={[1, 1]} bumpScale={0.05} roughness={0.6} />
    </mesh>
  </group>
);

const RoomShell: React.FC<{night?: boolean; hospital?: boolean; golden?: boolean}> = ({night = false, hospital = false, golden = false}) => (
  <>
    <ambientLight intensity={night ? 0.34 : 0.74} />
    <pointLight
      position={[0, 6.5, 2.5]}
      color={night ? '#7d92e8' : golden ? '#ffcf8a' : hospital ? '#dff3ff' : '#ffd9a0'}
      intensity={night ? 20 : 34}
      distance={27}
    />
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[19, 0.5, 15]} />
      <NoiseMaterial kind={hospital ? 'concrete' : 'wood'} color={hospital ? '#b9c4cc' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6.2]} receiveShadow>
      <boxGeometry args={[19, 9.5, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#525b70' : hospital ? '#eef4f6' : golden ? '#f0dcba' : '#e8dcc8'} repeat={[6, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-8.2, 4.5, -1]} receiveShadow>
      <boxGeometry args={[0.4, 9.5, 11]} />
      <NoiseMaterial kind="stucco" color={night ? '#454e61' : hospital ? '#dde8ec' : '#dccdb2'} repeat={[4, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </>
);

/**
 * "FAIR TRADE" — memory-trade story. One shot per beat, boundaries exactly from
 * src/data/memory-trade-cues.json. Memories are PHYSICAL glass orbs resting in
 * bowl stands / rolling on a table track — never floating panels or badges.
 * Max look = the hero kid Lena (scale 0.72).
 */
export const MemoryTradeShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom = frame >= 261;
  const hospital = (frame >= 384 && frame < 515) || (frame >= 1346 && frame < 2199);
  const roomNight = (frame >= 261 && frame < 384) || (frame >= 1039 && frame < 1346);
  const roomGolden = frame >= 1766 && frame < 1910;

  let mood: TownMood = 'day';
  if (frame >= 2199) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.0, 6.5], lookAt: [0, 3.2, -6.2], fov: 48};

  if (frame < 136) {
    // Shot 1 (hook_1): Park wide — two strangers shake on a trade, orbs swap bowls in frame 1
    const t = frame / 136;
    cam = {pos: [lerp(-1.2, 0.2, t), lerp(5.4, 4.9, t), lerp(7.2, 5.6, t)], lookAt: [0, 3.2, -6.2], fov: 48};
  } else if (frame < 261) {
    // Shot 2 (hook_2): Push in on the swap stand — one given, one received, perfectly fair
    const t = (frame - 136) / 125;
    cam = {pos: [lerp(0.7, 0.3, t), 3.9, lerp(1.8, 1.0, t)], lookAt: [0, 2.4, -6.0], fov: 44};
  } else if (frame < 384) {
    // Shot 3 (hook_3): Quiet bedroom — a woman stares at a photo, her orb grey and empty
    const t = (frame - 261) / 123;
    cam = {pos: [lerp(1.7, 1.1, t), 3.7, lerp(4.8, 4.0, t)], lookAt: [-0.8, 3.0, -4.2], fov: 46};
  } else if (frame < 515) {
    // Shot 4 (world_1): Hospital ward tracking — nurse Mom comforts a patient, trade glows
    const t = (frame - 384) / 131;
    cam = {pos: [lerp(-2.6, -1.2, t), 4.2, lerp(4.2, 3.4, t)], lookAt: [-0.4, 3.1, -4.0], fov: 47};
  } else if (frame < 628) {
    // Shot 5 (world_2): Late kitchen — Mom writes her life in the notebook, orb dimming
    const t = (frame - 515) / 113;
    cam = {pos: [lerp(1.5, 0.9, t), 3.8, lerp(3.6, 2.8, t)], lookAt: [-1.2, 2.4, -3.9], fov: 45};
  } else if (frame < 756) {
    // Shot 6 (world_3): Lena watches from the doorway, the notebook closed and unread
    const t = (frame - 628) / 128;
    cam = {pos: [lerp(2.8, 2.2, t), 3.4, lerp(3.4, 2.7, t)], lookAt: [1.2, 2.7, -2.6], fov: 45};
  } else if (frame < 887) {
    // Shot 7 (stakes_1): Empty recital — Lena alone at the piano, an empty chair in front
    const t = (frame - 756) / 131;
    cam = {pos: [lerp(-3.4, -2.2, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [0.6, 2.8, -4.4], fov: 47};
  } else if (frame < 1039) {
    // Shot 8 (stakes_2): Living room — Mom stares blankly at the framed wedding photo
    const t = (frame - 887) / 152;
    cam = {pos: [lerp(1.6, 1.0, t), 3.9, lerp(3.4, 2.6, t)], lookAt: [-1.2, 3.2, -4.2], fov: 45};
  } else if (frame < 1187) {
    // Shot 9 (stakes_3): Lena finally opens the notebook and reads the logged trades
    const t = (frame - 1039) / 148;
    cam = {pos: [lerp(0.9, 0.4, t), 3.5, lerp(3.4, 2.6, t)], lookAt: [-0.5, 2.1, -3.8], fov: 44};
  } else if (frame < 1346) {
    // Shot 10 (climax_1): Notebook pages close — line after line ending the same way
    const t = (frame - 1187) / 159;
    cam = {pos: [lerp(0.5, 0.1, t), 3.1, lerp(2.9, 2.2, t)], lookAt: [-0.4, 1.9, -3.8], fov: 43};
  } else if (frame < 1497) {
    // Shot 11 (climax_2): Fast corridor tracking — frightened Lena rushed in beside the bed
    const t = (frame - 1346) / 151;
    const gx = lerp(3.4, -1.6, t);
    cam = {pos: [gx + 1.8, 4.0, 3.0], lookAt: [gx, 2.8, -3.4], fov: 47};
  } else if (frame < 1632) {
    // Shot 12 (climax_3): Procedure doorway — Mom steps forward without hesitating
    const t = (frame - 1497) / 135;
    cam = {pos: [lerp(1.7, 1.1, t), 3.9, lerp(3.2, 2.4, t)], lookAt: [-1.3, 3.2, -3.9], fov: 45};
  } else if (frame < 1766) {
    // Shot 13 (twist_1): Close two-shot — hands meet, the guarded orb flares gold
    const t = (frame - 1632) / 134;
    cam = {pos: [lerp(0.8, 0.4, t), 3.6, lerp(3.0, 2.3, t)], lookAt: [0, 2.9, -3.8], fov: 44};
  } else if (frame < 1910) {
    // Shot 14 (twist_2): Golden memory — young Mom holding newborn Lena, laughing
    const t = (frame - 1766) / 144;
    cam = {pos: [lerp(1.3, 0.7, t), 3.9, lerp(3.6, 2.8, t)], lookAt: [-0.9, 3.2, -4.0], fov: 46};
  } else if (frame < 2055) {
    // Shot 15 (twist_3): Ward montage feel — Mom comforts another frightened child patient
    const t = (frame - 1910) / 145;
    cam = {pos: [lerp(-2.0, -1.0, t), 4.1, lerp(4.0, 3.2, t)], lookAt: [0, 3.1, -4.0], fov: 47};
  } else if (frame < 2199) {
    // Shot 16 (twist_4): Procedure room — Lena grips on tight and does not let go
    const t = (frame - 2055) / 144;
    cam = {pos: [lerp(0.9, 0.5, t), 3.6, lerp(3.1, 2.4, t)], lookAt: [0, 2.9, -3.8], fov: 44};
  } else if (frame < 2329) {
    // Shot 17 (finale_1): Back home — Lena takes Mom's hand on purpose, the song orb rolls over
    const t = (frame - 2199) / 130;
    cam = {pos: [lerp(1.2, 0.7, t), 3.7, lerp(3.4, 2.7, t)], lookAt: [0, 2.8, -3.7], fov: 45};
  } else {
    // Shot 18 (finale_2): ACTIVE SPEAKER — Mom sings the lullaby back, orb glowing warm
    const t = (frame - 2329) / Math.max(1, MEMORY_TRADE_DURATION - 2329);
    cam = {pos: [lerp(2.3, 1.9, t), 3.9, lerp(1.9, 1.3, t)], lookAt: [3.4, 3.4, -3.9], fov: 44};
  }

  const swapProgress = interpolate(frame, [30, 110], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const corridorX = lerp(3.4, -1.6, Math.max(0, Math.min(1, (frame - 1346) / 151)));
  const songRoll = interpolate(frame, [2240, 2310], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const guardedGlow = interpolate(frame, [1660, 1740], [1.1, 2.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const lenaFace: FaceId =
    frame >= 2199
      ? 'happy'
      : frame >= 2055
        ? 'simple'
        : frame >= 1910
          ? 'crying'
          : frame >= 1632
            ? 'shocked'
            : frame >= 1346
              ? 'scared'
              : frame >= 1039
                ? 'shocked'
                : frame >= 756
                  ? 'crying'
                  : frame >= 628
                    ? 'confused'
                    : 'neutral';
  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/memory-trade.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomShell night={roomNight} hospital={hospital} golden={roomGolden} />
            {/* beds: home bedroom / ward / procedure */}
            {frame >= 261 && frame < 384 ? <BedProp position={[-5.4, 0, -4.4]} rotY={0.1} blanket="#b197fc" /> : null}
            {hospital ? <BedProp position={[6.1, 0, -5.3]} rotY={-0.08} blanket="#a5d8ff" /> : null}
            {frame >= 1346 && frame < 1497 ? <BedProp position={[corridorX - 0.4, 0, -4.6]} blanket="#a5d8ff" /> : null}
            {(frame >= 515 && frame < 756) || (frame >= 1039 && frame < 1346) ? <SmallTableProp position={[0, 0, -4.1]} /> : null}
            {frame >= 756 && frame < 887 ? <PianoProp position={[1.4, 0, -5.2]} /> : null}
            {frame >= 2199 ? <SmallTableProp position={[0, 0, -3.9]} wide /> : null}

            {/* Shot 3: the woman and her faded orb */}
            {frame >= 261 && frame < 384 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="confused" skinColor="#F5DEC9" pose="idle" position={[-0.8, 0, -4.0]} rotation={[0.08, 0.2, 0]} />
                <MemoryOrbStandProp position={[2.6, 0, -3.6]} color="#868e96" glow={0.18} />
                {/* the old photo in a frame on the side table */}
                <mesh position={[-3.4, 1.75, -4.4]} castShadow>
                  <boxGeometry args={[1.1, 1.4, 0.1]} />
                  <NoiseMaterial kind="wood" color="#5b3a1a" repeat={[1, 1]} bumpScale={0.05} roughness={0.7} />
                </mesh>
                <mesh position={[-3.4, 1.75, -4.33]}>
                  <planeGeometry args={[0.85, 1.15]} />
                  <meshStandardMaterial color="#ffe8cc" roughness={0.8} />
                </mesh>
              </>
            )}

            {/* Shot 4: ward — nurse Mom, patient, Lena in the doorway */}
            {frame >= 384 && frame < 515 && (
              <>
                <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="talk" position={[-1.8, 0, -3.7]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Hospital_Patient" hair="Blonde" face="crying" skinColor="#F5DEC9" pose="idle" phaseOffset={0.7} position={[2.1, 0, -4.3]} rotation={[0, -0.35, 0]} />
                <MemoryOrbStandProp position={[0.2, 0, -4.6]} color="#74c0fc" glow={1.5} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[5.6, 0, -2.0]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {/* Shots 5-6: kitchen notebook, Lena watching */}
            {frame >= 515 && frame < 756 && (
              <>
                <NotebookProp position={[-0.7, 1.52, -4.0]} rotY={0.15} />
                <MemoryOrbStandProp position={[3.3, 0, -4.3]} color="#74c0fc" glow={frame < 628 ? 0.55 : 0.8} />
                {frame < 628 ? (
                  <RobloxSeedCharacter outfit="School_Cardigan" hair="Black_Messy_Anime" face="tired" skinColor="#F5DEC9" pose="idle" position={[-1.6, 0, -3.2]} rotation={[0.1, 0.3, 0]} />
                ) : (
                  <>
                    <RobloxSeedCharacter outfit="School_Cardigan" hair="Black_Messy_Anime" face="tired" skinColor="#F5DEC9" pose="idle" position={[-3.9, 0, -4.6]} rotation={[0, 0.5, 0]} />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={lenaFace} skinColor="#F2CCA8" pose="idle" scale={0.72} position={[1.6, 0, -2.4]} rotation={[0, -0.35, 0]} />
                  </>
                )}
              </>
            )}

            {/* Shot 7: the empty recital */}
            {frame >= 756 && frame < 887 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[1.2, 0, -3.6]} rotation={[0, -0.2, 0]} />
                {/* the empty front-row chair */}
                <mesh position={[-2.6, 1.0, -2.2]} castShadow>
                  <boxGeometry args={[1.3, 0.16, 1.3]} />
                  <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
                </mesh>
                <mesh position={[-2.6, 2.0, -2.85]} castShadow>
                  <boxGeometry args={[1.3, 2.1, 0.14]} />
                  <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
                </mesh>
              </>
            )}

            {/* Shot 8: Mom blank at the wedding photo, Lena turning away */}
            {frame >= 887 && frame < 1039 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Black_Messy_Anime" face="neutral" skinColor="#F5DEC9" pose="idle" position={[-1.7, 0, -4.1]} rotation={[0, 0.25, 0]} />
                <mesh position={[-1.7, 3.6, -5.85]} castShadow>
                  <boxGeometry args={[1.5, 1.9, 0.1]} />
                  <NoiseMaterial kind="wood" color="#5b3a1a" repeat={[1, 1]} bumpScale={0.05} roughness={0.7} />
                </mesh>
                <mesh position={[-1.7, 3.6, -5.78]}>
                  <planeGeometry args={[1.2, 1.6]} />
                  <meshStandardMaterial color="#ffe8cc" roughness={0.8} />
                </mesh>
                <MemoryOrbStandProp position={[1.6, 0, -4.6]} color="#868e96" glow={0.3} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="hmph" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[4.3, 0, -3.4]} rotation={[0, -0.9, 0]} />
              </>
            )}

            {/* Shots 9-10: Lena reads the notebook */}
            {frame >= 1039 && frame < 1346 && (
              <>
                <NotebookProp position={[-0.5, 1.52, -4.0]} rotY={-0.1} big={frame >= 1187} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={lenaFace} skinColor="#F2CCA8" pose={frame < 1187 ? 'point' : 'idle'} scale={0.72} position={[2.4, 0, -3.1]} rotation={[0, -0.45, 0]} />
                {frame >= 1187 && <MemoryOrbStandProp position={[3.6, 0, -4.5]} color="#ffa94d" glow={0.9} />}
              </>
            )}

            {/* Shot 11: corridor rush */}
            {frame >= 1346 && frame < 1497 && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="shocked" scale={0.72} position={[corridorX + 2.2, 0, -3.3]} rotation={[0, -Math.PI / 2 + 0.3, 0]} />
                <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Black_Messy_Anime" face="scared" skinColor="#F5DEC9" pose="run" position={[corridorX + 5.4, 0, -3.6]} rotation={[0, -Math.PI / 2, 0]} />
                <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Bacon_Brown" face="neutral" skinColor="#D9A173" pose="run" phaseOffset={0.5} position={[corridorX + 2.0, 0, -6.0]} rotation={[0, -Math.PI / 2, 0]} />
              </>
            )}

            {/* Shots 12-13 + 16: procedure room — Mom, Lena, the guarded orb */}
            {(frame >= 1497 && frame < 1766) || (frame >= 2055 && frame < 2199) ? (
              <>
                <MemoryOrbStandProp position={[0, 0, -4.7]} color="#ffd43b" glow={frame >= 1632 ? guardedGlow : 1.6} orbScale={1.15} />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face={frame >= 2055 ? 'crying' : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame >= 1497 && frame < 1632 ? 'point' : 'idle'}
                  position={[-2.5, 0, -3.9]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={lenaFace} skinColor="#F2CCA8" pose="idle" scale={0.72} position={[2.5, 0, -3.9]} rotation={[0, -0.5, 0]} />
                {frame >= 1497 && frame < 1632 && (
                  <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Bacon_Brown" face="neutral" skinColor="#D9A173" pose="idle" phaseOffset={0.4} position={[-5.9, 0, -4.3]} rotation={[0, 0.45, 0]} />
                )}
              </>
            ) : null}

            {/* Shot 14: the birth-day memory, golden */}
            {frame >= 1766 && frame < 1910 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="laugh" skinColor="#F5DEC9" pose="idle" position={[-1.1, 0, -4.0]} rotation={[0, 0.3, 0]} />
                {/* the newborn bundle held at her chest (physical prop) */}
                <group position={[-0.55, 2.6, -3.35]} rotation={[0, 0.3, 0]}>
                  <mesh castShadow>
                    <boxGeometry args={[1.15, 0.62, 0.62]} />
                    <NoiseMaterial kind="stucco" color="#ffd6e8" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
                  </mesh>
                  <mesh position={[0.42, 0.28, 0.1]} castShadow>
                    <sphereGeometry args={[0.26, 12, 12]} />
                    <meshStandardMaterial color="#F2CCA8" roughness={0.7} />
                  </mesh>
                </group>
                <MemoryOrbStandProp position={[2.6, 0, -4.4]} color="#ffd43b" glow={2.0} />
              </>
            )}

            {/* Shot 15: ward flashback — Mom comforts another frightened child */}
            {frame >= 1910 && frame < 2055 && (
              <>
                <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Black_Messy_Anime" face="calmSmile" skinColor="#F5DEC9" pose="talk" position={[-1.9, 0, -3.8]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Hospital_Patient" hair="Cute_Girl" face="crying" skinColor="#E6B891" pose="idle" scale={0.62} phaseOffset={0.6} position={[1.9, 0, -4.2]} rotation={[0, -0.35, 0]} />
                <MemoryOrbStandProp position={[0.1, 0, -4.7]} color="#74c0fc" glow={1.1} />
              </>
            )}

            {/* Shots 17-18: home finale — the song orb rolls from Lena to Mom */}
            {frame >= 2199 && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Black_Messy_Anime"
                  face={frame >= 2329 ? 'calmSmile' : 'shocked'}
                  skinColor="#F5DEC9"
                  pose={frame >= 2329 ? 'talk' : 'idle'}
                  position={[3.5, 0, -3.9]}
                  rotation={[0, -Math.PI / 2 + 0.3, 0]}
                />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="happy" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-3.5, 0, -3.9]} rotation={[0, Math.PI / 2 - 0.3, 0]} />
                {/* the song orb rolling along the table track between them */}
                <mesh position={[lerp(-1.55, 1.55, songRoll), 1.85, -3.9]} castShadow>
                  <sphereGeometry args={[0.34, 18, 18]} />
                  <meshStandardMaterial color="#e599f7" emissive="#e599f7" emissiveIntensity={frame >= 2329 ? 1.9 : 1.3} roughness={0.15} transparent opacity={0.94} />
                </mesh>
                <pointLight position={[lerp(-1.55, 1.55, songRoll), 2.1, -3.3]} color="#e599f7" intensity={4} distance={4} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* Shots 1-2: park handshake trade */}
            <MemorySwapProp position={[0, 0.2, -6.05]} progress={frame < 136 ? swapProgress : 1} />
            <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face={frame < 60 ? 'calmSmile' : 'shocked'} skinColor="#F5DEC9" pose="idle" position={[-2.9, 0.2, -6.2]} rotation={[0, Math.PI / 2 - 0.4, 0]} />
            <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face={frame < 60 ? 'calmSmile' : 'shocked'} skinColor="#D9A173" pose="idle" phaseOffset={0.7} position={[2.9, 0.2, -6.2]} rotation={[0, -Math.PI / 2 + 0.4, 0]} />
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
