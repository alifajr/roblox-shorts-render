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
import cuesData from '../data/shadow-law-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {SecretAuraFarm} from '../locations/SecretAuraFarm';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const SHADOW_LAW_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/shadow-law-cues.json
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
// Max — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Pip (little sister) — School_Cardigan + Blonde_Bob, skin #F5DEC9
// Mom — Teacher_Suspenders + Cute_Girl, skin #F2CCA8
// Keeper (farm) — Dark_Suit_Jacket + Black_Messy_Anime, skin #F5DEC9
// Lamplighter — Mechanic_Coveralls + Blonde, skin #D9A173
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const PIP = {
  outfit: 'School_Cardigan',
  hair: 'Blonde_Bob',
  skinColor: '#F5DEC9',
} as const;
const MOM = {
  outfit: 'Teacher_Suspenders',
  hair: 'Cute_Girl',
  skinColor: '#F2CCA8',
} as const;
const KEEPER = {
  outfit: 'Dark_Suit_Jacket',
  hair: 'Black_Messy_Anime',
  skinColor: '#F5DEC9',
} as const;
const LAMPLIGHTER = {
  outfit: 'Mechanic_Coveralls',
  hair: 'Blonde',
  skinColor: '#D9A173',
} as const;

/**
 * The story's device: a shadow that has slipped off its owner's feet.
 * A FLAT DARK silhouette lying on the ground — a flattened head disc, a
 * body slab and two thin arm slabs (all #05060a, roughness 1) over a flat
 * dark ground pool (circleGeometry). It is NEVER a second character and
 * NEVER floats: it hugs the floor at a character's feet, offset toward
 * -z / +x, and slides / stretches independently via its own props.
 * Local +z is the head direction; `rotY` aims it, `stretchZ` elongates it.
 * Small version: scale 0.6.
 */
const ShadowProp: React.FC<{
  position: [number, number, number];
  scale?: number;
  stretchZ?: number;
  rotY?: number;
}> = ({position, scale = 1, stretchZ = 1, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={[scale, 1, scale * stretchZ]}>
    {/* Flat dark pool anchored at the feet */}
    <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[0.62, 20]} />
      <meshStandardMaterial color="#05060a" roughness={1} />
    </mesh>
    {/* Head — flattened sphere, r=0.42, scale [1, 0.06, 1] */}
    <mesh position={[0, 0.03, 0.75]} scale={[1, 0.06, 1]}>
      <sphereGeometry args={[0.42, 12, 10]} />
      <meshStandardMaterial color="#05060a" roughness={1} />
    </mesh>
    {/* Body slab */}
    <mesh position={[0, 0.03, -0.35]} receiveShadow>
      <boxGeometry args={[0.85, 0.05, 1.7]} />
      <meshStandardMaterial color="#05060a" roughness={1} />
    </mesh>
    {/* Two thin arm slabs at the sides */}
    <mesh position={[-0.56, 0.03, -0.2]} rotation={[0, 0.25, 0]}>
      <boxGeometry args={[0.22, 0.05, 1.15]} />
      <meshStandardMaterial color="#05060a" roughness={1} />
    </mesh>
    <mesh position={[0.56, 0.03, -0.2]} rotation={[0, -0.25, 0]}>
      <boxGeometry args={[0.22, 0.05, 1.15]} />
      <meshStandardMaterial color="#05060a" roughness={1} />
    </mesh>
  </group>
);

/** The Lamplighter's lamp (physical 3D prop) — pole + emissive sphere head. */
const LampProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.7, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.09, 3.4, 8]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
    </mesh>
    <mesh position={[0, 3.62, 0]} castShadow>
      <sphereGeometry args={[0.34, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.4} />
    </mesh>
    <pointLight position={[0, 3.6, 0]} color="#ffd984" intensity={16} distance={11} />
  </group>
);

/**
 * Glass tank for carrying / storing a lost shadow (physical 3D prop) —
 * translucent glass box with a dark metal base and lid. With `withShadow`,
 * a tiny flat shadow lies curled on the tank floor inside the glass.
 */
const GlassTankProp: React.FC<{
  position: [number, number, number];
  withShadow?: boolean;
}> = ({position, withShadow = false}) => (
  <group position={position}>
    <mesh position={[0, 0.06, 0]} castShadow>
      <boxGeometry args={[1.5, 0.12, 1.1]} />
      <NoiseMaterial kind="metal" color="#334155" metalness={0.7} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.78, 0]}>
      <boxGeometry args={[1.4, 1.3, 1.0]} />
      <meshStandardMaterial color="#bfefff" roughness={0.15} transparent opacity={0.32} />
    </mesh>
    <mesh position={[0, 1.5, 0]} castShadow>
      <boxGeometry args={[1.5, 0.12, 1.1]} />
      <NoiseMaterial kind="metal" color="#334155" metalness={0.7} roughness={0.35} />
    </mesh>
    {withShadow && <ShadowProp position={[0, 0.13, 0]} scale={0.42} />}
  </group>
);

