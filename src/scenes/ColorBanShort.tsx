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
import cuesData from '../data/color-ban-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {MayorsVault, SpinningGoldCoin} from '../locations/MayorsVault';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {PoseName} from '../animation/poses';

export const COLOR_BAN_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat ranges built exactly from src/data/color-ban-cues.json beatTimings.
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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** THE red balloon — the only saturated object in town while the ban stands.
 *  Emissive red sphere + thin string cylinder down to hand height, gentle bob. */
const BalloonProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.09 + position[0] * 1.7) * 0.14;
  return (
    <group position={position}>
      <mesh position={[0, bob, 0]} castShadow>
        <sphereGeometry args={[0.55, 18, 14]} />
        <meshStandardMaterial
          color="#e03131"
          emissive="#e03131"
          emissiveIntensity={0.55}
          roughness={0.32}
        />
      </mesh>
      {/* little knot under the balloon */}
      <mesh position={[0, -0.58 + bob, 0]} castShadow>
        <coneGeometry args={[0.12, 0.18, 8]} />
        <meshStandardMaterial color="#c92a2a" roughness={0.5} />
      </mesh>
      {/* string down to the holder's hand */}
      <mesh position={[0, -1.45 + bob * 0.5, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.75, 6]} />
        <meshStandardMaterial color="#ced4da" roughness={0.8} />
      </mesh>
    </group>
  );
};

/** Plain grey confiscation crate (desaturated grey materials only). */
const GreyCrateProp: React.FC<{
  position: [number, number, number];
  rotY?: number;
  scale?: number;
}> = ({position, rotY = 0, scale = 1}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.3, 1.3, 1.3]} />
      <NoiseMaterial kind="concrete" color="#868e96" repeat={[1, 1]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    <mesh position={[0, 1.36, 0]} castShadow>
      <boxGeometry args={[1.42, 0.14, 1.42]} />
      <NoiseMaterial kind="metal" color="#495057" repeat={[1, 1]} metalness={0.5} roughness={0.55} />
    </mesh>
  </group>
);

/** Bright confiscated cap — small red cylinder + squashed sphere dome + brim. */
const BrightCapProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow scale={[1, 0.5, 1]}>
      <sphereGeometry args={[0.37, 12, 10]} />
      <meshStandardMaterial color="#e03131" emissive="#e03131" emissiveIntensity={0.3} roughness={0.5} />
    </mesh>
    <mesh position={[0, -0.05, 0]} castShadow>
      <cylinderGeometry args={[0.37, 0.39, 0.14, 12]} />
      <meshStandardMaterial color="#c92a2a" roughness={0.55} />
    </mesh>
    <mesh position={[0, -0.1, 0.42]} castShadow>
      <boxGeometry args={[0.55, 0.06, 0.4]} />
      <meshStandardMaterial color="#c92a2a" roughness={0.55} />
    </mesh>
  </group>
);

const CRATE_COLORS = ['#e03131', '#1971c2', '#2f9e44', '#f08c00'];

/** Stack of confiscated-color crates inside the vault. Dim grey-lit until
 *  twist_1, then the edges flare (emissive 1.6) with colored point lights. */
const ColorCrateStack: React.FC<{
  position: [number, number, number];
  lit: boolean;
  seed?: number;
}> = ({position, lit, seed = 0}) => (
  <group position={position}>
    {[0, 1, 2].map((i) => {
      const c = CRATE_COLORS[(i + seed) % CRATE_COLORS.length];
      return (
        <mesh key={i} position={[(i % 2) * 0.12 - 0.06, 0.62 + i * 1.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 1.1, 1.25]} />
          <meshStandardMaterial
            color={lit ? c : '#5c636e'}
            emissive={c}
            emissiveIntensity={lit ? 1.6 : 0.1}
            roughness={0.6}
          />
        </mesh>
      );
    })}
    {lit && (
      <pointLight
        position={[0, 2.2, 1.2]}
        color={CRATE_COLORS[seed % CRATE_COLORS.length]}
        intensity={16}
        distance={9}
      />
    )}
  </group>
);

