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
import cuesData from '../data/lantern-law-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const LANTERN_LAW_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/lantern-law-cues.json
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

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Handheld lantern (physical 3D prop) — small metal box frame + top handle,
 * with the flame as a small emissive sphere and a PointLight INSIDE it.
 * Flame size / glow are driven by `level` (0 = dead, 1 = full bonfire-steady):
 * core radius = 0.16 + level*0.22, emissiveIntensity = 0.1 + level*2.8,
 * pointLight intensity = level*8 (distance 7) when level > 0.04.
 * Rendered as a SIBLING of its owner with the same position/rotation; the
 * lantern hangs at local [1.05, 1.55, 0.15] beside the hand with a gentle bob.
 * `grounded` puts it on the floor instead (steps / reveal shots).
 */
const LanternProp: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  level: number;
  phase?: number;
  scale?: number;
  coreColor?: string;
  grounded?: boolean;
}> = ({
  position,
  rotation = [0, 0, 0],
  level,
  phase = 0,
  scale = 1,
  coreColor,
  grounded = false,
}) => {
  const frame = useCurrentFrame();
  const lv = Math.max(0, Math.min(1.3, level));
  const bob = grounded ? 0 : Math.sin(frame * 0.08 + phase) * 0.05;
  const glowColor = coreColor ?? '#ffb84d';
  const coreCol = lv <= 0.01 ? '#3a3f44' : glowColor;
  const coreR = 0.16 + lv * 0.22;
  const offX = grounded ? 0 : 1.05;
  const offY = (grounded ? 0.44 : 1.55) + bob;
  const offZ = grounded ? 0 : 0.15;
  const bars: Array<[number, number]> = [
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
    [0.22, 0.22],
  ];
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      <group position={[offX, offY, offZ]}>
        {/* Frame: 4 thin vertical metal bars */}
        {bars.map(([x, z], i) => (
          <mesh key={i} position={[x, 0, z]} castShadow>
            <boxGeometry args={[0.06, 0.72, 0.06]} />
            <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
          </mesh>
        ))}
        {/* Top + bottom plates */}
        <mesh position={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.56, 0.08, 0.56]} />
          <NoiseMaterial kind="metal" color="#2b303a" metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.4, 0]} castShadow>
          <boxGeometry args={[0.56, 0.08, 0.56]} />
          <NoiseMaterial kind="metal" color="#2b303a" metalness={0.6} roughness={0.45} />
        </mesh>
        {/* Top handle: half torus */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <torusGeometry args={[0.2, 0.035, 8, 18, Math.PI]} />
          <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
        </mesh>
        {/* The flame itself: emissive sphere + light inside the frame */}
        <mesh>
          <sphereGeometry args={[coreR, 14, 12]} />
          <meshStandardMaterial
            color={coreCol}
            emissive={coreCol}
            emissiveIntensity={0.1 + lv * 2.8}
            roughness={0.4}
          />
        </mesh>
        {lv > 0.04 && <pointLight color={glowColor} intensity={lv * 8} distance={7} />}
      </group>
    </group>
  );
};

/** Lunch sandwich (physical 3D prop) — stacked bread/filling boxes on the ground. */
const SandwichProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.06, 0]} castShadow>
      <boxGeometry args={[0.6, 0.12, 0.45]} />
      <NoiseMaterial kind="stucco" color="#e9c46a" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.17, 0]} castShadow>
      <boxGeometry args={[0.56, 0.1, 0.41]} />
      <NoiseMaterial kind="stucco" color="#f4f1de" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.27, 0]} castShadow>
      <boxGeometry args={[0.6, 0.1, 0.45]} />
      <NoiseMaterial kind="stucco" color="#e9c46a" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

