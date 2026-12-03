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
import cuesData from '../data/shorter-law-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {
  RobloxSeedCharacter,
  type RobloxSeedCharacterProps,
} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const SHORTER_LAW_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/shorter-law-cues.json
// (beatTimings: id, startFrame, endFrame) — one hard-cut shot per beat.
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

/** Progress 0..1 of the current frame inside a beat range. */
function beatT(frame: number, range: readonly [number, number]): number {
  return Math.max(0, Math.min(1, (frame - range[0]) / Math.max(1, range[1] - range[0])));
}

// Character locks (kit catalog, see scene-specs.md):
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const MAYOR = {
  outfit: 'Mayor_Tuxedo',
  hair: 'Bacon_Brown',
  skinColor: '#F5DEC9',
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
const PIP = {
  outfit: 'School_Blazer_Girl',
  hair: 'Cute_Girl',
  skinColor: '#F5DEC9',
} as const;
const BAKER = {
  outfit: 'Chef_Checkered',
  hair: 'Brown_Floof',
  skinColor: '#C68659',
} as const;
const TEACHER = {
  outfit: 'Teacher_Suspenders',
  hair: 'Blonde',
  skinColor: '#F5DEC9',
} as const;

/**
 * Height-scaled character: the story's visible device. The wrapping group
 * has its origin at the ground, so scaleY shrinks/grows the character
 * upward from their feet (RobloxSeedCharacter sits at [0,0,0] inside).
 */
interface ScaledCharacterProps extends RobloxSeedCharacterProps {
  scaleY: number;
}

const ScaledCharacter: React.FC<ScaledCharacterProps> = ({
  scaleY,
  position,
  rotation,
  ...rest
}) => (
  <group position={position ?? [0, 0, 0]} scale={[1, scaleY, 1]}>
    <RobloxSeedCharacter {...rest} position={[0, 0, 0]} rotation={rotation} />
  </group>
);

/** Tall wooden measuring board with horizontal tick marks (physical 3D prop) */
const MeasuringBoardProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const ticks = Array.from({length: 8}, (_, i) => ({
    y: 0.85 + i * 0.68,
    w: i % 2 === 0 ? 0.95 : 0.55,
  }));
  return (
    <group position={position}>
      <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 6.2, 0.22]} />
        <NoiseMaterial kind="wood" color="#8c5a32" repeat={[2, 4]} bumpScale={0.09} roughness={0.82} />
      </mesh>
      <mesh position={[-1.28, 0.5, 0]} castShadow>
        <boxGeometry args={[0.22, 1.0, 0.7]} />
        <NoiseMaterial kind="wood" color="#6b4222" repeat={[1, 1]} bumpScale={0.08} roughness={0.85} />
      </mesh>
      <mesh position={[1.28, 0.5, 0]} castShadow>
        <boxGeometry args={[0.22, 1.0, 0.7]} />
        <NoiseMaterial kind="wood" color="#6b4222" repeat={[1, 1]} bumpScale={0.08} roughness={0.85} />
      </mesh>
      {ticks.map((tick, i) => (
        <mesh key={i} position={[-1.15 + tick.w / 2, tick.y, 0.14]} castShadow>
          <boxGeometry args={[tick.w, 0.09, 0.05]} />
          <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/** Small wooden side table (physical 3D prop — the vase sits on top of it) */
const TableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.0, 0.16, 1.2]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    {(
      [
        [-0.85, -0.45],
        [0.85, -0.45],
        [-0.85, 0.45],
        [0.85, 0.45],
      ] as const
    ).map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.52, lz]} castShadow>
        <boxGeometry args={[0.14, 1.04, 0.14]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.08} roughness={0.82} />
      </mesh>
    ))}
  </group>
);

/** Mom's white wedding vase (physical 3D prop): squat cylinder body + sphere neck */
const VaseProp: React.FC<{
  position: [number, number, number];
  tilt?: number;
}> = ({position, tilt = 0}) => (
  <group position={position} rotation={[0, 0, tilt]}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.42, 0.9, 14]} />
      <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[1, 1]} bumpScale={0.03} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.62, 0]} castShadow>
      <cylinderGeometry args={[0.425, 0.445, 0.12, 14]} />
      <meshStandardMaterial color="#4dabf7" roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.0, 0]} scale={[1, 0.7, 1]} castShadow>
      <sphereGeometry args={[0.24, 12, 10]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.03} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.14, 0]} castShadow>
      <cylinderGeometry args={[0.2, 0.2, 0.12, 12]} />
      <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[1, 1]} bumpScale={0.03} roughness={0.5} />
    </mesh>
  </group>
);

