import React, {useLayoutEffect} from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import cuesData from '../data/six-years-old-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const SIX_YEARS_OLD_DURATION = cuesData.durationInFrames;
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
 * The law device: a shadow silhouette lying flat on the ground (physical prop).
 * variant sizes: 'toddler' | 'child' | 'teen' | 'adult' | 'oldman' (bent, with cane)
 */
const GroundShadowProp: React.FC<{
  position: [number, number, number];
  variant: 'toddler' | 'child' | 'teen' | 'adult' | 'oldman';
  rotY?: number;
  lengthScale?: number;
}> = ({position, variant, rotY = 0, lengthScale = 1}) => {
  const s =
    variant === 'toddler' ? 0.42 : variant === 'child' ? 0.58 : variant === 'teen' ? 0.8 : 1;
  const bent = variant === 'oldman' ? 0.35 : 0;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <group rotation={[-Math.PI / 2, 0, 0]} scale={[s, lengthScale, 1]}>
        {/* head */}
        <mesh position={[0, 3.9 + bent * 0, 0.03]}>
          <circleGeometry args={[0.52, 14]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        {/* torso, leaning forward for the old man */}
        <mesh position={[bent, 2.7, 0.02]} rotation={[0, 0, bent * 0.4]}>
          <planeGeometry args={[1.05, 2.0]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        {/* legs */}
        <mesh position={[-0.3, 0.9, 0.02]}>
          <planeGeometry args={[0.42, 1.9]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.3, 0.9, 0.02]}>
          <planeGeometry args={[0.42, 1.9]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        {/* arms */}
        <mesh position={[-0.72, 2.6, 0.02]} rotation={[0, 0, 0.25]}>
          <planeGeometry args={[0.3, 1.7]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.72, 2.6, 0.02]} rotation={[0, 0, -0.25]}>
          <planeGeometry args={[0.3, 1.7]} />
          <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
        </mesh>
        {variant === 'oldman' && (
          <mesh position={[1.35, 2.2, 0.02]} rotation={[0, 0, -0.5]}>
            <planeGeometry args={[0.14, 2.6]} />
            <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
          </mesh>
        )}
      </group>
    </group>
  );
};

