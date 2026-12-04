import React, {useLayoutEffect, useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import cuesData from '../data/eight-words-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const EIGHT_WORDS_DURATION = cuesData.durationInFrames;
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

/** Tiny glowing digit texture drawn on a canvas, mounted ON the wrist band prop */
function makeCounterTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#08131f';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#39d8c0';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#6ffce0';
  ctx.font = '900 64px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** The law device: a glowing wrist counter band worn on the wrist (physical 3D prop) */
const WristCounterProp: React.FC<{
  position: [number, number, number];
  text: string;
  rotY?: number;
}> = ({position, text, rotY = 0}) => {
  const tex = useMemo(() => makeCounterTexture(text), [text]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.66, 0.58, 0.66]} />
        <NoiseMaterial kind="metal" color="#22262e" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.34]}>
        <planeGeometry args={[0.54, 0.3]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.2, 0.7]} color="#4dffd2" intensity={2.2} distance={3.2} />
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
    {warm ? (
      <pointLight position={[0, 7.5, 3]} color="#ffd9a0" intensity={55} distance={30} />
    ) : (
      <pointLight position={[0, 7.5, 3]} color="#cfe4ff" intensity={34} distance={30} />
    )}
    <ambientLight intensity={warm ? 0.75 : 0.55} />
  </group>
);

/** Long dinner / wedding table (physical 3D prop) */
const LongTableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
      <boxGeometry args={[7.6, 0.28, 2.6]} />
      <NoiseMaterial kind="wood" color="#7a4a24" repeat={[4, 2]} bumpScale={0.08} roughness={0.75} />
    </mesh>
    <mesh position={[-3.4, 0.65, -0.9]} castShadow>
      <boxGeometry args={[0.35, 1.3, 0.35]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[3.4, 0.65, -0.9]} castShadow>
      <boxGeometry args={[0.35, 1.3, 0.35]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[-3.4, 0.65, 0.9]} castShadow>
      <boxGeometry args={[0.35, 1.3, 0.35]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[3.4, 0.65, 0.9]} castShadow>
      <boxGeometry args={[0.35, 1.3, 0.35]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
  </group>
);

/** Birthday cake with ten little candles (physical 3D prop) */
const BirthdayCakeProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const flicker = 1.5 + Math.sin(frame * 0.9) * 0.35;
  const candles = [-1.1, -0.55, 0, 0.55, 1.1];
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[1.25, 1.35, 0.7, 18]} />
        <NoiseMaterial kind="stucco" color="#fff0f6" repeat={[2, 1]} bumpScale={0.04} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.9, 1.0, 0.35, 18]} />
        <NoiseMaterial kind="stucco" color="#ffa8c5" repeat={[2, 1]} bumpScale={0.04} roughness={0.6} />
      </mesh>
      {candles.map((cx, i) => (
        <group key={i} position={[cx, 1.25, i % 2 === 0 ? 0.3 : -0.3]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.06, 0.06, 0.45, 8]} />
            <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.36, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#ffd43b" emissive="#ffa94d" emissiveIntensity={flicker} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 1.9, 0]} color="#ffcf87" intensity={5} distance={6} />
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

/** Rocking chair (physical 3D prop) */
const RockingChairProp: React.FC<{position: [number, number, number]; rock: number}> = ({
  position,
  rock,
}) => (
  <group position={position} rotation={[rock, 0, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[2.0, 0.22, 1.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 2]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.2, -0.85]} castShadow>
      <boxGeometry args={[2.0, 2.4, 0.22]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[2, 2]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.18, 0]} castShadow>
      <boxGeometry args={[2.1, 0.18, 2.6]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 2]} bumpScale={0.08} roughness={0.8} />
    </mesh>
  </group>
);

