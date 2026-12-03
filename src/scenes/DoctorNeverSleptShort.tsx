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
import cuesData from '../data/doctor-never-slept-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const DOCTOR_NEVER_SLEPT_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/doctor-never-slept-cues.json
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

// Character locks (kit catalog, see scene-specs.md section 6):
// Max (hero, narrator) — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Doctor Vale — Doctor_LabCoat + Black_Messy_Anime, skin #F5DEC9
// Mayor — Mayor_Tuxedo + Bacon_Brown, skin #F5DEC9
// Mom (the nurse) — Teacher_Suspenders + Cute_Girl, skin #F2CCA8
// Baker — Chef_Checkered + Brown_Floof, skin #C68659
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const VALE = {
  outfit: 'Doctor_LabCoat',
  hair: 'Black_Messy_Anime',
  skinColor: '#F5DEC9',
} as const;
const MAYOR = {
  outfit: 'Mayor_Tuxedo',
  hair: 'Bacon_Brown',
  skinColor: '#F5DEC9',
} as const;
const MOM = {
  outfit: 'Teacher_Suspenders',
  hair: 'Cute_Girl',
  skinColor: '#F2CCA8',
} as const;
const BAKER = {
  outfit: 'Chef_Checkered',
  hair: 'Brown_Floof',
  skinColor: '#C68659',
} as const;

/** Simple wooden bed with pillow & blanket (physical 3D prop, copied from SleepLawShort) */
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

/** Doctor's bag (physical 3D prop) — brown box body, handle, white cross on the front. */
const DoctorBagProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.38, 0]} castShadow>
      <boxGeometry args={[1.15, 0.76, 0.48]} />
      <NoiseMaterial kind="stucco" color="#7a4a21" repeat={[1, 1]} bumpScale={0.05} roughness={0.75} />
    </mesh>
    <mesh position={[-0.32, 0.88, 0]} castShadow>
      <boxGeometry args={[0.09, 0.26, 0.09]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0.32, 0.88, 0]} castShadow>
      <boxGeometry args={[0.09, 0.26, 0.09]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.0, 0]} castShadow>
      <boxGeometry args={[0.73, 0.09, 0.09]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
    </mesh>
    {/* White medical cross on the front face */}
    <mesh position={[0, 0.4, 0.26]}>
      <boxGeometry args={[0.16, 0.44, 0.04]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.4, 0.26]}>
      <boxGeometry args={[0.44, 0.16, 0.04]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
  </group>
);

/** Soup pot (physical 3D prop) — dark cylinder body, lid and knob. */
const SoupPotProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.26, 0]} castShadow>
      <cylinderGeometry args={[0.44, 0.4, 0.52, 14]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.65} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.56, 0]} castShadow>
      <cylinderGeometry args={[0.47, 0.47, 0.1, 14]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.68, 0]} castShadow>
      <sphereGeometry args={[0.11, 10, 8]} />
      <NoiseMaterial kind="wood" color="#5c3a21" repeat={[1, 1]} bumpScale={0.04} roughness={0.8} />
    </mesh>
  </group>
);

/** Folded blanket (physical 3D prop) — flat colored box stack. */
const BlanketProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0, 0.25, 0]}>
    <mesh position={[0, 0.1, 0]} castShadow>
      <boxGeometry args={[1.25, 0.2, 0.95]} />
      <NoiseMaterial kind="stucco" color="#e64980" repeat={[1, 1]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.27, 0]} castShadow>
      <boxGeometry args={[1.1, 0.16, 0.82]} />
      <NoiseMaterial kind="stucco" color="#4dabf7" repeat={[1, 1]} bumpScale={0.06} roughness={0.9} />
    </mesh>
  </group>
);

/** Simple wooden chair (physical 3D prop) — seat, back and legs from boxes. */
const ChairProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.15, 0.14, 1.15]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.55, -0.5]} castShadow>
      <boxGeometry args={[1.15, 1.35, 0.14]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[-0.48, 0.48].map((lx) =>
      [-0.48, 0.48].map((lz) => (
        <mesh key={`${lx}-${lz}`} position={[lx, 0.4, lz]} castShadow>
          <boxGeometry args={[0.13, 0.8, 0.13]} />
          <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
        </mesh>
      )),
    )}
  </group>
);