// Character locks (kit catalog, per scene spec section 10):
// Max — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Grandma — School_Cardigan + Blonde_Bob, skin #F5DEC9
// Mom — Teacher_Suspenders + Cute_Girl, skin #F2CCA8
// Milo — Casual_Bacon_Jacket + Bacon_Brown, skin #E6B891
// Noah (new kid) — Casual_GreyHoodie + Black_Messy_Anime, skin #E6B891
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const GRANDMA = {
  outfit: 'School_Cardigan',
  hair: 'Blonde_Bob',
  skinColor: '#F5DEC9',
} as const;
const MOM = {
  outfit: 'Teacher_Suspenders',
  hair: 'Cute_Girl',
  skinColor: '#F2CCA8',
} as const;
const MILO = {
  outfit: 'Casual_Bacon_Jacket',
  hair: 'Bacon_Brown',
  skinColor: '#E6B891',
} as const;
const NOAH = {
  outfit: 'Casual_GreyHoodie',
  hair: 'Black_Messy_Anime',
  skinColor: '#E6B891',
} as const;

/**
 * 55.3-second 9:16 3D Roblox Short: "One True Flame" (The Lantern Law)
 *
 * Rule: everyone carries a lantern that burns as long as somebody truly
 * loves them; if the flame dies, you fade. The tension meter is physical:
 * each lantern's flame core + point light is driven by its love level —
 * Grandma's small flame never flickers, Noah's is a dying stub that Max
 * feeds with small kindnesses, and Max's own lantern (hidden until the
 * twist) turns out to be a bonfire.
 *
 * - 16 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/lantern-law.wav + src/data/lantern-law-cues.json)
 * - Zero floating cards, badges, UI popups, or Unicode emojis — ONLY clean
 *   <ShortsHUD /> captions; all story props are physical 3D meshes
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 * - Active-speaker close-ups: Grandma on world_2, Max on finale_2
 */