/** Market stall with striped awning (physical 3D prop) */
const MarketStallProp: React.FC<{position: [number, number, number]; color: string}> = ({
  position,
  color,
}) => (
  <group position={position}>
    <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.4, 2.0, 1.6]} />
      <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[2, 1]} bumpScale={0.08} roughness={0.85} />
    </mesh>
    <mesh position={[0, 3.6, 0.3]} rotation={[0.35, 0, 0]} castShadow>
      <boxGeometry args={[3.8, 0.16, 2.2]} />
      <NoiseMaterial kind="stucco" color={color} repeat={[3, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[-1.2, 2.15, 0.2]} castShadow>
      <sphereGeometry args={[0.42, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#ff922b" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[-0.2, 2.15, 0.2]} castShadow>
      <sphereGeometry args={[0.42, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#ff6b6b" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[0.8, 2.15, 0.2]} castShadow>
      <sphereGeometry args={[0.42, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#ffd43b" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
  </group>
);

/**
 * 90-second 9:16 3D Roblox Short: "Eight Words"
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/eight-words-cues.json. The word counter is a physical wrist band.
 */
export const EightWordsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 453 && frame < 902) ||
    (frame >= 1178 && frame < 1353) ||
    (frame >= 1451 && frame < 2441);

  let mood: TownMood = 'day';
  if (frame >= 2441) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4.5, 5], lookAt: [0, 3, -6], fov: 48};

  if (frame < 238) {
    // Shot 1 (hook_1): Push-in on a stranger's glowing wrist counter as he chats
    const t = frame / 238;
    cam = {
      pos: [lerp(1.8, -0.1, t), lerp(3.9, 2.9, t), lerp(3.4, 0.9, t)],
      lookAt: [-0.82, lerp(3.0, 2.1, t), -5.95],
      fov: 46,
    };
  } else if (frame < 453) {
    // Shot 2 (hook_2): Drift from the rich man's huge counter to the silent monk's zero
    const t = (frame - 238) / 215;
    cam = {
      pos: [lerp(-2.2, 1.9, t), 3.1, lerp(0.6, 0.9, t)],
      lookAt: [lerp(-2.42, 1.78, t), 2.2, -5.95],
      fov: 46,
    };
  } else if (frame < 648) {
    // Shot 3 (world_1): Flashback — young Rose singing at a wedding table
    const t = (frame - 453) / 195;
    cam = {
      pos: [lerp(-3.4, -1.4, t), lerp(4.6, 4.1, t), lerp(6.4, 5.0, t)],
      lookAt: [0, 3.3, -2.6],
      fov: 49,
    };
  } else if (frame < 756) {
    // Shot 4 (world_2): Winter porch — Grandma knits in total silence
    const t = (frame - 648) / 108;
    cam = {
      pos: [lerp(2.6, 1.6, t), lerp(3.9, 3.5, t), lerp(4.6, 3.6, t)],
      lookAt: [0.4, 2.9, -2.4],
      fov: 47,
    };
  } else if (frame < 902) {
    // Shot 5 (stakes_1): Little Max holds her hand — extreme close on the counter: 8
    const t = (frame - 756) / 146;
    cam = {
      pos: [lerp(1.4, 0.7, t), lerp(3.0, 2.6, t), lerp(3.4, 2.2, t)],
      lookAt: [0.22, 2.0, -1.95],
      fov: 44,
    };
  } else if (frame < 1055) {
    // Shot 6 (stakes_2): Soccer field — Grandma claps silently in the front row
    const t = (frame - 902) / 153;
    cam = {
      pos: [lerp(4.4, 3.6, t), 3.9, lerp(-1.2, -0.4, t)],
      lookAt: [2.8, 3.1, 6.2],
      fov: 48,
    };
  } else if (frame < 1178) {
    // Shot 7 (stakes_3): Market — Max shouts across the stalls, Grandma only waves
    const t = (frame - 1055) / 123;
    cam = {
      pos: [lerp(-1.6, 0.4, t), lerp(4.6, 4.2, t), lerp(4.2, 3.4, t)],
      lookAt: [0.2, 3.0, -6.0],
      fov: 49,
    };
  } else if (frame < 1353) {
    // Shot 8 (stakes_4): School stage — Grandma mouths every line from the front row
    const t = (frame - 1178) / 175;
    cam = {
      pos: [lerp(-4.4, 3.4, t), lerp(4.4, 3.8, t), lerp(6.8, 6.0, t)],
      lookAt: [lerp(-1.2, 2.6, t), 3.0, lerp(-3.2, 0.8, t)],
      fov: 48,
    };
  } else if (frame < 1451) {
    // Shot 9 (stakes_5): Max walks past her house and keeps going, head down
    const t = (frame - 1353) / 98;
    cam = {
      pos: [lerp(-2.2, 0.8, t), 4.3, lerp(3.8, 3.0, t)],
      lookAt: [lerp(-2.4, 1.2, t), 3.0, -6.1],
      fov: 48,
    };
  } else if (frame < 1674) {
    // Shot 10 (clues_1): Nursery at night — Grandma mimes a whole fairy tale by the crib
    const t = (frame - 1451) / 223;
    cam = {
      pos: [lerp(3.8, 2.6, t), lerp(4.2, 3.8, t), lerp(5.2, 4.2, t)],
      lookAt: [-0.4, 2.8, -2.4],
      fov: 48,
    };
  } else if (frame < 1977) {
    // Shot 11 (clues_2): ACTIVE SPEAKER — Mom at the kitchen table tells Rose's story
    const t = (frame - 1674) / 303;
    cam = {
      pos: [lerp(0.9, 0.3, t), 3.9, lerp(4.8, 4.0, t)],
      lookAt: [0, 3.5, -2.2],
      fov: 44,
    };
  } else if (frame < 2165) {
    // Shot 12 (climax_1): Birthday dinner — Uncle Pete asks Grandma for the blessing
    const t = (frame - 1977) / 188;
    cam = {
      pos: [lerp(-4.2, -2.4, t), lerp(4.8, 4.4, t), lerp(6.2, 5.4, t)],
      lookAt: [-0.6, 3.0, -2.4],
      fov: 50,
    };
  } else if (frame < 2267) {
    // Shot 13 (climax_2): Slow push-in around the silent table to her wrist: 8
    const t = (frame - 2165) / 102;
    cam = {
      pos: [lerp(1.5, 0.8, t), lerp(3.1, 2.7, t), lerp(3.2, 2.0, t)],
      lookAt: [0.62, 2.05, -2.15],
      fov: 44,
    };
  } else if (frame < 2385) {
    // Shot 14 (twist_1): Grandma rises from the table, looking only at Max
    const t = (frame - 2267) / 118;
    cam = {
      pos: [lerp(-3.2, 1.8, t), lerp(4.6, 4.2, t), lerp(6.0, 5.2, t)],
      lookAt: [1.6, 3.2, -2.3],
      fov: 48,
    };
  } else if (frame < 2441) {
    // Shot 15 (finale_1): ACTIVE SPEAKER — Grandma spends all eight words on Max
    const t = (frame - 2385) / 56;
    cam = {
      pos: [lerp(0.6, 0.1, t), 3.7, lerp(4.4, 3.8, t)],
      lookAt: [-0.9, 3.2, -2.1],
      fov: 44,
    };
  } else {
    // Shot 16 (finale_2): Sunny porch — they talk for hours without words
    const t = (frame - 2441) / Math.max(1, EIGHT_WORDS_DURATION - 2441);
    cam = {
      pos: [lerp(-2.8, -1.2, t), lerp(4.8, 4.3, t), lerp(6.4, 5.2, t)],
      lookAt: [0, 3.2, -6.0],
      fov: 48,
    };
  }

  // Animated values
  const strangerCount = `${84203 - Math.floor(frame / 8)}`;
  const finaleCount = `${Math.max(0, 8 - Math.floor((frame - 2385) / 6.75))}`;
  const rockAngle = Math.sin(frame * 0.045) * 0.05;
  const walkPastX = lerp(-4.6, 0.1, Math.max(0, Math.min(1, (frame - 1353) / 98)));
  const snowY = (i: number) => 7.5 - ((frame * 0.045 + i * 1.7) % 7);

  const grandmaFace: FaceId =
    frame < 648 ? 'laugh' : frame < 902 ? 'neutral' : frame < 1055 ? 'happy' : frame < 1353 ? 'calmSmile' : 'crying';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/eight-words.wav')} />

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
            {/* ==================== SHOT 3: WEDDING FLASHBACK ==================== */}
            {frame >= 453 && frame < 648 && (
              <>
                <SimpleRoom floorColor="#8a5a2b" wallColor="#e8c39e" warm />
                <LongTableProp position={[0, 0, -0.6]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[0, 0, -2.7]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={0.6}
                  position={[-3.6, 0, -2.7]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Blonde"
                  face="happy"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={1.2}
                  position={[3.6, 0, -2.7]}
                  rotation={[0, -0.2, 0]}
                />
                <WristCounterProp position={[1.0, 1.9, -2.6]} text="1,204,551" />
              </>
            )}

            {/* ==================== SHOTS 4-5: QUIET PORCH ==================== */}
            {frame >= 648 && frame < 902 && (
              <>
                <SimpleRoom floorColor="#6e5138" wallColor="#9db4c8" />
                {frame < 756 &&
                  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
                    <mesh key={i} position={[-7 + i * 1.25, snowY(i), 1.5 - (i % 3)]}>
                      <sphereGeometry args={[0.09, 6, 6]} />
                      <meshStandardMaterial color="#ffffff" roughness={0.6} />
                    </mesh>
                  ))}
                <RockingChairProp position={[0.4, 0, -2.6]} rock={rockAngle} />
                {/* Ball of yarn + needles beside the chair (physical props) */}
                <mesh position={[1.9, 0.35, -1.7]} castShadow>
                  <sphereGeometry args={[0.38, 10, 10]} />
                  <NoiseMaterial kind="stucco" color="#b197fc" repeat={[2, 2]} bumpScale={0.06} roughness={0.9} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face={frame < 756 ? 'neutral' : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame < 756 ? 'sit' : 'idle'}
                  position={[0.4, frame < 756 ? 0.55 : 0, -2.5]}
                />
                <WristCounterProp position={[-0.58, 1.95, -2.4]} text="8" />
                {frame >= 756 && (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="shocked"
                    skinColor="#F2CCA8"
                    pose="idle"
                    scale={0.72}
                    position={[-2.6, 0, -0.6]}
                    rotation={[0, 0.5, 0]}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 8: SCHOOL STAGE ==================== */}
            {frame >= 1178 && frame < 1353 && (
              <>
                <SimpleRoom floorColor="#5b3416" wallColor="#7a4a63" warm />
                <mesh position={[-1.2, 0.3, -3.4]} receiveShadow castShadow>
                  <boxGeometry args={[6.5, 0.6, 3.4]} />
                  <NoiseMaterial kind="wood" color="#855331" repeat={[3, 2]} bumpScale={0.08} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="talk"
                  scale={0.85}
                  position={[-1.2, 0.6, -3.4]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[2.6, 0.35, 0.8]}
                  rotation={[0, Math.PI, 0]}
                />
                <WristCounterProp position={[1.62, 1.6, 0.9]} text="8" rotY={Math.PI} />
              </>
            )}

            {/* ==================== SHOT 10: NURSERY AT NIGHT ==================== */}
            {frame >= 1451 && frame < 1674 && (
              <>
                <SimpleRoom floorColor="#4a3a5e" wallColor="#5e5480" />
                <pointLight position={[3.4, 3.4, 0.5]} color="#ffb35c" intensity={16} distance={10} />
                <CribProp position={[1.9, 0, -2.7]} />
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="laugh"
                  skinColor="#F7E06E"
                  pose="idle"
                  scale={0.42}
                  position={[1.9, 1.05, -2.7]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-1.4, 0, -2.5]}
                  rotation={[0, 0.4, 0]}
                />
                <WristCounterProp position={[-0.42, 1.9, -2.4]} text="8" />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.85}
                  position={[4.9, 0, 0.9]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 11: KITCHEN — MOM SPEAKS ==================== */}
            {frame >= 1674 && frame < 1977 && (
              <>
                <SimpleRoom floorColor="#7a5a38" wallColor="#d9c7a7" warm />
                <LongTableProp position={[0, 0, -0.4]} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#E6B891"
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
                <WristCounterProp position={[1.0, 1.9, -2.1]} text="402,118" />
              </>
            )}

            {/* ==================== SHOTS 12-15: BIRTHDAY DINNER ==================== */}
            {frame >= 1977 && frame < 2441 && (
              <>
                <SimpleRoom floorColor="#6e4525" wallColor="#c9a06a" warm />
                <LongTableProp position={[0, 0, -0.6]} />
                <BirthdayCakeProp position={[0, 1.5, -0.7]} />

                {/* Uncle Pete — stands and raises his glass (shot 12) */}
                {frame < 2165 && (
                  <RobloxSeedCharacter
                    outfit="Casual_Bacon_Jacket"
                    hair={null}
                    face="bigSmile"
                    skinColor="#F5DEC9"
                    pose="point"
                    position={[-3.3, 0, -2.6]}
                    rotation={[0, 0.3, 0]}
                  />
                )}
                {frame >= 2165 && (
                  <RobloxSeedCharacter
                    outfit="Casual_Bacon_Jacket"
                    hair={null}
                    face="simple"
                    skinColor="#F5DEC9"
                    pose="idle"
                    phaseOffset={0.4}
                    position={[-3.3, 0, -2.6]}
                  />
                )}

                {/* Grandma at the table — her counter reads 8, then spends to 0 */}
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face={
                    frame < 2165
                      ? 'calmSmile'
                      : frame < 2267
                        ? 'calmSmile'
                        : frame < 2385
                          ? 'happy'
                          : 'happy'
                  }
                  skinColor="#F5DEC9"
                  pose={frame >= 2385 ? 'talk' : frame >= 2267 ? 'idle' : 'sit'}
                  position={frame >= 2385 ? [-1.7, 0, -2.1] : [1.6, frame < 2267 ? 0.35 : 0, -2.2]}
                />
                {frame < 2385 ? (
                  <WristCounterProp position={[0.62, 1.95, -2.1]} text="8" />
                ) : (
                  <WristCounterProp position={[-2.68, 1.9, -2.0]} text={finaleCount} />
                )}

                {/* Max at the dinner table */}
                {frame < 2385 ? (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face={frame < 2165 ? 'scared' : 'crying'}
                    skinColor="#F2CCA8"
                    pose="idle"
                    scale={0.85}
                    position={[-0.4, 0, 1.6]}
                    rotation={[0, Math.PI, 0]}
                  />
                ) : (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="crying"
                    skinColor="#F2CCA8"
                    pose="idle"
                    scale={0.85}
                    position={[1.7, 0, -2.1]}
                    rotation={[0, -0.3, 0]}
                  />
                )}

                {/* Mom seated at the far end during the quiet table shots */}
                {frame >= 2165 && frame < 2385 && (
                  <RobloxSeedCharacter
                    outfit="School_Blazer_Girl"
                    hair="Cute_Girl"
                    face="simple"
                    skinColor="#E6B891"
                    pose="sit"
                    phaseOffset={0.9}
                    position={[3.9, 0.35, 0.9]}
                    rotation={[0, Math.PI + 0.3, 0]}
                  />
                )}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: THE COUNTER ON EVERY WRIST ==================== */}
            {frame < 238 && (
              <>
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-1.8, 0.2, -6.0]}
                />
                <WristCounterProp position={[-0.82, 2.1, -5.9]} text={strangerCount} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[2.3, 0.2, -6.0]}
                  rotation={[0, -0.3, 0]}
                />
                <WristCounterProp position={[3.28, 2.1, -5.9]} text="98,441" />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="walk"
                  phaseOffset={1.4}
                  position={[-5.9, 0.2, -6.0]}
                />
                <WristCounterProp position={[-4.92, 2.1, -5.9]} text="512,090" />
              </>
            )}

            {/* ==================== SHOT 2: MILLIONS — AND ZERO ==================== */}
            {frame >= 238 && frame < 453 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-3.4, 0.2, -6.0]}
                />
                <WristCounterProp position={[-2.42, 2.1, -5.9]} text="9,412,377" />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair={null}
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.8}
                  position={[0.8, 0.2, -6.0]}
                />
                <WristCounterProp position={[1.78, 2.1, -5.9]} text="0" />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[4.7, 0.2, -6.0]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: SOCCER — SILENT CLAPPING ==================== */}
            {frame >= 902 && frame < 1055 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="run"
                  scale={0.85}
                  position={[-2.6, 0.2, -1.2]}
                  rotation={[0, 0.9, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[2.8, 0.2, 6.2]}
                  rotation={[0, Math.PI, 0]}
                />
                <WristCounterProp position={[1.82, 2.1, 6.3]} text="8" rotY={Math.PI} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={1.1}
                  position={[6.3, 0.2, 6.2]}
                  rotation={[0, Math.PI - 0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 7: MARKET — SHE ONLY WAVES ==================== */}
            {frame >= 1055 && frame < 1178 && (
              <>
                <MarketStallProp position={[-3.2, 0.2, -7.6]} color="#e03131" />
                <MarketStallProp position={[3.4, 0.2, -7.6]} color="#1971c2" />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="ohMy"
                  skinColor="#F2CCA8"
                  pose="point"
                  scale={0.85}
                  position={[-3.1, 0.2, -5.6]}
                  rotation={[0, 0.7, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={0.5}
                  position={[3.3, 0.2, -5.6]}
                  rotation={[0, -0.3, 0]}
                />
                <WristCounterProp position={[2.32, 2.1, -5.5]} text="8" />
              </>
            )}

            {/* ==================== SHOT 9: WALKING PAST HER HOUSE ==================== */}
            {frame >= 1353 && frame < 1451 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="walk"
                  scale={0.85}
                  position={[walkPastX, 0.2, -5.9]}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face={grandmaFace}
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[3.4, 0.2, -6.2]}
                />
                <WristCounterProp position={[2.42, 2.1, -6.1]} text="8" />
              </>
            )}

            {/* ==================== SHOT 16: FINALE — TALKING WITHOUT WORDS ==================== */}
            {frame >= 2441 && (
              <>
                {/* Knitting basket between them (physical prop) */}
                <mesh position={[0, 0.55, -5.4]} castShadow>
                  <cylinderGeometry args={[0.65, 0.5, 0.7, 12]} />
                  <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[2, 1]} bumpScale={0.08} roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.0, -5.4]} castShadow>
                  <sphereGeometry args={[0.36, 10, 10]} />
                  <NoiseMaterial kind="stucco" color="#e8590c" repeat={[2, 2]} bumpScale={0.06} roughness={0.9} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[-1.9, 0.2, -6.0]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={0.7}
                  position={[1.9, 0.2, -6.0]}
                  rotation={[0, -0.35, 0]}
                />
                <WristCounterProp position={[0.92, 2.1, -5.9]} text="0" />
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
