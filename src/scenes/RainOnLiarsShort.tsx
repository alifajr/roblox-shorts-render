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
import cuesData from '../data/rain-on-liars-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const RAIN_ON_LIARS_DURATION = cuesData.durationInFrames;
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
 * Personal rain cloud (physical weather prop): a cluster of grey spheres
 * hovering over a liar, with animated rain streaks falling only beneath it.
 */
const RainCloudProp: React.FC<{
  position: [number, number, number];
  scale?: number;
  grow?: number;
}> = ({position, scale = 1, grow = 1}) => {
  const frame = useCurrentFrame();
  const s = scale * Math.max(0.05, grow);
  const drops = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <group position={position} scale={s}>
      {[
        [0, 0, 0, 1.05],
        [-0.85, -0.12, 0.1, 0.78],
        [0.85, -0.1, -0.08, 0.82],
        [-0.35, 0.32, -0.25, 0.7],
        [0.4, 0.3, 0.28, 0.72],
        [0, -0.22, 0.45, 0.66],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <sphereGeometry args={[r, 12, 12]} />
          <meshStandardMaterial color="#8d949e" roughness={0.95} />
        </mesh>
      ))}
      {drops.map((i) => {
        const fall = ((frame * 0.09 + i * 0.37) % 1.7) + 0.55;
        return (
          <mesh key={i} position={[-0.95 + (i % 5) * 0.48, -fall, -0.3 + Math.floor(i / 5) * 0.6]}>
            <cylinderGeometry args={[0.022, 0.022, 0.42, 5]} />
            <meshStandardMaterial color="#a5d8ff" roughness={0.2} transparent opacity={0.75} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Open umbrella (physical prop) */
const UmbrellaProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.55, 0]} castShadow>
      <coneGeometry args={[1.7, 0.75, 12]} />
      <NoiseMaterial kind="stucco" color="#c92a2a" repeat={[3, 1]} bumpScale={0.03} roughness={0.6} />
    </mesh>
    <mesh position={[0, -0.35, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 1.5, 8]} />
      <NoiseMaterial kind="wood" color="#3b2d20" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
    </mesh>
  </group>
);

/** Simple inline interior room */
const InteriorRoom: React.FC<{night?: boolean; wall?: string}> = ({
  night = false,
  wall = '#d9c8a9',
}) => (
  <group>
    <ambientLight intensity={night ? 0.34 : 0.55} color={night ? '#bcd2ff' : '#fff4e0'} />
    <directionalLight position={[5, 10, 7]} intensity={night ? 0.28 : 0.75} color="#ffe9c4" castShadow />
    {night && <pointLight position={[0, 6.5, 2]} color="#ffd9a0" intensity={15} distance={18} />}
    <mesh position={[0, -0.1, 0]} receiveShadow>
      <boxGeometry args={[30, 0.2, 20]} />
      <NoiseMaterial kind="wood" color="#8a6844" repeat={[8, 5]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[30, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#57617a' : wall} repeat={[8, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 20]} />
      <NoiseMaterial kind="stucco" color={night ? '#49536a' : '#cbb894'} repeat={[5, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </group>
);

/** Simple table (physical furniture prop) */
const TableProp: React.FC<{
  position: [number, number, number];
  w?: number;
  d?: number;
}> = ({position, w = 4.4, d = 2.6}) => (
  <group position={position}>
    <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, 0.22, d]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[
      [-w / 2 + 0.3, -d / 2 + 0.3],
      [w / 2 - 0.3, -d / 2 + 0.3],
      [-w / 2 + 0.3, d / 2 - 0.3],
      [w / 2 - 0.3, d / 2 - 0.3],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.75, z]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 1.5, 8]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Open notebook / book with tally lines (physical prop) */
const NotebookProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.08, 0]} castShadow>
      <boxGeometry args={[2.6, 0.16, 1.9]} />
      <NoiseMaterial kind="stucco" color="#1864ab" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
    </mesh>
    {[-0.62, 0.62].map((x) => (
      <mesh key={x} position={[x, 0.2, 0]} castShadow>
        <boxGeometry args={[1.15, 0.05, 1.7]} />
        <meshStandardMaterial color="#fdfdf5" roughness={0.7} />
      </mesh>
    ))}
    {[-0.45, -0.1, 0.25].map((z, i) => (
      <mesh key={i} position={[-0.62, 0.24, z]}>
        <boxGeometry args={[0.85, 0.02, 0.07]} />
        <meshStandardMaterial color="#495057" roughness={0.6} />
      </mesh>
    ))}
    {[0.3, 0.62, 0.94].map((x, i) => (
      <mesh key={i} position={[-0.95 + x, 0.24, 0.45]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.05, 0.02, 0.5]} />
        <meshStandardMaterial color="#495057" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/** Hospital bed (physical furniture prop) */
const HospitalBedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.7, 0.45, 5.4]} />
      <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.1, 0.2]} castShadow>
      <boxGeometry args={[2.5, 0.35, 4.9]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.2, 1.1]} castShadow>
      <boxGeometry args={[2.55, 0.25, 2.6]} />
      <NoiseMaterial kind="stucco" color="#a5d8ff" repeat={[2, 2]} bumpScale={0.05} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.35, -2.0]} castShadow>
      <boxGeometry args={[1.6, 0.28, 0.95]} />
      <meshStandardMaterial color="#ffffff" roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.5, -2.85]} castShadow>
      <boxGeometry args={[2.7, 1.5, 0.18]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.35} />
    </mesh>
  </group>
);

