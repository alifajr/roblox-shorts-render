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
import cuesData from '../data/midnight-coins-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const MIDNIGHT_COINS_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/midnight-coins-cues.json
// (beatTimings: id, startFrame, endFrame — one hard-cut shot per beat).
const B: Record<string, readonly [number, number]> = {};
for (const b of cuesData.beatTimings) B[b.id] = [b.startFrame, b.endFrame];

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

/** Single gold coin (physical 3D prop) — upright disc spinning slowly like a pickup. */
const CoinProp: React.FC<{
  position: [number, number, number];
  phase?: number;
  scale?: number;
  opacity?: number;
}> = ({position, phase = 0, scale = 1, opacity = 1}) => {
  const frame = useCurrentFrame();
  const spin = frame * 0.06 + phase;
  return (
    <group position={position} rotation={[0, spin, 0]} scale={scale}>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.09, 18]} />
        <meshStandardMaterial
          color="#ffd43b"
          emissive="#f5c542"
          emissiveIntensity={0.45}
          metalness={0.65}
          roughness={0.3}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </mesh>
    </group>
  );
};

/** Glass savings jar (physical 3D prop) — gold coin stack inside, height driven by `fill` 0..1. */
const JarProp: React.FC<{
  position: [number, number, number];
  fill: number;
  rotation?: [number, number, number];
}> = ({position, fill, rotation = [0, 0, 0]}) => {
  const f = Math.max(0, Math.min(1, fill));
  return (
    <group position={position} rotation={rotation}>
      {f > 0.01 && (
        <mesh position={[0, 0.14 + (f * 1.12) / 2, 0]} castShadow>
          <cylinderGeometry args={[0.46, 0.46, f * 1.12, 14]} />
          <meshStandardMaterial
            color="#f5c542"
            emissive="#f5c542"
            emissiveIntensity={0.18}
            metalness={0.6}
            roughness={0.35}
          />
        </mesh>
      )}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.58, 0.52, 1.5, 14]} />
        <meshStandardMaterial color="#d3f9ff" roughness={0.15} transparent opacity={0.32} />
      </mesh>
      <mesh position={[0, 1.58, 0]} castShadow>
        <cylinderGeometry args={[0.6, 0.6, 0.12, 14]} />
        <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.56, 0.6, 0.08, 14]} />
        <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
};

/** Loaf of bread (physical 3D prop) — rounded brown box loaf. */
const BreadProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.2, 0]} castShadow>
      <boxGeometry args={[0.95, 0.4, 0.6]} />
      <NoiseMaterial kind="stucco" color="#b07d3a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.38, 0]} scale={[1, 0.55, 0.65]} castShadow>
      <sphereGeometry args={[0.48, 12, 10]} />
      <meshStandardMaterial color="#d29a4a" roughness={0.8} />
    </mesh>
  </group>
);

/** Medicine bottle (physical 3D prop) — small white cylinder with a red cap. */
const MedicineBottleProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.26, 0]} castShadow>
      <cylinderGeometry args={[0.17, 0.17, 0.52, 12]} />
      <meshStandardMaterial color="#f8f9fa" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.6, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.18, 0.16, 12]} />
      <meshStandardMaterial color="#e03131" roughness={0.45} />
    </mesh>
  </group>
);