/** Upright child-shaped shadow figure standing on the Ferris frame (physical prop) */
const StandingShadowFigure: React.FC<{
  position: [number, number, number];
  scale?: number;
  rotY?: number;
}> = ({position, scale = 0.58, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <mesh position={[0, 3.9, 0]}>
      <sphereGeometry args={[0.55, 12, 12]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
    <mesh position={[0, 2.6, 0]}>
      <boxGeometry args={[1.1, 2.0, 0.5]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
    <mesh position={[-0.32, 0.8, 0]}>
      <boxGeometry args={[0.42, 1.7, 0.45]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
    <mesh position={[0.32, 0.8, 0]}>
      <boxGeometry args={[0.42, 1.7, 0.45]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
    <mesh position={[-0.75, 2.7, 0]} rotation={[0, 0, 0.5]}>
      <boxGeometry args={[0.3, 1.6, 0.4]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
    <mesh position={[0.75, 2.9, 0]} rotation={[0, 0, -0.9]}>
      <boxGeometry args={[0.3, 1.6, 0.4]} />
      <meshBasicMaterial color="#14161f" transparent opacity={0.6} />
    </mesh>
  </group>
);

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
      intensity={warm ? 50 : 30}
      distance={30}
    />
    <ambientLight intensity={warm ? 0.7 : 0.5} />
  </group>
);

/** Framed photo with a canvas-drawn birthday scene (physical prop, texture like RobloxTown signs) */
const PhotoAlbumProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh castShadow>
      <boxGeometry args={[1.7, 2.1, 0.14]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.09]}>
      <planeGeometry args={[1.45, 1.85]} />
      <meshStandardMaterial color="#fdf6e3" roughness={0.6} />
    </mesh>
    {/* little blocky birthday kid painted on the photo */}
    <mesh position={[0, 0.28, 0.11]}>
      <planeGeometry args={[0.55, 0.75]} />
      <meshBasicMaterial color="#4dabf7" />
    </mesh>
    <mesh position={[0, 0.85, 0.11]}>
      <circleGeometry args={[0.24, 12]} />
      <meshBasicMaterial color="#f2cca8" />
    </mesh>
    {/* birthday cake with six candle dots */}
    <mesh position={[0, -0.55, 0.11]}>
      <planeGeometry args={[0.95, 0.4]} />
      <meshBasicMaterial color="#ffa8c5" />
    </mesh>
    {[-0.35, -0.21, -0.07, 0.07, 0.21, 0.35].map((cx, i) => (
      <mesh key={i} position={[cx, -0.28, 0.11]}>
        <circleGeometry args={[0.045, 8]} />
        <meshBasicMaterial color="#ffd43b" />
      </mesh>
    ))}
  </group>
);

/** Stopped Ferris wheel with gondolas (physical 3D prop, west street) */
const FerrisWheelProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const gondolaAngles = [Math.PI / 2, Math.PI / 2 + (Math.PI * 2) / 5, Math.PI / 2 + (Math.PI * 4) / 5, Math.PI / 2 + (Math.PI * 6) / 5, Math.PI / 2 + (Math.PI * 8) / 5];
  return (
    <group position={position}>
      {/* support legs */}
      <mesh position={[-2.6, 3.2, 0]} rotation={[0, 0, 0.42]} castShadow>
        <boxGeometry args={[0.5, 7.4, 0.5]} />
        <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[2.6, 3.2, 0]} rotation={[0, 0, -0.42]} castShadow>
        <boxGeometry args={[0.5, 7.4, 0.5]} />
        <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.45} />
      </mesh>
      {/* rim */}
      <mesh position={[0, 6.6, 0]} castShadow>
        <torusGeometry args={[5.2, 0.22, 10, 36]} />
        <NoiseMaterial kind="metal" color="#e8590c" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0, 6.6, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.8, 12]} />
        <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* spokes */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[0, 6.6, 0]}
          rotation={[0, 0, (i * Math.PI * 2) / 5]}
          castShadow
        >
          <boxGeometry args={[10.2, 0.18, 0.18]} />
          <NoiseMaterial kind="metal" color="#fab005" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* gondolas hanging from the rim */}
      {gondolaAngles.map((a, i) => (
        <group key={i} position={[Math.cos(a) * 5.2, 6.6 + Math.sin(a) * 5.2, 0]}>
          <mesh position={[0, -0.5, 0]} castShadow>
            <boxGeometry args={[0.16, 1.0, 0.16]} />
            <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
          </mesh>
          <mesh position={[0, -1.35, 0]} castShadow>
            <boxGeometry args={[2.0, 0.9, 1.5]} />
            <NoiseMaterial
              kind="stucco"
              color={i === 0 ? '#e03131' : '#1971c2'}
              repeat={[1, 1]}
              bumpScale={0.04}
              roughness={0.7}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Small carousel (physical 3D prop) */
const CarouselProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[3.4, 3.6, 0.7, 18]} />
      <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[4, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.6, 0]} castShadow>
      <cylinderGeometry args={[0.35, 0.35, 4.0, 10]} />
      <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 5.1, 0]} castShadow>
      <coneGeometry args={[4.1, 2.0, 18]} />
      <NoiseMaterial kind="roof" color="#e03131" repeat={[6, 2]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    {[-2.2, 0, 2.2].map((cx, i) => (
      <group key={i} position={[cx, 0.7, i % 2 === 0 ? 1.4 : -1.4]}>
        <mesh position={[0, 1.3, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 2.6, 8]} />
          <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.75, 0]} castShadow>
          <boxGeometry args={[1.3, 0.65, 0.55]} />
          <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
        </mesh>
      </group>
    ))}
  </group>
);

/** Umbrella (physical 3D prop) */
const UmbrellaProp: React.FC<{
  position: [number, number, number];
  tilt?: number;
}> = ({position, tilt = 0}) => (
  <group position={position} rotation={[0, 0, tilt]}>
    <mesh position={[0, -0.9, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 1.9, 8]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.15, 0]} castShadow>
      <coneGeometry args={[1.7, 0.65, 12]} />
      <NoiseMaterial kind="stucco" color="#1971c2" repeat={[3, 1]} bumpScale={0.05} roughness={0.75} />
    </mesh>
  </group>
);

/**
 * 84-second 9:16 3D Roblox Short: "Six Years Old"
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/six-years-old-cues.json. Shadows are flat physical silhouettes.
 */