/** Vault-door key wheel (torus + spokes) that Rosa turns in climax_2. */
const KeyWheelProp: React.FC<{
  position: [number, number, number];
  spin: number;
}> = ({position, spin}) => (
  <group position={position} rotation={[0, 0.5, 0]}>
    <group rotation={[0, 0, spin]}>
      <mesh castShadow>
        <torusGeometry args={[0.72, 0.09, 10, 28]} />
        <NoiseMaterial kind="metal" color="#d9a441" metalness={0.8} roughness={0.28} />
      </mesh>
      {[0, 1, 2].map((s) => (
        <mesh key={s} rotation={[0, 0, (s * Math.PI) / 3]} castShadow>
          <boxGeometry args={[1.34, 0.13, 0.1]} />
          <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.82} roughness={0.24} />
        </mesh>
      ))}
      <mesh castShadow>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial color="#fff3bf" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  </group>
);

/** The Mayor's secret little painting: white canvas on an easel, five tiny
 *  colored blocks of paint and a tiny red balloon sphere. */
const PaintingProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {/* easel legs + crossbar */}
    <mesh position={[-0.55, 0.85, -0.12]} rotation={[0, 0, 0.16]} castShadow>
      <boxGeometry args={[0.12, 1.9, 0.12]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 2]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0.55, 0.85, -0.12]} rotation={[0, 0, -0.16]} castShadow>
      <boxGeometry args={[0.12, 1.9, 0.12]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 2]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.55, 0.05]} castShadow>
      <boxGeometry args={[1.5, 0.1, 0.16]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    {/* canvas */}
    <mesh position={[0, 1.55, 0]} castShadow>
      <boxGeometry args={[1.6, 1.2, 0.07]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.9} />
    </mesh>
    {/* five tiny colored paint blocks (abstract little boy scene) */}
    {[
      {p: [-0.45, 1.32, 0.07] as const, c: '#1971c2'},
      {p: [-0.45, 1.62, 0.07] as const, c: '#ffd43b'},
      {p: [-0.12, 1.28, 0.07] as const, c: '#2f9e44'},
      {p: [0.18, 1.3, 0.07] as const, c: '#2f9e44'},
      {p: [0.5, 1.85, 0.07] as const, c: '#74c0fc'},
    ].map((b, i) => (
      <mesh key={i} position={[b.p[0], b.p[1], b.p[2]]}>
        <boxGeometry args={[0.26, 0.26, 0.05]} />
        <meshStandardMaterial color={b.c} roughness={0.6} />
      </mesh>
    ))}
    {/* the painted red balloon */}
    <mesh position={[0.42, 1.78, 0.09]}>
      <sphereGeometry args={[0.14, 10, 10]} />
      <meshStandardMaterial color="#e03131" emissive="#e03131" emissiveIntensity={0.5} roughness={0.4} />
    </mesh>
  </group>
);

/** Small lone box hidden behind the crates; its lid swings open in twist_2. */
const SmallBoxProp: React.FC<{
  position: [number, number, number];
  openAmount: number;
}> = ({position, openAmount}) => (
  <group position={position}>
    <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.8, 1.0]} />
      <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[1, 1]} bumpScale={0.08} roughness={0.85} />
    </mesh>
    <group position={[0, 0.82, -0.5]} rotation={[openAmount * -1.85, 0, 0]}>
      <mesh position={[0, 0.05, 0.5]} castShadow>
        <boxGeometry args={[1.44, 0.12, 1.04]} />
        <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.08} roughness={0.85} />
      </mesh>
    </group>
    {/* warm glow spilling out once the lid lifts */}
    {openAmount > 0.05 && (
      <pointLight position={[0, 1.1, 0]} color="#ffd97d" intensity={openAmount * 12} distance={6} />
    )}
  </group>
);

/** One returning color for the finale: a bright orb on a little stand.
 *  `reveal` 0..1 scales it in — colors come back one by one. */
const ColorOrbProp: React.FC<{
  position: [number, number, number];
  color: string;
  reveal: number;
}> = ({position, color, reveal}) => {
  const s = Math.max(0.001, reveal);
  return (
    <group position={position}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 0.7, 8]} />
        <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
      </mesh>
      <group position={[0, 1.15, 0]} scale={[s, s, s]}>
        <mesh castShadow>
          <sphereGeometry args={[0.42, 14, 12]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} roughness={0.35} />
        </mesh>
        <pointLight color={color} intensity={reveal * 9} distance={7} />
      </group>
    </group>
  );
};

