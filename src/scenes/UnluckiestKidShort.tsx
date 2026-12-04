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
import cuesData from '../data/the-unluckiest-kid-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const UNLUCKIEST_KID_DURATION = cuesData.durationInFrames;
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
 * The law device: the luck flame burning above a head (physical 3D prop).
 * size: 'torch' | 'big' | 'medium' | 'candle' | 'spark' | 'out'
 */
const LuckFlameProp: React.FC<{
  position: [number, number, number];
  size?: 'torch' | 'big' | 'medium' | 'candle' | 'spark' | 'out';
  scaleMul?: number;
  seed?: number;
}> = ({position, size = 'medium', scaleMul = 1, seed = 0}) => {
  const frame = useCurrentFrame();
  if (size === 'out') return null;
  const base =
    size === 'torch' ? 1.5 : size === 'big' ? 1.15 : size === 'medium' ? 0.85 : size === 'candle' ? 0.55 : 0.3;
  const flicker = 1 + Math.sin(frame * 0.55 + seed * 2.1) * 0.13 + Math.sin(frame * 1.7 + seed) * 0.05;
  const s = base * scaleMul * flicker;
  return (
    <group position={position}>
      <mesh scale={[0.62 * s, 1.15 * s, 0.62 * s]}>
        <sphereGeometry args={[0.5, 12, 12]} />
        <meshStandardMaterial
          color="#ffb347"
          emissive="#ff7b00"
          emissiveIntensity={2.4}
          transparent
          opacity={0.92}
        />
      </mesh>
      <mesh position={[0, 0.18 * s, 0]} scale={[0.34 * s, 0.6 * s, 0.34 * s]}>
        <sphereGeometry args={[0.5, 10, 10]} />
        <meshStandardMaterial color="#fff3bf" emissive="#ffd43b" emissiveIntensity={2.8} />
      </mesh>
      <pointLight
        position={[0, 0.3, 0]}
        color="#ff9f43"
        intensity={size === 'spark' ? 1.6 : 5}
        distance={size === 'torch' ? 8 : 5}
      />
    </group>
  );
};

/** Simple inline room shell: floor + back wall + side wall (interior shots) */
const SimpleRoom: React.FC<{floorColor: string; wallColor: string; warm?: boolean}> = ({
  floorColor,
  wallColor,
  warm = false,
}) => (
  <group>
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[36, 0.5, 22]} />
      <NoiseMaterial kind="wood" color={floorColor} repeat={[6, 4]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 6.5, -7.2]} receiveShadow>
      <boxGeometry args={[36, 13.5, 0.6]} />
      <NoiseMaterial kind="stucco" color={wallColor} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11.5, 6.5, -1]} receiveShadow>
      <boxGeometry args={[0.6, 13.5, 22]} />
      <NoiseMaterial kind="stucco" color={wallColor} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <pointLight
      position={[0, 7.5, 3]}
      color={warm ? '#ffd9a0' : '#cfe4ff'}
      intensity={warm ? 50 : 32}
      distance={30}
    />
    <ambientLight intensity={warm ? 0.7 : 0.55} />
  </group>
);

/** Open photo album on a small table, its page picture drawn with flat shapes */
const AlbumProp: React.FC<{
  position: [number, number, number];
  page: number;
}> = ({position, page}) => {
  const flameH = page === 0 ? 1.05 : page === 1 ? 0.62 : 0.3;
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <boxGeometry args={[1.9, 1.1, 1.5]} />
        <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
      </mesh>
      <group position={[0, 1.18, 0]} rotation={[-0.5, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.3, 0.1, 1.6]} />
          <NoiseMaterial kind="stucco" color="#8a2f2f" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
        </mesh>
        <mesh position={[-0.55, 0.08, 0]}>
          <planeGeometry args={[1.0, 1.35]} />
          <meshStandardMaterial color="#fdf6e3" roughness={0.6} />
        </mesh>
        <mesh position={[0.55, 0.08, 0]}>
          <planeGeometry args={[1.0, 1.35]} />
          <meshStandardMaterial color="#f7ecd2" roughness={0.6} />
        </mesh>
        {/* photo on the left page: little Theo and his flame, shrinking page by page */}
        <mesh position={[-0.55, 0.1, -0.15]}>
          <planeGeometry args={[0.5, 0.72]} />
          <meshBasicMaterial color="#868e96" />
        </mesh>
        <mesh position={[-0.55, 0.1, 0.32]}>
          <circleGeometry args={[0.17, 10]} />
          <meshBasicMaterial color="#f2cca8" />
        </mesh>
        <mesh position={[-0.55, 0.1, 0.62]} scale={[0.5, flameH, 1]}>
          <circleGeometry args={[0.2, 10]} />
          <meshBasicMaterial color="#ff8c1a" />
        </mesh>
        {/* celebrating kid on the right page */}
        <mesh position={[0.55, 0.1, -0.15]}>
          <planeGeometry args={[0.5, 0.72]} />
          <meshBasicMaterial color="#4dabf7" />
        </mesh>
        <mesh position={[0.55, 0.1, 0.32]}>
          <circleGeometry args={[0.17, 10]} />
          <meshBasicMaterial color="#e6b891" />
        </mesh>
        <mesh position={[0.85, 0.1, 0.05]}>
          <planeGeometry args={[0.16, 0.4]} />
          <meshBasicMaterial color="#ffd43b" />
        </mesh>
      </group>
    </group>
  );
};