/**
 * Ward wall clock (physical 3D prop) — cylinder rim, round face and two
 * hands. The hands are driven by the global frame, so they visibly advance
 * from beat to beat: the town's one doctor has been on shift for decades,
 * and the clock is how the ward tells it — never a UI meter.
 */
const WallClockProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const minuteAngle = -frame * 0.03;
  const hourAngle = -frame * 0.0025 - 1.15;
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.18, 24]} />
        <NoiseMaterial kind="wood" color="#5c3a21" repeat={[2, 1]} bumpScale={0.06} roughness={0.75} />
      </mesh>
      <mesh position={[0, 0, 0.1]}>
        <circleGeometry args={[0.92, 24]} />
        <meshStandardMaterial color="#f8f9fa" roughness={0.5} />
      </mesh>
      {/* Hour hand */}
      <group position={[0, 0, 0.16]} rotation={[0, 0, hourAngle]}>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.11, 0.52, 0.04]} />
          <meshStandardMaterial color="#212529" roughness={0.5} />
        </mesh>
      </group>
      {/* Minute hand */}
      <group position={[0, 0, 0.2]} rotation={[0, 0, minuteAngle]}>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.08, 0.76, 0.04]} />
          <meshStandardMaterial color="#212529" roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.24]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color="#e03131" roughness={0.4} />
      </mesh>
    </group>
  );
};

/** Hand lamp for the night rounds (physical 3D prop) — pole + emissive sphere, like ShadowLaw's. */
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
 * Vigil candle (physical 3D prop) — small wax cylinder with an emissive
 * flickering flame. Held at hand height by the crowd in the golden finale.
 */
const CandleProp: React.FC<{
  position: [number, number, number];
  phase?: number;
  withLight?: boolean;
}> = ({position, phase = 0, withLight = false}) => {
  const frame = useCurrentFrame();
  const flicker = 2.2 + Math.sin(frame * 0.35 + phase) * 0.5;
  return (
    <group position={position}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.11, 0.44, 10]} />
        <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.56, 0]} scale={[1, 1.45, 1]}>
        <sphereGeometry args={[0.1, 10, 8]} />
        <meshStandardMaterial color="#ffe8a3" emissive="#ffb84d" emissiveIntensity={flicker} />
      </mesh>
      {withLight && (
        <pointLight position={[0, 0.65, 0]} color="#ffb84d" intensity={3.5} distance={4} />
      )}
    </group>
  );
};