export const SixYearsOldShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior = frame >= 1024 && frame < 1540;

  const atFair = frame >= 1540 && frame < 2335;

  let mood: TownMood = 'day';
  if (frame >= 1540 && frame < 2335) mood = 'alert';
  else if (frame >= 2335) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4.5, 5], lookAt: [0, 3, -6], fov: 48};

  if (frame < 158) {
    // Shot 1 (hook_1): Noon street — a toddler shadow, a teen shadow, Max's normal one
    const t = frame / 158;
    cam = {
      pos: [lerp(-1.8, 0.6, t), lerp(5.2, 4.7, t), lerp(7.4, 6.2, t)],
      lookAt: [0.4, 2.6, -6.0],
      fov: 50,
    };
  } else if (frame < 329) {
    // Shot 2 (hook_2): A small boy hauling the long bent shadow of an old man
    const t = (frame - 158) / 171;
    cam = {
      pos: [lerp(-0.6, 1.2, t), lerp(4.4, 4.0, t), lerp(6.6, 5.6, t)],
      lookAt: [lerp(-0.4, 0.8, t), 2.4, -5.6],
      fov: 49,
    };
  } else if (frame < 414) {
    // Shot 3 (world_1): Dad walks out — his shadow is six years old
    const t = (frame - 329) / 85;
    cam = {
      pos: [lerp(1.4, 0.6, t), 4.2, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.2, -6.0],
      fov: 46,
    };
  } else if (frame < 671) {
    // Shot 4 (world_2): Fair gag — Dad begs at the carousel, dropped ice cream at his feet
    const t = (frame - 414) / 257;
    cam = {
      pos: [lerp(-3.2, -1.2, t), lerp(4.8, 4.4, t), lerp(6.8, 5.8, t)],
      lookAt: [-0.6, 2.8, -6.4],
      fov: 50,
    };
  } else if (frame < 818) {
    // Shot 5 (stakes_1): Schoolyard — kids laugh at Dad's little shadow, Max laughs too
    const t = (frame - 671) / 147;
    cam = {
      pos: [lerp(2.4, 1.4, t), 4.3, lerp(4.6, 3.8, t)],
      lookAt: [0, 3.0, -6.0],
      fov: 48,
    };
  } else if (frame < 1024) {
    // Shot 6 (stakes_2): Wide — the little shadow reaches for Max's, Max's leans away
    const t = (frame - 818) / 206;
    cam = {
      pos: [lerp(-1.2, 1.0, t), lerp(7.0, 6.4, t), lerp(8.0, 7.2, t)],
      lookAt: [0, 1.2, 0],
      fov: 52,
    };
  } else if (frame < 1195) {
    // Shot 7 (clues_1): Night staircase — Max finds the photo of six-year-old Dad
    const t = (frame - 1024) / 171;
    cam = {
      pos: [lerp(2.8, 1.9, t), lerp(3.6, 3.0, t), lerp(4.6, 3.4, t)],
      lookAt: [1.7, 1.6, -3.2],
      fov: 46,
    };
  } else if (frame < 1455) {
    // Shot 8 (clues_2): ACTIVE SPEAKER — Mom in the kitchen tells the truth
    const t = (frame - 1195) / 260;
    cam = {
      pos: [lerp(0.9, 0.3, t), 3.9, lerp(4.8, 4.0, t)],
      lookAt: [0, 3.5, -2.2],
      fov: 44,
    };
  } else if (frame < 1540) {
    // Shot 9 (clues_3): The photo beside Dad's little wall shadow — identical silhouette
    const t = (frame - 1455) / 85;
    cam = {
      pos: [lerp(-1.8, -1.0, t), lerp(3.8, 3.4, t), lerp(3.2, 2.4, t)],
      lookAt: [1.4, 2.8, -4.6],
      fov: 46,
    };
  } else if (frame < 1765) {
    // Shot 10 (climax_1): Storm at the fair — Max stuck at the top of the Ferris wheel
    const t = (frame - 1540) / 225;
    const shake = Math.sin(frame * 1.8) * 0.05;
    cam = {
      pos: [-14 + shake, lerp(5.4, 6.4, t), lerp(7.6, 6.4, t)],
      lookAt: [-14, lerp(7.6, 9.4, t), -6.2],
      fov: 50,
    };
  } else if (frame < 1932) {
    // Shot 11 (climax_2): Every adult freezes — except Dad. He climbs.
    const t = (frame - 1765) / 167;
    cam = {
      pos: [lerp(-16.5, -15.4, t), lerp(4.2, 5.2, t), lerp(4.6, 3.8, t)],
      lookAt: [-13.4, lerp(3.4, 5.2, t), -6.2],
      fov: 48,
    };
  } else if (frame < 2108) {
    // Shot 12 (twist_1): Lightning — the little shadow climbs like it is a playground
    const t = (frame - 1932) / 176;
    cam = {
      pos: [lerp(-15.8, -14.9, t), lerp(6.8, 7.4, t), lerp(3.4, 2.6, t)],
      lookAt: [-13.6, 7.6, -6.3],
      fov: 46,
    };
  } else if (frame < 2254) {
    // Shot 13 (twist_2): Dad reaches the gondola and holds Max's hand
    const t = (frame - 2108) / 146;
    cam = {
      pos: [lerp(-12.6, -13.0, t), 11.6, lerp(2.2, 1.4, t)],
      lookAt: [-13.0, 10.9, -6.2],
      fov: 45,
    };
  } else if (frame < 2335) {
    // Shot 14 (finale_1): ACTIVE SPEAKER — Dad at the top of the wheel
    const t = (frame - 2254) / 81;
    cam = {
      pos: [lerp(-11.2, -11.6, t), 11.4, lerp(1.2, 0.6, t)],
      lookAt: [-11.7, 11.0, -6.2],
      fov: 44,
    };
  } else {
    // Shot 15 (finale_2): Sunny morning — the two shadows walk together, holding hands
    const t = (frame - 2335) / Math.max(1, SIX_YEARS_OLD_DURATION - 2335);
    cam = {
      pos: [lerp(-1.4, 0.4, t), lerp(4.6, 4.2, t), lerp(6.8, 5.8, t)],
      lookAt: [0.1, 2.6, -6.0],
      fov: 48,
    };
  }

  // Dad climbing the wheel frame across shots 11-12
  const climbT = Math.max(0, Math.min(1, (frame - 1765) / 340));
  const dadClimbPos: [number, number, number] = [
    lerp(-11.9, -12.9, climbT),
    lerp(2.2, 8.6, climbT),
    -6.4,
  ];
  const maxFace: FaceId = frame < 671 ? 'woah' : frame < 818 ? 'laugh' : frame < 1024 ? 'hmph' : 'confused';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/six-years-old.wav')} />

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
            {/* ==================== SHOT 7: STAIRCASE AT NIGHT ==================== */}
            {frame >= 1024 && frame < 1195 && (
              <>
                <SimpleRoom floorColor="#4a3a2e" wallColor="#5e4a3a" />
                {/* staircase steps rising along the back wall */}
                {[0, 1, 2, 3, 4].map((i) => (
                  <mesh key={i} position={[3.4 - i * 0.4, 0.4 + i * 0.8, -4.6 - i * 0.5]} receiveShadow castShadow>
                    <boxGeometry args={[3.2, 0.8, 1.6]} />
                    <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.08} roughness={0.85} />
                  </mesh>
                ))}
                <pointLight position={[-0.6, 3.2, 0.6]} color="#ffd9a0" intensity={13} distance={9} />
                <PhotoAlbumProp position={[1.7, 1.05, -3.1]} rotY={0.25} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="sit"
                  scale={0.85}
                  position={[-0.7, 0, -1.4]}
                  rotation={[0, 0.7, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 8: KITCHEN — MOM SPEAKS ==================== */}
            {frame >= 1195 && frame < 1455 && (
              <>
                <SimpleRoom floorColor="#7a5a38" wallColor="#d9c7a7" warm />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[0, 0, -2.2]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.85}
                  position={[-3.5, 0, -1.7]}
                  rotation={[0, 0.45, 0]}
                />
                {/* the photo album lying open on the counter between them */}
                <mesh position={[-1.7, 1.15, -2.0]} castShadow>
                  <boxGeometry args={[1.6, 0.18, 1.2]} />
                  <NoiseMaterial kind="stucco" color="#fdf6e3" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>
                <mesh position={[-1.7, 0.55, -2.0]} castShadow>
                  <boxGeometry args={[1.9, 1.1, 1.5]} />
                  <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
                </mesh>
              </>
            )}

            {/* ==================== SHOT 9: PHOTO BESIDE THE WALL SHADOW ==================== */}
            {frame >= 1455 && frame < 1540 && (
              <>
                <SimpleRoom floorColor="#6e5138" wallColor="#cbb59a" warm />
                <PhotoAlbumProp position={[0.2, 2.6, -6.7]} />
                {/* Dad's child shadow cast flat on the back wall */}
                <group position={[2.9, 0.4, -6.68]}>
                  <StandingShadowFigure position={[0, 0, 0]} scale={0.58} />
                </group>
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[2.9, 0, -4.9]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.85}
                  position={[-1.9, 0, -2.2]}
                  rotation={[0, 0.5, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: SHADOWS SHOW YOUR REAL AGE ==================== */}
            {frame < 158 && (
              <>
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="simple"
                  skinColor="#C68659"
                  pose="walk"
                  position={[-3.2, 0.2, -6.2]}
                  rotation={[0, 0.15, 0]}
                />
                <GroundShadowProp position={[-3.2, 0.26, -4.4]} variant="toddler" />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="walk"
                  phaseOffset={0.9}
                  position={[1.6, 0.2, -6.2]}
                  rotation={[0, -0.15, 0]}
                />
                <GroundShadowProp position={[1.6, 0.26, -4.2]} variant="teen" />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[5.6, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <GroundShadowProp position={[5.6, 0.26, -4.3]} variant="child" />
              </>
            )}

            {/* ==================== SHOT 2: THE BOY WITH AN OLD MAN'S SHADOW ==================== */}
            {frame >= 158 && frame < 329 && (
              <>
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Blonde"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="walk"
                  scale={0.72}
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
                <GroundShadowProp position={[0.4, 0.26, -3.4]} variant="oldman" lengthScale={1.5} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={maxFace}
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.8, 0.2, -6.2]}
                  rotation={[0, -0.35, 0]}
                />
                <GroundShadowProp position={[3.8, 0.26, -4.3]} variant="child" />
              </>
            )}

            {/* ==================== SHOT 3: DAD IS FORTY. HIS SHADOW IS SIX. ==================== */}
            {frame >= 329 && frame < 414 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="wave"
                  position={[0, 0.2, -6.2]}
                />
                <GroundShadowProp position={[0, 0.26, -4.5]} variant="child" />
                {/* the little shadow holds a toy block */}
                <mesh position={[0.85, 0.35, -3.6]} rotation={[0.4, 0.3, 0]} castShadow>
                  <boxGeometry args={[0.4, 0.4, 0.4]} />
                  <meshBasicMaterial color="#14161f" transparent opacity={0.55} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.6, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: FAIR GAGS — CAROUSEL & DROPPED ICE CREAM ==================== */}
            {frame >= 414 && frame < 671 && (
              <>
                <CarouselProp position={[-5.4, 0.2, -8.6]} />
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="crying"
                  skinColor="#E6B891"
                  pose="point"
                  position={[-0.6, 0.2, -6.2]}
                  rotation={[0, -0.5, 0]}
                />
                <GroundShadowProp position={[-0.6, 0.26, -4.5]} variant="child" />
                {/* dropped ice cream cone on the pavement */}
                <group position={[1.3, 0.3, -5.2]} rotation={[0, 0, 1.9]}>
                  <mesh castShadow>
                    <coneGeometry args={[0.28, 0.8, 10]} />
                    <NoiseMaterial kind="stucco" color="#e8c07a" repeat={[1, 1]} bumpScale={0.04} roughness={0.8} />
                  </mesh>
                  <mesh position={[0, 0.5, 0]} castShadow>
                    <sphereGeometry args={[0.3, 10, 10]} />
                    <NoiseMaterial kind="stucco" color="#fff0f6" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
                  </mesh>
                </group>
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[3.2, 0.2, -6.2]}
                  rotation={[0, -0.25, 0]}
                />
                <GroundShadowProp position={[3.2, 0.26, -4.3]} variant="adult" />
              </>
            )}

            {/* ==================== SHOT 5: SCHOOLYARD — THE MAN-CHILD ==================== */}
            {frame >= 671 && frame < 818 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="happy"
                  skinColor="#E6B891"
                  pose="wave"
                  position={[-3.6, 0.2, -6.2]}
                />
                <GroundShadowProp position={[-3.6, 0.26, -4.5]} variant="child" />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="point"
                  phaseOffset={0.5}
                  position={[0.2, 0.2, -6.2]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 745 ? 'laugh' : 'hmph'}
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.6, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <GroundShadowProp position={[3.6, 0.26, -4.3]} variant="child" />
              </>
            )}

            {/* ==================== SHOT 6: KEEPING HIS DISTANCE ==================== */}
            {frame >= 818 && frame < 1024 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="simple"
                  skinColor="#E6B891"
                  pose="walk"
                  position={[-4.4, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
                {/* the little shadow stretches across the road toward Max */}
                <GroundShadowProp position={[-4.2, 0.26, -1.5]} variant="child" lengthScale={1.9} rotY={0.5} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="walk"
                  phaseOffset={1.3}
                  position={[4.2, 0.2, 6.2]}
                  rotation={[0, Math.PI - 0.2, 0]}
                />
                <GroundShadowProp position={[4.0, 0.26, 1.8]} variant="child" lengthScale={1.7} rotY={Math.PI - 0.5} />
              </>
            )}

            {/* ==================== SHOTS 10-14: THE FERRIS WHEEL STORM ==================== */}
            {atFair && (
              <>
                <FerrisWheelProp position={[-14, 0.2, -6.4]} />

                {/* Max trapped in the top gondola */}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 2108 ? 'scared' : 'crying'}
                  skinColor="#F2CCA8"
                  pose={frame < 2108 ? 'shocked' : 'idle'}
                  position={[-14, 10.9, -6.2]}
                />

                {/* Frozen crowd with umbrellas (shots 10-11) */}
                {frame < 1932 && (
                  <>
                    <UmbrellaProp position={[-17.2, 5.6, -3.2]} tilt={0.15} />
                    <RobloxSeedCharacter
                      outfit="Businessman_Suit"
                      hair="Black_Messy_Anime"
                      face="scared"
                      skinColor="#F5DEC9"
                      pose="idle"
                      position={[-17.2, 0.2, -3.2]}
                    />
                    <UmbrellaProp position={[-10.8, 5.6, -2.6]} tilt={-0.12} />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="scared"
                      skinColor="#E6B891"
                      pose="idle"
                      phaseOffset={0.8}
                      position={[-10.8, 0.2, -2.6]}
                    />
                    <RobloxSeedCharacter
                      outfit="Waiter_Vest"
                      hair="Black_Messy_Anime"
                      face="woah"
                      skinColor="#D9A173"
                      pose="point"
                      phaseOffset={0.3}
                      position={[-14, 0.2, -0.6]}
                      rotation={[0, 0, 0]}
                    />
                  </>
                )}

                {/* Dad climbing the frame, his little shadow right beside him */}
                {frame >= 1765 && frame < 2108 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Mechanic_Coveralls"
                      hair="Bacon_Brown"
                      face={frame < 2108 ? 'angry' : 'calmSmile'}
                      skinColor="#E6B891"
                      pose="run"
                      position={dadClimbPos}
                      rotation={[0, -0.4, 0.28]}
                    />
                    <StandingShadowFigure
                      position={[dadClimbPos[0] - 1.6, dadClimbPos[1] + 0.4, -6.7]}
                      scale={0.58}
                      rotY={0.3}
                    />
                    <GroundShadowProp position={[-12.6, 0.26, -3.2]} variant="child" lengthScale={1.6} rotY={-0.4} />
                  </>
                )}

                {/* Dad squeezed in beside Max at the gondola (shots 13-14) */}
                {frame >= 2108 && (
                  <RobloxSeedCharacter
                    outfit="Mechanic_Coveralls"
                    hair="Bacon_Brown"
                    face="calmSmile"
                    skinColor="#E6B891"
                    pose={frame < 2254 ? 'idle' : 'talk'}
                    position={[-11.4, 10.7, -6.2]}
                    rotation={[0, -0.45, 0]}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 15: THE BRAVEST SHADOW ==================== */}
            {frame >= 2335 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mechanic_Coveralls"
                  hair="Bacon_Brown"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="walk"
                  position={[-1.9, 0.2, -6.2]}
                  rotation={[0, 0.12, 0]}
                />
                <GroundShadowProp position={[-1.7, 0.26, -4.4]} variant="child" rotY={0.35} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  phaseOffset={0.9}
                  position={[1.7, 0.2, -6.2]}
                  rotation={[0, -0.12, 0]}
                />
                <GroundShadowProp position={[1.5, 0.26, -4.4]} variant="child" rotY={-0.35} />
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