export const LanternLawShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  // --- Mood timeline --------------------------------------------------------
  let mood: TownMood = 'day';
  if (frame < B.world_1[0]) mood = 'golden';
  else if (frame >= B.climax_1[0] && frame < B.climax_2[0]) mood = 'golden';
  else if (frame >= B.climax_3[0] && frame < B.climax_4[0]) mood = 'alert';
  else if (frame >= B.climax_4[0] && frame < B.twist_2[0]) mood = 'night';
  else if (frame >= B.twist_2[0]) mood = 'golden';

  // --- Dynamic flame levels / motion ---------------------------------------
  // hook_2: the stranger's flame flickers and dies across the beat; he slumps
  const hook2T = clamp01((frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]));
  const strangerLevel = Math.max(
    0,
    (1 - hook2T) * 0.85 + Math.sin(frame * 0.85) * 0.14 * (1 - hook2T),
  );
  const strangerSlump = lerp(0, 0.3, hook2T);
  const stepBackX = lerp(3.0, 3.7, hook2T);
  const strangerFace: FaceId = hook2T < 0.45 ? 'neutral' : 'scared';

  // climax_1: Max walks Noah home — both drift east together, spacing locked
  const climax1T = clamp01((frame - B.climax_1[0]) / (B.climax_1[1] - B.climax_1[0]));
  const noahWalkX = lerp(-0.9, 4.2, climax1T);
  const maxWalkX = noahWalkX - 3.3;

  // climax_2: Noah shuffles a short way while Max and Mom wave from the sides
  const climax2T = clamp01((frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]));
  const noahStrollX = lerp(-0.7, 0.7, climax2T);

  // climax_3: storm — every lantern is out, only dying micro-flickers remain
  const stormFlicker = (i: number) =>
    Math.max(0, 0.015 + 0.015 * Math.sin(frame * 1.4 + i * 2.1));

  // climax_4: Max runs through the night to Noah's house (south sidewalk)
  const climax4T = clamp01((frame - B.climax_4[0]) / (B.climax_4[1] - B.climax_4[0]));
  const maxRunX = lerp(-9.5, -1.8, Math.min(1, climax4T * 1.15));
  const maxRunPose: PoseName = climax4T < 0.82 ? 'run' : 'idle';
  // Noah's flame: one blue spark, guttering in the storm wind
  const blueSpark = Math.max(
    0.02,
    Math.min(0.1, 0.05 + Math.sin(frame * 1.8) * 0.02 + (Math.sin(frame * 7.3) > 0.6 ? 0.03 : 0)),
  );

  // twist_1: sheltered on the steps, Noah's grounded flame climbs back
  const twist1Level = interpolate(frame, [B.twist_1[0], B.twist_1[1]], [0.05, 0.45], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const twist1T = clamp01((frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]));
  const noahTwistFace: FaceId = twist1T < 0.6 ? 'tired' : 'calmSmile';

  // twist_3: Max finally turns around — his own lantern was behind him all along
  const twist3RotY = interpolate(frame, [B.twist_3[0] + 6, B.twist_3[0] + 46], [0, Math.PI], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 4.4, -10.2], fov: 54};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Golden plaza crowd — every lantern burning at its own level
    const t = (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0]);
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 6.4, t)],
      lookAt: [0, lerp(3.6, 3.2, t), -5.6],
      fov: 52,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Close on the stranger — his flame gutters out, he slumps
    const t = (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]);
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.1, lerp(1.4, 0.6, t)],
      lookAt: [0, 3.5, -5.6],
      fov: 45,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Bench row — Grandma's small steady flame, Max beside her
    //    (Max's own lantern stays hidden until twist_3 — none rendered here)
    const t = (frame - B.world_1[0]) / (B.world_1[1] - B.world_1[0]);
    cam = {
      pos: [lerp(0.8, 0.2, t), 4.0, lerp(3.0, 2.0, t)],
      lookAt: [1.4, 3.3, -5.6],
      fov: 46,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2: ACTIVE SPEAKER — Grandma medium close-up ("One true flame, child...")
    const t = (frame - B.world_2[0]) / (B.world_2[1] - B.world_2[0]);
    cam = {
      pos: [lerp(0.8, 0.2, t), 4.0, lerp(1.6, 0.8, t)],
      lookAt: [0, 3.6, -5.6],
      fov: 45,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1: Schoolyard row — Noah alone with a candle-stub flame
    const t = (frame - B.stakes_1[0]) / (B.stakes_1[1] - B.stakes_1[0]);
    cam = {
      pos: [lerp(-0.8, 0.6, t), 4.2, lerp(6.4, 5.2, t)],
      lookAt: [0, 3.0, -5.8],
      fov: 52,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2: The whispering kids — camera drifts toward them, Noah apart
    const t = (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0]);
    cam = {
      pos: [lerp(0.6, 1.2, t), 4.1, lerp(5.6, 4.4, t)],
      lookAt: [1.8, 3.2, -5.8],
      fov: 50,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3: First lunch — Max sits down beside Noah, sandwiches between
    const t = (frame - B.stakes_3[0]) / (B.stakes_3[1] - B.stakes_3[0]);
    cam = {
      pos: [lerp(-0.6, 0.4, t), 3.8, lerp(3.4, 2.4, t)],
      lookAt: [0, 2.8, -5.6],
      fov: 48,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Golden sunset — tracking shot, Max walks Noah home
    cam = {
      pos: [maxWalkX + 1.65 + 0.6, 4.0, lerp(2.8, 2.0, climax1T)],
      lookAt: [maxWalkX + 1.65, 3.1, -5.8],
      fov: 48,
    };
  } else if (frame < B.climax_3[0]) {
    // 9. climax_2: Day — Max waves from his window side, Mom from hers, Noah between
    const t = (frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]);
    cam = {
      pos: [lerp(-0.8, 0.6, t), 4.2, lerp(6.6, 5.4, t)],
      lookAt: [0, 3.0, -5.8],
      fov: 52,
    };
  } else if (frame < B.climax_4[0]) {
    // 10. climax_3: The storm hits (alert) — huddled townsfolk, lanterns out
    const t = (frame - B.climax_3[0]) / (B.climax_3[1] - B.climax_3[0]);
    const shake = Math.sin(frame * 2.0) * 0.05;
    cam = {
      pos: [lerp(-1.0, 0.6, t) + shake, lerp(5.0, 4.5, t), lerp(7.4, 6.4, t)],
      lookAt: [0, 3.0, -5.6],
      fov: 52,
    };
  } else if (frame < B.twist_1[0]) {
    // 11. climax_4: Night — tracking Max's run along the south sidewalk to Noah
    cam = {
      pos: [lerp(-5.0, 0.4, climax4T), 4.2, lerp(-1.5, -0.5, climax4T)],
      lookAt: [lerp(-4.0, 0.4, climax4T), 3.0, 6.2],
      fov: 50,
    };
  } else if (frame < B.twist_2[0]) {
    // 12. twist_1: Night, City Hall steps — the grounded flame climbs back
    const t = (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]);
    cam = {
      pos: [lerp(-0.7, 0.3, t), 4.2, lerp(-4.6, -5.4, t)],
      lookAt: [0, 3.0, -10.2],
      fov: 48,
    };
  } else if (frame < B.twist_3[0]) {
    // 13. twist_2: Golden sunrise — same steps, flame tall and steady again
    const t = (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0]);
    cam = {
      pos: [lerp(-0.9, 0.5, t), lerp(4.6, 5.2, t), lerp(-4.2, -3.2, t)],
      lookAt: [0, 3.2, -10.3],
      fov: 50,
    };
  } else if (frame < B.finale_1[0]) {
    // 14. twist_3: Max turns around — his OWN lantern, huge, behind him
    const t = (frame - B.twist_3[0]) / (B.twist_3[1] - B.twist_3[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.1, lerp(1.8, 1.0, t)],
      lookAt: [0, 3.4, -5.9],
      fov: 45,
    };
  } else if (frame < B.finale_2[0]) {
    // 15. finale_1: Golden group — the whole family around Max, all flames lit
    const t = (frame - B.finale_1[0]) / (B.finale_1[1] - B.finale_1[0]);
    cam = {
      pos: [lerp(-1.2, 0.8, t), lerp(5.6, 5.0, t), lerp(8.0, 6.8, t)],
      lookAt: [0, 3.2, -5.8],
      fov: 56,
    };
  } else {
    // 16. finale_2: ACTIVE SPEAKER — Max medium close-up, Noah steady beside him
    const t = (frame - B.finale_2[0]) / Math.max(1, LANTERN_LAW_DURATION - B.finale_2[0]);
    cam = {
      pos: [lerp(-2.3, -1.9, t), 4.0, lerp(0.9, 0.2, t)],
      lookAt: [-1.6, 3.6, -5.6],
      fov: 44,
    };
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/lantern-law.wav')} />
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

        <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

        {/* 1. hook_1: Golden plaza crowd — lanterns at 0.4 / 1.0 / 0.7 */}
        {frame < B.hook_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit="Office_RedTie"
              hair="Blonde_Bob"
              face="happy"
              skinColor="#F5DEC9"
              pose="idle"
              position={[-3.8, 0.2, -5.6]}
              rotation={[0, 0.25, 0]}
            />
            <LanternProp position={[-3.8, 0.2, -5.6]} rotation={[0, 0.25, 0]} level={0.4} phase={0.4} />
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="calmSmile"
              skinColor={MAX.skinColor}
              pose="idle"
              position={[0, 0.2, -5.6]}
              rotation={[0, 0, 0]}
            />
            <LanternProp position={[0, 0.2, -5.6]} rotation={[0, 0, 0]} level={1.0} phase={1.1} />
            <RobloxSeedCharacter
              outfit="School_Cardigan"
              hair="Cute_Girl"
              face="bigSmile"
              skinColor="#E6B891"
              pose="idle"
              phaseOffset={0.8}
              position={[3.8, 0.2, -5.6]}
              rotation={[0, -0.25, 0]}
            />
            <LanternProp position={[3.8, 0.2, -5.6]} rotation={[0, -0.25, 0]} level={0.7} phase={2.0} />
          </>
        )}

        {/* 2. hook_2: A stranger's flame flickers out completely — he slumps, others step back */}
        {frame >= B.hook_2[0] && frame < B.world_1[0] && (
          <>
            <RobloxSeedCharacter
              outfit="Businessman_Suit"
              hair="Bacon_Brown"
              face={strangerFace}
              skinColor="#F5DEC9"
              pose="idle"
              position={[0, 0.2, -5.6]}
              rotation={[strangerSlump, 0, 0]}
            />
            <LanternProp
              position={[0, 0.2, -5.6]}
              rotation={[strangerSlump, 0, 0]}
              level={strangerLevel}
              phase={0.9}
            />
            <RobloxSeedCharacter
              outfit="Office_RedTie"
              hair="Blonde_Bob"
              face="shocked"
              skinColor="#F2CCA8"
              pose="idle"
              phaseOffset={0.5}
              position={[-stepBackX, 0.2, -5.6]}
              rotation={[0, 0.3, 0]}
            />
            <LanternProp position={[-stepBackX, 0.2, -5.6]} rotation={[0, 0.3, 0]} level={0.65} phase={1.7} />
            <RobloxSeedCharacter
              outfit="Worker_HiVis"
              hair="Bacon_Brown"
              face="shocked"
              skinColor="#C68659"
              pose="idle"
              phaseOffset={1.2}
              position={[stepBackX, 0.2, -5.6]}
              rotation={[0, -0.3, 0]}
            />
            <LanternProp position={[stepBackX, 0.2, -5.6]} rotation={[0, -0.3, 0]} level={0.55} phase={2.6} />
          </>
        )}

        {/* 3. world_1: Grandma's lantern — small, level 0.5, never a flicker.
            Max sits beside her; his lantern is NOT shown (hidden until twist_3). */}
        {frame >= B.world_1[0] && frame < B.world_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit={GRANDMA.outfit}
              hair={GRANDMA.hair}
              face="calmSmile"
              skinColor={GRANDMA.skinColor}
              pose="idle"
              position={[0, 0.2, -5.6]}
              rotation={[0, 0.1, 0]}
            />
            <LanternProp position={[0, 0.2, -5.6]} rotation={[0, 0.1, 0]} level={0.5} phase={0.2} />
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="neutral"
              skinColor={MAX.skinColor}
              pose="idle"
              phaseOffset={0.6}
              position={[3.2, 0.2, -5.6]}
              rotation={[0, -0.3, 0]}
            />
          </>
        )}

        {/* 4. world_2: ACTIVE SPEAKER — Grandma close-up, her small flame steady */}
        {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
          <>
            <RobloxSeedCharacter
              outfit={GRANDMA.outfit}
              hair={GRANDMA.hair}
              face="calmSmile"
              skinColor={GRANDMA.skinColor}
              pose="talk"
              position={[0, 0.2, -5.6]}
              rotation={[0, 0.1, 0]}
            />
            <LanternProp position={[0, 0.2, -5.6]} rotation={[0, 0.1, 0]} level={0.5} phase={0.2} />
          </>
        )}

        {/* 5. stakes_1: Noah alone at the schoolyard row, lantern a 0.15 stub; kids far away */}
        {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="tired"
              skinColor={NOAH.skinColor}
              pose="idle"
              position={[-3.8, 0.2, -5.8]}
              rotation={[0.12, 0.2, 0]}
            />
            <LanternProp position={[-3.8, 0.2, -5.8]} rotation={[0.12, 0.2, 0]} level={0.15} phase={1.3} />
            <RobloxSeedCharacter
              outfit="School_Cardigan"
              hair="Cute_Girl"
              face="happy"
              skinColor="#E6B891"
              pose="wave"
              position={[0.9, 0.2, -5.8]}
              rotation={[0, -0.2, 0]}
            />
            <LanternProp position={[0.9, 0.2, -5.8]} rotation={[0, -0.2, 0]} level={0.8} phase={0.7} />
            <RobloxSeedCharacter
              outfit="School_Blazer_Girl"
              hair="Blonde_Bob"
              face="bigSmile"
              skinColor="#F5DEC9"
              pose="idle"
              phaseOffset={0.9}
              position={[4.3, 0.2, -5.8]}
              rotation={[0, -0.3, 0]}
            />
            <LanternProp position={[4.3, 0.2, -5.8]} rotation={[0, -0.3, 0]} level={0.6} phase={2.2} />
          </>
        )}

        {/* 6. stakes_2: Kids whispering in a group; Noah apart, head down */}
        {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
          <>
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="tired"
              skinColor={NOAH.skinColor}
              pose="idle"
              position={[-3.8, 0.2, -5.8]}
              rotation={[0.22, 0.15, 0]}
            />
            <LanternProp position={[-3.8, 0.2, -5.8]} rotation={[0.22, 0.15, 0]} level={0.15} phase={1.3} />
            <RobloxSeedCharacter
              outfit="School_Cardigan"
              hair="Cute_Girl"
              face="smug"
              skinColor="#E6B891"
              pose="talk"
              position={[1.2, 0.2, -5.8]}
              rotation={[0, -0.3, 0]}
            />
            <LanternProp position={[1.2, 0.2, -5.8]} rotation={[0, -0.3, 0]} level={0.8} phase={0.7} />
            <RobloxSeedCharacter
              outfit="School_Blazer_Girl"
              hair="Blonde_Bob"
              face="hmph"
              skinColor="#F5DEC9"
              pose="talk"
              phaseOffset={0.7}
              position={[4.6, 0.2, -5.8]}
              rotation={[0, -0.35, 0]}
            />
            <LanternProp position={[4.6, 0.2, -5.8]} rotation={[0, -0.35, 0]} level={0.6} phase={2.2} />
          </>
        )}

        {/* 7. stakes_3: Max sits down for that first lunch — sandwiches on the ground between them */}
        {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="calmSmile"
              skinColor={MAX.skinColor}
              pose="sit"
              position={[-1.7, 0.2, -5.6]}
              rotation={[0, 0.3, 0]}
            />
            <SandwichProp position={[-0.45, 0.2, -5.25]} />
            <SandwichProp position={[0.45, 0.2, -5.3]} />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="neutral"
              skinColor={NOAH.skinColor}
              pose="sit"
              phaseOffset={0.5}
              position={[1.7, 0.2, -5.6]}
              rotation={[0, -0.3, 0]}
            />
            <LanternProp position={[1.7, 0.2, -5.6]} rotation={[0, -0.3, 0]} level={0.22} phase={1.3} />
          </>
        )}

        {/* 8. climax_1: Sunset walk home — the flame grew taller (0.38) */}
        {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="calmSmile"
              skinColor={MAX.skinColor}
              pose="walk"
              position={[maxWalkX, 0.2, -5.8]}
              rotation={[0, Math.PI / 2 - 0.3, 0]}
            />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="happy"
              skinColor={NOAH.skinColor}
              pose="walk"
              phaseOffset={0.6}
              position={[noahWalkX, 0.2, -5.8]}
              rotation={[0, Math.PI / 2 - 0.3, 0]}
            />
            <LanternProp
              position={[noahWalkX, 0.2, -5.8]}
              rotation={[0, Math.PI / 2 - 0.3, 0]}
              level={0.38}
              phase={1.3}
            />
          </>
        )}

        {/* 9. climax_2: A wave from Max's window, a wave from Mom's — Noah's flame at 0.5 */}
        {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="happy"
              skinColor={MAX.skinColor}
              pose="wave"
              position={[-4.5, 0.2, -5.8]}
              rotation={[0, 0.35, 0]}
            />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="calmSmile"
              skinColor={NOAH.skinColor}
              pose="walk"
              phaseOffset={0.4}
              position={[noahStrollX, 0.2, -5.8]}
              rotation={[0, Math.PI / 2 - 0.2, 0]}
            />
            <LanternProp
              position={[noahStrollX, 0.2, -5.8]}
              rotation={[0, Math.PI / 2 - 0.2, 0]}
              level={0.5}
              phase={1.3}
            />
            <RobloxSeedCharacter
              outfit={MOM.outfit}
              hair={MOM.hair}
              face="happy"
              skinColor={MOM.skinColor}
              pose="wave"
              phaseOffset={0.9}
              position={[4.5, 0.2, -5.8]}
              rotation={[0, -0.35, 0]}
            />
            <LanternProp position={[4.5, 0.2, -5.8]} rotation={[0, -0.35, 0]} level={0.85} phase={0.5} />
          </>
        )}

        {/* 10. climax_3: Storm (alert) — three townsfolk huddled, every lantern OUT */}
        {frame >= B.climax_3[0] && frame < B.climax_4[0] && (
          <>
            <RobloxSeedCharacter
              outfit="Businessman_Suit"
              hair="Bacon_Brown"
              face="tired"
              skinColor="#F5DEC9"
              pose="idle"
              position={[-3.8, 0.2, -5.6]}
              rotation={[0.18, 0.2, 0]}
            />
            <LanternProp position={[-3.8, 0.2, -5.6]} rotation={[0.18, 0.2, 0]} level={stormFlicker(0)} phase={0.3} />
            <RobloxSeedCharacter
              outfit="Office_RedTie"
              hair="Blonde_Bob"
              face="tired"
              skinColor="#F2CCA8"
              pose="idle"
              phaseOffset={0.6}
              position={[0, 0.2, -5.6]}
              rotation={[0.2, 0, 0]}
            />
            <LanternProp position={[0, 0.2, -5.6]} rotation={[0.2, 0, 0]} level={stormFlicker(1)} phase={1.4} />
            <RobloxSeedCharacter
              outfit="Worker_HiVis"
              hair="Bacon_Brown"
              face="tired"
              skinColor="#C68659"
              pose="idle"
              phaseOffset={1.1}
              position={[3.8, 0.2, -5.6]}
              rotation={[0.18, -0.2, 0]}
            />
            <LanternProp position={[3.8, 0.2, -5.6]} rotation={[0.18, -0.2, 0]} level={stormFlicker(2)} phase={2.5} />
          </>
        )}

        {/* 11. climax_4: Night — Max runs to Noah's house; Noah's flame is one blue spark */}
        {frame >= B.climax_4[0] && frame < B.twist_1[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="scared"
              skinColor={MAX.skinColor}
              pose={maxRunPose}
              position={[maxRunX, 0.2, 6.2]}
              rotation={[0, Math.PI / 2 - 0.2, 0]}
            />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="scared"
              skinColor={NOAH.skinColor}
              pose="idle"
              phaseOffset={0.5}
              position={[2.6, 0.2, 6.2]}
              rotation={[0.15, Math.PI, 0]}
            />
            <LanternProp
              position={[2.6, 0.2, 6.2]}
              rotation={[0.15, Math.PI, 0]}
              level={blueSpark}
              phase={1.3}
              coreColor="#7db4ff"
            />
          </>
        )}

        {/* 12. twist_1: Night steps — Noah's lantern grounded between them, flame rising 0.05 -> 0.45 */}
        {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="calmSmile"
              skinColor={MAX.skinColor}
              pose="talk"
              position={[-1.7, 1.0, -10.4]}
              rotation={[0, 0.4, 0]}
            />
            <LanternProp position={[0, 1.0, -9.9]} level={twist1Level} grounded phase={1.3} />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face={noahTwistFace}
              skinColor={NOAH.skinColor}
              pose="sit"
              phaseOffset={0.5}
              position={[1.7, 1.0, -10.4]}
              rotation={[0, -0.4, 0]}
            />
          </>
        )}

        {/* 13. twist_2: Sunrise — the grounded lantern stands tall at 0.8, both smiling */}
        {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="bigSmile"
              skinColor={MAX.skinColor}
              pose="idle"
              position={[-1.7, 1.0, -10.4]}
              rotation={[0, 0.35, 0]}
            />
            <LanternProp position={[0, 1.0, -9.9]} level={0.8} grounded phase={1.3} />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="happy"
              skinColor={NOAH.skinColor}
              pose="idle"
              phaseOffset={0.5}
              position={[1.7, 1.0, -10.4]}
              rotation={[0, -0.35, 0]}
            />
          </>
        )}

        {/* 14. twist_3: Max turns — behind him, his OWN lantern: huge (scale 2.2), level 1.0 */}
        {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
          <>
            <LanternProp position={[1.5, 0.2, -7.5]} level={1.0} scale={2.2} grounded phase={0.8} />
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="woah"
              skinColor={MAX.skinColor}
              pose="idle"
              position={[0, 0.2, -5.6]}
              rotation={[0, twist3RotY, 0]}
            />
          </>
        )}

        {/* 15. finale_1: Golden group — Mom, Grandma, Milo, Noah around Max; his bonfire behind */}
        {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
          <>
            <LanternProp position={[0, 0.2, -8.2]} level={1.0} scale={2.2} grounded phase={0.8} />
            <RobloxSeedCharacter
              outfit={MOM.outfit}
              hair={MOM.hair}
              face="happy"
              skinColor={MOM.skinColor}
              pose="wave"
              position={[-5.2, 0.2, -5.6]}
              rotation={[0, 0.3, 0]}
            />
            <LanternProp position={[-5.2, 0.2, -5.6]} rotation={[0, 0.3, 0]} level={0.85} phase={0.5} />
            <RobloxSeedCharacter
              outfit={GRANDMA.outfit}
              hair={GRANDMA.hair}
              face="happy"
              skinColor={GRANDMA.skinColor}
              pose="wave"
              phaseOffset={0.4}
              position={[-2.6, 0.2, -5.6]}
              rotation={[0, 0.2, 0]}
            />
            <LanternProp position={[-2.6, 0.2, -5.6]} rotation={[0, 0.2, 0]} level={0.5} phase={0.2} />
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="bigSmile"
              skinColor={MAX.skinColor}
              pose="talk"
              phaseOffset={0.2}
              position={[0, 0.2, -5.6]}
              rotation={[0, 0, 0]}
            />
            <RobloxSeedCharacter
              outfit={MILO.outfit}
              hair={MILO.hair}
              face="bigSmile"
              skinColor={MILO.skinColor}
              pose="wave"
              phaseOffset={0.7}
              position={[2.6, 0.2, -5.6]}
              rotation={[0, -0.2, 0]}
            />
            <LanternProp position={[2.6, 0.2, -5.6]} rotation={[0, -0.2, 0]} level={0.7} phase={1.9} />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="happy"
              skinColor={NOAH.skinColor}
              pose="wave"
              phaseOffset={1.0}
              position={[5.2, 0.2, -5.6]}
              rotation={[0, -0.3, 0]}
            />
            <LanternProp position={[5.2, 0.2, -5.6]} rotation={[0, -0.3, 0]} level={0.8} phase={1.3} />
          </>
        )}

        {/* 16. finale_2: ACTIVE SPEAKER — Max close-up; Noah beside him, lantern steady at 0.8 */}
        {frame >= B.finale_2[0] && (
          <>
            <RobloxSeedCharacter
              outfit={MAX.outfit}
              hair={MAX.hair}
              face="bigSmile"
              skinColor={MAX.skinColor}
              pose="talk"
              position={[-1.6, 0.2, -5.6]}
              rotation={[0, 0.15, 0]}
            />
            <RobloxSeedCharacter
              outfit={NOAH.outfit}
              hair={NOAH.hair}
              face="calmSmile"
              skinColor={NOAH.skinColor}
              pose="idle"
              phaseOffset={0.5}
              position={[1.6, 0.2, -5.6]}
              rotation={[0, -0.2, 0]}
            />
            <LanternProp position={[1.6, 0.2, -5.6]} rotation={[0, -0.2, 0]} level={0.8} phase={1.3} />
          </>
        )}
      </ThreeCanvas>

      {/* Clean word-by-word captions ONLY — zero cards, zero badges, zero emojis */}
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