/**
 * 54-second 9:16 3D Roblox Short: "The Mayor Banned Color"
 *
 * Grey world is told with desaturated grey MATERIALS and grey outfit
 * variants only (no scene-wide post-processing): until twist_1 every
 * town character wears Dark_Suit_Jacket / Casual_GreyHoodie /
 * Security_Guard / Police_Dark / Office_RedTie and the single emissive
 * red balloon is the only saturated object on screen. Vault beats live
 * inside MayorsVault with dim color crates that flare at twist_1; in
 * the golden finale the colored outfits and props return one by one.
 *
 * - 15 beats, one hard-cut shot per beat, slow lerp camera move in every shot
 * - Active-speaker close-ups: hook_2 + stakes_3 (Mayor), twist_4 (Rosa), finale_2 (Max)
 * - Zero floating cards, badges, UI popups or Unicode emojis — captions only
 * - All characters spaced >= 2.6 units (>= 3.2 when moving/gesturing)
 */
export const ColorBanShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const climax2Mid = Math.floor((B.climax_2[0] + B.climax_2[1]) / 2);
  const inVault =
    (frame >= B.world_2[0] && frame < B.world_2[1]) ||
    (frame >= climax2Mid && frame < B.climax_2[1]) ||
    (frame >= B.twist_1[0] && frame < B.finale_1[0]);

  let mood: TownMood = 'day';
  if (frame >= B.world_1[0] && frame < B.world_2[0]) mood = 'night';
  else if (frame >= B.stakes_1[0] && frame < B.climax_1[0]) mood = 'night';
  else if (frame >= B.finale_1[0]) mood = 'golden';

  const tOf = (id: string) => clamp01((frame - B[id][0]) / (B[id][1] - B[id][0]));

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < B.hook_2[0]) {
    // 1. hook_1 — plaza wide push-in: Mayor on the steps, grey crowd below
    const t = tOf('hook_1');
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 5.2, t)],
      lookAt: [0, lerp(4.2, 3.6, t), -8.2],
      fov: 50,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2 — ACTIVE SPEAKER: Mayor medium close-up shouting the ban
    const t = tOf('hook_2');
    cam = {
      pos: [lerp(1.1, 0.4, t), 4.9, lerp(-2.6, -3.6, t)],
      lookAt: [0, 4.3, -10.4],
      fov: 44,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1 — night street: officer confiscates the bright cap
    const t = tOf('world_1');
    cam = {
      pos: [lerp(-2.2, -1.0, t), 4.3, lerp(3.4, 2.4, t)],
      lookAt: [-1.3, 3.0, -6.4],
      fov: 48,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2 — MayorsVault wide: dim crates of color, Rosa patrolling
    const t = tOf('world_2');
    cam = {
      pos: [lerp(-0.8, 0.8, t), lerp(6.0, 5.4, t), lerp(11.6, 10.6, t)],
      lookAt: [0, 2.7, -3.5],
      fov: 54,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1 — street: Rosa finds the girl behind the grey crates
    const t = tOf('stakes_1');
    cam = {
      pos: [lerp(0.2, 1.0, t), 4.4, lerp(3.6, 2.6, t)],
      lookAt: [0.8, 3.1, -6.1],
      fov: 48,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2 — close on the girl and the bobbing red balloon
    const t = tOf('stakes_2');
    cam = {
      pos: [lerp(1.6, 1.1, t), 4.2, lerp(0.6, -0.2, t)],
      lookAt: [0.9, 3.6, -6.0],
      fov: 45,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3 — ACTIVE SPEAKER: Mayor close-up, the noon order
    const t = tOf('stakes_3');
    cam = {
      pos: [lerp(-1.1, -0.4, t), 4.9, lerp(-2.4, -3.4, t)],
      lookAt: [0, 4.3, -10.4],
      fov: 44,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1 — noon plaza: grey crowd circle, Rosa center with balloon
    const t = tOf('climax_1');
    cam = {
      pos: [lerp(-1.2, 0.8, t), lerp(5.4, 4.8, t), lerp(7.6, 6.0, t)],
      lookAt: [0, 3.2, -6.2],
      fov: 50,
    };
  } else if (frame < B.twist_1[0]) {
    // 9. climax_2 — Rosa runs past the Mayor, hard cut mid-beat to the vault door
    if (frame < climax2Mid) {
      const t = clamp01((frame - B.climax_2[0]) / (climax2Mid - B.climax_2[0]));
      const rosaX = lerp(-4.5, 1.5, t);
      cam = {
        pos: [rosaX + 1.0, 4.2, lerp(1.8, 1.0, t)],
        lookAt: [rosaX, 3.2, -5.6],
        fov: 46,
      };
    } else {
      const t = clamp01((frame - climax2Mid) / (B.climax_2[1] - climax2Mid));
      cam = {
        pos: [lerp(1.5, 0.8, t), lerp(5.5, 5.0, t), lerp(1.0, 0.2, t)],
        lookAt: [-4.8, 2.4, -7.8],
        fov: 50,
      };
    }
  } else if (frame < B.twist_2[0]) {
    // 10. twist_1 — vault interior: crates flare, color floods back in
    const t = tOf('twist_1');
    cam = {
      pos: [lerp(-0.6, 0.6, t), lerp(5.6, 5.0, t), lerp(11.2, 10.0, t)],
      lookAt: [0, 2.8, -1.5],
      fov: 52,
    };
  } else if (frame < B.twist_3[0]) {
    // 11. twist_2 — Rosa at the small lone box behind the crates, lid opens
    const t = tOf('twist_2');
    cam = {
      pos: [lerp(3.6, 2.8, t), 3.9, lerp(2.2, 1.4, t)],
      lookAt: [0, 1.9, -2.6],
      fov: 47,
    };
  } else if (frame < B.twist_4[0]) {
    // 12. twist_3 — close on the tiny painting inside the box area
    const t = tOf('twist_3');
    cam = {
      pos: [lerp(1.0, 0.5, t), lerp(3.4, 3.0, t), lerp(0.6, -0.2, t)],
      lookAt: [0, 1.8, -3.2],
      fov: 44,
    };
  } else if (frame < B.finale_1[0]) {
    // 13. twist_4 — vault two-shot, ACTIVE SPEAKER Rosa facing the Mayor
    const t = tOf('twist_4');
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.2, lerp(7.2, 6.2, t)],
      lookAt: [-0.9, 3.4, 0.8],
      fov: 45,
    };
  } else if (frame < B.finale_2[0]) {
    // 14. finale_1 — golden plaza: the Mayor repeals the law, colors return
    const t = tOf('finale_1');
    cam = {
      pos: [lerp(-1.4, 0.8, t), lerp(5.6, 5.0, t), lerp(8.0, 6.0, t)],
      lookAt: [0, lerp(4.0, 3.6, t), -8.0],
      fov: 50,
    };
  } else {
    // 15. finale_2 — ACTIVE SPEAKER: Max close-up, girl + balloon behind
    const t = tOf('finale_2');
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.3, lerp(1.6, 0.8, t)],
      lookAt: [0, 3.7, -5.6],
      fov: 44,
    };
  }

  // ---- dynamic transforms ----
  // world_1: the bright cap arcs from the kid's head into the grey crate
  const capT = tOf('world_1');
  const capPos: [number, number, number] = [
    lerp(0.3, -1.3, capT),
    lerp(4.15, 1.6, capT) + Math.sin(capT * Math.PI) * 0.8,
    lerp(-6.2, -7.0, capT),
  ];
  // climax_2: Rosa's run across the plaza (first half of the beat)
  const runT = clamp01((frame - B.climax_2[0]) / Math.max(1, climax2Mid - B.climax_2[0]));
  const rosaRunX = lerp(-4.5, 1.5, runT);
  const rosaRunPose: PoseName = runT < 0.92 ? 'run' : 'point';
  // climax_2: key wheel spin (second half of the beat)
  const wheelT = clamp01((frame - climax2Mid) / Math.max(1, B.climax_2[1] - climax2Mid));
  // twist_1: Rosa and the Mayor enter the flaring vault
  const enterT = tOf('twist_1');
  const rosaEnterX = lerp(-5.4, -2.7, enterT);
  const mayorEnterX = lerp(5.4, 2.7, enterT);
  // twist_2: the small box lid swings open across the beat
  const lidOpen = tOf('twist_2');
  // world_2: Rosa patrols the vault aisle
  const rosaPatrolX = lerp(-2.6, 2.6, tOf('world_2'));
  // finale_1: the Mayor cries first, then points (the repeal) at mid-beat
  const finale1Mid = (B.finale_1[0] + B.finale_1[1]) / 2;
  const mayorRepealed = frame >= finale1Mid;
  // finale: colored orbs return one by one across finale_1, then stay
  const orbReveal = (i: number) => {
    if (frame >= B.finale_2[0]) return 1;
    if (frame < B.finale_1[0]) return 0;
    return clamp01(tOf('finale_1') * 3 - i);
  };
  const cratesLit = frame >= B.twist_1[0];

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/color-ban.wav')} />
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

        {inVault ? (
          <>
            <MayorsVault />

            {/* Confiscated-color crates (dim until twist_1, then flaring) */}
            <ColorCrateStack position={[-2.7, 0, 4.6]} lit={cratesLit} seed={0} />
            <ColorCrateStack position={[2.7, 0, 4.6]} lit={cratesLit} seed={1} />
            <ColorCrateStack position={[-2.7, 0, -1.4]} lit={cratesLit} seed={2} />
            <ColorCrateStack position={[2.7, 0, -1.4]} lit={cratesLit} seed={3} />
            <SpinningGoldCoin position={[-4.4, 2.4, -5.4]} scale={0.85} phase={0.4} />
            <SpinningGoldCoin position={[4.4, 2.4, -5.4]} scale={0.85} phase={1.9} />

            {/* 4. world_2 — Rosa patrolling the dark vault aisle */}
            {frame >= B.world_2[0] && frame < B.world_2[1] && (
              <RobloxSeedCharacter
                outfit="Police_Blue"
                hair="Cute_Girl"
                face="hmph"
                skinColor="#F5DEC9"
                pose="walk"
                position={[rosaPatrolX, 0, 2.0]}
                rotation={[0, Math.PI / 2 - 0.25, 0]}
              />
            )}

            {/* 9b. climax_2 (vault half) — Rosa at the vault door, turning the key wheel */}
            {frame >= climax2Mid && frame < B.climax_2[1] && (
              <>
                <KeyWheelProp position={[-5.9, 2.3, -8.4]} spin={-wheelT * 4.2} />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="point"
                  position={[-4.4, 0, -6.9]}
                  rotation={[0, -0.7, 0]}
                />
              </>
            )}

            {/* 10. twist_1 — crates flare; Rosa and the Mayor rush in */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="woah"
                  skinColor="#F5DEC9"
                  pose="shocked"
                  position={[rosaEnterX, 0, 1.8]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="shocked"
                  position={[mayorEnterX, 0, 1.8]}
                  rotation={[0, -0.4, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}

            {/* 11. twist_2 — Rosa opens the small lone box behind the crates */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <SmallBoxProp position={[0, 0, -3.2]} openAmount={lidOpen} />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="confused"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0, -0.3]}
                  rotation={[0.14, Math.PI, 0]}
                />
              </>
            )}

            {/* 12. twist_3 — close on the painting inside the opened box area */}
            {frame >= B.twist_3[0] && frame < B.twist_4[0] && (
              <>
                <PaintingProp position={[0, 0, -3.2]} />
                <SmallBoxProp position={[2.1, 0, -2.5]} openAmount={1} />
              </>
            )}

            {/* 13. twist_4 — ACTIVE SPEAKER: Rosa tells the Mayor the truth */}
            {frame >= B.twist_4[0] && frame < B.finale_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-1.8, 0, 0.8]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="shocked"
                  position={[1.8, 0, 0.8]}
                  rotation={[0, -0.5, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== 1-2. HOOK — THE BAN IS ANNOUNCED ==================== */}
            {frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face={frame < B.hook_2[0] ? 'smug' : 'angry'}
                  skinColor="#F5DEC9"
                  pose={frame < B.hook_2[0] ? 'talk' : 'point'}
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Dark"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-3.4, 0.2, -7.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Dark"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#D9A173"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[3.4, 0.2, -7.6]}
                  rotation={[0, -0.25, 0]}
                />
                {/* grey crowd on the street row (hook_1 only) */}
                {frame < B.hook_2[0] && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Dark_Suit_Jacket"
                      hair="Black_Messy_Anime"
                      face="neutral"
                      skinColor="#F5DEC9"
                      pose="idle"
                      position={[-3.8, 0.2, -5.6]}
                      rotation={[0, 0.2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Casual_GreyHoodie"
                      hair="Bacon_Brown"
                      face="neutral"
                      skinColor="#E6B891"
                      pose="idle"
                      phaseOffset={0.8}
                      position={[0, 0.2, -5.6]}
                    />
                    <RobloxSeedCharacter
                      outfit="Security_Guard"
                      hair="Blonde"
                      face="hmph"
                      skinColor="#D9A173"
                      pose="idle"
                      phaseOffset={1.4}
                      position={[3.8, 0.2, -5.6]}
                      rotation={[0, -0.2, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== 3. WORLD — CONFISCATION ON THE NIGHT STREET ==================== */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#E6B891"
                  pose="point"
                  position={[-2.9, 0.2, -6.2]}
                  rotation={[0, 0.45, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose="shocked"
                  phaseOffset={0.6}
                  position={[0.3, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <GreyCrateProp position={[-1.3, 0.2, -7.1]} rotY={0.3} />
                <BrightCapProp position={capPos} />
              </>
            )}

            {/* ==================== 5-6. STAKES — ROSA FINDS THE GIRL AND THE BALLOON ==================== */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <GreyCrateProp position={[0.6, 0.2, -7.2]} rotY={0.2} />
                <GreyCrateProp position={[1.9, 0.2, -7.5]} rotY={-0.35} scale={0.85} />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="point"
                  position={[-1.8, 0.2, -5.8]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="scared"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[3.4, 0.2, -6.4]}
                  rotation={[0, -0.25, 0]}
                />
                <BalloonProp position={[3.4, 4.6, -6.4]} />
              </>
            )}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="woah"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0.9, 0.2, -6.0]}
                  rotation={[0, -0.15, 0]}
                />
                <BalloonProp position={[0.9, 4.6, -6.0]} />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="shocked"
                  phaseOffset={0.4}
                  position={[-2.7, 0.2, -6.0]}
                  rotation={[0, 0.3, 0]}
                />
              </>
            )}

            {/* ==================== 7. STAKES — THE MAYOR'S NOON ORDER ==================== */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="angry"
                  skinColor="#F5DEC9"
                  pose="point"
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Dark"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-3.4, 0.2, -7.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Dark"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#D9A173"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[3.4, 0.2, -7.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* ==================== 8. CLIMAX — NOON IN THE PLAZA ==================== */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="neutral"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                />
                <BalloonProp position={[0, 4.6, -5.6]} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="scared"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[3.4, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={1.6}
                  position={[3.8, 0.2, -8.8]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* ==================== 9a. CLIMAX — ROSA RUNS (town half) ==================== */}
            {frame >= B.climax_2[0] && frame < climax2Mid && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="angry"
                  skinColor="#F5DEC9"
                  pose="point"
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose={rosaRunPose}
                  position={[rosaRunX, 0.2, -5.6]}
                  rotation={[0, runT < 0.92 ? Math.PI / 2 - 0.2 : 0.3, 0]}
                />
                <BalloonProp position={[rosaRunX, 4.6, -5.6]} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="scared"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[-4.2, 0.2, -9.2]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* ==================== 14-15. FINALE — COLOR COMES BACK ==================== */}
            {frame >= B.finale_1[0] && (
              <>
                {/* colored orbs return one by one along the street */}
                <ColorOrbProp position={[-2.4, 0.2, -7.4]} color="#e03131" reveal={orbReveal(0)} />
                <ColorOrbProp position={[0, 0.2, -7.7]} color="#1971c2" reveal={orbReveal(1)} />
                <ColorOrbProp position={[2.4, 0.2, -7.4]} color="#f08c00" reveal={orbReveal(2)} />

                {frame < B.finale_2[0] ? (
                  <>
                    <RobloxSeedCharacter
                      outfit="Mayor_Tuxedo"
                      hair="Bacon_Brown"
                      face={mayorRepealed ? 'calmSmile' : 'crying'}
                      skinColor="#F5DEC9"
                      pose={mayorRepealed ? 'point' : 'idle'}
                      position={[0, 1.0, -10.4]}
                    />
                    <RobloxSeedCharacter
                      outfit="Chef_Checkered"
                      hair="Brown_Floof"
                      face="laugh"
                      skinColor="#C68659"
                      pose="wave"
                      position={[-3.8, 0.2, -5.6]}
                      rotation={[0, 0.3, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="bigSmile"
                      skinColor="#F2CCA8"
                      pose="wave"
                      phaseOffset={0.6}
                      position={[0, 0.2, -5.6]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="happy"
                      skinColor="#F5DEC9"
                      pose="wave"
                      phaseOffset={1.2}
                      position={[3.8, 0.2, -5.6]}
                      rotation={[0, -0.3, 0]}
                    />
                    <BalloonProp position={[3.8, 4.6, -5.6]} />
                  </>
                ) : (
                  <>
                    {/* ACTIVE SPEAKER: Max, with the girl and her balloon behind him */}
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="bigSmile"
                      skinColor="#F2CCA8"
                      pose="talk"
                      position={[0, 0.2, -5.6]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="happy"
                      skinColor="#F5DEC9"
                      pose="wave"
                      phaseOffset={0.7}
                      position={[3.6, 0.2, -9.2]}
                      rotation={[0, -0.3, 0]}
                    />
                    <BalloonProp position={[3.6, 4.6, -9.2]} />
                  </>
                )}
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