/** Market fruit stall (physical prop) */
const FruitStallProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[5.4, 0.25, 2.6]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[4, 2]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    {[
      [-2.4, -1.0],
      [2.4, -1.0],
      [-2.4, 1.0],
      [2.4, 1.0],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.65, z]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 1.3, 8]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 3.6, 0]} rotation={[0.16, 0, 0]} castShadow>
      <boxGeometry args={[6.2, 0.14, 3.6]} />
      <NoiseMaterial kind="stucco" color="#e8590c" repeat={[4, 2]} bumpScale={0.04} roughness={0.75} />
    </mesh>
    {[
      [-1.8, '#ffa94d'],
      [-0.9, '#ff8787'],
      [0, '#ffa94d'],
      [0.9, '#94d82d'],
      [1.8, '#ff8787'],
      [-1.35, '#ffd43b'],
      [1.35, '#ffd43b'],
    ].map(([x, c], i) => (
      <mesh key={i} position={[x as number, 1.62, (i % 2 === 0 ? -0.5 : 0.45)]} castShadow>
        <sphereGeometry args={[0.3, 10, 10]} />
        <meshStandardMaterial color={c as string} roughness={0.55} />
      </mesh>
    ))}
  </group>
);

/** Wall calendar whose pages flip fast (physical prop for the days montage) */
const CalendarFlipProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const flip = (frame % 18) / 18;
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[4.4, 5.4, 0.22]} />
        <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[2, 2]} bumpScale={0.03} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.2, 0.14]}>
        <boxGeometry args={[4.4, 0.9, 0.06]} />
        <meshStandardMaterial color="#c92a2a" roughness={0.6} />
      </mesh>
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4].map((c) => (
          <mesh key={`${r}-${c}`} position={[-1.55 + c * 0.78, 1.35 - r * 0.85, 0.15]}>
            <boxGeometry args={[0.55, 0.6, 0.03]} />
            <meshStandardMaterial color={r === 3 && c === 4 ? '#a5d8ff' : '#dee2e6'} roughness={0.7} />
          </mesh>
        )),
      )}
      <group position={[0, 1.85, 0.2]} rotation={[flip * -2.4, 0, 0]}>
        <mesh position={[0, -0.95, 0]} castShadow>
          <boxGeometry args={[4.0, 1.9, 0.04]} />
          <meshStandardMaterial color="#ffffff" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Roblox Short: "One Small Cloud" (it rains on liars)
 * One shot per beat; boundaries are the exact beatTimings from rain-on-liars-cues.json.
 * Law device = physical grey rain-cloud prop hovering as weather; captions only.
 */