/** Crate of bread loaves beside the Baker (physical 3D prop) */
const BreadCrateProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.9, 1.0]} />
      <NoiseMaterial kind="wood" color="#8c5a32" repeat={[2, 1]} bumpScale={0.09} roughness={0.85} />
    </mesh>
    {(
      [
        [-0.38, 0.15],
        [0.36, -0.12],
        [0.02, 0.3],
      ] as const
    ).map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 1.05, lz]} scale={[1.6, 0.7, 0.9]} castShadow>
        <sphereGeometry args={[0.32, 10, 8]} />
        <NoiseMaterial kind="stucco" color="#d9a05b" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Hanging kitchen lamp (physical 3D prop): cord cylinder above a glowing sphere at y≈4.6 */
const HangingLampProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 5.55, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.04, 1.7, 8]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
    </mesh>
    <mesh position={[0, 4.6, 0]} castShadow>
      <sphereGeometry args={[0.32, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.2} />
    </mesh>
    <pointLight position={[0, 4.6, 0]} color="#ffd984" intensity={14} distance={9} />
  </group>
);

/**
 * 49.8-second 9:16 3D Roblox Short: "Every Lie Makes You Shorter"
 *
 * Device: HEIGHT — every lie makes you one inch shorter at midnight, every
 * hard truth makes you grow. Heights are shown by wrapping characters in a
 * ground-origin group with scaleY: Mayor 1.12, Grandma 1.15, Baker 0.62,
 * Max 0.85 (growing to 1.06 in climax_2), Pip 0.55.
 *
 * - 15 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Active-speaker close-ups: Mom stakes_3, Max (me) climax_2,
 *   Grandma twist_2, Max (me) finale_2
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/shorter-law.wav + src/data/shorter-law-cues.json)
 * - Zero floating cards, badges, or Unicode emojis — physical props only
 *   and clean <ShortsHUD /> captions
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 */
export const ShorterLawShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor = frame >= B.stakes_2[0];
  const mood: TownMood = 'day';

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 3.4, -8.0], fov: 52};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Plaza wide push-in — teacher measuring Max at the board, kids queued
    const t = beatT(frame, B.hook_1);
    cam = {
      pos: [lerp(-1.6, 0.4, t), lerp(5.6, 4.9, t), lerp(8.0, 6.4, t)],
      lookAt: [0.5, lerp(3.4, 3.1, t), -8.0],
      fov: 52,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Street two-shot — Max tells Mom a hard truth and pulses taller
    const t = beatT(frame, B.hook_2);
    cam = {
      pos: [lerp(-0.8, 0.2, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [0, 2.9, -5.6],
      fov: 48,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Classroom wall on the street — teacher measures three kids at the board
    const t = beatT(frame, B.world_1);
    cam = {
      pos: [lerp(-1.2, 0.2, t), 4.4, lerp(7.2, 6.0, t)],
      lookAt: [-1.4, 2.9, -6.3],
      fov: 52,
    };
  } else if (frame < B.world_3[0]) {
    // 4. world_2: North sidewalk — tiny proud Baker, towering Mayor on the steps behind
    const t = beatT(frame, B.world_2);
    cam = {
      pos: [-14.5, 4.8, lerp(7.6, 6.4, t)],
      lookAt: [-14.5, 3.0, -7.2],
      fov: 50,
    };
  } else if (frame < B.stakes_1[0]) {
    // 5. world_3: Street row — Grandma (tallest of all) seated, Max standing beside her
    const t = beatT(frame, B.world_3);
    cam = {
      pos: [lerp(-0.8, 0.4, t), 4.3, lerp(6.4, 5.2, t)],
      lookAt: [0, 3.3, -5.6],
      fov: 52,
    };
  } else if (frame < B.stakes_2[0]) {
    // 6. stakes_1: Tracking shot — shrinking Max trudging along the street
    const t = beatT(frame, B.stakes_1);
    const maxX = lerp(-7.5, -3.5, t);
    cam = {
      pos: [maxX + 1.1, 3.9, 2.4],
      lookAt: [maxX, 2.7, -6.0],
      fov: 46,
    };
  } else if (frame < B.stakes_3[0]) {
    // 7. stakes_2: INDOOR — Max knocks Mom's wedding vase off the table, it tips and falls
    const t = beatT(frame, B.stakes_2);
    cam = {
      pos: [lerp(0.6, 0.1, t), 4.0, lerp(3.2, 2.2, t)],
      lookAt: [-0.6, 2.9, -4.5],
      fov: 46,
    };
  } else if (frame < B.stakes_4[0]) {
    // 8. stakes_3: INDOOR — ACTIVE SPEAKER: Mom medium close-up, furious
    const t = beatT(frame, B.stakes_3);
    cam = {
      pos: [lerp(-0.6, -0.2, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.6, -4.5],
      fov: 45,
    };
  } else if (frame < B.climax_1[0]) {
    // 9. stakes_4: INDOOR — little Pip steps in beside Max and takes the blame
    const t = beatT(frame, B.stakes_4);
    cam = {
      pos: [lerp(-0.6, 0.4, t), 4.0, lerp(4.6, 3.6, t)],
      lookAt: [0.4, 2.7, -4.5],
      fov: 48,
    };
  } else if (frame < B.climax_2[0]) {
    // 10. climax_1: INDOOR night feel — Pip solo seated, sad; Max watching at the edge
    const t = beatT(frame, B.climax_1);
    cam = {
      pos: [lerp(-1.0, 0.2, t), 3.6, lerp(4.6, 3.8, t)],
      lookAt: [-0.8, 2.1, -4.5],
      fov: 50,
    };
  } else if (frame < B.twist_1[0]) {
    // 11. climax_2: INDOOR — ACTIVE SPEAKER: Max close-up shouting the truth, growing 0.85 -> 1.06
    const t = beatT(frame, B.climax_2);
    cam = {
      pos: [lerp(0.5, 0.1, t), lerp(3.8, 4.1, t), lerp(3.2, 2.4, t)],
      lookAt: [0, lerp(3.0, 3.6, t), -4.5],
      fov: 45,
    };
  } else if (frame < B.twist_2[0]) {
    // 12. twist_1: INDOOR — grown Max's head bumps the hanging lamp; Mom + Grandma shocked
    const t = beatT(frame, B.twist_1);
    cam = {
      pos: [lerp(-0.8, 0.4, t), 4.4, lerp(4.5, 3.6, t)],
      lookAt: [0, 3.6, -4.5],
      fov: 50,
    };
  } else if (frame < B.finale_1[0]) {
    // 13. twist_2: INDOOR — ACTIVE SPEAKER: Grandma medium close-up, calm and wise
    const t = beatT(frame, B.twist_2);
    cam = {
      pos: [lerp(-0.6, -0.2, t), 4.4, lerp(3.6, 2.6, t)],
      lookAt: [0, 3.8, -4.5],
      fov: 45,
    };
  } else if (frame < B.finale_2[0]) {
    // 14. finale_1: INDOOR — the whole family together, the glued vase back on the table
    const t = beatT(frame, B.finale_1);
    cam = {
      pos: [lerp(-1.0, 0.6, t), lerp(5.0, 4.6, t), lerp(6.8, 5.8, t)],
      lookAt: [0, 3.0, -4.5],
      fov: 54,
    };
  } else {
    // 15. finale_2: INDOOR — ACTIVE SPEAKER: Max close-up, bigSmile, now taller than Mom
    const t = beatT(frame, B.finale_2);
    cam = {
      pos: [lerp(-0.9, -1.3, t), 4.2, lerp(3.4, 2.6, t)],
      lookAt: [-1.2, 3.6, -4.5],
      fov: 45,
    };
  }

  // Dynamic transforms (all derived from the beat ranges)
  const maxHook2Scale = lerp(0.9, 0.97, beatT(frame, B.hook_2));
  const maxWalkX = lerp(-7.5, -3.5, beatT(frame, B.stakes_1));
  const bgWalkX = lerp(4.0, -2.0, beatT(frame, B.stakes_1));

  const stakes2T = beatT(frame, B.stakes_2);
  const vaseTilt = stakes2T < 0.38 ? 0 : lerp(0, 1.5, (stakes2T - 0.38) / 0.62);
  const maxStakes2Face: FaceId = stakes2T < 0.5 ? 'neutral' : 'shocked';
  const maxStakes2Pose: PoseName = stakes2T < 0.5 ? 'point' : 'shocked';

  const pipStepT = Math.min(1, beatT(frame, B.stakes_4) * 1.5);
  const pipStepX = lerp(4.9, 1.7, pipStepT);
  const pipStepPose: PoseName = pipStepT < 1 ? 'walk' : 'talk';

  const maxGrowScale = lerp(0.85, 1.06, beatT(frame, B.climax_2));

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/shorter-law.wav')} />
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

            {/* 7. stakes_2: Max knocks the vase — it tilts and falls across the beat */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <TableProp position={[0.7, 0.05, -4.5]} />
                <VaseProp position={[0.7, 1.25, -4.5]} tilt={-vaseTilt} />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face={maxStakes2Face}
                  skinColor={MAX.skinColor}
                  pose={maxStakes2Pose}
                  scaleY={0.85}
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* 8. stakes_3: ACTIVE SPEAKER — Mom close-up, angry, demanding the truth */}
            {frame >= B.stakes_3[0] && frame < B.stakes_4[0] && (
              <RobloxSeedCharacter
                outfit={MOM.outfit}
                hair={MOM.hair}
                face="angry"
                skinColor={MOM.skinColor}
                pose="talk"
                position={[0, 0.05, -4.5]}
                rotation={[0, 0, 0]}
              />
            )}

            {/* 9. stakes_4: Pip steps in beside Max and says she did it */}
            {frame >= B.stakes_4[0] && frame < B.climax_1[0] && (
              <>
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="shocked"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  scaleY={0.85}
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <ScaledCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="neutral"
                  skinColor={PIP.skinColor}
                  pose={pipStepPose}
                  scaleY={0.55}
                  position={[pipStepX, 0.05, -4.5]}
                  rotation={[0, pipStepT < 1 ? -Math.PI / 2 : -0.35, 0]}
                />
              </>
            )}

            {/* 10. climax_1: Pip solo seated and sad — tonight she shrinks below three feet */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <ScaledCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="crying"
                  skinColor={PIP.skinColor}
                  pose="sit"
                  scaleY={0.55}
                  position={[0, 0.05, -4.5]}
                  rotation={[0, 0, 0]}
                />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="scared"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  scaleY={0.85}
                  position={[-3.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* 11. climax_2: ACTIVE SPEAKER — Max shouts the truth and grows 0.85 -> 1.06 */}
            {frame >= B.climax_2[0] && frame < B.twist_1[0] && (
              <ScaledCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face="angry"
                skinColor={MAX.skinColor}
                pose="talk"
                scaleY={maxGrowScale}
                position={[0, 0.05, -4.5]}
                rotation={[0, 0, 0]}
              />
            )}

            {/* 12. twist_1: Grown Max's head near the hanging lamp — Mom + Grandma shocked */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <HangingLampProp position={[0, 0.05, -4.5]} />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="shocked"
                  scaleY={1.06}
                  position={[0, 0.05, -4.5]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="shocked"
                  skinColor={MOM.skinColor}
                  pose="shocked"
                  position={[-3.4, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <ScaledCharacter
                  outfit={GRANDMA.outfit}
                  hair={GRANDMA.hair}
                  face="shocked"
                  skinColor={GRANDMA.skinColor}
                  pose="shocked"
                  scaleY={1.15}
                  position={[3.4, 0.05, -4.5]}
                  rotation={[0, -0.35, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}

            {/* 13. twist_2: ACTIVE SPEAKER — Grandma close-up: "Truth is heavy..." */}
            {frame >= B.twist_2[0] && frame < B.finale_1[0] && (
              <ScaledCharacter
                outfit={GRANDMA.outfit}
                hair={GRANDMA.hair}
                face="calmSmile"
                skinColor={GRANDMA.skinColor}
                pose="talk"
                scaleY={1.15}
                position={[0, 0.05, -4.5]}
                rotation={[0, 0, 0]}
              />
            )}

            {/* 14. finale_1: Family group — Pip kept her height, the glued vase is back */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <TableProp position={[0, 0.05, -2.7]} />
                <VaseProp position={[0, 1.25, -2.7]} />
                <ScaledCharacter
                  outfit={GRANDMA.outfit}
                  hair={GRANDMA.hair}
                  face="happy"
                  skinColor={GRANDMA.skinColor}
                  pose="wave"
                  scaleY={1.15}
                  position={[-4.05, 0.05, -4.5]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[-1.35, 0.05, -4.5]}
                  rotation={[0, 0.2, 0]}
                  phaseOffset={0.4}
                />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  scaleY={1.06}
                  position={[1.35, 0.05, -4.5]}
                  rotation={[0, -0.2, 0]}
                  phaseOffset={0.8}
                />
                <ScaledCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="happy"
                  skinColor={PIP.skinColor}
                  pose="wave"
                  scaleY={0.55}
                  position={[4.05, 0.05, -4.5]}
                  rotation={[0, -0.25, 0]}
                  phaseOffset={1.1}
                />
              </>
            )}

            {/* 15. finale_2: ACTIVE SPEAKER — Max close-up, taller than Mom beside him */}
            {frame >= B.finale_2[0] && (
              <>
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  scaleY={1.06}
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.3, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Plaza — teacher measuring Max at the board, kids queued behind */}
            {frame < B.hook_2[0] && (
              <>
                <MeasuringBoardProp position={[-3.0, 0.2, -8.8]} />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  scaleY={0.85}
                  position={[-3.0, 0.2, -8.0]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={TEACHER.outfit}
                  hair={TEACHER.hair}
                  face="neutral"
                  skinColor={TEACHER.skinColor}
                  pose="point"
                  position={[-0.2, 0.2, -7.8]}
                  rotation={[0, -0.3, 0]}
                />
                <ScaledCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="idle"
                  scaleY={0.7}
                  position={[2.4, 0.2, -7.4]}
                  rotation={[0, -0.2, 0]}
                  phaseOffset={0.6}
                />
                <ScaledCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="idle"
                  scaleY={0.8}
                  position={[5.2, 0.2, -7.4]}
                  rotation={[0, -0.25, 0]}
                  phaseOffset={1.2}
                />
              </>
            )}

            {/* 2. hook_2: Max tells Mom a hard truth on the street — and pulses taller */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  scaleY={maxHook2Scale}
                  position={[-1.8, 0.2, -5.6]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[1.8, 0.2, -5.6]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* 3. world_1: The board on the street — teacher measures three kids */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <MeasuringBoardProp position={[0, 0.2, -7.0]} />
                <ScaledCharacter
                  outfit="School_Cardigan"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scaleY={0.78}
                  position={[0, 0.2, -6.3]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={TEACHER.outfit}
                  hair={TEACHER.hair}
                  face="neutral"
                  skinColor={TEACHER.skinColor}
                  pose="point"
                  position={[2.9, 0.2, -6.3]}
                  rotation={[0, -0.35, 0]}
                />
                <ScaledCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="idle"
                  scaleY={0.7}
                  position={[-3.1, 0.2, -5.9]}
                  rotation={[0, 0.2, 0]}
                  phaseOffset={0.6}
                />
                <ScaledCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="idle"
                  scaleY={0.8}
                  position={[-6.1, 0.2, -5.9]}
                  rotation={[0, 0.25, 0]}
                  phaseOffset={1.2}
                />
              </>
            )}

            {/* 4. world_2: Tiny proud Baker at the north sidewalk, Mayor towering behind */}
            {frame >= B.world_2[0] && frame < B.world_3[0] && (
              <>
                <BreadCrateProp position={[-13.1, 0.2, -6.7]} />
                <ScaledCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face="bigSmile"
                  skinColor={BAKER.skinColor}
                  pose="wave"
                  scaleY={0.62}
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
                <ScaledCharacter
                  outfit={MAYOR.outfit}
                  hair={MAYOR.hair}
                  face="smug"
                  skinColor={MAYOR.skinColor}
                  pose="idle"
                  scaleY={1.12}
                  position={[-14.5, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                  phaseOffset={0.5}
                />
                <ScaledCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Black_Messy_Anime"
                  face="happy"
                  skinColor="#E6B891"
                  pose="idle"
                  scaleY={0.8}
                  position={[-11.4, 0.2, -6.2]}
                  rotation={[0, -0.25, 0]}
                  phaseOffset={1.0}
                />
              </>
            )}

            {/* 5. world_3: Grandma seated at the street row, Max standing beside her */}
            {frame >= B.world_3[0] && frame < B.stakes_1[0] && (
              <>
                <ScaledCharacter
                  outfit={GRANDMA.outfit}
                  hair={GRANDMA.hair}
                  face="calmSmile"
                  skinColor={GRANDMA.skinColor}
                  pose="sit"
                  scaleY={1.15}
                  position={[-1.8, 0.2, -5.6]}
                  rotation={[0, 0.3, 0]}
                />
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  scaleY={0.85}
                  position={[1.8, 0.2, -5.6]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* 6. stakes_1: Max walking the street, shrinking — a townsfolk passes far behind */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <ScaledCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="tired"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  scaleY={0.85}
                  position={[maxWalkX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="walk"
                  position={[bgWalkX, 0.2, 5.8]}
                  rotation={[0, -Math.PI / 2, 0]}
                  phaseOffset={1.6}
                />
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