/**
 * 55.2-second 9:16 3D Roblox Short: "The Doctor Who Never Slept"
 *
 * Doctor Vale has not taken a day off in thirty years. His exhaustion is
 * told physically — the tired face, the shaking hands, the slumped sit,
 * the swaying stand, the fall nobody catches — and the town answers by
 * taking shifts beside his hospital bed until he finally sleeps.
 *
 * - 16 beats, one hard-cut shot per beat, slow lerp camera motion in
 *   every shot; active-speaker close-ups on stakes_1 (Max), stakes_2
 *   (Vale, tired), twist_3 (Vale awake in bed) and finale_1 / finale_3
 *   (Max)
 * - Hospital / ward beats live in IndoorLoungeCorner with a physical
 *   wall clock whose hands advance beat by beat
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/doctor-never-slept.wav + src/data/doctor-never-slept-cues.json)
 * - Zero floating cards, badges, UI popups, or Unicode emojis — ONLY
 *   clean <ShortsHUD /> captions; all story props are physical 3D meshes
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 */
export const DoctorNeverSleptShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor =
    (frame >= B.hook_2[0] && frame < B.world_1[0]) ||
    (frame >= B.world_2[0] && frame < B.stakes_3[0]) ||
    (frame >= B.climax_3[0] && frame < B.finale_2[0]);

  let mood: TownMood = 'day';
  if (frame >= B.stakes_3[0] && frame < B.climax_1[0]) mood = 'night';
  else if (frame >= B.finale_3[0]) mood = 'golden';

  // --- Dynamic prop / character motion -------------------------------------
  // hook_1: Vale crosses the plaza with his bag; the crowd parts around him
  const crossX = lerp(-2.8, 2.8, beatT(frame, B.hook_1));

  // world_1: Vale hurries along the street foreground; the gossip ladies
  // whisper from the north sidewalk behind him (z gap keeps spacing safe)
  const hurryX = lerp(-17.5, -12.0, beatT(frame, B.world_1));

  // world_2: Vale's subtle hand-shake tremor — this beat only (spec)
  const valeShake = Math.sin(frame * 1.7) * 0.02;

  // stakes_3: night rounds — Vale walks house to house with his lamp
  const nightX = lerp(-7.5, -2.5, beatT(frame, B.stakes_3));

  // climax_1: Vale sways on his feet — the sway grows across the beat
  const swayT = beatT(frame, B.climax_1);
  const valeSway = Math.sin(frame * 0.85) * 0.12 * swayT;

  // climax_2: the fall — rotation x tips to -1.35 across 20 frames, y to 0.35
  const fallProgress = Math.max(
    0,
    Math.min(1, (frame - (B.climax_2[0] + 45)) / 20),
  );
  const fallRot = lerp(0, -1.35, fallProgress);
  const fallY = lerp(0.2, 0.35, fallProgress);
  const fallFace: FaceId = fallProgress < 1 ? 'scared' : 'tired';

  // twist_1: the town arrives at the ward — baker, teacher, worker walk in
  const twist1T = beatT(frame, B.twist_1);
  const bakerInX = lerp(-6.8, -3.4, twist1T);
  const teacherInX = lerp(6.8, 3.4, twist1T);
  const workerInZ = lerp(1.0, -1.2, twist1T);

  // twist_2: shift montage — the bedside pair swaps at the beat midpoint
  const twist2SecondHalf = frame >= (B.twist_2[0] + B.twist_2[1]) / 2;

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 3.4, -6.0], fov: 50};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Plaza day wide — Vale crossing with his bag, crowd parting
    const t = beatT(frame, B.hook_1);
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 6.0, t)],
      lookAt: [0, lerp(3.8, 3.2, t), -4.5],
      fov: 50,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: INDOOR ward — Vale checking the patient in the bed
    const t = beatT(frame, B.hook_2);
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.1, lerp(3.4, 2.4, t)],
      lookAt: [-0.2, 2.9, -4.8],
      fov: 47,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: Street — tracking Vale hurrying past the whispering ladies
    const t = beatT(frame, B.world_1);
    cam = {
      pos: [hurryX + 1.4, 4.2, lerp(3.2, 2.4, t)],
      lookAt: [hurryX, 3.0, -4.2],
      fov: 48,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2: INDOOR — Max seated with his arm out, Vale leaning in, shaking
    const t = beatT(frame, B.world_2);
    cam = {
      pos: [lerp(-0.7, 0.2, t), 4.0, lerp(3.6, 2.6, t)],
      lookAt: [0, 3.2, -4.5],
      fov: 47,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1: INDOOR — ACTIVE SPEAKER: Max medium close-up, asking
    const t = beatT(frame, B.stakes_1);
    cam = {
      pos: [lerp(0.6, 0.1, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.6, -4.5],
      fov: 45,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2: INDOOR — ACTIVE SPEAKER: Vale medium close-up, tired,
    // slumped in the chair (sleepy face + slumped sit tell the exhaustion)
    const t = beatT(frame, B.stakes_2);
    cam = {
      pos: [lerp(-0.5, 0, t), 3.9, lerp(3.2, 2.3, t)],
      lookAt: [0, 3.3, -4.5],
      fov: 45,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3: Night street — tracking Vale's lamp-lit rounds
    const t = beatT(frame, B.stakes_3);
    cam = {
      pos: [nightX + 1.3, 4.2, lerp(3.0, 2.2, t)],
      lookAt: [nightX, 3.0, -6.0],
      fov: 47,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Plaza day — the Mayor's speech, Vale swaying in the crowd
    const t = beatT(frame, B.climax_1);
    cam = {
      pos: [lerp(-1.4, 0.5, t), lerp(5.6, 5.0, t), lerp(8.0, 6.4, t)],
      lookAt: [0, 3.9, -7.5],
      fov: 52,
    };
  } else if (frame < B.climax_3[0]) {
    // 9. climax_2: Plaza — close on the collapse; the crowd freezes, shocked
    const t = beatT(frame, B.climax_2);
    cam = {
      pos: [lerp(1.2, 0.4, t), 4.3, lerp(2.8, 1.9, t)],
      lookAt: [0, 2.9, -5.6],
      fov: 46,
    };
  } else if (frame < B.twist_1[0]) {
    // 10. climax_3: INDOOR ward — Vale in the bed, the nurse, Max watching
    const t = beatT(frame, B.climax_3);
    cam = {
      pos: [lerp(-0.8, 0.3, t), 4.4, lerp(4.6, 3.8, t)],
      lookAt: [-0.3, 2.7, -4.7],
      fov: 54,
    };
  } else if (frame < B.twist_2[0]) {
    // 11. twist_1: INDOOR ward — the town arrives with soup, blankets, chairs
    const t = beatT(frame, B.twist_1);
    cam = {
      pos: [lerp(-1.0, 0.4, t), 4.6, lerp(4.8, 4.0, t)],
      lookAt: [0, 2.8, -3.6],
      fov: 54,
    };
  } else if (frame < B.twist_3[0]) {
    // 12. twist_2: INDOOR ward — shift montage beside Vale's bed
    const t = beatT(frame, B.twist_2);
    cam = {
      pos: [lerp(0.8, 0.2, t), 4.4, lerp(4.6, 3.8, t)],
      lookAt: [-0.3, 2.7, -4.7],
      fov: 54,
    };
  } else if (frame < B.finale_1[0]) {
    // 13. twist_3: INDOOR — ACTIVE SPEAKER: Vale awake, sitting up in bed
    const t = beatT(frame, B.twist_3);
    cam = {
      pos: [lerp(0.7, 0.2, t), 3.9, lerp(2.6, 1.7, t)],
      lookAt: [0, 3.4, -4.6],
      fov: 45,
    };
  } else if (frame < B.finale_2[0]) {
    // 14. finale_1: INDOOR — ACTIVE SPEAKER: Max medium close-up, answering
    const t = beatT(frame, B.finale_1);
    cam = {
      pos: [lerp(-0.6, -0.1, t), 4.0, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.6, -4.5],
      fov: 45,
    };
  } else if (frame < B.finale_3[0]) {
    // 15. finale_2: Town day — Vale waving at the street row, town waving back
    const t = beatT(frame, B.finale_2);
    cam = {
      pos: [lerp(-1.2, 0.5, t), lerp(5.4, 4.8, t), lerp(7.8, 6.6, t)],
      lookAt: [0, 3.2, -5.6],
      fov: 52,
    };
  } else {
    // 16. finale_3: Golden — ACTIVE SPEAKER two-shot: Max + Vale, and the
    // town holding its candle vigil behind them
    const t = beatT(frame, B.finale_3);
    cam = {
      pos: [lerp(-0.9, 0.3, t), 4.3, lerp(3.4, 2.4, t)],
      lookAt: [0, 3.4, -5.9],
      fov: 46,
    };
  }

  // Ward bed layout shared by climax_3 / twist_1 / twist_2: bed centred at
  // x=-0.6, the patient lying with feet toward the camera (rotation x -1.5).
  const wardBedPos: [number, number, number] = [-0.6, 0.05, -5.0];
  const wardPatientPos: [number, number, number] = [-0.6, 1.05, -3.3];

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/doctor-never-slept.wav')} />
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
            {/* The ward wall clock — its hands advance through every beat */}
            <WallClockProp position={[3.4, 6.3, -8.85]} />

            {/* 2. hook_2: Vale checks the patient lying in the hospital bed */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <SimpleBedProp position={[-0.9, 0.05, -5.0]} />
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="closedSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-0.9, 1.05, -3.3]}
                  rotation={[-1.5, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="neutral"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={[2.2, 0.05, -4.5]}
                  rotation={[0.15, -0.4, 0]}
                />
                <DoctorBagProp position={[3.6, 0.05, -3.4]} />
              </>
            )}

            {/* 4. world_2: Max seated, arm out for stitches; Vale leans in,
                his whole body trembling subtly (rotation z shake, this beat only) */}
            {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
              <>
                <ChairProp position={[-1.7, 0.05, -4.9]} rotY={0.35} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="sit"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0.15, -0.35, valeShake]}
                />
                <DoctorBagProp position={[3.4, 0.05, -3.6]} />
              </>
            )}

            {/* 5. stakes_1: ACTIVE SPEAKER — Max: "Doctor Vale, when did you last sleep?" */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <RobloxSeedCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face="confused"
                skinColor={MAX.skinColor}
                pose="talk"
                position={[0, 0.05, -4.5]}
                rotation={[0, 0.1, 0]}
              />
            )}

            {/* 6. stakes_2: ACTIVE SPEAKER — Vale, slumped in the chair,
                sleepy tired face: "Sleep is for my patients, Max." */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <ChairProp position={[0, 0.05, -4.9]} />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="sit"
                  position={[0, 0.05, -4.5]}
                  rotation={[0.22, 0, 0.06]}
                />
              </>
            )}

            {/* 10. climax_3: Vale is the patient now — lying in the ward bed,
                the nurse (Mom) beside him, Max watching from the other side */}
            {frame >= B.climax_3[0] && frame < B.twist_1[0] && (
              <>
                <SimpleBedProp position={wardBedPos} />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={wardPatientPos}
                  rotation={[-1.5, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="scared"
                  skinColor={MOM.skinColor}
                  pose="talk"
                  position={[2.1, 0.05, -4.5]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="shocked"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-3.3, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                  phaseOffset={0.5}
                />
                <ChairProp position={[3.6, 0.05, -6.8]} rotY={-0.4} />
              </>
            )}

            {/* 11. twist_1: The town arrives — Baker with the soup pot,
                the teacher with blankets, the worker with a chair */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <SimpleBedProp position={wardBedPos} />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={wardPatientPos}
                  rotation={[-1.5, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={BAKER.outfit}
                  hair={BAKER.hair}
                  face="calmSmile"
                  skinColor={BAKER.skinColor}
                  pose="walk"
                  position={[bakerInX, 0.05, -1.8]}
                  rotation={[0, 0.3, 0]}
                />
                <SoupPotProp position={[bakerInX + 0.9, 1.15, -1.25]} />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="walk"
                  phaseOffset={0.7}
                  position={[0, 0.05, workerInZ]}
                  rotation={[0, 0, 0]}
                />
                <ChairProp position={[1.05, 0.05, workerInZ - 0.4]} rotY={0.3} />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Blonde"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="walk"
                  phaseOffset={1.2}
                  position={[teacherInX, 0.05, -1.8]}
                  rotation={[0, -0.3, 0]}
                />
                <BlanketProp position={[teacherInX - 0.9, 1.15, -1.25]} />
              </>
            )}

            {/* 12. twist_2: Shift montage — one pair keeps the night watch,
                then at the midpoint the next pair takes over beside the bed */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <SimpleBedProp position={wardBedPos} />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={wardPatientPos}
                  rotation={[-1.5, 0, 0]}
                />
                {!twist2SecondHalf ? (
                  <>
                    <RobloxSeedCharacter
                      outfit={MOM.outfit}
                      hair={MOM.hair}
                      face="calmSmile"
                      skinColor={MOM.skinColor}
                      pose="idle"
                      position={[2.1, 0.05, -4.5]}
                      rotation={[0, -0.3, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit={BAKER.outfit}
                      hair={BAKER.hair}
                      face="calmSmile"
                      skinColor={BAKER.skinColor}
                      pose="idle"
                      phaseOffset={0.6}
                      position={[-3.3, 0.05, -4.5]}
                      rotation={[0, 0.3, 0]}
                    />
                    <SoupPotProp position={[-3.3, 0.05, -3.4]} />
                  </>
                ) : (
                  <>
                    <RobloxSeedCharacter
                      outfit="Teacher_Suspenders"
                      hair="Blonde"
                      face="calmSmile"
                      skinColor="#F5DEC9"
                      pose="idle"
                      position={[2.1, 0.05, -4.5]}
                      rotation={[0, -0.3, 0]}
                    />
                    <BlanketProp position={[2.1, 0.05, -3.35]} />
                    <RobloxSeedCharacter
                      outfit="Worker_HiVis"
                      hair="Bacon_Brown"
                      face="calmSmile"
                      skinColor="#C68659"
                      pose="sit"
                      phaseOffset={0.6}
                      position={[-3.3, 0.05, -4.5]}
                      rotation={[0, 0.3, 0]}
                    />
                    <ChairProp position={[-3.3, 0.05, -4.95]} rotY={0.3} />
                  </>
                )}
              </>
            )}

            {/* 13. twist_3: ACTIVE SPEAKER — Vale wakes and sits up in bed:
                "Who called a doctor? The waiting room is full of doctors." */}
            {frame >= B.twist_3[0] && frame < B.finale_1[0] && (
              <>
                <SimpleBedProp position={[0, 0.05, -5.0]} />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="calmSmile"
                  skinColor={VALE.skinColor}
                  pose="sit"
                  position={[0, 1.05, -4.2]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* 14. finale_1: ACTIVE SPEAKER — Max: "You did, sir. Thirty years ago." */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <RobloxSeedCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face="calmSmile"
                skinColor={MAX.skinColor}
                pose="talk"
                position={[0, 0.05, -4.5]}
                rotation={[0, 0.1, 0]}
              />
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Vale crosses the plaza with his bag; the crowd
                parts for the one doctor the whole town depends on */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="walk"
                  position={[crossX, 0.2, -2.8]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <DoctorBagProp position={[crossX + 0.95, 0.75, -2.25]} />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-4.6, 0.2, -5.6]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.8}
                  position={[4.6, 0.2, -5.6]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  phaseOffset={1.4}
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* 3. world_1: Vale hurries past; the two ladies whisper —
                "he has turned cold" — from the north sidewalk */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="walk"
                  position={[hurryX, 0.2, -2.8]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <DoctorBagProp position={[hurryX + 0.95, 0.75, -2.25]} />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="neutral"
                  skinColor="#F5DEC9"
                  pose="talk"
                  phaseOffset={0.9}
                  position={[-11.6, 0.2, -6.2]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* 7. stakes_3: Night rounds — Vale walks house to house,
                lamp in hand, counting thirty years of midnight calls */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="walk"
                  position={[nightX, 0.2, -6.0]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <LampProp position={[nightX + 0.85, 0.2, -5.35]} />
              </>
            )}

            {/* 8. climax_1: The Mayor's speech — Vale stands to clap and sways */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAYOR.outfit}
                  hair={MAYOR.hair}
                  face="smug"
                  skinColor={MAYOR.skinColor}
                  pose="talk"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="tired"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, valeSway]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="happy"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* 9. climax_2: The fall — Vale tips over across 20 frames and
                nobody catches him; the whole plaza freezes, shocked */}
            {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAYOR.outfit}
                  hair={MAYOR.hair}
                  face="shocked"
                  skinColor={MAYOR.skinColor}
                  pose="shocked"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face={fallFace}
                  skinColor={VALE.skinColor}
                  pose="idle"
                  position={[0, fallY, -5.6]}
                  rotation={[fallRot, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="shocked"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="shocked"
                  skinColor="#C68659"
                  pose="shocked"
                  phaseOffset={0.7}
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* 15. finale_2: The clinic runs in shifts now — Vale, rested,
                waves at the street row and the whole town waves back */}
            {frame >= B.finale_2[0] && frame < B.finale_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="happy"
                  skinColor={VALE.skinColor}
                  pose="wave"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={0.4}
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="happy"
                  skinColor="#C68659"
                  pose="wave"
                  phaseOffset={1.0}
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* 16. finale_3: Golden two-shot — Max tells it plain beside a
                rested Vale, while the town holds a candle vigil behind them:
                "That night, the town held him." */}
            {frame >= B.finale_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[-1.7, 0.2, -5.6]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={VALE.outfit}
                  hair={VALE.hair}
                  face="happy"
                  skinColor={VALE.skinColor}
                  pose="idle"
                  phaseOffset={0.5}
                  position={[1.7, 0.2, -5.6]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[-4.0, 0.2, -8.0]}
                  rotation={[0, 0.2, 0]}
                />
                <CandleProp position={[-3.15, 1.35, -7.55]} phase={0.8} withLight />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.5}
                  position={[4.0, 0.2, -8.0]}
                  rotation={[0, -0.2, 0]}
                />
                <CandleProp position={[3.15, 1.35, -7.55]} phase={2.1} withLight />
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