/** Pile of gold coins (physical 3D prop) — stacked flat discs; `big` makes it overflow. */
const CoinPileProp: React.FC<{position: [number, number, number]; big?: boolean}> = ({
  position,
  big = false,
}) => {
  const coins: Array<[number, number, number, number]> = big
    ? [
        [0, 0.05, 0, 1.5],
        [0.4, 0.05, 0.3, 1.3],
        [-0.45, 0.05, 0.25, 1.25],
        [0.1, 0.05, -0.45, 1.2],
        [-0.2, 0.05, -0.3, 1.15],
        [0, 0.22, 0, 1.25],
        [0.3, 0.22, -0.15, 1.05],
        [-0.3, 0.22, 0.1, 1.0],
        [0, 0.4, 0, 0.95],
        [0.15, 0.56, 0.05, 0.7],
        [0, 0.72, 0, 0.5],
      ]
    : [
        [0, 0.05, 0, 1.2],
        [0.35, 0.05, 0.2, 1.0],
        [-0.35, 0.05, 0.15, 0.95],
        [0, 0.2, 0, 0.9],
        [0.1, 0.34, 0, 0.6],
      ];
  return (
    <group position={position}>
      {coins.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} scale={s} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.09, 16]} />
          <meshStandardMaterial
            color="#ffd43b"
            emissive="#f5c542"
            emissiveIntensity={0.3}
            metalness={0.65}
            roughness={0.32}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Broom (physical 3D prop) — long stick handle + box bristles, leaning as if mid-sweep. */
const BroomProp: React.FC<{position: [number, number, number]; rotZ?: number}> = ({
  position,
  rotZ = -0.38,
}) => (
  <group position={position} rotation={[0, 0, rotZ]}>
    <mesh position={[0, 1.45, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 2.7, 8]} />
      <NoiseMaterial kind="wood" color="#8c5a32" repeat={[1, 2]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.18, 0]} castShadow>
      <boxGeometry args={[0.72, 0.42, 0.26]} />
      <NoiseMaterial kind="stucco" color="#e9c46a" repeat={[2, 1]} bumpScale={0.07} roughness={0.9} />
    </mesh>
  </group>
);

/** Simple wooden bed with pillow & blanket (physical 3D prop, adapted from SleepLawShort). */
const SimpleBedProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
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
      <NoiseMaterial kind="stucco" color="#4dabf7" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

// Character locks (kit catalog):
// Max — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Baker — Chef_Checkered + Brown_Floof, skin #C68659
// Doctor Vale — Doctor_LabCoat + Black_Messy_Anime, skin #F5DEC9
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const BAKER = {
  outfit: 'Chef_Checkered',
  hair: 'Brown_Floof',
  skinColor: '#C68659',
} as const;
const DOCTOR = {
  outfit: 'Doctor_LabCoat',
  hair: 'Black_Messy_Anime',
  skinColor: '#F5DEC9',
} as const;

/**
 * 57.6-second 9:16 3D Roblox Short: "The Midnight Coins"
 *
 * Rule: every coin you save vanishes at midnight; every coin you spend
 * returns by morning — and coins spent on others come back double.
 * The tension meter is physical: the glass jar on screen fills, melts
 * away, and finally overflows.
 *
 * - 16 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/midnight-coins.wav + src/data/midnight-coins-cues.json)
 * - Zero floating cards, badges, UI popups, or Unicode emojis — ONLY clean
 *   <ShortsHUD /> captions; all story props are physical 3D meshes
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 * - Active-speaker close-ups: baker on world_3 and twist_1, Max on finale_2
 */