export const RainOnLiarsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 430 && frame < 874) ||
    (frame >= 1056 && frame < 1338) ||
    (frame >= 1630 && frame < 2146) ||
    (frame >= 2148 && frame < 2412);

  let mood: TownMood = 'day';
  if (frame >= 2412) mood = 'night';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 166) {
    // Shot 1 (hook_1): Busy street — a small cloud pops over a man's head and drips
    const t = frame / 159;
    cam = {
      pos: [lerp(4.2, 2.4, t), lerp(5.0, 4.6, t), lerp(6.4, 4.4, t)],
      lookAt: [-0.6, 3.9, -6.2],
      fov: 48,
    };
  } else if (frame < 265) {
    // Shot 2 (hook_2): Pull-back — a boy under a huge thunderhead, everyone else dry
    const t = (frame - 166) / 97;
    cam = {
      pos: [lerp(-12.2, -14.5, t), lerp(4.6, 5.6, t), lerp(2.2, 4.6, t)],
      lookAt: [-14.5, 3.6, -6.2],
      fov: 50,
    };
  } else if (frame < 430) {
    // Shot 3 (world_1): Schoolyard pan across the "weather" — one cloud, then five
    const t = (frame - 265) / 163;
    cam = {
      pos: [lerp(-18.5, -11.5, t), 4.6, lerp(1.6, 0.8, t)],
      lookAt: [lerp(-17.2, -12.4, t), 3.4, -6.2],
      fov: 50,
    };
  } else if (frame < 531) {
    // Shot 4 (world_2): Town hall — the mayor speaks under an open umbrella, indoors
    const t = (frame - 430) / 99;
    cam = {
      pos: [lerp(3.2, 2.2, t), lerp(4.4, 4.2, t), lerp(6.8, 5.8, t)],
      lookAt: [0, 3.8, -3.4],
      fov: 49,
    };
  } else if (frame < 705) {
    // Shot 5 (stakes_1): Morning kitchen — Mom under her one small cloud, Lena watching
    const t = (frame - 531) / 172;
    cam = {
      pos: [lerp(4.4, 3.6, t), lerp(4.4, 4.1, t), lerp(5.6, 4.6, t)],
      lookAt: [-0.4, 3.6, -2.8],
      fov: 48,
    };
  } else if (frame < 874) {
    // Shot 6 (stakes_2): Three vignettes — the cloud pops on the same beat each time
    const t = (frame - 705) / 167;
    cam = {
      pos: [lerp(2.8, 2.2, t), 4.2, lerp(4.8, 4.0, t)],
      lookAt: [lerp(-3.2, 3.2, t), 3.4, -2.8],
      fov: 49,
    };
  } else if (frame < 1056) {
    // Shot 7 (stakes_3): School gate long shot — Lena lags three steps behind Mom
    const t = (frame - 874) / 180;
    cam = {
      pos: [lerp(-6.5, -9.5, t), lerp(4.4, 4.0, t), lerp(3.4, 2.4, t)],
      lookAt: [lerp(-13.5, -14.5, t), 3.2, -6.2],
      fov: 50,
    };
  } else if (frame < 1235) {
    // Shot 8 (climax_1): Lena's bedroom — thirty days of tallies in her notebook
    const t = (frame - 1056) / 177;
    cam = {
      pos: [lerp(2.4, 1.6, t), lerp(5.4, 4.4, t), lerp(4.6, 3.6, t)],
      lookAt: [0, lerp(1.7, 3.0, t), -1.6],
      fov: 48,
    };
  } else if (frame < 1340) {
    // Shot 9 (climax_2): Dinner flash — Dad laughs, and the cloud forms over Mom, second
    const t = (frame - 1235) / 103;
    cam = {
      pos: [lerp(3.6, 2.8, t), 4.3, lerp(5.0, 4.2, t)],
      lookAt: [0, 3.6, -2.8],
      fov: 48,
    };
  } else if (frame < 1491) {
    // Shot 10 (climax_3): Market — Mom sways at the fruit stall and sits down hard
    const t = (frame - 1340) / 149;
    cam = {
      pos: [lerp(4.6, 3.2, t), lerp(4.4, 3.8, t), lerp(3.4, 2.2, t)],
      lookAt: [0.2, lerp(3.4, 2.4, t), -6.0],
      fov: 48,
    };
  } else if (frame < 1510) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — tight close-up on Mom on the ground: "I'm fine."
    const t = (frame - 1491) / 17;
    cam = {
      pos: [lerp(1.8, 1.5, t), 2.9, lerp(-1.4, -1.9, t)],
      lookAt: [0.2, 2.2, -6.0],
      fov: 42,
    };
  } else if (frame < 1630) {
    // Shot 12 (twist_1): Extreme close on the tiniest cloud yet, dripping one slow drop
    const t = (frame - 1510) / 118;
    cam = {
      pos: [lerp(2.6, 2.0, t), lerp(3.4, 3.1, t), lerp(-2.2, -3.0, t)],
      lookAt: [0.2, 2.9, -6.0],
      fov: 44,
    };
  } else if (frame < 1820) {
    // Shot 13 (twist_2): Hospital corridor — the doctor speaks quietly to Dad and Lena
    const t = (frame - 1630) / 188;
    cam = {
      pos: [lerp(4.2, 3.4, t), lerp(4.2, 3.9, t), lerp(5.4, 4.6, t)],
      lookAt: [-0.6, 3.2, -2.6],
      fov: 48,
    };
  } else if (frame < 1980) {
    // Shot 14 (twist_3): Calendar pages flipping fast — a small cloud on every day
    const t = (frame - 1820) / 158;
    cam = {
      pos: [lerp(3.0, 2.2, t), lerp(4.6, 4.2, t), lerp(4.8, 3.8, t)],
      lookAt: [-0.8, 3.4, -4.2],
      fov: 47,
    };
  } else if (frame < 2148) {
    // Shot 15 (finale_1): Night hospital room — Mom wakes; Lena takes a visible breath
    const t = (frame - 1980) / 166;
    cam = {
      pos: [lerp(3.8, 3.0, t), lerp(4.0, 3.7, t), lerp(3.4, 2.6, t)],
      lookAt: [0.4, 2.9, -3.2],
      fov: 46,
    };
  } else if (frame < 2197) {
    // Shot 16 (finale_2): ACTIVE SPEAKER — hold on Lena's brave face
    const t = (frame - 2148) / 47;
    cam = {
      pos: [lerp(3.4, 3.1, t), 3.8, lerp(0.6, 0.1, t)],
      lookAt: [2.2, 3.5, -3.0],
      fov: 43,
    };
  } else if (frame < 2412) {
    // Shot 17 (finale_3): A tiny cloud forms over Lena; Mom smiles up at it
    const t = (frame - 2197) / 213;
    cam = {
      pos: [lerp(3.2, 4.4, t), lerp(3.9, 4.4, t), lerp(2.4, 4.2, t)],
      lookAt: [0.6, 3.0, -3.2],
      fov: 48,
    };
  } else {
    // Shot 18 (finale_4): Night street — Lena walks home in the drizzle, hood down
    const t = (frame - 2412) / Math.max(1, RAIN_ON_LIARS_DURATION - 2412);
    cam = {
      pos: [lerp(-6.0, -9.0, t), lerp(4.4, 5.0, t), lerp(3.0, 4.4, t)],
      lookAt: [lerp(-11.5, -14.0, t), 3.0, -6.0],
      fov: 50,
    };
  }

  // Animated values
  const cloudPop1 = interpolate(frame, [55, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const vignetteIdx = frame < 761 ? 0 : frame < 817 ? 1 : 2;
  const vignetteLocal = frame < 761 ? frame - 705 : frame < 817 ? frame - 761 : frame - 817;
  const vignettePop = Math.max(0.05, Math.min(1, vignetteLocal / 16));
  const vignetteX = [-3.2, 0, 3.2][vignetteIdx];
  const dinnerCloudGrow = interpolate(frame, [1275, 1305], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const swayT = interpolate(frame, [1400, 1455, 1485], [0, 0.16, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const momSitY = interpolate(frame, [1455, 1489], [0.2, -0.62], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const momMarketPose: PoseName = frame < 1455 ? 'idle' : 'sit';
  const lenaCloudGrow = interpolate(frame, [2240, 2290], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lenaWalkX = lerp(-11.5, -14.0, Math.max(0, Math.min(1, (frame - 2412) / 85)));
  const momFaceMarket: FaceId = frame < 1400 ? 'calmSmile' : 'tired';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/rain-on-liars.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {inInterior ? (
          <>
            {/* ==================== SHOT 4: MAYOR UNDER AN UMBRELLA, INDOORS ==================== */}
            {frame >= 430 && frame < 531 && (
              <>
                <InteriorRoom wall="#c9d4e3" />
                <mesh position={[0, 0.75, -3.4]} castShadow receiveShadow>
                  <boxGeometry args={[3.2, 1.5, 1.6]} />
                  <NoiseMaterial kind="wood" color="#4a2f1b" repeat={[2, 1]} bumpScale={0.06} roughness={0.75} />
                </mesh>
                <UmbrellaProp position={[0, 4.6, -3.4]} />
                <RainCloudProp position={[0, 6.1, -3.4]} scale={0.95} />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[0, 0, -3.4]}
                />
              </>
            )}

            {/* ==================== SHOTS 5-6: MOM'S KITCHEN ==================== */}
            {frame >= 531 && frame < 874 && (
              <>
                <InteriorRoom />
                <TableProp position={[-0.6, 0, -1.4]} />
                {frame < 705 ? (
                  <>
                    <RainCloudProp position={[-0.8, 5.5, -2.8]} scale={0.8} />
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Blonde_Bob"
                      face="calmSmile"
                      skinColor="#F5DEC9"
                      pose="idle"
                      position={[-0.8, 0, -2.8]}
                      rotation={[0, 0.2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="neutral"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.5}
                      position={[3.2, 0, -0.6]}
                      rotation={[0, -0.6, 0]}
                    />
                  </>
                ) : (
                  <>
                    <RainCloudProp position={[vignetteX, 5.5, -2.8]} scale={0.8} grow={vignettePop} />
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Blonde_Bob"
                      face={vignetteIdx === 0 ? 'tired' : 'calmSmile'}
                      skinColor="#F5DEC9"
                      pose="talk"
                      position={[vignetteX, 0, -2.8]}
                      rotation={[0, 0.15, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="neutral"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.4}
                      position={[vignetteX > 0 ? vignetteX - 3.4 : vignetteX + 3.4, 0, -0.4]}
                      rotation={[0, vignetteX > 0 ? 0.6 : -0.6, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== SHOT 8: NOTEBOOK OF THIRTY DAYS ==================== */}
            {frame >= 1056 && frame < 1235 && (
              <>
                <InteriorRoom />
                <TableProp position={[0, 0, -1.6]} w={3.6} d={2.2} />
                <NotebookProp position={[0, 1.68, -1.6]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[0.2, 0, -3.8]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 9: DINNER FLASH ==================== */}
            {frame >= 1235 && frame < 1340 && (
              <>
                <InteriorRoom />
                <TableProp position={[0, 0, -1.6]} w={5.4} d={2.8} />
                <RainCloudProp position={[0.6, 5.5, -3.0]} scale={0.8} grow={dinnerCloudGrow} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="talk"
                  position={[-3.2, 0, -2.8]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[0.6, 0, -3.0]}
                  rotation={[0, -0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="happy"
                  skinColor="#D9A173"
                  pose="idle"
                  scale={0.62}
                  phaseOffset={1.1}
                  position={[3.6, 0, -2.6]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 13: HOSPITAL CORRIDOR ==================== */}
            {frame >= 1630 && frame < 1820 && (
              <>
                <InteriorRoom wall="#dfe9ec" />
                <HospitalBedProp position={[6.4, 0, -4.6]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[6.4, 0.85, -4.2]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-3.4, 0, -2.6]}
                  rotation={[0, 0.55, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-0.4, 0, -3.2]}
                  rotation={[0, 0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[2.6, 0, -2.6]}
                  rotation={[0, -0.45, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 14: CALENDAR OF CLOUDS ==================== */}
            {frame >= 1820 && frame < 1980 && (
              <>
                <InteriorRoom />
                <CalendarFlipProp position={[-0.8, 3.4, -5.6]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.0, 0, -2.6]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 15-17: HOSPITAL ROOM FINALE ==================== */}
            {frame >= 1980 && (
              <>
                <InteriorRoom night wall="#dfe9ec" />
                <HospitalBedProp position={[-1.2, 0, -3.6]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face={frame < 2148 ? 'tired' : frame < 2197 ? 'calmSmile' : 'bigSmile'}
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-1.2, 0.85, -3.2]}
                  rotation={[0, 0.35, 0]}
                />
                {frame >= 2197 && (
                  <RainCloudProp position={[2.2, 5.4, -3.0]} scale={0.5} grow={lenaCloudGrow} />
                )}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 2148 ? 'scared' : frame < 2197 ? 'neutral' : 'calmSmile'}
                  skinColor="#F2CCA8"
                  pose={frame >= 2148 && frame < 2197 ? 'talk' : 'idle'}
                  phaseOffset={0.4}
                  position={[2.2, 0, -3.0]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: FIRST CLOUD ON THE STREET ==================== */}
            {frame < 166 && (
              <>
                <RainCloudProp position={[-0.8, 5.6, -6.2]} scale={0.95} grow={cloudPop1} />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-0.8, 0.2, -6.2]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[2.4, 0.2, -6.4]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 2: THE BIG LIE THUNDERHEAD ==================== */}
            {frame >= 166 && frame < 265 && (
              <>
                <RainCloudProp position={[-14.5, 5.4, -6.2]} scale={2.1} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="silly"
                  skinColor="#D9A173"
                  pose="idle"
                  scale={0.72}
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="simple"
                  skinColor="#F5DEC9"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={0.6}
                  position={[-11.2, 0.2, -6.0]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={1.2}
                  position={[-17.8, 0.2, -6.0]}
                  rotation={[0, 0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 3: SCHOOLYARD WEATHER ==================== */}
            {frame >= 265 && frame < 430 && (
              <>
                <RainCloudProp position={[-17.2, 5.2, -6.2]} scale={0.7} />
                <RainCloudProp position={[-14.5, 5.2, -6.2]} scale={0.85} />
                <RainCloudProp position={[-11.8, 5.6, -6.2]} scale={1.9} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.72}
                  position={[-17.2, 0.2, -6.2]}
                  rotation={[0, 0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="simple"
                  skinColor="#F5DEC9"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={0.5}
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, -0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="silly"
                  skinColor="#C68659"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={1.0}
                  position={[-11.8, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 7: THREE STEPS BEHIND ==================== */}
            {frame >= 874 && frame < 1056 && (
              <>
                <RainCloudProp position={[-16.8, 5.6, -6.2]} scale={0.8} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="walk"
                  position={[-16.8, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  scale={0.8}
                  phaseOffset={0.4}
                  position={[-12.6, 0.2, -6.3]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="smug"
                  skinColor="#E6B891"
                  pose="idle"
                  scale={0.8}
                  phaseOffset={0.9}
                  position={[-10.0, 0.2, -6.1]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="tired"
                  skinColor="#F2CCA8"
                  pose="walk"
                  scale={0.85}
                  phaseOffset={1.3}
                  position={[-8.2, 0.2, -4.6]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 10-12: THE MARKET ==================== */}
            {frame >= 1340 && frame < 1630 && (
              <>
                <FruitStallProp position={[0.2, 0.2, -8.6]} />
                <RainCloudProp
                  position={[0.2, frame < 1455 ? 5.6 : 3.6, -6.0]}
                  scale={frame < 1510 ? 0.85 : 0.42}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face={frame < 1510 ? momFaceMarket : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame < 1510 ? momMarketPose : 'sit'}
                  position={[0.2, frame < 1510 ? momSitY : -0.62, -6.0]}
                  rotation={[swayT, 0.1, swayT * 0.7]}
                />
                <RobloxSeedCharacter
                  outfit="Chef_Checkered"
                  hair="Bacon_Brown"
                  face="shocked"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-3.6, 0.2, -8.2]}
                  rotation={[0, 0.6, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose={frame < 1510 ? 'idle' : 'sit'}
                  phaseOffset={0.8}
                  position={[3.1, frame < 1510 ? 0.2 : -0.35, -5.6]}
                  rotation={[0, -0.55, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 18: DRIZZLE ALL THE WAY HOME ==================== */}
            {frame >= 2412 && (
              <>
                <RainCloudProp position={[lenaWalkX, 5.6, -6.0]} scale={0.55} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[lenaWalkX, 0.2, -6.0]}
                  rotation={[0, -Math.PI / 2 + 0.2, 0]}
                />
              </>
            )}
          </>
        )}
      </ThreeCanvas>

      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
