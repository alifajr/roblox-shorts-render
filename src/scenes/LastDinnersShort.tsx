import React, {useLayoutEffect, useMemo} from 'react';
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
import * as THREE from 'three';
import cuesData from '../data/last-dinners-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const LAST_DINNERS_DURATION = cuesData.durationInFrames;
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

function makeTextTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = fg;
  const size = text.length > 4 ? 84 : text.length > 2 ? 110 : 132;
  ctx.font = `900 ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 134);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const TextPlane: React.FC<{text: string; position: [number, number, number]; fg?: string; glow?: number}> = ({
  text,
  position,
  fg = '#ffd43b',
  glow = 0.85,
}) => {
  const tex = useMemo(() => makeTextTexture(text, '#171106', fg), [text, fg]);
  return (
    <mesh position={position}>
      <planeGeometry args={[1.06, 0.53]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} />
    </mesh>
  );
};

/**
 * PHYSICAL dinner counter (the law device): a brass tabletop unit standing ON
 * the dining table — its number is printed on the unit's own face. A floor-stand
 * version travels to doorways and the airport. Never a floating number.
 */
const CounterPlaque: React.FC<{label: string; glow?: number}> = ({label, glow = 1.0}) => (
  <group>
    <mesh castShadow>
      <boxGeometry args={[1.3, 0.82, 0.16]} />
      <NoiseMaterial kind="metal" color="#8a6d1f" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
    </mesh>
    <TextPlane text={label} position={[0, 0, 0.1]} glow={glow} fg={label === '47' || label === '46' ? '#ffe066' : '#ffd43b'} />
    <pointLight position={[0, 0.1, 0.8]} color="#ffd43b" intensity={2.6} distance={3.0} />
  </group>
);

const TableCounterUnit: React.FC<{position: [number, number, number]; label: string; glow?: number}> = ({position, label, glow}) => (
  <group position={position}>
    <mesh position={[0, 0.07, 0]} castShadow>
      <cylinderGeometry args={[0.42, 0.52, 0.14, 12]} />
      <NoiseMaterial kind="metal" color="#6e5518" repeat={[1, 1]} metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.32, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 0.4, 8]} />
      <NoiseMaterial kind="metal" color="#8a6d1f" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
    </mesh>
    <group position={[0, 0.78, 0]}>
      <CounterPlaque label={label} glow={glow} />
    </group>
  </group>
);

const StandCounterUnit: React.FC<{position: [number, number, number]; label: string; glow?: number}> = ({position, label, glow}) => (
  <group position={position}>
    <mesh position={[0, 0.14, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.66, 0.28, 12]} />
      <NoiseMaterial kind="metal" color="#495057" repeat={[1, 1]} metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.7, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.08, 3.1, 8]} />
      <NoiseMaterial kind="metal" color="#868e96" repeat={[1, 1]} metalness={0.65} roughness={0.35} />
    </mesh>
    <group position={[0, 3.55, 0]}>
      <CounterPlaque label={label} glow={glow} />
    </group>
  </group>
);

const TableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[5.6, 0.22, 2.6]} />
      <NoiseMaterial kind="wood" color="#7a4a21" repeat={[3, 2]} bumpScale={0.08} roughness={0.75} />
    </mesh>
    {[[-2.5, -1.0], [2.5, -1.0], [-2.5, 1.0], [2.5, 1.0]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.7, z]} castShadow>
        <boxGeometry args={[0.24, 1.4, 0.24]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
    {[-1.8, 0, 1.8].map((x, i) => (
      <mesh key={i} position={[x, 1.62, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.52, 0.09, 16]} />
        <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

const ChairProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[1.25, 0.16, 1.25]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.0, -0.58]} castShadow>
      <boxGeometry args={[1.25, 2.1, 0.14]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.5, z]} castShadow>
        <boxGeometry args={[0.14, 1.0, 0.14]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

const BedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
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
      <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
  </group>
);

const SuitcaseProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.95, 0]} castShadow>
      <boxGeometry args={[1.7, 1.9, 0.62]} />
      <NoiseMaterial kind="stucco" color="#1971c2" repeat={[1, 1]} bumpScale={0.05} roughness={0.7} />
    </mesh>
    <mesh position={[0, 2.05, 0]} castShadow>
      <boxGeometry args={[0.7, 0.14, 0.12]} />
      <NoiseMaterial kind="metal" color="#495057" repeat={[1, 1]} metalness={0.6} roughness={0.4} />
    </mesh>
  </group>
);

const PhoneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0.5, 0.15, 0]}>
    <mesh castShadow>
      <boxGeometry args={[0.52, 0.95, 0.09]} />
      <NoiseMaterial kind="metal" color="#14161a" repeat={[1, 1]} metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0, 0.055]}>
      <planeGeometry args={[0.42, 0.82]} />
      <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={0.9} roughness={0.3} />
    </mesh>
  </group>
);

const BenchProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[7.5, 0.22, 1.5]} />
      <NoiseMaterial kind="metal" color="#5b6470" repeat={[4, 1]} metalness={0.5} roughness={0.5} />
    </mesh>
    {[-3.2, 0, 3.2].map((x, i) => (
      <mesh key={i} position={[x, 0.5, 0]} castShadow>
        <boxGeometry args={[0.3, 1.0, 1.2]} />
        <NoiseMaterial kind="metal" color="#3d434c" repeat={[1, 1]} metalness={0.55} roughness={0.45} />
      </mesh>
    ))}
  </group>
);

const RoomShell: React.FC<{airport?: boolean; night?: boolean}> = ({airport = false, night = false}) => (
  <>
    <ambientLight intensity={night ? 0.4 : 0.74} />
    <pointLight position={[0, 6.5, 2.5]} color={airport ? '#cfe8ff' : '#ffd9a0'} intensity={night ? 24 : 34} distance={28} />
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[20, 0.5, 15]} />
      <NoiseMaterial kind={airport ? 'concrete' : 'wood'} color={airport ? '#aeb9c2' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6.2]} receiveShadow>
      <boxGeometry args={[20, 9.5, 0.4]} />
      <NoiseMaterial kind="stucco" color={airport ? '#dfe9ef' : night ? '#6b7285' : '#e8dcc8'} repeat={[6, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-8.6, 4.5, -1]} receiveShadow>
      <boxGeometry args={[0.4, 9.5, 11]} />
      <NoiseMaterial kind="stucco" color={airport ? '#ccd8e0' : '#dccdb2'} repeat={[4, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {airport && (
      <mesh position={[3.5, 5.4, -5.95]}>
        <planeGeometry args={[7.5, 4.6]} />
        <meshStandardMaterial color="#bfe3ff" emissive="#8ec9f5" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
    )}
  </>
);

/**
 * "47 DINNERS" — last-dinners story. One shot per beat, boundaries exactly from
 * src/data/last-dinners-cues.json (17 beats). The dinner counter is a PHYSICAL
 * brass tabletop unit on the family table (floor-stand version at the airport).
 * Max look = Sam at every age (kid scale 0.72, teen 0.88, adult 1).
 */
export const LastDinnersShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const airport = (frame >= 1898 && frame < 2061) || frame >= 2340;
  const flashback = frame >= 2061 && frame < 2340;
  const dining =
    frame < 1058 || (frame >= 1375 && frame < 1557) || (frame >= 1727 && frame < 1898) || flashback;

  let cam: ShotCamera = {pos: [0, 4.8, 6.8], lookAt: [0, 3.0, -4.4], fov: 49};

  if (frame < 155) {
    // Shot 1 (hook_1): Dining wide — both parents' tabletop counters glowing in frame 1
    const t = frame / 155;
    cam = {pos: [lerp(-1.2, 0.2, t), lerp(5.4, 4.9, t), lerp(7.6, 6.2, t)], lookAt: [0, 2.9, -4.4], fov: 49};
  } else if (frame < 305) {
    // Shot 2 (hook_2): Close on Dad's counter as it ticks down one beside the empty chair
    const t = (frame - 155) / 150;
    cam = {pos: [lerp(-0.6, -1.1, t), 3.7, lerp(1.6, 0.9, t)], lookAt: [-1.7, 2.6, -4.5], fov: 44};
  } else if (frame < 481) {
    // Shot 3 (hook_3): Bright family dinner — nobody bothers counting numbers that big
    const t = (frame - 305) / 176;
    cam = {pos: [lerp(1.4, 0.4, t), lerp(5.2, 4.8, t), lerp(7.0, 6.0, t)], lookAt: [0, 2.9, -4.4], fov: 49};
  } else if (frame < 637) {
    // Shot 4 (world_1): Slow dolly along the table — Dad quietly refilling everyone's water
    const t = (frame - 481) / 156;
    cam = {pos: [lerp(-3.6, 1.8, t), 4.3, lerp(3.4, 3.0, t)], lookAt: [lerp(-2.4, 0.4, t), 2.9, -4.4], fov: 47};
  } else if (frame < 769) {
    // Shot 5 (world_2): Over kid Sam's shoulder toward silent Dad at the far end
    const t = (frame - 637) / 132;
    cam = {pos: [lerp(3.1, 2.6, t), 3.6, lerp(1.4, 0.8, t)], lookAt: [-3.4, 3.3, -4.4], fov: 45};
  } else if (frame < 911) {
    // Shot 6 (world_3): Teen Sam brings his glowing phone to dinner like a third person
    const t = (frame - 769) / 142;
    cam = {pos: [lerp(1.5, 1.0, t), 3.5, lerp(2.2, 1.5, t)], lookAt: [0.2, 2.6, -2.7], fov: 45};
  } else if (frame < 1058) {
    // Shot 7 (stakes_1): The skipped dinners — Sam's chair empty, Sam in the doorway on his screen
    const t = (frame - 911) / 147;
    cam = {pos: [lerp(-1.0, -0.3, t), 4.4, lerp(4.6, 3.8, t)], lookAt: [0.6, 2.8, -3.6], fov: 48};
  } else if (frame < 1218) {
    // Shot 8 (stakes_2): Years blur — adult Sam eats takeout alone in his room, chair empty below
    const t = (frame - 1058) / 160;
    cam = {pos: [lerp(1.6, 1.0, t), 3.9, lerp(3.8, 3.0, t)], lookAt: [-0.8, 2.9, -3.9], fov: 46};
  } else if (frame < 1375) {
    // Shot 9 (stakes_3): Sam signs the contract abroad — Dad's counter still reads about 900
    const t = (frame - 1218) / 157;
    cam = {pos: [lerp(1.2, 0.7, t), 3.8, lerp(3.2, 2.5, t)], lookAt: [-0.6, 2.7, -3.6], fov: 45};
  } else if (frame < 1557) {
    // Shot 10 (climax_1): Breakfast shock — the counter on the kitchen counter reads 47
    const t = (frame - 1375) / 182;
    cam = {pos: [lerp(0.9, 0.4, t), 3.8, lerp(2.8, 2.0, t)], lookAt: [0.1, 3.0, -4.2], fov: 44};
  } else if (frame < 1727) {
    // Shot 11 (climax_2): Packing fast — Dad's 47 glowing on the stand in the doorway behind him
    const t = (frame - 1557) / 170;
    cam = {pos: [lerp(1.4, 0.9, t), 4.0, lerp(3.6, 2.9, t)], lookAt: [0.6, 3.0, -4.0], fov: 46};
  } else if (frame < 1898) {
    // Shot 12 (climax_3): The last dinner — counter at 46, Dad's favourite dish, long silence
    const t = (frame - 1727) / 171;
    cam = {pos: [lerp(1.2, 0.6, t), lerp(4.4, 4.1, t), lerp(5.2, 4.4, t)], lookAt: [-0.6, 2.9, -4.4], fov: 47};
  } else if (frame < 2061) {
    // Shot 13 (twist_1): Airport two-shot — Mom whispers the truth, Dad soft behind them
    const t = (frame - 1898) / 163;
    cam = {pos: [lerp(1.3, 0.8, t), 4.0, lerp(2.6, 1.9, t)], lookAt: [-0.9, 3.4, -3.6], fov: 45};
  } else if (frame < 2185) {
    // Shot 14 (twist_2): Flashback — night after night, Dad kept Sam's chair out and plate full
    const t = (frame - 2061) / 124;
    cam = {pos: [lerp(-2.8, -1.6, t), 4.2, lerp(4.4, 3.8, t)], lookAt: [0.2, 2.8, -4.2], fov: 47};
  } else if (frame < 2340) {
    // Shot 15 (twist_3): Flashback held wide — the untouched plate, Dad waiting quietly
    const t = (frame - 2185) / 155;
    cam = {pos: [lerp(0.6, -0.2, t), lerp(4.6, 4.9, t), lerp(5.6, 6.4, t)], lookAt: [0, 2.8, -4.3], fov: 48};
  } else if (frame < 2500) {
    // Shot 16 (finale_1): Airport — Sam makes the promise, the stand counter flickers 46 to 47
    const t = (frame - 2340) / 160;
    cam = {pos: [lerp(1.6, 1.1, t), 4.0, lerp(2.8, 2.1, t)], lookAt: [1.2, 3.3, -3.9], fov: 45};
  } else {
    // Shot 17 (finale_2): Final wide — Sam pockets the phone and means it
    const t = (frame - 2500) / Math.max(1, LAST_DINNERS_DURATION - 2500);
    cam = {pos: [lerp(0.8, -0.2, t), lerp(4.4, 4.8, t), lerp(5.0, 6.0, t)], lookAt: [0.4, 3.1, -4.0], fov: 48};
  }

  const samScale = frame < 769 ? 0.72 : frame < 1058 ? 0.88 : 1;
  const samFace: FaceId =
    frame >= 2500
      ? 'calmSmile'
      : frame >= 2340
        ? 'crying'
        : frame >= 1898
          ? 'shocked'
          : frame >= 1727
            ? 'confused'
            : frame >= 1557
              ? 'smug'
              : frame >= 1375
                ? 'shocked'
                : frame >= 1218
                  ? 'bigSmile'
                  : frame >= 1058
                    ? 'tired'
                    : frame >= 769
                      ? 'smug'
                      : frame >= 637
                        ? 'confused'
                        : 'happy';
  const dadLabel =
    frame < 230
      ? '99999'
      : frame < 1058
        ? '99998'
        : frame < 1375
          ? '900'
          : frame < 1557
            ? '47'
            : frame < 1727
              ? '47'
              : frame < 2340
                ? flashback
                  ? '900'
                  : '46'
                : frame < 2445
                  ? '46'
                  : '47';
  const phonePocket = interpolate(frame, [2540, 2590], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const phoneY = lerp(2.1, 0.9, phonePocket);

  const dadChar = (pos: [number, number, number], face: FaceId, pose: 'idle' | 'talk' | 'point', rotY = 0.2) => (
    <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Bacon_Brown" face={face} skinColor="#F5DEC9" pose={pose} position={pos} rotation={[0, rotY, 0]} />
  );
  const momChar = (pos: [number, number, number], face: FaceId, pose: 'idle' | 'talk', rotY = -0.2) => (
    <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face={face} skinColor="#E6B891" pose={pose} phaseOffset={0.6} position={pos} rotation={[0, rotY, 0]} />
  );
  const samChar = (pos: [number, number, number], face: FaceId, pose: 'idle' | 'talk' | 'point' | 'walk' | 'shocked', rotY = 0) => (
    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={face} skinColor="#F2CCA8" pose={pose} scale={samScale} position={pos} rotation={[0, rotY, 0]} />
  );

  return (
    <AbsoluteFill style={{backgroundColor: '#141a26'}}>
      <Audio src={staticFile('audio/last-dinners.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        <RoomShell airport={airport} night={flashback} />

        {/* ================= DINING ROOM BEATS ================= */}
        {dining && !flashback && (
          <>
            <TableProp position={[0, 0, -4.4]} />
            <TableCounterUnit position={[-1.5, 1.56, -4.55]} label={dadLabel} glow={frame >= 1375 && frame < 1557 ? 1.5 : 1.0} />
            <TableCounterUnit position={[1.5, 1.56, -4.55]} label="12408" />
            {/* Sam's chair: occupied early, pointedly empty in the skipping beat */}
            {frame < 911 && <ChairProp position={[0, 0, -2.35]} rotY={Math.PI} />}
            {frame >= 911 && frame < 1058 && <ChairProp position={[0.4, 0, -2.3]} rotY={Math.PI + 0.35} />}
          </>
        )}
        {flashback && (
          <>
            <TableProp position={[0, 0, -4.4]} />
            <TableCounterUnit position={[-1.5, 1.56, -4.55]} label="900" glow={0.75} />
            {/* Sam's chair pulled out, a full plate set for him, night after night */}
            <ChairProp position={[0.5, 0, -2.15]} rotY={Math.PI + 0.3} />
            <mesh position={[0.2, 1.68, -3.6]} castShadow>
              <cylinderGeometry args={[0.55, 0.45, 0.28, 12]} />
              <NoiseMaterial kind="stucco" color="#ffd8a8" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
            </mesh>
          </>
        )}

        {/* Family at the table: hook + world beats */}
        {frame < 769 && (
          <>
            {dadChar([-3.8, 0, -4.4], frame >= 637 ? 'neutral' : 'calmSmile', 'idle', 0.35)}
            {momChar([3.8, 0, -4.4], frame < 305 ? 'happy' : 'calmSmile', 'idle', -0.35)}
            {samChar([0, 0, -1.6], samFace, frame >= 481 && frame < 637 ? 'idle' : 'idle', 0)}
            {/* Dad's water pitcher (world_1) */}
            {frame >= 481 && frame < 637 && (
              <mesh position={[-3.0, 2.2, -3.8]} castShadow>
                <cylinderGeometry args={[0.28, 0.36, 0.85, 10]} />
                <NoiseMaterial kind="metal" color="#a5d8ff" repeat={[1, 1]} metalness={0.3} roughness={0.3} />
              </mesh>
            )}
          </>
        )}

        {/* Teen Sam + phone at the table */}
        {frame >= 769 && frame < 911 && (
          <>
            {dadChar([-3.8, 0, -4.4], 'neutral', 'idle', 0.35)}
            {momChar([3.8, 0, -4.4], 'calmSmile', 'idle', -0.35)}
            {samChar([0, 0, -1.7], 'smug', 'idle', 0)}
            <PhoneProp position={[0.75, 2.0, -1.25]} />
          </>
        )}

        {/* Skipped dinners: parents at the table, Sam in the doorway on his screen */}
        {frame >= 911 && frame < 1058 && (
          <>
            {dadChar([-3.8, 0, -4.4], 'tired', 'idle', 0.35)}
            {momChar([3.8, 0, -4.4], 'tired', 'idle', -0.35)}
            {samChar([6.6, 0, -1.4], 'smug', 'idle', -0.7)}
            <PhoneProp position={[5.9, 2.05, -1.0]} />
          </>
        )}

        {/* Adult Sam alone with takeout in his room */}
        {frame >= 1058 && frame < 1218 && (
          <>
            <BedProp position={[-3.4, 0, -4.9]} />
            {samChar([1.4, 0, -3.4], 'tired', 'idle', -0.25)}
            {/* the takeout box on the floor beside him */}
            <mesh position={[0.2, 0.35, -2.7]} castShadow>
              <boxGeometry args={[0.95, 0.6, 0.95]} />
              <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[1, 1]} bumpScale={0.03} roughness={0.8} />
            </mesh>
            <PhoneProp position={[2.15, 2.15, -3.0]} />
          </>
        )}

        {/* Signing the contract at his desk */}
        {frame >= 1218 && frame < 1375 && (
          <>
            <mesh position={[-1.2, 0, -4.3]} castShadow receiveShadow>
              <boxGeometry args={[3.6, 1.5, 1.9]} />
              <NoiseMaterial kind="wood" color="#7a4a21" repeat={[2, 1]} bumpScale={0.08} roughness={0.75} />
            </mesh>
            {/* the contract paper + pen on the desk */}
            <mesh position={[-1.5, 1.56, -4.2]} rotation={[-0.06, 0.2, 0]} castShadow>
              <boxGeometry args={[1.15, 0.04, 1.5]} />
              <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.02} roughness={0.65} />
            </mesh>
            {samChar([-1.4, 0, -2.9], 'bigSmile', 'point', 0)}
            {dadChar([3.9, 0, -4.7], 'calmSmile', 'idle', -0.4)}
            <StandCounterUnit position={[2.2, 0, -5.2]} label="900" />
          </>
        )}

        {/* Breakfast shock: Dad calm, Sam staring at the 47 */}
        {frame >= 1375 && frame < 1557 && (
          <>
            {dadChar([-3.4, 0, -4.5], 'calmSmile', 'idle', 0.4)}
            {samChar([3.4, 0, -2.9], 'shocked', 'shocked', -0.45)}
          </>
        )}

        {/* Packing: suitcase on the bed, Dad + his 47 in the doorway */}
        {frame >= 1557 && frame < 1727 && (
          <>
            <BedProp position={[-3.2, 0, -4.9]} />
            <SuitcaseProp position={[-3.1, 1.15, -4.6]} rotY={0.2} />
            {samChar([0.6, 0, -3.2], 'smug', 'walk', -0.3)}
            {dadChar([6.1, 0, -4.9], 'tired', 'idle', -0.5)}
            <StandCounterUnit position={[4.2, 0, -5.4]} label="47" />
          </>
        )}

        {/* The last dinner at 46 */}
        {frame >= 1727 && frame < 1898 && (
          <>
            {dadChar([-3.8, 0, -4.4], 'calmSmile', 'idle', 0.35)}
            {momChar([3.8, 0, -4.4], 'tired', 'idle', -0.35)}
            {samChar([0, 0, -1.6], 'confused', 'idle', 0)}
            {/* Sam's favourite dish, steaming at the centre of the table */}
            <mesh position={[0, 1.78, -4.4]} castShadow>
              <cylinderGeometry args={[0.62, 0.48, 0.34, 14]} />
              <NoiseMaterial kind="stucco" color="#e8590c" repeat={[1, 1]} bumpScale={0.03} roughness={0.65} />
            </mesh>
          </>
        )}

        {/* Airport: Mom's whisper (twist_1) */}
        {frame >= 1898 && frame < 2061 && (
          <>
            <BenchProp position={[0.5, 0, -5.6]} />
            <SuitcaseProp position={[3.4, 0, -3.1]} rotY={-0.3} />
            {momChar([-2.3, 0, -3.5], 'crying', 'talk', 0.55)}
            {samChar([0.9, 0, -3.3], 'shocked', 'idle', -0.5)}
            {dadChar([4.6, 0, -4.9], 'tired', 'idle', -0.4)}
            <StandCounterUnit position={[6.2, 0, -5.3]} label="46" glow={0.8} />
          </>
        )}

        {/* Flashback: Dad alone, waiting at the set table */}
        {flashback && <>{dadChar([-3.8, 0, -4.4], frame < 2185 ? 'calmSmile' : 'tired', 'idle', 0.35)}</>}

        {/* Airport finale: the promise, the flicker, the pocketed phone */}
        {frame >= 2340 && (
          <>
            <BenchProp position={[0.5, 0, -5.6]} />
            <SuitcaseProp position={[-3.6, 0, -3.2]} rotY={0.3} />
            {dadChar([1.9, 0, -4.1], frame < 2500 ? 'shocked' : 'calmSmile', 'idle', -0.35)}
            {samChar([-1.6, 0, -3.6], frame >= 2500 ? 'calmSmile' : 'crying', frame >= 2340 && frame < 2500 ? 'talk' : 'idle', 0.5)}
            {momChar([-4.9, 0, -4.6], 'crying', 'idle', 0.5)}
            <StandCounterUnit position={[4.3, 0, -4.9]} label={frame < 2445 ? '46' : '47'} glow={frame < 2445 ? 1.3 : 1.1} />
            {frame >= 2500 && <PhoneProp position={[-0.85, phoneY, -3.15]} />}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