export const MidnightCoinsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor =
    (frame >= B.stakes_1[0] && frame < B.stakes_2[0]) ||
    (frame >= B.stakes_3[0] && frame < B.climax_2[0]) ||
    (frame >= B.twist_3[0] && frame < B.finale_1[0]);

  let mood: TownMood = 'day';
  if (frame >= B.finale_1[0]) mood = 'golden';
  else if (
    (frame >= B.stakes_3[0] && frame < B.climax_2[0]) ||
    (frame >= B.twist_3[0] && frame < B.finale_1[0])
  )
    mood = 'night';

  // --- Dynamic prop / character motion -------------------------------------
  // hook_2: the spent coin arcs from Max's hand to the shopkeeper's hand
  const arcT = Math.max(0, Math.min(1, (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0])));
  const arcCoinPos: [number, number, number] = [
    lerp(-11.9, -13.7, arcT),
    2.4 + Math.sin(arcT * Math.PI) * 0.85,
    -5.6,
  ];

  // stakes_2: the jar fills up as Max earns — fill rises 0.3 -> 0.9 across the beat
  const stakes2T = Math.max(0, Math.min(1, (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0])));
  const stakes2Fill = lerp(0.3, 0.9, stakes2T);
  const sweepTilt = -0.12 + Math.sin(frame * 0.09) * 0.05;

  // stakes_3: at 70% of the beat the saved coins rise out of the jar and fade
  const meltStart = B.stakes_3[0] + (B.stakes_3[1] - B.stakes_3[0]) * 0.7;
  const meltT = interpolate(frame, [meltStart, B.stakes_3[1]], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // climax_3: Max runs toward the baker; four coins circle his hand
  const runT = Math.max(0, Math.min(1, (frame - B.climax_3[0]) / (B.climax_3[1] - B.climax_3[0])));
  const runX = lerp(-9.5, -4.6, runT);
  const maxRunPose: PoseName = runT < 0.88 ? 'run' : 'point';

  const bakerSpeakFace: FaceId = 'calmSmile';

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 4.4, -10.2], fov: 54};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Plaza day — wide push-in on Max on the City Hall steps, full jar sparkling
    const t = (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0]);
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 4.6, t)],
      lookAt: [0, lerp(4.4, 4.0, t), -10.3],
      fov: 48,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Morning street — Max spends a coin to the shopkeeper (north sidewalk)
    const t = (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]);
    cam = {
      pos: [lerp(-13.6, -12.6, t), 4.2, lerp(3.4, 2.4, t)],
      lookAt: [-12.8, 3.0, -6.2],
      fov: 50,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Three shopkeepers along the north sidewalk exchanging coins
    const t = (frame - B.world_1[0]) / (B.world_1[1] - B.world_1[0]);
    cam = {
      pos: [lerp(-15.6, -13.2, t), 4.8, lerp(6.6, 5.6, t)],
      lookAt: [-14.0, 3.0, -6.2],
      fov: 52,
    };
  } else if (frame < B.world_3[0]) {
    // 4. world_2: Baker hands bread to a kid at the north sidewalk, coin pile beside him
    const t = (frame - B.world_2[0]) / (B.world_2[1] - B.world_2[0]);
    cam = {
      pos: [lerp(-13.6, -12.9, t), 4.2, lerp(2.6, 1.6, t)],
      lookAt: [-12.7, 3.2, -6.2],
      fov: 48,
    };
  } else if (frame < B.stakes_1[0]) {
    // 5. world_3: ACTIVE SPEAKER — Baker medium close-up ("Coins are like kindness, kid...")
    const t = (frame - B.world_3[0]) / (B.world_3[1] - B.world_3[0]);
    cam = {
      pos: [lerp(-13.7, -14.1, t), 4.1, lerp(1.2, 0.4, t)],
      lookAt: [-14.5, 3.6, -6.2],
      fov: 45,
    };
  } else if (frame < B.stakes_2[0]) {
    // 6. stakes_1: INDOOR — Max alone with the empty jar, determined
    const t = (frame - B.stakes_1[0]) / (B.stakes_1[1] - B.stakes_1[0]);
    cam = {
      pos: [lerp(0.6, 0.1, t), 4.0, lerp(3.2, 2.2, t)],
      lookAt: [0, 3.3, -4.5],
      fov: 45,
    };
  } else if (frame < B.stakes_3[0]) {
    // 7. stakes_2: Street — Max sweeping, jar beside him filling coin by coin
    const t = (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0]);
    cam = {
      pos: [lerp(-4.6, -2.0, t), 4.2, lerp(3.2, 2.2, t)],
      lookAt: [-2.9, 3.0, -6.0],
      fov: 48,
    };
  } else if (frame < B.climax_1[0]) {
    // 8. stakes_3: INDOOR night — Max seated guarding the full jar; the coins melt away
    const t = (frame - B.stakes_3[0]) / (B.stakes_3[1] - B.stakes_3[0]);
    cam = {
      pos: [lerp(-0.8, -0.2, t), 4.0, lerp(4.6, 3.6, t)],
      lookAt: [0, 3.0, -4.5],
      fov: 48,
    };
  } else if (frame < B.climax_2[0]) {
    // 9. climax_1: INDOOR night — Max crying over the empty, tipped-over jar
    const t = (frame - B.climax_1[0]) / (B.climax_1[1] - B.climax_1[0]);
    cam = {
      pos: [lerp(0.8, 0.2, t), 4.0, lerp(3.0, 2.0, t)],
      lookAt: [0, 3.3, -4.5],
      fov: 45,
    };
  } else if (frame < B.climax_3[0]) {
    // 10. climax_2: Morning street — the baker's coin pile overflowing, baker beaming
    const t = (frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]);
    cam = {
      pos: [lerp(-15.6, -14.2, t), 4.4, lerp(3.2, 2.2, t)],
      lookAt: [-14.0, 3.2, -6.2],
      fov: 48,
    };
  } else if (frame < B.twist_1[0]) {
    // 11. climax_3: Tracking shot — Max runs to the baker with his last four coins
    cam = {
      pos: [runX + 1.3, 4.0, lerp(2.4, 1.6, runT)],
      lookAt: [runX, 3.1, -6.0],
      fov: 46,
    };
  } else if (frame < B.twist_2[0]) {
    // 12. twist_1: ACTIVE SPEAKER — Baker medium close-up ("Buy it for the lady who has none")
    const t = (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]);
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.1, lerp(0.9, 0.1, t)],
      lookAt: [0, 3.6, -6.0],
      fov: 45,
    };
  } else if (frame < B.twist_3[0]) {
    // 13. twist_2: Street — Max hands bread to a lady and a kid; his hands end empty
    const t = (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0]);
    cam = {
      pos: [lerp(-1.0, 0.6, t), 4.2, lerp(6.4, 5.2, t)],
      lookAt: [0, 3.0, -5.8],
      fov: 52,
    };
  } else if (frame < B.finale_1[0]) {
    // 14. twist_3: INDOOR night — bed; eight coins pop in one by one above the pillow
    const t = (frame - B.twist_3[0]) / (B.twist_3[1] - B.twist_3[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.2, lerp(3.6, 2.6, t)],
      lookAt: [0, 2.9, -4.8],
      fov: 46,
    };
  } else if (frame < B.finale_2[0]) {
    // 15. finale_1: Golden plaza — Max buys the medicine bottle from the doctor at the steps
    const t = (frame - B.finale_1[0]) / (B.finale_1[1] - B.finale_1[0]);
    cam = {
      pos: [lerp(-1.2, 0.4, t), lerp(5.4, 5.0, t), lerp(6.2, 5.0, t)],
      lookAt: [0, lerp(3.9, 3.6, t), -10.0],
      fov: 50,
    };
  } else {
    // 16. finale_2: ACTIVE SPEAKER — Max medium close-up, empty jar upside down, big smile
    const t = (frame - B.finale_2[0]) / Math.max(1, MIDNIGHT_COINS_DURATION - B.finale_2[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.7, lerp(-3.2, -4.0, t)],
      lookAt: [0, 4.2, -10.4],
      fov: 44,
    };
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/midnight-coins.wav')} />
      {/* User's requested background track from public/song/ */}
      <Audio src={staticFile('song/TEMPOREX - Numbers-(147k).mp3')} volume={0.18} loop />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {isIndoor ? (
          <>
            <IndoorLoungeCorner />

            {/* 6. stakes_1: Max with the empty jar, determined to save 100 coins */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="hmph"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[0, 0.05, -4.5]}
                  rotation={[0, 0.1, 0]}
                />
                <JarProp position={[1.05, 0.05, -3.7]} fill={0} />
              </>
            )}

            {/* 8. stakes_3: Max seated guarding the full jar — at midnight the coins melt into light */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face={meltT > 0 ? 'shocked' : 'hmph'}
                  skinColor={MAX.skinColor}
                  pose="sit"
                  position={[0, 0.05, -4.5]}
                  rotation={[0, 0, 0]}
                />
                <JarProp position={[0, 0.05, -3.1]} fill={1 - meltT} />
                {meltT > 0 &&
                  [0, 1, 2, 3, 4].map((i) => (
                    <CoinProp
                      key={i}
                      position={[
                        -0.55 + i * 0.28,
                        1.9 + meltT * 2.3 + (i % 2) * 0.22,
                        -3.1 + Math.cos(i * 1.9) * 0.22,
                      ]}
                      phase={i * 1.3}
                      scale={0.85}
                      opacity={1 - meltT}
                    />
                  ))}
              </>
            )}

            {/* 9. climax_1: Max crying into the empty jar, tipped over on its side */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="crying"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[0, 0.05, -4.5]}
                  rotation={[0, 0.15, 0]}
                />
                <JarProp position={[1.25, 0.62, -3.7]} fill={0} rotation={[0, 0, Math.PI / 2]} />
              </>
            )}

            {/* 14. twist_3: The bed — eight coins chime in under the pillow, one by one */}
            {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
              <>
                <SimpleBedProp position={[0, 0.05, -4.5]} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="closedSmile"
                  skinColor={MAX.skinColor}
                  pose="sit"
                  position={[0.85, 0.95, -4.5]}
                  rotation={[0, -Math.PI / 2, 0]}
                />
                {[0, 1, 2, 3, 4, 5, 6, 7].map(
                  (i) =>
                    frame >= B.twist_3[0] + i * 12 && (
                      <CoinProp
                        key={i}
                        position={[-1.55, 2.5 + (i % 2) * 0.2, -4.5 + (i - 3.5) * 0.3]}
                        phase={i * 0.9}
                        scale={0.9}
                      />
                    ),
                )}
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Max on the City Hall steps with his jar (fill 0.8), coins sparkling */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <JarProp position={[1.35, 1.0, -9.8]} fill={0.8} />
                <CoinProp position={[-1.3, 2.1, -9.6]} phase={0.2} />
                <CoinProp position={[0.3, 2.7, -9.2]} phase={1.4} scale={0.85} />
                <CoinProp position={[2.1, 2.0, -10.3]} phase={2.6} scale={0.9} />
              </>
            )}

            {/* 2. hook_2: Max spends a coin — it arcs hand to hand to the shopkeeper */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Black_Messy_Anime"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[-11.1, 0.2, -6.2]}
                  rotation={[0, -0.35, 0]}
                />
                <CoinProp position={arcCoinPos} phase={0.5} />
              </>
            )}

            {/* 3. world_1: Three shopkeepers exchanging coins all along the north sidewalk */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Black_Messy_Anime"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-17.5, 0.2, -6.2]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Bacon_Brown"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="talk"
                  phaseOffset={0.7}
                  position={[-14.0, 0.2, -6.2]}
                  rotation={[0, -0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Blonde"
                  face="happy"
                  skinColor="#C68659"
                  pose="talk"
                  phaseOffset={1.3}
                  position={[-10.5, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <CoinProp
                  position={[-15.75 + Math.sin(frame * 0.07) * 0.5, 2.4, -5.7]}
                  phase={0.4}
                />
                <CoinProp
                  position={[-12.25 + Math.sin(frame * 0.07 + 2.1) * 0.5, 2.4, -5.7]}
                  phase={1.8}
                />
              </>
            )}

            {/* 4. world_2: The baker hands bread to a kid — a coin pile sits beside him */}
            {frame >= B.world_2[0] && frame < B.world_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face="bigSmile"
                  skinColor={BAKER.skinColor}
                  pose="talk"
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.35, 0]}
                />
                <BreadProp position={[-12.75, 1.55, -5.9]} rotY={0.3} />
                <CoinPileProp position={[-15.9, 0.2, -5.1]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[-11.0, 0.2, -6.2]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* 5. world_3: ACTIVE SPEAKER — Baker close-up, bread in hand */}
            {frame >= B.world_3[0] && frame < B.stakes_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face={bakerSpeakFace}
                  skinColor={BAKER.skinColor}
                  pose="talk"
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
                <BreadProp position={[-13.6, 1.55, -5.8]} rotY={0.4} />
                <CoinPileProp position={[-15.9, 0.2, -5.1]} />
              </>
            )}

            {/* 7. stakes_2: Max sweeping the street, the jar beside him filling up */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-2.9, 0.2, -6.0]}
                  rotation={[sweepTilt, 0.15, 0]}
                />
                <BroomProp position={[-2.0, 0.2, -5.3]} />
                <JarProp position={[-4.3, 0.2, -5.2]} fill={stakes2Fill} />
              </>
            )}

            {/* 10. climax_2: The baker's till overflows every morning — big coin pile */}
            {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face="bigSmile"
                  skinColor={BAKER.skinColor}
                  pose="wave"
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.25, 0]}
                />
                <CoinPileProp position={[-13.1, 0.2, -5.3]} big />
              </>
            )}

            {/* 11. climax_3: Max runs to the baker, his last four coins circling his hand */}
            {frame >= B.climax_3[0] && frame < B.twist_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose={maxRunPose}
                  position={[runX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                {[0, 1, 2, 3].map((i) => {
                  const a = frame * 0.16 + i * (Math.PI / 2);
                  return (
                    <CoinProp
                      key={i}
                      position={[
                        runX + Math.cos(a) * 0.75,
                        2.35 + Math.sin(a * 1.7) * 0.22,
                        -5.45 + Math.sin(a) * 0.55,
                      ]}
                      phase={i * 1.1}
                      scale={0.8}
                    />
                  );
                })}
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face="calmSmile"
                  skinColor={BAKER.skinColor}
                  pose="idle"
                  phaseOffset={0.4}
                  position={[0.6, 0.2, -6.0]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* 12. twist_1: ACTIVE SPEAKER — Baker close-up; Max listens beside him */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face={bakerSpeakFace}
                  skinColor={BAKER.skinColor}
                  pose="talk"
                  position={[0, 0.2, -6.0]}
                  rotation={[0, -0.15, 0]}
                />
                <BreadProp position={[0.95, 1.55, -5.7]} rotY={-0.3} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-3.6, 0.2, -6.0]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* 13. twist_2: Max gives bread away to the whole street — hands empty after */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[-3.4, 0.2, -5.8]}
                  rotation={[0, 0.35, 0]}
                />
                <BreadProp position={[-1.7, 1.55, -5.5]} rotY={0.2} />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0.2, -5.8]}
                  rotation={[0, -0.2, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={0.8}
                  position={[3.4, 0.2, -5.8]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* 15. finale_1: Golden plaza — Max buys Mom's medicine; the jar is full beside him */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[-1.9, 1.0, -10.4]}
                  rotation={[0, 0.3, 0]}
                />
                <JarProp position={[-3.2, 1.0, -9.8]} fill={1} />
                <MedicineBottleProp position={[0, 1.3, -10.0]} />
                <RobloxSeedCharacter
                  outfit={DOCTOR.outfit}
                  hair={DOCTOR.hair}
                  face="calmSmile"
                  skinColor={DOCTOR.skinColor}
                  pose="talk"
                  phaseOffset={0.3}
                  position={[1.9, 1.0, -10.4]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* 16. finale_2: ACTIVE SPEAKER — Max close-up holding the empty jar upside down */}
            {frame >= B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <JarProp position={[1.15, 2.7, -9.9]} fill={0} rotation={[0, 0, Math.PI]} />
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
