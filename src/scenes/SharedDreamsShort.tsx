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
import cuesData from '../data/shared-dreams-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const SHARED_DREAMS_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat ranges built exactly from src/data/shared-dreams-cues.json beatTimings
// (per the shared template rules in scene-specs.md).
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

/** Bicycle (physical 3D prop): 2 torus wheels + frame boxes.
 *  Broken: front wheel detached and leaning against the frame. */
const BikeProp: React.FC<{
  position: [number, number, number];
  broken?: boolean;
  rotY?: number;
}> = ({position, broken = false, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    {/* Rear wheel (always attached) */}
    <mesh position={[-0.95, 0.55, 0]} castShadow>
      <torusGeometry args={[0.55, 0.09, 10, 24]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
    </mesh>
    {/* Front wheel — attached, or detached and leaning when broken */}
    {broken ? (
      <mesh position={[1.75, 0.38, 0.55]} rotation={[0, 0.4, 0.85]} castShadow>
        <torusGeometry args={[0.55, 0.09, 10, 24]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
    ) : (
      <mesh position={[0.95, 0.55, 0]} castShadow>
        <torusGeometry args={[0.55, 0.09, 10, 24]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
    )}
    {/* Frame: down tube, top tube, seat post */}
    <mesh position={[0, 0.85, 0]} rotation={[0, 0, 0.5]} castShadow>
      <boxGeometry args={[1.5, 0.14, 0.14]} />
      <NoiseMaterial kind="metal" color="#1971c2" metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0.05, 1.18, 0]} rotation={[0, 0, 0.06]} castShadow>
      <boxGeometry args={[1.55, 0.13, 0.13]} />
      <NoiseMaterial kind="metal" color="#1971c2" metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0.95, 1.05, 0]} rotation={[0, 0, -0.35]} castShadow>
      <boxGeometry args={[0.13, 0.95, 0.13]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
    {/* Seat + handlebar */}
    <mesh position={[-0.55, 1.42, 0]} castShadow>
      <boxGeometry args={[0.55, 0.14, 0.3]} />
      <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
    </mesh>
    <mesh position={[1.12, 1.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 0.85, 8]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
  </group>
);

/** Small orange juice box (physical 3D prop) */
const JuiceBoxProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.42, 0.62, 0.42]} />
      <NoiseMaterial kind="stucco" color="#f76707" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
    </mesh>
    <mesh position={[0.08, 0.42, 0]} rotation={[0, 0, -0.5]} castShadow>
      <cylinderGeometry args={[0.035, 0.035, 0.34, 6]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.02} roughness={0.5} />
    </mesh>
  </group>
);

/** Snail on a leaf (physical 3D prop): green body sphere + brown shell sphere on a flat leaf box */
const SnailProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.05, 0]} receiveShadow>
      <boxGeometry args={[1.5, 0.09, 1.0]} />
      <NoiseMaterial kind="foliage" color="#2f9e44" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0.12, 0.24, 0]} scale={[1.25, 0.62, 0.7]} castShadow>
      <sphereGeometry args={[0.3, 12, 10]} />
      <NoiseMaterial kind="stucco" color="#69db7c" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
    </mesh>
    <mesh position={[-0.18, 0.42, 0]} castShadow>
      <sphereGeometry args={[0.27, 12, 10]} />
      <NoiseMaterial kind="stucco" color="#8d5524" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
  </group>
);

/** Small red tool box (physical 3D prop) */
const ToolBoxProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.15, 0.56, 0.6]} />
      <NoiseMaterial kind="metal" color="#c92a2a" metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[0.26, 0.05, 8, 16, Math.PI]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.65} roughness={0.35} />
    </mesh>
    <mesh position={[0.3, 0.72, 0.25]} rotation={[0, 0, 0.7]} castShadow>
      <boxGeometry args={[0.1, 0.55, 0.1]} />
      <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.7} roughness={0.3} />
    </mesh>
  </group>
);

