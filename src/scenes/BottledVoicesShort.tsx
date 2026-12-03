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
import cuesData from '../data/bottled-voices-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {SecretAuraFarm} from '../locations/SecretAuraFarm';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const BOTTLED_VOICES_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/bottled-voices-cues.json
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

// Character locks (kit catalog, see scene-specs.md section 8):
// Max (hero, narrator) — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Theo — School_Cardigan + Black_Messy_Anime, skin #F2CCA8
// Mom — Teacher_Suspenders + Cute_Girl, skin #F2CCA8
// Keeper (farm) — Dark_Suit_Jacket + Black_Messy_Anime, skin #F5DEC9
// Collector — Security_Guard + Black_Messy_Anime
// Shouting kid (hook) — School_Cardigan + Bacon_Brown
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const THEO = {
  outfit: 'School_Cardigan',
  hair: 'Black_Messy_Anime',
  skinColor: '#F2CCA8',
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
const COLLECTOR = {
  outfit: 'Security_Guard',
  hair: 'Black_Messy_Anime',
  skinColor: '#E6B891',
} as const;
const KID = {
  outfit: 'School_Cardigan',
  hair: 'Bacon_Brown',
  skinColor: '#D9A173',
} as const;

/**
 * The story's device: a VOICE BOTTLE — a physical glass jar the Night
 * Collectors carry. Translucent glass cylinder + neck, a cork cylinder
 * stopper, and — ONLY while the bottle holds a stolen voice — a small
 * glowing sphere floating INSIDE the glass. An empty bottle is just
 * glass and cork: dark inside. Never a card, badge or UI element.
 */
const VoiceBottleProp: React.FC<{
  position: [number, number, number];
  hasVoice?: boolean;
  scale?: number;
  glowColor?: string;
}> = ({position, hasVoice = true, scale = 1, glowColor = '#67e8f9'}) => {
  const frame = useCurrentFrame();
  const pulse = 1.9 + Math.sin(frame * 0.3 + position[0]) * 0.55;
  return (
    <group position={position} scale={scale}>
      {/* Metal base ring */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.46, 0.12, 14]} />
        <NoiseMaterial kind="metal" color="#475569" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Translucent glass body */}
      <mesh position={[0, 0.62, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.4, 1.05, 14]} />
        <meshStandardMaterial color="#bfefff" roughness={0.15} transparent opacity={0.5} />
      </mesh>
      {/* Glass neck */}
      <mesh position={[0, 1.28, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.3, 0.3, 12]} />
        <meshStandardMaterial color="#bfefff" roughness={0.15} transparent opacity={0.5} />
      </mesh>
      {/* Cork stopper */}
      <mesh position={[0, 1.52, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.21, 0.3, 12]} />
        <NoiseMaterial kind="wood" color="#c19a6b" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
      {/* The stolen voice itself — a glowing sphere INSIDE the glass */}
      {hasVoice && (
        <>
          <mesh position={[0, 0.62, 0]}>
            <sphereGeometry args={[0.23, 12, 12]} />
            <meshStandardMaterial
              color={glowColor}
              emissive={glowColor}
              emissiveIntensity={pulse}
              roughness={0.2}
            />
          </mesh>
          <pointLight position={[0, 0.7, 0]} color={glowColor} intensity={5} distance={4.5} />
        </>
      )}
    </group>
  );
};

/** A loose voice-light: a small glowing sphere that can fly free of its bottle. */
const VoiceFlyProp: React.FC<{
  position: [number, number, number];
  scale?: number;
  glowColor?: string;
}> = ({position, scale = 1, glowColor = '#67e8f9'}) => (
  <group position={position} scale={scale}>
    <mesh>
      <sphereGeometry args={[0.26, 12, 12]} />
      <meshStandardMaterial
        color={glowColor}
        emissive={glowColor}
        emissiveIntensity={2.6}
        roughness={0.2}
      />
    </mesh>
    <pointLight color={glowColor} intensity={7} distance={6} />
  </group>
);