/**
 * 51.0-second 9:16 3D Roblox Short: "Your Shadow Leaves at Midnight"
 *
 * Rule: at midnight your shadow slips off your feet and walks the streets
 * alone; a shadow that gets lost means you start to fade. Pip's tiny
 * shadow lags, gets left behind, and sleeps in the smallest tank at the
 * Secret Aura Farm — it was never lost, it just could not keep up.
 * The tension meter is physical: flat ground shadows that slide ahead,
 * lag behind, stretch, shiver in a tank, and finally melt back onto feet.
 *
 * - 16 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Active-speaker close-ups: Mom on stakes_2, Keeper on twist_1,
 *   Max on finale_3
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/shadow-law.wav + src/data/shadow-law-cues.json)
 * - Zero floating cards, badges, UI popups, or Unicode emojis — ONLY clean
 *   <ShortsHUD /> captions; all story props are physical 3D meshes
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 */
export const ShadowLawShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor =
    (frame >= B.stakes_1[0] && frame < B.stakes_3[0]) ||
    (frame >= B.finale_1[0] && frame < B.finale_3[0]);
  const isFarm = frame >= B.climax_2[0] && frame < B.twist_3[0];

  let mood: TownMood = 'day';
  if (frame >= B.hook_1[0] && frame < B.hook_2[0]) mood = 'night';
  else if (frame >= B.hook_2[0] && frame < B.world_1[0]) mood = 'golden';
  else if (frame >= B.world_1[0] && frame < B.world_2[0]) mood = 'night';
  else if (frame >= B.world_2[0] && frame < B.stakes_1[0]) mood = 'golden';
  else if (frame >= B.climax_1[0] && frame < B.climax_2[0]) mood = 'night';
  else if (frame >= B.twist_3[0] && frame < B.finale_1[0]) mood = 'night';
  else if (frame >= B.finale_3[0]) mood = 'golden';

  // --- Dynamic prop / character motion -------------------------------------
  // hook_1: the townsfolk drift east while their shadows slide ahead of them
  const hook1T = beatT(frame, B.hook_1);
  const hook1Drift = lerp(-0.5, 0.5, hook1T);
  const hook1Slide = lerp(0.5, 1.8, hook1T);

  // hook_2: at dawn the kid's shadow slides back under his feet
  const hook2ShadowX = -2.9 + lerp(2.3, 0.35, beatT(frame, B.hook_2));

  // world_1: the Lamplighter walks the north sidewalk all night
  const lampX = lerp(-8.5, -4.5, beatT(frame, B.world_1));

  // world_2: Max walks fast; Pip walks behind him, her tiny shadow lagging
  const world2T = beatT(frame, B.world_2);
  const maxWalkX = lerp(-5.5, -2.5, world2T);
  const pipWalkX = maxWalkX - 3.4;
  const pipLag = lerp(0.9, 2.6, world2T);

  // stakes_3: Max runs between three search spots, stopping to look at each
  const s3Phase = beatT(frame, B.stakes_3) * 3;
  const s3Idx = Math.min(2, Math.floor(s3Phase));
  const s3Local = s3Phase - s3Idx;
  const s3Spots = [-7.5, -2.9, 1.8];
  const s3From = s3Idx === 0 ? -10.5 : s3Spots[s3Idx - 1];
  const searchX = lerp(s3From, s3Spots[s3Idx], Math.min(1, s3Local / 0.55));
  const searchPose: PoseName =
    s3Local < 0.55 ? 'run' : s3Idx === 1 ? 'shocked' : 'point';
  const searchFace: FaceId =
    s3Local < 0.55 ? 'neutral' : s3Idx === 1 ? 'shocked' : 'confused';

  // climax_1: Max's own shadow stretches toward the street, tugging him along
  const climax1T = beatT(frame, B.climax_1);
  const shadowStretch = lerp(1, 1.8, climax1T);
  const maxFollowX = lerp(-3.6, -2.6, climax1T);

  // climax_3: Pip's little shadow shivers in front of the smallest tank
  const tankShadowJitter = Math.sin(frame * 1.8) * 0.07;

  // twist_3: Max walks home slowly, carrying the glass tank at chest height
  const carryX = lerp(-5.0, -1.8, beatT(frame, B.twist_3));

  // finale_1: the little shadow slides out of the tank, back onto Pip's feet
  const finale1T = beatT(frame, B.finale_1);
  const returnShadowPos: [number, number, number] = [
    lerp(0, 1.7, finale1T),
    0.09,
    lerp(-3.3, -4.15, finale1T),
  ];

  // finale_3: Max walks slower now — Pip keeps up behind him
  const slowX = lerp(-1.6, 0.4, beatT(frame, B.finale_3));

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 3.2, -6.2], fov: 50};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Night street — three townsfolk walking, shadows sliding ahead
    const t = beatT(frame, B.hook_1);
    cam = {
      pos: [lerp(-1.8, 0.4, t), lerp(5.4, 4.8, t), lerp(7.6, 6.4, t)],
      lookAt: [0, lerp(3.2, 2.8, t), -6.2],
      fov: 50,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Dawn (golden) — a kid's shadow slides back under his feet
    const t = beatT(frame, B.hook_2);
    cam = {
      pos: [lerp(-1.6, -2.1, t), 4.1, lerp(3.2, 2.3, t)],
      lookAt: [-2.9, 2.9, -6.0],
      fov: 46,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Night — tracking the Lamplighter and the loose shadows
    const t = beatT(frame, B.world_1);
    cam = {
      pos: [lampX + 1.3, 4.2, lerp(2.8, 2.0, t)],
      lookAt: [lampX, 3.0, -6.0],
      fov: 48,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2: Sunset (golden) — tracking Max + Pip, her shadow lagging
    const t = world2T;
    const midX = maxWalkX - 1.7;
    cam = {
      pos: [midX + 0.9, 4.4, lerp(3.4, 2.6, t)],
      lookAt: [midX, 2.9, -6.1],
      fov: 50,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1: INDOOR morning — Pip alone in the bed area, pale, no shadow
    const t = beatT(frame, B.stakes_1);
    cam = {
      pos: [lerp(0.6, 0.1, t), 4.0, lerp(3.2, 2.2, t)],
      lookAt: [0, 3.3, -4.5],
      fov: 45,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2: INDOOR — ACTIVE SPEAKER: Mom medium close-up, terrified
    const t = beatT(frame, B.stakes_2);
    cam = {
      pos: [lerp(-0.6, -0.2, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.6, -4.5],
      fov: 45,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3: Day — wide tracking shot of Max searching spot to spot
    const t = beatT(frame, B.stakes_3);
    cam = {
      pos: [searchX * 0.55, 4.6, lerp(7.4, 6.2, t)],
      lookAt: [searchX, 3.0, -6.0],
      fov: 52,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Night — Max's shadow stretches toward the street; he follows
    const t = climax1T;
    cam = {
      pos: [lerp(-1.4, -1.9, t), 4.2, lerp(2.8, 1.9, t)],
      lookAt: [maxFollowX, 2.8, -6.0],
      fov: 47,
    };
  } else if (frame < B.climax_3[0]) {
    // 9. climax_2: SecretAuraFarm — wide reveal of the glowing shadow tanks
    const t = beatT(frame, B.climax_2);
    cam = {
      pos: [lerp(1.2, 0.4, t), lerp(6.0, 5.5, t), lerp(12.0, 11.0, t)],
      lookAt: [0, 2.6, -4.5],
      fov: 52,
    };
  } else if (frame < B.twist_1[0]) {
    // 10. climax_3: Close on the smallest tank — Pip's shadow shivering in front
    const t = beatT(frame, B.climax_3);
    cam = {
      pos: [lerp(-6.4, -6.8, t), 3.6, lerp(4.8, 3.9, t)],
      lookAt: [-7.2, 1.7, -1.2],
      fov: 46,
    };
  } else if (frame < B.twist_2[0]) {
    // 11. twist_1: Farm — ACTIVE SPEAKER: Keeper medium close-up among the tanks
    const t = beatT(frame, B.twist_1);
    cam = {
      pos: [lerp(-1.6, -1.9, t), 3.9, lerp(4.4, 3.6, t)],
      lookAt: [-2.2, 3.6, -2.0],
      fov: 45,
    };
  } else if (frame < B.twist_3[0]) {
    // 12. twist_2: Farm two-shot — Keeper explains, Max listens (>= 3.2 apart)
    const t = beatT(frame, B.twist_2);
    cam = {
      pos: [lerp(-0.6, 0.2, t), 4.6, lerp(6.4, 5.6, t)],
      lookAt: [-0.2, 3.1, -2.0],
      fov: 50,
    };
  } else if (frame < B.finale_1[0]) {
    // 13. twist_3: Night street — tracking Max carrying the tank home, slowly
    const t = beatT(frame, B.twist_3);
    cam = {
      pos: [carryX + 1.2, 4.0, lerp(2.6, 1.9, t)],
      lookAt: [carryX, 3.1, -6.0],
      fov: 46,
    };
  } else if (frame < B.finale_2[0]) {
    // 14. finale_1: INDOOR — the tank on the floor, the shadow sliding home
    const t = finale1T;
    cam = {
      pos: [lerp(-0.7, 0.2, t), 4.0, lerp(4.6, 3.7, t)],
      lookAt: [0.3, 2.8, -4.3],
      fov: 48,
    };
  } else if (frame < B.finale_3[0]) {
    // 15. finale_2: INDOOR — Pip sits up, color back, her shadow at her feet
    const t = beatT(frame, B.finale_2);
    cam = {
      pos: [lerp(1.4, 1.0, t), 3.8, lerp(3.0, 2.1, t)],
      lookAt: [0.9, 2.9, -4.5],
      fov: 45,
    };
  } else {
    // 16. finale_3: Dawn (golden) — ACTIVE SPEAKER: Max close-up walking slow,
    // Pip keeping up behind him, both shadows trailing on the ground
    const t = beatT(frame, B.finale_3);
    cam = {
      pos: [slowX + 0.9, 4.0, lerp(2.2, 1.5, t)],
      lookAt: [slowX, 3.5, -6.0],
      fov: 45,
    };
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/shadow-law.wav')} />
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

            {/* 5. stakes_1: Pip woke up pale as paper — her shadow never came home (NO shadow prop) */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <RobloxSeedCharacter
                outfit={PIP.outfit}
                hair={PIP.hair}
                face="tired"
                skinColor="#F7E8D8"
                pose="idle"
                position={[0, 0.05, -4.5]}
                rotation={[-0.08, 0.1, 0]}
              />
            )}

            {/* 6. stakes_2: ACTIVE SPEAKER — Mom: "She is fading, Max..." */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <RobloxSeedCharacter
                outfit={MOM.outfit}
                hair={MOM.hair}
                face="scared"
                skinColor={MOM.skinColor}
                pose="talk"
                position={[0, 0.05, -4.5]}
                rotation={[0, 0, 0]}
              />
            )}

            {/* 14. finale_1: At her bedside — the little shadow slides out of the tank onto her feet */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <GlassTankProp position={[0, 0.05, -3.3]} />
                <ShadowProp position={returnShadowPos} scale={0.6} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="tired"
                  skinColor="#F7E8D8"
                  pose="sit"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* 15. finale_2: Pip sits up and smiles — color back, shadow home at her feet */}
            {frame >= B.finale_2[0] && frame < B.finale_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-2.7, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="bigSmile"
                  skinColor={PIP.skinColor}
                  pose="sit"
                  position={[0.9, 0.05, -4.5]}
                  rotation={[0, -0.15, 0]}
                  phaseOffset={0.5}
                />
                <ShadowProp position={[0.9, 0.09, -4.15]} scale={0.6} />
              </>
            )}
          </>
        ) : isFarm ? (
          <>
            <SecretAuraFarm alertLights={false} />

            {/* 9. climax_2: Wide reveal — Max steps into the farm of glowing tanks */}
            {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[-1.8, 0, 4.8]}
                  rotation={[0, 0.55, 0]}
                />
                <ShadowProp position={[-1.3, 0.03, 5.15]} />
              </>
            )}

            {/* 10. climax_3: The smallest tank — Pip's little shadow, curled up and shivering */}
            {frame >= B.climax_3[0] && frame < B.twist_1[0] && (
              <>
                <ShadowProp
                  position={[-7.2 + tankShadowJitter, 0.03, 0.55]}
                  scale={0.6}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="shocked"
                  skinColor={MAX.skinColor}
                  pose="shocked"
                  position={[-3.6, 0, 0.8]}
                  rotation={[0, -0.9, 0]}
                />
              </>
            )}

            {/* 11. twist_1: ACTIVE SPEAKER — the Keeper: "It was not lost, boy..." */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <RobloxSeedCharacter
                outfit={KEEPER.outfit}
                hair={KEEPER.hair}
                face="calmSmile"
                skinColor={KEEPER.skinColor}
                pose="talk"
                position={[-2.2, 0, -2.0]}
                rotation={[0, 0.15, 0]}
              />
            )}

            {/* 12. twist_2: Keeper + Max two-shot — "Shadows keep up with love, not speed" */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={KEEPER.outfit}
                  hair={KEEPER.hair}
                  face="calmSmile"
                  skinColor={KEEPER.skinColor}
                  pose="point"
                  position={[-2.4, 0, -2.0]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[1.6, 0, -2.0]}
                  rotation={[0, -0.3, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Midnight — three townsfolk, each shadow slipping ahead of their feet */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="walk"
                  position={[-3.8 + hook1Drift, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp
                  position={[-3.8 + hook1Drift + hook1Slide, 0.23, -6.0]}
                  rotY={Math.PI / 2}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="walk"
                  phaseOffset={0.7}
                  position={[hook1Drift, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp
                  position={[hook1Drift + hook1Slide, 0.23, -6.0]}
                  rotY={Math.PI / 2}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="tired"
                  skinColor="#C68659"
                  pose="walk"
                  phaseOffset={1.3}
                  position={[3.8 + hook1Drift, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp
                  position={[3.8 + hook1Drift + hook1Slide, 0.23, -6.0]}
                  rotY={Math.PI / 2}
                />
              </>
            )}

            {/* 2. hook_2: Sunrise — the kid's shadow slides back under his feet */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-2.9, 0.2, -6.0]}
                  rotation={[0, 0.15, 0]}
                />
                <ShadowProp position={[hook2ShadowX, 0.23, -5.8]} scale={0.7} rotY={Math.PI / 2} />
              </>
            )}

            {/* 3. world_1: The Lamplighter walks all night, two loose shadows trailing him */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={LAMPLIGHTER.outfit}
                  hair={LAMPLIGHTER.hair}
                  face="neutral"
                  skinColor={LAMPLIGHTER.skinColor}
                  pose="walk"
                  position={[lampX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <LampProp position={[lampX + 0.75, 0.2, -5.35]} />
                <ShadowProp
                  position={[lampX - 2.3 + Math.sin(frame * 0.05) * 0.15, 0.23, -6.35]}
                  rotY={Math.PI / 2}
                />
                <ShadowProp
                  position={[lampX - 4.1 + Math.cos(frame * 0.04) * 0.15, 0.23, -5.7]}
                  scale={0.85}
                  rotY={Math.PI / 2}
                />
              </>
            )}

            {/* 4. world_2: Max's shadow is fast — Pip's tiny shadow lags further and further behind */}
            {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[maxWalkX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp position={[maxWalkX + 0.55, 0.23, -5.85]} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="neutral"
                  skinColor={PIP.skinColor}
                  pose="walk"
                  phaseOffset={0.6}
                  position={[pipWalkX, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp
                  position={[pipWalkX - pipLag, 0.23, -6.45]}
                  scale={0.6}
                  rotY={-Math.PI / 2}
                />
              </>
            )}

            {/* 7. stakes_3: All day Max searches — running spot to spot, looking everywhere */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <RobloxSeedCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face={searchFace}
                skinColor={MAX.skinColor}
                pose={searchPose}
                position={[searchX, 0.2, -6.0]}
                rotation={[0, searchPose === 'run' ? Math.PI / 2 - 0.3 : 0.15, 0]}
              />
            )}

            {/* 8. climax_1: At midnight Max's own shadow stretches toward the street, tugging him */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="shocked"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[maxFollowX, 0.2, -6.0]}
                  rotation={[0, 0.3, 0]}
                />
                <ShadowProp
                  position={[maxFollowX, 0.23, -6.0 + (shadowStretch - 1) * 0.55]}
                  stretchZ={shadowStretch}
                />
              </>
            )}

            {/* 13. twist_3: Max carries the tank home through the dark, one slow step at a time */}
            {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[carryX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <GlassTankProp position={[carryX + 0.85, 1.8, -5.5]} withShadow />
                <ShadowProp position={[carryX - 0.5, 0.23, -6.3]} rotY={-Math.PI / 2} />
              </>
            )}

            {/* 16. finale_3: Dawn — Max walks slower now; Pip keeps up behind him */}
            {frame >= B.finale_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[slowX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp position={[slowX - 1.0, 0.23, -6.35]} rotY={-Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={PIP.outfit}
                  hair={PIP.hair}
                  face="happy"
                  skinColor={PIP.skinColor}
                  pose="walk"
                  phaseOffset={0.6}
                  position={[slowX - 3.6, 0.2, -6.3]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <ShadowProp
                  position={[slowX - 4.4, 0.23, -6.55]}
                  scale={0.6}
                  rotY={-Math.PI / 2}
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