/** Tall glowing street lamppost (physical 3D prop, same as SleepLawShort) */
const LamppostProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.6, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.2, 5.2, 10]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
    </mesh>
    <mesh position={[0, 5.35, 0]} castShadow>
      <sphereGeometry args={[0.42, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={1.6} />
    </mesh>
    <pointLight position={[0, 5.3, 0]} color="#ffd984" intensity={15} distance={13} />
  </group>
);

/** Simple wooden bed with pillow & blanket (physical 3D prop, same as SleepLawShort) */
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

/** Simple wooden hospital chair (physical 3D prop) */
const ChairProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.16, 1.4]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.0, -0.68]} castShadow>
      <boxGeometry args={[1.5, 2.1, 0.16]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[
      [-0.62, -0.55],
      [0.62, -0.55],
      [-0.62, 0.55],
      [0.62, 0.55],
    ].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.5, lz]} castShadow>
        <boxGeometry args={[0.16, 1.0, 0.16]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

// Character locks (authoritative, from scene-specs.md shared rules):
// MAX (hero, narrator) — Street_Hoodie_Green, Brown_Floof, #F2CCA8
// MILO (little brother) — Casual_Bacon_Jacket, Bacon_Brown, #E6B891
// MOM — Teacher_Suspenders, Cute_Girl, #F2CCA8
// DOCTOR VALE — Doctor_LabCoat, Black_Messy_Anime, #F5DEC9
const MAX = {outfit: 'Street_Hoodie_Green', hair: 'Brown_Floof', skinColor: '#F2CCA8'} as const;
const MILO = {outfit: 'Casual_Bacon_Jacket', hair: 'Bacon_Brown', skinColor: '#E6B891'} as const;
const MOM = {outfit: 'Teacher_Suspenders', hair: 'Cute_Girl', skinColor: '#F2CCA8'} as const;
const DOCTOR = {outfit: 'Doctor_LabCoat', hair: 'Black_Messy_Anime', skinColor: '#F5DEC9'} as const;

/**
 * 53.8-second 9:16 3D Roblox Short: "We Share the Same Dreams"
 *
 * Rule: brothers dream each other's days. Dreams are the same town in
 * 'golden' mood; reality is 'day'; the hospital/home beats are indoors.
 * Milo secretly fixed the bike Max blamed him for; when Milo falls sick
 * the dreams go black — until Max sleeps in the hospital chair beside
 * his bed and the dream comes back.
 *
 * - 16 beats, one hard-cut shot per beat, slow lerp camera move in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/shared-dreams.wav + src/data/shared-dreams-cues.json)
 * - Zero floating cards, badges, or Unicode emojis — ONLY clean <ShortsHUD /> captions
 * - Zero character clipping (standing pairs >= 2.6 apart, >= 3.2 when moving/gesturing)
 */
export const SharedDreamsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor =
    (frame >= B.climax_1[0] && frame < B.climax_2[0]) ||
    (frame >= B.climax_3[0] && frame < B.twist_1[0]) ||
    frame >= B.twist_1[0];

  // Town mood: reality 'day', dreams 'golden', the secret night repairs and
  // the dreamless nights 'night'. (Indoor beats render IndoorLoungeCorner.)
  let mood: TownMood = 'day';
  if (frame >= B.hook_2[0] && frame < B.stakes_1[0]) mood = 'golden';
  else if (frame >= B.stakes_2[0] && frame < B.climax_1[0]) mood = 'night';
  else if (frame >= B.climax_2[0] && frame < B.climax_3[0]) mood = 'night';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.2, -5.8], fov: 50};

  if (frame < B.hook_2[0]) {
    // 1. hook_1 (day street): Max + Milo walking together — push-in tracking
    const t = (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0]);
    cam = {
      pos: [lerp(-1.2, 0.4, t), lerp(5.4, 4.8, t), lerp(7.8, 6.6, t)],
      lookAt: [0, lerp(3.4, 3.1, t), -5.7],
      fov: 50,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2 (SAME positions, golden mood — the dream begins; only the sky changes)
    const t = (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]);
    cam = {
      pos: [lerp(0.4, 1.0, t), lerp(4.8, 4.5, t), lerp(6.6, 5.8, t)],
      lookAt: [0, 3.1, -5.7],
      fov: 49,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1 (golden dream): Milo with his juice box and the snail he named and lost
    const t = (frame - B.world_1[0]) / (B.world_1[1] - B.world_1[0]);
    cam = {
      pos: [lerp(-0.8, 0.3, t), lerp(4.4, 4.0, t), lerp(4.6, 3.6, t)],
      lookAt: [0.3, lerp(3.0, 2.6, t), -5.7],
      fov: 47,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2 (golden dream): giant Max (scale 1.6) heroic point, Milo looking up in awe
    const t = (frame - B.world_2[0]) / (B.world_2[1] - B.world_2[0]);
    cam = {
      pos: [lerp(-1.4, -0.4, t), lerp(4.6, 4.2, t), lerp(7.4, 6.4, t)],
      lookAt: [-0.4, lerp(3.6, 3.9, t), -5.9],
      fov: 50,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1 (day): the broken bike between angry Max and sad Milo
    const t = (frame - B.stakes_1[0]) / (B.stakes_1[1] - B.stakes_1[0]);
    cam = {
      pos: [lerp(-1.0, 0.5, t), lerp(4.6, 4.2, t), lerp(5.6, 4.6, t)],
      lookAt: [0, lerp(3.0, 2.7, t), -5.8],
      fov: 48,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2 (night dream-truth): Milo crouched, secretly fixing the bike; tool box beside him
    const t = (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0]);
    cam = {
      pos: [lerp(-1.2, -0.2, t), lerp(4.4, 4.0, t), lerp(5.2, 4.2, t)],
      lookAt: [-0.2, lerp(2.8, 2.5, t), -5.8],
      fov: 48,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3 (night, closer): Milo still working; dream-Max watches from the edge, shocked
    const t = (frame - B.stakes_3[0]) / (B.stakes_3[1] - B.stakes_3[0]);
    cam = {
      pos: [lerp(0.6, 0.1, t), 4.0, lerp(3.0, 2.2, t)],
      lookAt: [-0.6, lerp(2.9, 2.6, t), -5.9],
      fov: 45,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1 (INDOOR hospital): Milo in bed in a patient gown, the doctor beside him
    const t = (frame - B.climax_1[0]) / (B.climax_1[1] - B.climax_1[0]);
    cam = {
      pos: [lerp(-0.7, -0.1, t), 4.0, lerp(3.8, 3.0, t)],
      lookAt: [0, lerp(3.3, 3.1, t), -4.8],
      fov: 47,
    };
  } else if (frame < B.climax_3[0]) {
    // 9. climax_2 (night town): Max alone in the empty street — no Milo, only lampposts
    const t = (frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]);
    cam = {
      pos: [lerp(-1.4, 0.2, t), lerp(5.0, 4.5, t), lerp(7.4, 6.4, t)],
      lookAt: [0, lerp(3.2, 3.0, t), -5.8],
      fov: 50,
    };
  } else if (frame < B.climax_4[0]) {
    // 10. climax_3 (INDOOR): ACTIVE SPEAKER — Mom medium close-up, explaining the fading dreams
    const t = (frame - B.climax_3[0]) / (B.climax_3[1] - B.climax_3[0]);
    cam = {
      pos: [lerp(0.5, 0.1, t), 4.0, lerp(2.6, 1.9, t)],
      lookAt: [0, 3.5, -4.5],
      fov: 44,
    };
  } else if (frame < B.twist_1[0]) {
    // 11. climax_4 (INDOOR night): Max alone at Milo's empty bed
    const t = (frame - B.climax_4[0]) / (B.climax_4[1] - B.climax_4[0]);
    cam = {
      pos: [lerp(-1.6, -0.9, t), 4.0, lerp(3.6, 2.8, t)],
      lookAt: [-0.9, lerp(3.1, 2.9, t), -4.9],
      fov: 46,
    };
  } else if (frame < B.twist_2[0]) {
    // 12. twist_1 (INDOOR hospital): Max asleep in the chair beside Milo's bed, head tilted
    const t = (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]);
    cam = {
      pos: [lerp(-0.7, -0.1, t), 4.0, lerp(3.8, 3.0, t)],
      lookAt: [0, lerp(3.2, 3.1, t), -4.8],
      fov: 47,
    };
  } else if (frame < B.twist_3[0]) {
    // 13. twist_2 (INDOOR dream, warm golden light): same composition — the dream came back
    const t = (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0]);
    cam = {
      pos: [lerp(-0.5, 0.0, t), 4.0, lerp(3.4, 2.7, t)],
      lookAt: [0.2, lerp(3.2, 3.1, t), -4.8],
      fov: 46,
    };
  } else if (frame < B.finale_1[0]) {
    // 14. twist_3 (INDOOR dream close): Milo calm, Max beside him smiling — just being there
    const t = (frame - B.twist_3[0]) / (B.twist_3[1] - B.twist_3[0]);
    cam = {
      pos: [lerp(0.5, 0.1, t), 4.0, lerp(2.4, 1.7, t)],
      lookAt: [0.3, 3.4, -4.7],
      fov: 44,
    };
  } else if (frame < B.finale_2[0]) {
    // 15. finale_1 (INDOOR morning): Milo sits up in bed, happy — the fever broke
    const t = (frame - B.finale_1[0]) / (B.finale_1[1] - B.finale_1[0]);
    cam = {
      pos: [lerp(-0.7, -0.1, t), 4.0, lerp(3.8, 3.0, t)],
      lookAt: [0, lerp(3.3, 3.2, t), -4.8],
      fov: 47,
    };
  } else {
    // 16. finale_2 (town day): ACTIVE SPEAKER — Max medium close-up, Milo waving behind him
    const t = (frame - B.finale_2[0]) / Math.max(1, SHARED_DREAMS_DURATION - B.finale_2[0]);
    cam = {
      pos: [lerp(0.6, 0.15, t), 4.6, lerp(-1.6, -2.3, t)],
      lookAt: [0, 3.9, -5.6],
      fov: 44,
    };
  }

  // The brothers walk together through hook_1 and (same positions) hook_2
  const walkT =
    frame < B.hook_2[0]
      ? (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0])
      : (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]);
  const walkX = lerp(-1.1, 1.1, Math.max(0, Math.min(1, walkT)));
  const maxWalkPos: [number, number, number] = [walkX - 1.8, 0.2, -5.6];
  const miloWalkPos: [number, number, number] = [walkX + 1.8, 0.2, -5.6];

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/shared-dreams.wav')} />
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

            {/* 8. climax_1 — hospital: Milo in bed (patient gown), doctor beside him */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <SimpleBedProp position={[1.7, 0.05, -5.4]} />
                <group position={[1.7, 1.12, -5.0]}>
                  <RobloxSeedCharacter
                    outfit="Hospital_Patient"
                    hair={MILO.hair}
                    face="tired"
                    skinColor={MILO.skinColor}
                    pose="sit"
                    position={[0, 0, 0]}
                    rotation={[0, -0.15, 0]}
                  />
                </group>
                <RobloxSeedCharacter
                  outfit={DOCTOR.outfit}
                  hair={DOCTOR.hair}
                  face="neutral"
                  skinColor={DOCTOR.skinColor}
                  pose="talk"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* 10. climax_3 — ACTIVE SPEAKER: Mom close-up */}
            {frame >= B.climax_3[0] && frame < B.climax_4[0] && (
              <RobloxSeedCharacter
                outfit={MOM.outfit}
                hair={MOM.hair}
                face="calmSmile"
                skinColor={MOM.skinColor}
                pose="talk"
                position={[0, 0.05, -4.5]}
                rotation={[0, 0.05, 0]}
              />
            )}

            {/* 11. climax_4 — Max alone at Milo's empty bed */}
            {frame >= B.climax_4[0] && frame < B.twist_1[0] && (
              <>
                <SimpleBedProp position={[0.6, 0.05, -5.6]} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="crying"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-2.6, 0.05, -4.3]}
                  rotation={[0, 0.55, 0]}
                />
              </>
            )}

            {/* 12. twist_1 — Max asleep in the hospital chair beside Milo's bed */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <SimpleBedProp position={[1.7, 0.05, -5.4]} />
                <group position={[1.7, 1.12, -5.0]}>
                  <RobloxSeedCharacter
                    outfit="Hospital_Patient"
                    hair={MILO.hair}
                    face="tired"
                    skinColor={MILO.skinColor}
                    pose="sit"
                    position={[0, 0, 0]}
                    rotation={[0, -0.15, 0]}
                  />
                </group>
                <ChairProp position={[-1.7, 0.05, -4.6]} rotY={0.35} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="tired"
                  skinColor={MAX.skinColor}
                  pose="sit"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0.2]}
                />
              </>
            )}

            {/* 13. twist_2 — the dream returns: same composition, warm golden glow above the bed */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <pointLight position={[0.6, 6.4, -3.6]} color="#ffd984" intensity={30} distance={16} />
                <mesh position={[1.7, 5.6, -5.2]}>
                  <sphereGeometry args={[0.55, 14, 14]} />
                  <meshStandardMaterial
                    color="#fff3bf"
                    emissive="#ffd97d"
                    emissiveIntensity={2.4}
                    transparent
                    opacity={0.85}
                  />
                </mesh>
                <SimpleBedProp position={[1.7, 0.05, -5.4]} />
                <group position={[1.7, 1.12, -5.0]}>
                  <RobloxSeedCharacter
                    outfit="Hospital_Patient"
                    hair={MILO.hair}
                    face="calmSmile"
                    skinColor={MILO.skinColor}
                    pose="sit"
                    position={[0, 0, 0]}
                    rotation={[0, -0.15, 0]}
                  />
                </group>
                <ChairProp position={[-1.7, 0.05, -4.6]} rotY={0.35} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="sit"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0.2]}
                />
              </>
            )}

            {/* 14. twist_3 — dream close: Milo calm, Max beside him, just there */}
            {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
              <>
                <pointLight position={[0.6, 6.4, -3.6]} color="#ffd984" intensity={30} distance={16} />
                <mesh position={[1.7, 5.6, -5.2]}>
                  <sphereGeometry args={[0.55, 14, 14]} />
                  <meshStandardMaterial
                    color="#fff3bf"
                    emissive="#ffd97d"
                    emissiveIntensity={2.4}
                    transparent
                    opacity={0.85}
                  />
                </mesh>
                <SimpleBedProp position={[1.7, 0.05, -5.4]} />
                <group position={[1.7, 1.12, -5.0]}>
                  <RobloxSeedCharacter
                    outfit="Hospital_Patient"
                    hair={MILO.hair}
                    face="calmSmile"
                    skinColor={MILO.skinColor}
                    pose="sit"
                    position={[0, 0, 0]}
                    rotation={[0, -0.15, 0]}
                  />
                </group>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}

            {/* 15. finale_1 — morning: Milo sits up happy, Max beside him */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <pointLight position={[0, 6.6, -3.2]} color="#ffe5a3" intensity={22} distance={16} />
                <SimpleBedProp position={[1.7, 0.05, -5.4]} />
                <group position={[1.7, 1.12, -5.0]}>
                  <RobloxSeedCharacter
                    outfit="Hospital_Patient"
                    hair={MILO.hair}
                    face="happy"
                    skinColor={MILO.skinColor}
                    pose="sit"
                    position={[0, 0, 0]}
                    rotation={[0, -0.15, 0]}
                  />
                </group>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1-2. hook_1 + hook_2 — the brothers walk together; hook_2 is the same
                shot in golden dream light (the cut changes only the mood/sky) */}
            {frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="happy"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={maxWalkPos}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="bigSmile"
                  skinColor={MILO.skinColor}
                  pose="walk"
                  phaseOffset={0.7}
                  position={miloWalkPos}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
              </>
            )}

            {/* 3. world_1 — dream: Milo, his juice box, and the snail on its leaf */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="happy"
                  skinColor={MILO.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.8]}
                  rotation={[0, 0.1, 0]}
                />
                <JuiceBoxProp position={[1.05, 2.15, -5.35]} />
                <SnailProp position={[2.6, 0.2, -5.1]} />
              </>
            )}

            {/* 4. world_2 — dream: Max a 1.6x giant hero, Milo looking up in awe */}
            {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
              <>
                <group position={[-2.3, 0.2, -6.0]} scale={[1.6, 1.6, 1.6]}>
                  <RobloxSeedCharacter
                    outfit={MAX.outfit}
                    hair={MAX.hair}
                    face="yeah"
                    skinColor={MAX.skinColor}
                    pose="point"
                    position={[0, 0, 0]}
                    rotation={[0, 0.3, 0]}
                  />
                </group>
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="woah"
                  skinColor={MILO.skinColor}
                  pose="idle"
                  phaseOffset={0.5}
                  position={[2.6, 0.2, -5.7]}
                  rotation={[0, -0.45, 0]}
                />
              </>
            )}

            {/* 5. stakes_1 — the broken bike between the brothers */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <BikeProp position={[0, 0.2, -5.8]} broken />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="angry"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[-3.4, 0.2, -5.8]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="crying"
                  skinColor={MILO.skinColor}
                  pose="idle"
                  phaseOffset={0.4}
                  position={[3.4, 0.2, -5.8]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* 6. stakes_2 — night: Milo crouched, secretly fixing the bike */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <BikeProp position={[-1.5, 0.2, -5.9]} />
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="neutral"
                  skinColor={MILO.skinColor}
                  pose="sit"
                  position={[0.9, 0.2, -5.7]}
                  rotation={[0.28, -0.5, 0.12]}
                />
                <ToolBoxProp position={[2.9, 0.2, -5.2]} />
              </>
            )}

            {/* 7. stakes_3 — night, closer: Milo working, dream-Max shocked at the edge */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <BikeProp position={[-0.4, 0.2, -6.0]} />
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="neutral"
                  skinColor={MILO.skinColor}
                  pose="sit"
                  position={[-1.9, 0.2, -5.8]}
                  rotation={[0.28, 0.4, 0.12]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="shocked"
                  skinColor={MAX.skinColor}
                  pose="shocked"
                  phaseOffset={0.3}
                  position={[3.3, 0.2, -6.3]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* 9. climax_2 — night: Max alone in the empty street, lampposts only */}
            {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
              <>
                <LamppostProp position={[-3.9, 0.2, -7.1]} />
                <LamppostProp position={[3.9, 0.2, -7.1]} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="tired"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.8]}
                  rotation={[0, 0.1, 0]}
                />
              </>
            )}

            {/* 16. finale_2 — ACTIVE SPEAKER: Max close-up, Milo waving behind him */}
            {frame >= B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MILO.outfit}
                  hair={MILO.hair}
                  face="happy"
                  skinColor={MILO.skinColor}
                  pose="wave"
                  phaseOffset={0.6}
                  position={[3.9, 0.2, -7.4]}
                  rotation={[0, -0.3, 0]}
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