/** Baby crib (physical 3D prop) */
const CribProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.9, 0.35, 1.7]} />
      <NoiseMaterial kind="wood" color="#a9743f" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.0, 0]} castShadow>
      <boxGeometry args={[2.6, 0.25, 1.4]} />
      <NoiseMaterial kind="stucco" color="#e7f5ff" repeat={[2, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    {[-1.3, -0.65, 0, 0.65, 1.3].map((cx, i) => (
      <mesh key={i} position={[cx, 1.45, 0.8]} castShadow>
        <boxGeometry args={[0.14, 1.5, 0.14]} />
        <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
      </mesh>
    ))}
    {[-1.3, -0.65, 0, 0.65, 1.3].map((cx, i) => (
      <mesh key={i} position={[cx, 1.45, -0.8]} castShadow>
        <boxGeometry args={[0.14, 1.5, 0.14]} />
        <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Slot machine with a coin pile (physical 3D prop) */
const SlotMachineProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 6) % 2 === 0;
  return (
    <group position={position}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <boxGeometry args={[1.9, 3.8, 1.2]} />
        <NoiseMaterial kind="metal" color="#c2255c" metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.6, 0.62]}>
        <planeGeometry args={[1.4, 1.1]} />
        <meshStandardMaterial color="#fff9db" emissive={blink ? '#ffd43b' : '#ffe8a3'} emissiveIntensity={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[1.25, 3.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.3, 8]} />
        <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[1.25, 3.85, 0]} castShadow>
        <sphereGeometry args={[0.17, 10, 10]} />
        <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} bumpScale={0.03} roughness={0.5} />
      </mesh>
      {/* spilled coins */}
      {[-0.7, -0.25, 0.25, 0.7].map((cx, i) => (
        <mesh key={i} position={[cx, 0.12 + (i % 2) * 0.1, 1.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.21, 0.07, 12]} />
          <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
};

/** Fallen bicycle (physical 3D prop) */
const FallenBikeProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0, 0.5, 0]}>
    <mesh position={[-1.0, 0.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <torusGeometry args={[0.55, 0.09, 8, 18]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[1.0, 0.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <torusGeometry args={[0.55, 0.09, 8, 18]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.45, 0]} rotation={[0, 0, 0.12]} castShadow>
      <boxGeometry args={[1.9, 0.14, 0.14]} />
      <NoiseMaterial kind="metal" color="#1971c2" metalness={0.6} roughness={0.4} />
    </mesh>
    {/* snapped chain links on the ground */}
    {[-0.3, 0.05, 0.4].map((cx, i) => (
      <mesh key={i} position={[cx, 0.12, 0.5]} rotation={[Math.PI / 2, 0, i]} castShadow>
        <torusGeometry args={[0.13, 0.04, 6, 10]} />
        <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.35} />
      </mesh>
    ))}
  </group>
);

/** Gold trophy cup (physical 3D prop) */
const TrophyProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.34, 0.2, 0.55, 12]} />
      <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.22} />
    </mesh>
    <mesh position={[0, -0.38, 0]} castShadow>
      <cylinderGeometry args={[0.09, 0.09, 0.25, 8]} />
      <NoiseMaterial kind="metal" color="#e8b923" metalness={0.85} roughness={0.25} />
    </mesh>
    <mesh position={[0, -0.58, 0]} castShadow>
      <boxGeometry args={[0.55, 0.16, 0.55]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[-0.42, 0.05, 0]} rotation={[0, 0, 0.4]} castShadow>
      <torusGeometry args={[0.2, 0.05, 8, 14]} />
      <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.22} />
    </mesh>
    <mesh position={[0.42, 0.05, 0]} rotation={[0, 0, -0.4]} castShadow>
      <torusGeometry args={[0.2, 0.05, 8, 14]} />
      <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.22} />
    </mesh>
  </group>
);