/**
 * A farm shelf unit stacked with rows of voice bottles — every bottle
 * glowing with the voice trapped inside it. Physical wood + glass only.
 */
const BottleShelfProp: React.FC<{
  position: [number, number, number];
  rotY?: number;
}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {/* Side supports */}
    {[-1.85, 1.85].map((sx) => (
      <mesh key={sx} position={[sx, 1.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 3.1, 0.95]} />
        <NoiseMaterial kind="wood" color="#5c3a21" repeat={[1, 2]} bumpScale={0.08} roughness={0.8} />
      </mesh>
    ))}
    {/* Two shelf planks, each holding a row of three voice bottles */}
    {[1.05, 2.35].map((sy) => (
      <group key={sy}>
        <mesh position={[0, sy, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.9, 0.14, 0.95]} />
          <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.08} roughness={0.8} />
        </mesh>
        {[-1.2, 0, 1.2].map((bx, i) => (
          <VoiceBottleProp
            key={bx}
            position={[bx, sy + 0.07, 0]}
            scale={0.62}
            glowColor={i === 1 ? '#fda4af' : '#67e8f9'}
          />
        ))}
      </group>
    ))}
  </group>
);

/** Hand lantern the Collector carries through the night fields (physical prop). */
const LanternProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.75, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 1.5, 8]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
    </mesh>
    <mesh position={[0, 1.68, 0]} castShadow>
      <sphereGeometry args={[0.24, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.4} />
    </mesh>
    <pointLight position={[0, 1.68, 0]} color="#ffd984" intensity={10} distance={9} />
  </group>
);

/** Indoor stairs: three stacked wooden steps (physical prop for the fall). */
const StairsProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {[0, 1, 2].map((i) => (
      <mesh
        key={i}
        position={[0, 0.28 * (i + 1), -0.95 * i]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[2.6, 0.56 * (i + 1), 0.95]} />
        <NoiseMaterial kind="wood" color="#7a4a26" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Small indoor table with a sheet of paper on it (the school-play script). */
const TableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.3, 1.05, 1.25]} />
      <NoiseMaterial kind="wood" color="#5c3a21" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    {/* The play script — a plain white sheet lying flat on the table */}
    <mesh position={[-0.35, 1.12, 0.05]} rotation={[0, 0.3, 0]} castShadow>
      <boxGeometry args={[0.95, 0.04, 1.25]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.02} roughness={0.9} />
    </mesh>
  </group>
);

/** Wooden crate with a voice bottle standing on top (farm two-shot dressing). */
const CrateBottleProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.95, 0.9, 0.95]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <VoiceBottleProp position={[0, 0.92, 0]} scale={0.8} />
  </group>
);

/**
 * 53.6-second 9:16 3D Roblox Short: "They Bottle Your Voice"
 *
 * Rule: shout after dark and the Night Collectors bottle your voice.
 * Theo spends his one scream saving his baby sister — and goes silent.
 * His voice waits in a glass bottle on the Secret Aura Farm until Max
 * speaks FOR him at noon in the plaza.
 *
 * - 15 beats, one hard-cut shot per beat, slow lerp camera move in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/bottled-voices.wav + src/data/bottled-voices-cues.json)
 * - The voice bottle is a physical glass prop; a glowing sphere lives
 *   INSIDE it only while it holds a voice. Theo's silence is shown with
 *   his sad face and hands raised to his mouth — never UI.
 * - Zero floating cards, badges, UI popups or Unicode emojis — ONLY
 *   clean <ShortsHUD /> captions. Characters spaced >= 2.6 units apart
 *   (>= 3.2 while moving).
 */