/**
 * 93-second 9:16 3D Roblox Short: "The Unluckiest Kid"
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/the-unluckiest-kid-cues.json. Luck is a physical flame prop.
 */
export const UnluckiestKidShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 199 && frame < 346) ||
    (frame >= 1020 && frame < 1429) ||
    (frame >= 1429 && frame < 1855) ||
    (frame >= 1855 && frame < 2308);

  let mood: TownMood = 'day';
  if (frame >= 570 && frame < 834) mood = 'warning';

  let cam: ShotCamera = {pos: [0, 4.5, 5], lookAt: [0, 3, -6], fov: 48};

  if (frame < 199) {
    // Shot 1 (hook_1): Playground flames — a coin flip shrinks one boy's flame
    const t = frame / 199;
    cam = {
      pos: [lerp(-1.6, 0.2, t), lerp(4.8, 4.4, t), lerp(6.6, 5.6, t)],
      lookAt: [0.2, 3.4, -6.0],
      fov: 50,
    };
  } else if (frame < 346) {
    // Shot 2 (hook_2): The old gambler's flame gutters out on a jackpot
    const t = (frame - 199) / 147;
    cam = {
      pos: [lerp(1.6, 0.8, t), lerp(4.2, 3.9, t), lerp(4.2, 3.2, t)],
      lookAt: [0, 3.6, -2.2],
      fov: 46,
    };
  } else if (frame < 570) {
    // Shot 3 (world_1): Class photo day — Theo waved to the far edge, just in case
    const t = (frame - 346) / 224;
    cam = {
      pos: [lerp(-1.4, 0.6, t), lerp(4.8, 4.4, t), lerp(5.2, 4.4, t)],
      lookAt: [0.6, 3.0, -6.2],
      fov: 50,
    };
  } else if (frame < 834) {
    // Shot 4 (stakes_1): Things break around Theo — umbrella, bike chain, flowerpot
    const t = (frame - 570) / 264;
    cam = {
      pos: [lerp(-2.2, -0.6, t), lerp(4.6, 4.2, t), lerp(6.0, 5.0, t)],
      lookAt: [0.4, 3.0, -5.8],
      fov: 49,
    };
  } else if (frame < 1020) {
    // Shot 5 (stakes_2): Team picking — Max walks off with the others, glancing back
    const t = (frame - 834) / 186;
    cam = {
      pos: [lerp(1.8, 0.8, t), 4.4, lerp(5.0, 4.2, t)],
      lookAt: [0, 3.0, -6.0],
      fov: 48,
    };
  } else if (frame < 1227) {
    // Shot 6 (clues_1): Night — the kindergarten photo: Theo's flame was a torch
    const t = (frame - 1020) / 207;
    cam = {
      pos: [lerp(2.4, 1.5, t), lerp(3.6, 3.0, t), lerp(4.2, 3.0, t)],
      lookAt: [0, 1.7, -0.9],
      fov: 45,
    };
  } else if (frame < 1429) {
    // Shot 7 (clues_2): Page after page, the flame shrinks beside celebrating kids
    const t = (frame - 1227) / 202;
    cam = {
      pos: [lerp(1.7, 1.1, t), lerp(3.1, 2.7, t), lerp(3.2, 2.5, t)],
      lookAt: [0, 1.7, -0.9],
      fov: 44,
    };
  } else if (frame < 1631) {
    // Shot 8 (climax_1): The old gym — a steel beam cracks above Theo's head
    const t = (frame - 1429) / 202;
    cam = {
      pos: [lerp(-2.6, -1.4, t), lerp(4.6, 4.2, t), lerp(5.6, 4.8, t)],
      lookAt: [0, lerp(3.4, 4.6, t), -3.4],
      fov: 50,
    };
  } else if (frame < 1785) {
    // Shot 9 (climax_2): ACTIVE SPEAKER — Max runs in and blows his flame onto Theo
    const t = (frame - 1631) / 154;
    const maxX = lerp(6.1, 3.3, Math.min(1, t * 1.5));
    cam = {
      pos: [maxX - 0.6, 4.0, lerp(3.4, 2.4, t)],
      lookAt: [lerp(maxX, 1.2, t), 3.2, -3.2],
      fov: 46,
    };
  } else if (frame < 1855) {
    // Shot 10 (climax_3): The beam misses by one inch — Theo lit, Max bare
    const t = (frame - 1785) / 70;
    cam = {
      pos: [lerp(1.8, 1.0, t), lerp(3.2, 2.8, t), lerp(3.4, 2.6, t)],
      lookAt: [0, 2.0, -3.0],
      fov: 47,
    };
  } else if (frame < 2083) {
    // Shot 11 (twist_1): ACTIVE SPEAKER — Theo's mom at the hospital takes Max's hand
    const t = (frame - 1855) / 228;
    cam = {
      pos: [lerp(0.9, 0.3, t), 3.9, lerp(4.6, 3.9, t)],
      lookAt: [0, 3.5, -2.2],
      fov: 44,
    };
  } else if (frame < 2308) {
    // Shot 12 (twist_2): Flashback — little Theo blowing his flame onto the crib, spark by spark
    const t = (frame - 2083) / 225;
    cam = {
      pos: [lerp(-2.8, -1.8, t), lerp(3.8, 3.4, t), lerp(4.4, 3.6, t)],
      lookAt: [0.4, 2.4, -2.7],
      fov: 47,
    };
  } else if (frame < 2510) {
    // Shot 13 (twist_3): All those years — Theo secretly blowing luck to Max before the final
    const t = (frame - 2308) / 202;
    cam = {
      pos: [lerp(2.4, 1.4, t), lerp(4.6, 4.2, t), lerp(5.6, 4.8, t)],
      lookAt: [0, 3.2, -6.0],
      fov: 49,
    };
  } else {
    // Shot 14 (finale_1): Two sparks, taking turns on the windy side
    const t = (frame - 2510) / Math.max(1, UNLUCKIEST_KID_DURATION - 2510);
    cam = {
      pos: [lerp(-0.8, 0.8, t), lerp(4.6, 4.3, t), lerp(6.6, 5.6, t)],
      lookAt: [lerp(-0.4, 0.4, t), 3.2, -6.0],
      fov: 48,
    };
  }

  // Animated values
  const coinFlipShrink = interpolate(frame, [92, 150], [1, 0.62], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const gamblerFlame = interpolate(frame, [255, 318], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const potY = interpolate(frame, [726, 762], [7.6, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const potGone = frame >= 770;
  const umbrellaFlip = interpolate(frame, [636, 668], [0, 2.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const maxWalkX = lerp(0.6, -0.6, Math.max(0, Math.min(1, (frame - 834) / 186)));
  const beamTilt = interpolate(frame, [1560, 1628], [0, 0.16], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const beamFallY = interpolate(frame, [1740, 1782], [0, 3.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const beamFallTilt = interpolate(frame, [1740, 1782], [0.16, 0.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const runMaxX = lerp(6.1, 3.3, Math.max(0, Math.min(1, ((frame - 1631) / 154) * 1.5)));
  // The flame stream: Max's flame crosses to Theo between frames 1702 and 1762
  const streamT = Math.max(0, Math.min(1, (frame - 1702) / 60));
  const streamX = lerp(runMaxX, 0.1, streamT);
  const streamY = lerp(4.85, 4.9, streamT) + Math.sin(streamT * Math.PI) * 0.5;
  const theoFlameMul = interpolate(frame, [1702, 1770], [1, 3.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const maxFlameMul = interpolate(frame, [1702, 1770], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const theoTorchMul = interpolate(frame, [2083, 2307], [1, 0.34], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const babyFlameMul = interpolate(frame, [2083, 2307], [0.3, 1.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const albumPage = frame < 1227 ? 0 : frame < 1330 ? 1 : 2;
  const finaleShieldLean = frame < 2640 ? 0.16 : -0.16;

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/the-unluckiest-kid.wav')} />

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
            {/* ==================== SHOT 2: THE GAMBLER'S LAST FLAME ==================== */}
            {frame >= 199 && frame < 346 && (
              <>
                <SimpleRoom floorColor="#4a2e3e" wallColor="#6e3b52" />
                <SlotMachineProp position={[-1.9, 0, -3.4]} />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair={null}
                  face={frame < 300 ? 'laugh' : 'crying'}
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0, -2.2]}
                  rotation={[0, -0.4, 0]}
                />
                {gamblerFlame > 0.02 && (
                  <LuckFlameProp
                    position={[0, 4.55, -2.2]}
                    size="candle"
                    scaleMul={gamblerFlame}
                    seed={3}
                  />
                )}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.5, 0, -1.6]}
                  rotation={[0, -0.5, 0]}
                />
                <LuckFlameProp position={[3.5, 4.55, -1.6]} size="big" seed={4} />
              </>
            )}

            {/* ==================== SHOTS 6-7: THE PHOTO ALBUM ==================== */}
            {frame >= 1020 && frame < 1429 && (
              <>
                <SimpleRoom floorColor="#3e3a5e" wallColor="#544e78" />
                <pointLight position={[2.6, 3.6, 1]} color="#ffb35c" intensity={14} distance={9} />
                <AlbumProp position={[0, 0, -0.9]} page={albumPage} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1330 ? 'confused' : 'shocked'}
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[0, 0, 0.9]}
                  rotation={[0, Math.PI, 0]}
                />
                <LuckFlameProp position={[0, 4.55, 0.9]} size="big" seed={5} />
              </>
            )}

            {/* ==================== SHOTS 8-10: THE OLD GYM ==================== */}
            {frame >= 1429 && frame < 1855 && (
              <>
                <SimpleRoom floorColor="#5e5648" wallColor="#7a7264" />
                {/* dusty light shaft */}
                <mesh position={[0, 5.4, -3.4]} rotation={[0.2, 0, 0]}>
                  <coneGeometry args={[2.6, 6.5, 14, 1, true]} />
                  <meshBasicMaterial color="#ffe9a8" transparent opacity={0.1} side={2} depthWrite={false} />
                </mesh>

                {frame < 1785 ? (
                  <>
                    {/* the cracking beam, still overhead */}
                    <group position={[0, 7.6 - beamFallY, -3.6]} rotation={[0, 0, frame < 1631 ? beamTilt : beamFallTilt]}>
                      <mesh castShadow>
                        <boxGeometry args={[11.5, 0.65, 0.9]} />
                        <NoiseMaterial kind="metal" color="#6c757d" repeat={[6, 1]} metalness={0.65} roughness={0.45} />
                      </mesh>
                      <mesh position={[0.4, -0.36, 0]} castShadow>
                        <boxGeometry args={[0.5, 0.14, 0.95]} />
                        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.5} />
                      </mesh>
                    </group>
                  </>
                ) : (
                  <>
                    {/* the beam on the floor, one inch behind Theo's heels */}
                    <mesh position={[0.2, 0.45, -4.9]} rotation={[0, 0.15, 0.04]} castShadow>
                      <boxGeometry args={[11.5, 0.65, 0.9]} />
                      <NoiseMaterial kind="metal" color="#6c757d" repeat={[6, 1]} metalness={0.65} roughness={0.45} />
                    </mesh>
                    {/* dust puffs settling */}
                    {[-2.4, 0.4, 2.8].map((cx, i) => (
                      <mesh key={i} position={[cx, 0.8, -4.6]}>
                        <sphereGeometry args={[0.75, 10, 10]} />
                        <meshStandardMaterial color="#cfc8bb" transparent opacity={0.35} roughness={1} />
                      </mesh>
                    ))}
                  </>
                )}

                {frame < 1631 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Casual_GreyHoodie"
                      hair="Blonde"
                      face="scared"
                      skinColor="#F5DEC9"
                      pose="shocked"
                      position={[0, 0, -3.2]}
                    />
                    <LuckFlameProp position={[0, 4.55, -3.2]} size="spark" seed={1} />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="scared"
                      skinColor="#E6B891"
                      pose="run"
                      phaseOffset={0.6}
                      position={[-4.3, 0, -1.2]}
                      rotation={[0, -Math.PI / 2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Blonde"
                      face="scared"
                      skinColor="#F2CCA8"
                      pose="run"
                      phaseOffset={1.2}
                      position={[4.0, 0, -0.9]}
                      rotation={[0, Math.PI / 2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="shocked"
                      skinColor="#F2CCA8"
                      pose="idle"
                      position={[6.1, 0, -3.6]}
                      rotation={[0, -0.6, 0]}
                    />
                    <LuckFlameProp position={[6.1, 4.55, -3.6]} size="big" seed={2} />
                  </>
                )}

                {frame >= 1631 && frame < 1785 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Casual_GreyHoodie"
                      hair="Blonde"
                      face="scared"
                      skinColor="#F5DEC9"
                      pose="shocked"
                      position={[0, 0, -3.2]}
                    />
                    <LuckFlameProp position={[0, 4.55, -3.2]} size="spark" scaleMul={theoFlameMul} seed={1} />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="angry"
                      skinColor="#F2CCA8"
                      pose={frame < 1702 ? 'run' : 'talk'}
                      position={[runMaxX, 0, -3.2]}
                      rotation={[0, -Math.PI / 2 + 0.4, 0]}
                    />
                    {maxFlameMul > 0.02 && (
                      <LuckFlameProp
                        position={frame < 1702 ? [runMaxX, 4.55, -3.2] : [streamX, streamY, -3.2]}
                        size="big"
                        scaleMul={Math.max(0.25, maxFlameMul)}
                        seed={2}
                      />
                    )}
                  </>
                )}

                {frame >= 1785 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Casual_GreyHoodie"
                      hair="Blonde"
                      face="shocked"
                      skinColor="#F5DEC9"
                      pose="sit"
                      position={[-1.6, 0, -2.7]}
                    />
                    <LuckFlameProp position={[-1.6, 3.6, -2.7]} size="medium" seed={1} />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="shocked"
                      skinColor="#F2CCA8"
                      pose="sit"
                      phaseOffset={0.5}
                      position={[1.6, 0, -2.7]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== SHOT 11: HOSPITAL — THEO'S MOM SPEAKS ==================== */}
            {frame >= 1855 && frame < 2083 && (
              <>
                <SimpleRoom floorColor="#9aa5ad" wallColor="#e8eef2" />
                {/* glass window into Theo's room, his flame glowing softly behind it */}
                <mesh position={[3.4, 3.4, -6.9]}>
                  <planeGeometry args={[3.6, 3.4]} />
                  <meshStandardMaterial color="#bfe6ff" transparent opacity={0.35} roughness={0.1} />
                </mesh>
                <mesh position={[3.4, 1.35, -5.9]} castShadow>
                  <boxGeometry args={[3.0, 0.5, 1.6]} />
                  <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[2, 1]} bumpScale={0.04} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="closedSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[3.4, 1.6, -5.9]}
                />
                <LuckFlameProp position={[3.4, 6.1, -5.9]} size="candle" seed={6} />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="talk"
                  position={[0, 0, -2.2]}
                />
                <LuckFlameProp position={[0, 4.55, -2.2]} size="medium" seed={7} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-3.4, 0, -1.7]}
                  rotation={[0, 0.45, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 12: THE NURSERY FLASHBACK ==================== */}
            {frame >= 2083 && frame < 2308 && (
              <>
                <SimpleRoom floorColor="#4a3a5e" wallColor="#5e5480" />
                <pointLight position={[3.2, 3.2, 0.5]} color="#ffb35c" intensity={13} distance={9} />
                <CribProp position={[1.9, 0, -2.8]} />
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="closedSmile"
                  skinColor="#F7E06E"
                  pose="idle"
                  scale={0.42}
                  position={[1.9, 1.05, -2.8]}
                />
                <LuckFlameProp position={[1.9, 3.6, -2.8]} size="spark" scaleMul={babyFlameMul} seed={8} />
                {/* stool little Theo stands on */}
                <mesh position={[-1.3, 0.35, -2.6]} castShadow>
                  <boxGeometry args={[1.1, 0.7, 1.1]} />
                  <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="talk"
                  scale={0.72}
                  position={[-1.3, 0.7, -2.6]}
                  rotation={[0, 0.55, 0.12]}
                />
                <LuckFlameProp position={[-1.3, 4.35, -2.6]} size="torch" scaleMul={theoTorchMul} seed={9} />
                {/* sparks drifting from Theo toward the crib */}
                {[0, 1, 2].map((i) => {
                  const ph = ((frame * 0.008 + i / 3) % 1) as number;
                  return (
                    <mesh key={i} position={[lerp(-1.1, 1.7, ph), lerp(4.1, 3.7, ph) + Math.sin(ph * Math.PI) * 0.3, -2.7]}>
                      <sphereGeometry args={[0.11, 8, 8]} />
                      <meshStandardMaterial color="#ffd43b" emissive="#ff8c1a" emissiveIntensity={2.4} />
                    </mesh>
                  );
                })}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: EVERY HEAD HAS A FLAME ==================== */}
            {frame < 199 && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-4.6, 0.2, -6.0]}
                />
                <LuckFlameProp position={[-4.6, 4.75, -6.0]} size="medium" seed={11} />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="yeah"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-1.1, 0.2, -6.0]}
                />
                <LuckFlameProp position={[-1.1, 4.75, -6.0]} size="big" scaleMul={coinFlipShrink} seed={12} />
                {/* the lucky coin, still spinning above his hand */}
                <mesh position={[-0.2, 2.6 + Math.sin(frame * 0.3) * 0.15, -5.6]} rotation={[frame * 0.35, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.22, 0.22, 0.06, 14]} />
                  <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.25} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[2.7, 0.2, -6.0]}
                  rotation={[-0.14, -0.2, 0]}
                />
                <LuckFlameProp position={[2.7, 4.75, -6.0]} size="big" seed={13} />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Black_Messy_Anime"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.3}
                  position={[6.0, 0.2, -6.0]}
                />
                <LuckFlameProp position={[6.0, 4.75, -6.0]} size="torch" seed={14} />
              </>
            )}

            {/* ==================== SHOT 3: CLASS PHOTO — THEO AT THE EDGE ==================== */}
            {frame >= 346 && frame < 570 && (
              <>
                {/* bleacher steps */}
                <mesh position={[0, 0.45, -7.2]} receiveShadow castShadow>
                  <boxGeometry args={[9.5, 0.5, 1.8]} />
                  <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[4, 1]} bumpScale={0.08} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.95, -8.3]} receiveShadow castShadow>
                  <boxGeometry args={[9.5, 0.5, 1.8]} />
                  <NoiseMaterial kind="wood" color="#75512a" repeat={[4, 1]} bumpScale={0.08} roughness={0.85} />
                </mesh>
                {/* camera tripod in front of the group */}
                <group position={[0.4, 0.2, 0.6]}>
                  <mesh position={[0, 2.2, 0]} castShadow>
                    <boxGeometry args={[0.9, 0.7, 0.9]} />
                    <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.4} />
                  </mesh>
                  <mesh position={[0, 1.0, 0]} castShadow>
                    <cylinderGeometry args={[0.09, 0.09, 2.0, 8]} />
                    <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
                  </mesh>
                </group>
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-2.3, 1.2, -7.9]}
                />
                <LuckFlameProp position={[-2.3, 5.75, -7.9]} size="medium" seed={15} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.4}
                  position={[0.5, 1.2, -7.9]}
                />
                <LuckFlameProp position={[0.5, 5.75, -7.9]} size="big" seed={16} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="happy"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[-0.9, 0.2, -5.2]}
                />
                <LuckFlameProp position={[-0.9, 4.75, -5.2]} size="candle" seed={17} />
                {/* Theo, waved all the way to the far edge */}
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={1.5}
                  position={[3.4, 0.2, -5.4]}
                />
                <LuckFlameProp position={[3.4, 4.75, -5.4]} size="spark" seed={1} />
              </>
            )}

            {/* ==================== SHOT 4: THINGS BREAK AROUND THEO ==================== */}
            {frame >= 570 && frame < 834 && (
              <>
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="hmph"
                  skinColor="#F5DEC9"
                  pose="walk"
                  position={[0, 0.2, -6.0]}
                  rotation={[0, 0.15, 0]}
                />
                <LuckFlameProp position={[0, 4.75, -6.0]} size="spark" seed={1} />
                {/* his umbrella, flipped inside out by the wind */}
                <group position={[0.7, 5.6, -5.8]} rotation={[umbrellaFlip, 0, 0.3]}>
                  <mesh castShadow>
                    <coneGeometry args={[1.5, 0.6, 12]} />
                    <NoiseMaterial kind="stucco" color="#e03131" repeat={[3, 1]} bumpScale={0.05} roughness={0.75} />
                  </mesh>
                  <mesh position={[0, -0.8, 0]} castShadow>
                    <cylinderGeometry args={[0.06, 0.06, 1.7, 8]} />
                    <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.4} />
                  </mesh>
                </group>
                <FallenBikeProp position={[-3.6, 0.2, -5.0]} />
                {/* the falling flowerpot — and the shards after it lands */}
                {!potGone ? (
                  <group position={[2.1, potY, -5.4]}>
                    <mesh castShadow>
                      <cylinderGeometry args={[0.42, 0.3, 0.6, 10]} />
                      <NoiseMaterial kind="stucco" color="#b3562f" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 0.42, 0]} castShadow>
                      <sphereGeometry args={[0.34, 8, 8]} />
                      <NoiseMaterial kind="foliage" color="#e8590c" repeat={[1, 1]} bumpScale={0.1} roughness={0.85} />
                    </mesh>
                  </group>
                ) : (
                  <>
                    <mesh position={[2.0, 0.3, -5.3]} rotation={[0.4, 0.3, 0.6]} castShadow>
                      <tetrahedronGeometry args={[0.3]} />
                      <NoiseMaterial kind="stucco" color="#b3562f" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                    <mesh position={[2.5, 0.28, -5.7]} rotation={[0.9, 0.1, 0.2]} castShadow>
                      <tetrahedronGeometry args={[0.22]} />
                      <NoiseMaterial kind="stucco" color="#b3562f" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                  </>
                )}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[4.6, 0.2, -6.2]}
                  rotation={[0, -0.35, 0]}
                />
                <LuckFlameProp position={[4.6, 4.75, -6.2]} size="big" seed={18} />
              </>
            )}

            {/* ==================== SHOT 5: LEFT LAST, THEN NOT PICKED ==================== */}
            {frame >= 834 && frame < 1020 && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Black_Messy_Anime"
                  face="simple"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-3.9, 0.2, -6.0]}
                />
                <LuckFlameProp position={[-3.9, 4.75, -6.0]} size="medium" seed={19} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[maxWalkX, 0.2, -5.6]}
                  rotation={[0, -Math.PI / 2 + 0.35, 0]}
                />
                <LuckFlameProp position={[maxWalkX, 4.75, -5.6]} size="big" seed={20} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="crying"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[3.9, 0.2, -6.0]}
                />
                <LuckFlameProp position={[3.9, 4.75, -6.0]} size="spark" seed={1} />
              </>
            )}

            {/* ==================== SHOT 13: HE GAVE IT AWAY FOR YEARS ==================== */}
            {frame >= 2308 && frame < 2510 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-0.7, 0.2, -6.0]}
                />
                <LuckFlameProp position={[-0.7, 4.75, -6.0]} size="big" seed={21} />
                <TrophyProp position={[-0.15, 2.2, -5.5]} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="talk"
                  phaseOffset={0.7}
                  position={[3.0, 0.2, -6.2]}
                  rotation={[0, -0.6, 0.1]}
                />
                <LuckFlameProp position={[3.0, 4.75, -6.2]} size="candle" seed={1} />
                {/* a drifting spark of luck crossing from Theo to Max */}
                <mesh position={[lerp(2.6, -0.4, ((frame * 0.01) % 1) as number), 4.6, -5.9]}>
                  <sphereGeometry args={[0.12, 8, 8]} />
                  <meshStandardMaterial color="#ffd43b" emissive="#ff8c1a" emissiveIntensity={2.4} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={1.4}
                  position={[-4.3, 0.2, -6.2]}
                />
                <LuckFlameProp position={[-4.3, 4.75, -6.2]} size="medium" seed={22} />
              </>
            )}

            {/* ==================== SHOT 14: A SPARK IS ENOUGH ==================== */}
            {frame >= 2510 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[-1.8, 0.2, -6.0]}
                  rotation={[finaleShieldLean, 0.15, finaleShieldLean * 0.6]}
                />
                <LuckFlameProp position={[-1.8, 4.75, -6.0]} size="spark" seed={23} />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="walk"
                  phaseOffset={1.0}
                  position={[1.7, 0.2, -6.0]}
                  rotation={[-finaleShieldLean, -0.15, -finaleShieldLean * 0.6]}
                />
                <LuckFlameProp position={[1.7, 4.75, -6.0]} size="spark" seed={1} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>

      {/* Clean word-by-word captions ONLY — zero cards, zero badges, zero emojis */}
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