export const BottledVoicesShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor = frame >= B.stakes_1[0] && frame < B.climax_1[0];
  const isFarm =
    (frame >= B.world_2[0] && frame < B.stakes_1[0]) ||
    (frame >= B.climax_2[0] && frame < B.twist_3[0]) ||
    (frame >= B.finale_1[0] && frame < B.finale_2[0]);

  let mood: TownMood = 'day';
  if (
    (frame >= B.hook_1[0] && frame < B.hook_2[0]) ||
    (frame >= B.world_1[0] && frame < B.world_2[0]) ||
    (frame >= B.climax_1[0] && frame < B.climax_2[0])
  ) {
    mood = 'night';
  } else if (frame >= B.finale_3[0]) {
    mood = 'golden';
  }

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.4, -6.0], fov: 48};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Night street — a kid shouts; the Collector closes in, glowing bottle in hand
    const t = beatT(frame, B.hook_1);
    cam = {
      pos: [lerp(-1.2, 0.1, t), 4.3, lerp(2.6, 1.6, t)],
      lookAt: [0.1, 3.2, -6.0],
      fov: 47,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Morning — the same kid opens his mouth; his voice-light flies up and away
    const t = beatT(frame, B.hook_2);
    cam = {
      pos: [lerp(-1.0, -1.5, t), 4.2, lerp(1.8, 1.0, t)],
      lookAt: [-1.8, 3.6, -6.0],
      fov: 45,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Night — the whole town whispers, heads tilted close, under the lamps
    const t = beatT(frame, B.world_1);
    cam = {
      pos: [lerp(-2.6, -1.4, t), 4.6, lerp(5.4, 4.4, t)],
      lookAt: [-1.5, 3.2, -6.2],
      fov: 50,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2: SecretAuraFarm wide reveal — tanks pulse, shelves of bottled voices
    const t = beatT(frame, B.world_2);
    cam = {
      pos: [lerp(-2.2, 2.2, t), lerp(5.8, 5.2, t), lerp(12.5, 11.2, t)],
      lookAt: [0, 2.8, -5.0],
      fov: 52,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1: INDOOR — Theo and his baby sister by the stairs; she starts to tilt
    const t = beatT(frame, B.stakes_1);
    cam = {
      pos: [lerp(-0.8, 0.2, t), 4.0, lerp(4.4, 3.4, t)],
      lookAt: [0.3, 2.9, -4.8],
      fov: 48,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2: INDOOR — Theo lunges and catches her with one reaching arm
    const t = beatT(frame, B.stakes_2);
    cam = {
      pos: [lerp(-0.6, 0.0, t), 4.0, lerp(4.2, 3.2, t)],
      lookAt: [-0.3, 3.0, -4.5],
      fov: 47,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3: INDOOR morning — silent Theo at the table, script in front of him, Mom worried
    const t = beatT(frame, B.stakes_3);
    cam = {
      pos: [lerp(0.5, 0.0, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [-0.6, 3.3, -4.5],
      fov: 45,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Night town edge — Max trails the Collector's lantern toward the farm
    const t = beatT(frame, B.climax_1);
    const collectorX = lerp(-3.5, 3.5, t);
    cam = {
      pos: [collectorX - 0.5, 4.4, lerp(3.0, 2.2, t)],
      lookAt: [collectorX - 1.2, 3.2, -6.0],
      fov: 48,
    };
  } else if (frame < B.twist_1[0]) {
    // 9. climax_2: Farm interior — slow wide pan; Max small at the entrance, shelves of voices
    const t = beatT(frame, B.climax_2);
    cam = {
      pos: [lerp(1.4, 0.2, t), lerp(6.2, 5.6, t), lerp(12.5, 11.4, t)],
      lookAt: [0, 2.6, -4.5],
      fov: 52,
    };
  } else if (frame < B.twist_2[0]) {
    // 10. twist_1: Farm — ACTIVE SPEAKER: the Keeper medium close-up among the tanks
    const t = beatT(frame, B.twist_1);
    cam = {
      pos: [lerp(-1.6, -1.9, t), 3.9, lerp(4.4, 3.6, t)],
      lookAt: [-2.2, 3.6, -2.0],
      fov: 45,
    };
  } else if (frame < B.twist_3[0]) {
    // 11. twist_2: Farm two-shot — the Keeper points out the one crack in the law
    const t = beatT(frame, B.twist_2);
    cam = {
      pos: [lerp(-0.6, 0.2, t), 4.6, lerp(6.4, 5.6, t)],
      lookAt: [-0.2, 3.1, -2.0],
      fov: 50,
    };
  } else if (frame < B.finale_1[0]) {
    // 12. twist_3: Noon plaza — Max performs Theo's lines from the City Hall steps
    const t = beatT(frame, B.twist_3);
    cam = {
      pos: [lerp(-1.2, 0.4, t), lerp(5.2, 4.7, t), lerp(5.8, 4.6, t)],
      lookAt: [0, 3.9, -9.8],
      fov: 50,
    };
  } else if (frame < B.finale_2[0]) {
    // 13. finale_1: Farm — one bottle's voice bursts out of its tank and flies home
    const t = beatT(frame, B.finale_1);
    cam = {
      pos: [lerp(-1.8, -0.8, t), lerp(5.6, 5.0, t), lerp(11.5, 10.2, t)],
      lookAt: [-4.5, 2.8, -1.5],
      fov: 52,
    };
  } else if (frame < B.finale_3[0]) {
    // 14. finale_2: Plaza steps as a stage — Theo opens the play, the crowd cries laughing
    const t = beatT(frame, B.finale_2);
    cam = {
      pos: [lerp(1.0, 0.2, t), lerp(5.4, 4.9, t), lerp(6.0, 4.8, t)],
      lookAt: [0, 4.0, -10.2],
      fov: 50,
    };
  } else {
    // 15. finale_3: Golden street — ACTIVE SPEAKER: Max medium close-up
    const t = beatT(frame, B.finale_3);
    cam = {
      pos: [lerp(-1.6, -2.0, t), 4.1, lerp(1.8, 1.0, t)],
      lookAt: [-2.9, 3.7, -6.0],
      fov: 44,
    };
  }

  // ---- Dynamic transforms -------------------------------------------------
  // hook_1: Collector walks in toward the shouting kid, stopping 3.2 units away
  const collectorApproachX = lerp(4.6, 1.4, beatT(frame, B.hook_1));
  // hook_2: the kid's voice-light arcs up and away, shrinking as it fades
  const flyT = beatT(frame, B.hook_2);
  const flyPos: [number, number, number] = [
    lerp(-1.8, -0.4, flyT),
    lerp(3.7, 7.6, flyT),
    lerp(-5.3, -8.8, flyT),
  ];
  // stakes_1: baby sister tilts toward the stairs in the last third of the beat
  const sisterTiltT = Math.max(0, Math.min(1, (beatT(frame, B.stakes_1) - 0.65) / 0.35));
  const sisterTiltZ = -0.52 * sisterTiltT;
  // stakes_2: Theo lunges across the room, then holds his reaching (point) pose
  const lungeT = Math.min(1, beatT(frame, B.stakes_2) * 1.6);
  const theoLungeX = lerp(-2.3, -0.9, lungeT);
  const theoLungePose: PoseName = lungeT < 1 ? 'walk' : 'point';
  // climax_1: Collector leads, Max follows exactly 3.6 units behind
  const followCollectorX = lerp(-3.5, 3.5, beatT(frame, B.climax_1));
  const followMaxX = followCollectorX - 3.6;
  // twist_3: Max swaps pose + face every third of the performance beat
  const twist3T = beatT(frame, B.twist_3);
  const maxStagePose: PoseName = twist3T < 1 / 3 ? 'talk' : twist3T < 2 / 3 ? 'point' : 'talk';
  const maxStageFace: FaceId = twist3T < 1 / 3 ? 'bigSmile' : twist3T < 2 / 3 ? 'yeah' : 'laugh';
  // finale_1: the freed voice swells inside the tank, then bursts out toward town
  const burstT = beatT(frame, B.finale_1);
  const burstFlyT = Math.max(0, Math.min(1, (burstT - 0.3) / 0.7));
  const burstPos: [number, number, number] =
    burstT < 0.3
      ? [-7.2, 2.7, -1.2]
      : [
          lerp(-7.2, -1.5, burstFlyT),
          lerp(2.7, 4.8, burstFlyT) + Math.sin(burstFlyT * Math.PI) * 1.2,
          lerp(-1.2, 7.5, burstFlyT),
        ];
  const burstScale = burstT < 0.3 ? lerp(0.7, 1.7, burstT / 0.3) : lerp(1.7, 1.1, burstFlyT);

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/bottled-voices.wav')} />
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

            {/* 5. stakes_1: Theo watches his baby sister wobble toward the stairs */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <StairsProp position={[2.9, 0.05, -6.4]} />
                <RobloxSeedCharacter
                  outfit={THEO.outfit}
                  hair={THEO.hair}
                  face="calmSmile"
                  skinColor={THEO.skinColor}
                  pose="idle"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face={sisterTiltT > 0.4 ? 'scared' : 'happy'}
                  skinColor="#F5DEC9"
                  pose="idle"
                  scale={0.55}
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.15, sisterTiltZ]}
                  phaseOffset={0.7}
                />
              </>
            )}

            {/* 6. stakes_2: Theo screams her name and catches her with one hand */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <StairsProp position={[2.9, 0.05, -6.4]} />
                <RobloxSeedCharacter
                  outfit={THEO.outfit}
                  hair={THEO.hair}
                  face="shocked"
                  skinColor={THEO.skinColor}
                  pose={theoLungePose}
                  position={[theoLungeX, 0.05, -4.5]}
                  rotation={[0, Math.PI / 2 - 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F5DEC9"
                  pose="shocked"
                  scale={0.55}
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.2, 0]}
                  phaseOffset={0.4}
                />
              </>
            )}

            {/* 7. stakes_3: Morning — Theo opens his mouth and only air comes out.
                Sad face, hands raised to his mouth; Mom worried beside him. */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <TableProp position={[0, 0.05, -4.9]} />
                <RobloxSeedCharacter
                  outfit={THEO.outfit}
                  hair={THEO.hair}
                  face="crying"
                  skinColor={THEO.skinColor}
                  pose="shocked"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="scared"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[-0.06, -0.35, 0]}
                  phaseOffset={0.5}
                />
              </>
            )}
          </>
        ) : isFarm ? (
          <>
            <SecretAuraFarm alertLights={false} />

            {/* 4. world_2: The voice farm — rows of glowing bottles on the shelves */}
            {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
              <>
                <BottleShelfProp position={[-4.6, 0, -10.1]} />
                <BottleShelfProp position={[4.6, 0, -10.1]} />
              </>
            )}

            {/* 9. climax_2: Max steps into the farm — thousands of humming tanks */}
            {frame >= B.climax_2[0] && frame < B.twist_1[0] && (
              <>
                <BottleShelfProp position={[-4.6, 0, -10.1]} />
                <BottleShelfProp position={[4.6, 0, -10.1]} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="woah"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[-1.8, 0, 4.8]}
                  rotation={[0, 0.55, 0]}
                />
              </>
            )}

            {/* 10. twist_1: ACTIVE SPEAKER — the Keeper: "We do not steal them, boy." */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <CrateBottleProp position={[-4.6, 0, -2.2]} />
                <RobloxSeedCharacter
                  outfit={KEEPER.outfit}
                  hair={KEEPER.hair}
                  face="calmSmile"
                  skinColor={KEEPER.skinColor}
                  pose="talk"
                  position={[-2.2, 0, -2.0]}
                  rotation={[0, 0.15, 0]}
                />
              </>
            )}

            {/* 11. twist_2: The Keeper points out the crack in the law; Max listens */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <CrateBottleProp position={[-0.4, 0, -4.4]} />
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

            {/* 13. finale_1: The fortieth line — a voice bursts out of its tank and flies home */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <BottleShelfProp position={[-4.6, 0, -10.1]} />
                <BottleShelfProp position={[4.6, 0, -10.1]} />
                <VoiceFlyProp position={burstPos} scale={burstScale} />
                <RobloxSeedCharacter
                  outfit={KEEPER.outfit}
                  hair={KEEPER.hair}
                  face="calmSmile"
                  skinColor={KEEPER.skinColor}
                  pose="idle"
                  position={[-3.6, 0, 2.6]}
                  rotation={[0, -2.35, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: A kid shouts after dark — the Collector comes for his voice */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={KID.outfit}
                  hair={KID.hair}
                  face="shocked"
                  skinColor={KID.skinColor}
                  pose="talk"
                  position={[-1.8, 0.2, -6.0]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={COLLECTOR.outfit}
                  hair={COLLECTOR.hair}
                  face="hmph"
                  skinColor={COLLECTOR.skinColor}
                  pose="walk"
                  position={[collectorApproachX, 0.2, -6.0]}
                  rotation={[0, -Math.PI / 2 + 0.3, 0]}
                  phaseOffset={0.3}
                />
                {/* The glowing voice bottle carried at the Collector's side */}
                <VoiceBottleProp
                  position={[collectorApproachX - 0.95, 1.45, -5.5]}
                  scale={0.9}
                />
              </>
            )}

            {/* 2. hook_2: Morning — he opens his mouth and his voice flies away for good */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={KID.outfit}
                  hair={KID.hair}
                  face="woah"
                  skinColor={KID.skinColor}
                  pose="talk"
                  position={[-1.8, 0.2, -6.0]}
                  rotation={[0, 0.2, 0]}
                />
                {/* The empty bottle left behind on the sidewalk — dark inside */}
                <VoiceBottleProp position={[-0.1, 0.2, -5.1]} hasVoice={false} scale={0.9} />
                <VoiceFlyProp position={flyPos} scale={lerp(1, 0.25, flyT)} />
              </>
            )}

            {/* 3. world_1: After sunset the whole town only whispers */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[-3.4, 0.2, -6.2]}
                  rotation={[0.1, 0.45, 0.07]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Bacon_Brown"
                  face="neutral"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[0.4, 0.2, -6.2]}
                  rotation={[0.1, -0.45, -0.07]}
                  phaseOffset={0.9}
                />
              </>
            )}

            {/* 8. climax_1: Max follows the Collector's lantern through the fields */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={COLLECTOR.outfit}
                  hair={COLLECTOR.hair}
                  face="hmph"
                  skinColor={COLLECTOR.skinColor}
                  pose="walk"
                  position={[followCollectorX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
                <LanternProp position={[followCollectorX - 0.9, 1.35, -5.3]} />
                <VoiceBottleProp position={[followCollectorX + 0.85, 1.45, -5.5]} scale={0.9} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[followMaxX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                  phaseOffset={0.6}
                />
              </>
            )}

            {/* 12. twist_3: Noon — Max performs all forty of Theo's lines on the steps.
                Theo sits silent in the crowd: sad face, hands up to his mouth. */}
            {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face={maxStageFace}
                  skinColor={MAX.skinColor}
                  pose={maxStagePose}
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit={THEO.outfit}
                  hair={THEO.hair}
                  face="crying"
                  skinColor={THEO.skinColor}
                  pose="sit"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                  phaseOffset={0.4}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                  phaseOffset={1.0}
                />
              </>
            )}

            {/* 14. finale_2: Friday — Theo opens the play with a voice like thunder */}
            {frame >= B.finale_2[0] && frame < B.finale_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={THEO.outfit}
                  hair={THEO.hair}
                  face="laugh"
                  skinColor={THEO.skinColor}
                  pose="talk"
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="laugh"
                  skinColor={MAX.skinColor}
                  pose="wave"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="laugh"
                  skinColor={MOM.skinColor}
                  pose="wave"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                  phaseOffset={0.4}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Blonde_Bob"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.3, 0]}
                  phaseOffset={1.0}
                />
              </>
            )}

            {/* 15. finale_3: Golden street — ACTIVE SPEAKER: Max close-up */}
            {frame >= B.finale_3[0] && (
              <RobloxSeedCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face="bigSmile"
                skinColor={MAX.skinColor}
                pose="talk"
                position={[-2.9, 0.2, -6.0]}
                rotation={[0, 0.15, 0]}
              />
            )}
          </>
        )}
      </ThreeCanvas>

      {/* Clean word-by-word captions ONLY — zero cards, zero badges, zero emojis */}
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
