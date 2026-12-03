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
import cuesData from '../data/five-neighbors-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const FIVE_NEIGHBORS_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/five-neighbors-cues.json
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

/** Borrower's ladder (physical 3D prop) — 2 wood rails + 5 rung cylinders, leaning. */
const LadderProp: React.FC<{position: [number, number, number]; rotZ?: number}> = ({
  position,
  rotZ = 0.3,
}) => (
  <group position={position} rotation={[0, 0, rotZ]}>
    {[-0.48, 0.48].map((rx) => (
      <mesh key={rx} position={[rx, 2.1, 0]} castShadow>
        <boxGeometry args={[0.16, 4.2, 0.22]} />
        <NoiseMaterial kind="wood" color="#8c5a32" repeat={[1, 3]} bumpScale={0.06} roughness={0.8} />
      </mesh>
    ))}
    {[0.55, 1.25, 1.95, 2.65, 3.35].map((ry) => (
      <mesh key={ry} position={[0, ry, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.96, 8]} />
        <NoiseMaterial kind="wood" color="#a9713f" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
      </mesh>
    ))}
  </group>
);

/** Night Chef's soup pot (physical 3D prop) — dark pot, 2 handles, looping steam. */
const SoupPotProp: React.FC<{position: [number, number, number]; steam?: boolean}> = ({
  position,
  steam = true,
}) => {
  const frame = useCurrentFrame();
  const wisps = [0, 1, 2].map((i) => {
    const rise = ((frame * 0.022 + i * 0.37) % 1) * 1.15;
    return {
      x: Math.sin(i * 2.3 + frame * 0.03) * 0.16,
      y: 1.05 + rise,
      s: 0.16 + rise * 0.14,
      o: 0.55 * (1 - rise / 1.3),
    };
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.44, 0.84, 14]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.55} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.09, 14]} />
        <meshStandardMaterial color="#e8590c" roughness={0.55} />
      </mesh>
      {[-0.62, 0.62].map((hx) => (
        <mesh key={hx} position={[hx, 0.55, 0]} castShadow>
          <boxGeometry args={[0.22, 0.12, 0.12]} />
          <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      {steam &&
        wisps.map((w, i) => (
          <mesh key={i} position={[w.x, w.y, 0]} scale={w.s / 0.2}>
            <sphereGeometry args={[0.2, 8, 8]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.9} transparent opacity={Math.max(0.08, w.o)} />
          </mesh>
        ))}
    </group>
  );
};

/** Loud One's speaker (physical 3D prop) — black box + 2 flattened cone drivers that pulse. */
const SpeakerProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame * 0.35) * 0.07;
  return (
    <group position={position}>
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[1.05, 1.56, 0.72]} />
        <NoiseMaterial kind="stucco" color="#1e2430" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
      </mesh>
      {[1.08, 0.48].map((cy, i) => (
        <group key={cy} position={[0, cy, 0.38]} scale={i === 0 ? pulse : 1}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[i === 0 ? 0.15 : 0.09, i === 0 ? 0.4 : 0.24, 0.3, 14]} />
            <meshStandardMaterial color="#495057" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <sphereGeometry args={[i === 0 ? 0.13 : 0.08, 10, 8]} />
            <meshStandardMaterial color="#212529" roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Watcher's binoculars (physical 3D prop) — two short tubes + bridge, resting on the sill. */
const BinocularsProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position} rotation={[0.25, 0, 0]}>
    {[-0.17, 0.17].map((bx) => (
      <mesh key={bx} position={[bx, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.44, 10]} />
        <NoiseMaterial kind="stucco" color="#212529" repeat={[1, 1]} bumpScale={0.03} roughness={0.55} />
      </mesh>
    ))}
    <mesh position={[0, 0.02, -0.05]} castShadow>
      <boxGeometry args={[0.2, 0.1, 0.2]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.5} roughness={0.45} />
    </mesh>
  </group>
);

/** Watcher's window frame (physical 3D prop) — 4 white wood boxes + a sill. */
const WindowFrameProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 3.35, 0]} castShadow>
      <boxGeometry args={[2.9, 0.22, 0.24]} />
      <NoiseMaterial kind="wood" color="#f8fafc" repeat={[2, 1]} bumpScale={0.04} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.55, 0]} castShadow>
      <boxGeometry args={[3.1, 0.24, 0.4]} />
      <NoiseMaterial kind="wood" color="#f8fafc" repeat={[2, 1]} bumpScale={0.04} roughness={0.6} />
    </mesh>
    {[-1.36, 1.36].map((sx) => (
      <mesh key={sx} position={[sx, 1.95, 0]} castShadow>
        <boxGeometry args={[0.22, 3.0, 0.24]} />
        <NoiseMaterial kind="wood" color="#f8fafc" repeat={[1, 2]} bumpScale={0.04} roughness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, 1.95, 0]} castShadow>
      <boxGeometry args={[0.12, 2.8, 0.14]} />
      <NoiseMaterial kind="wood" color="#e9ecef" repeat={[1, 2]} bumpScale={0.04} roughness={0.6} />
    </mesh>
  </group>
);

/** Quiet One's watering can (physical 3D prop) — green body, angled spout, handle. */
const WateringCanProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.34, 0]} castShadow>
      <boxGeometry args={[0.62, 0.68, 0.5]} />
      <NoiseMaterial kind="stucco" color="#2f9e44" repeat={[1, 1]} bumpScale={0.04} roughness={0.6} />
    </mesh>
    <mesh position={[0.52, 0.52, 0]} rotation={[0, 0, -0.75]} castShadow>
      <cylinderGeometry args={[0.07, 0.11, 0.85, 8]} />
      <NoiseMaterial kind="metal" color="#237032" metalness={0.35} roughness={0.5} />
    </mesh>
    <mesh position={[0.88, 0.78, 0]} castShadow>
      <sphereGeometry args={[0.13, 8, 8]} />
      <meshStandardMaterial color="#237032" roughness={0.5} />
    </mesh>
    <mesh position={[-0.42, 0.52, 0]} rotation={[0, 0, 0.5]} castShadow>
      <boxGeometry args={[0.1, 0.55, 0.1]} />
      <NoiseMaterial kind="metal" color="#237032" metalness={0.35} roughness={0.5} />
    </mesh>
  </group>
);

/** Potted plant / bush balls (physical 3D prop) — the Quiet One's garden charges. */
const PlantProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.22, 0]} castShadow>
      <cylinderGeometry args={[0.34, 0.26, 0.44, 10]} />
      <NoiseMaterial kind="stucco" color="#b45309" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.78, 0]} castShadow>
      <sphereGeometry args={[0.46, 10, 10]} />
      <NoiseMaterial kind="foliage" color="#37b24d" repeat={[1, 1]} bumpScale={0.12} roughness={0.9} />
    </mesh>
    <mesh position={[0.2, 1.12, 0.12]} castShadow>
      <sphereGeometry args={[0.15, 8, 8]} />
      <meshStandardMaterial color="#ff8787" roughness={0.6} />
    </mesh>
    <mesh position={[-0.22, 1.05, -0.08]} castShadow>
      <sphereGeometry args={[0.12, 8, 8]} />
      <meshStandardMaterial color="#ffd43b" roughness={0.6} />
    </mesh>
  </group>
);

/**
 * Storm fence (physical 3D prop) — fixed section + a fallen section whose
 * rotation lerps upright as `upright` goes 0 -> 1 across the beat.
 */
const FenceProp: React.FC<{position: [number, number, number]; upright: number}> = ({
  position,
  upright,
}) => {
  const fallenRot = (1 - Math.max(0, Math.min(1, upright))) * -1.15;
  return (
    <group position={position}>
      {/* Standing section */}
      <group>
        {[-1.5, -0.85, -0.2, 0.45].map((px) => (
          <mesh key={px} position={[px, 0.85, 0]} castShadow>
            <boxGeometry args={[0.3, 1.7, 0.12]} />
            <NoiseMaterial kind="wood" color="#8c5a32" repeat={[1, 2]} bumpScale={0.06} roughness={0.85} />
          </mesh>
        ))}
        {[0.45, 1.25].map((ry) => (
          <mesh key={ry} position={[-0.52, ry, -0.1]} castShadow>
            <boxGeometry args={[2.3, 0.18, 0.08]} />
            <NoiseMaterial kind="wood" color="#6e4628" repeat={[2, 1]} bumpScale={0.06} roughness={0.85} />
          </mesh>
        ))}
      </group>
      {/* Fallen section — pivots up from its base as the Quiet One rebuilds it */}
      <group position={[0.75, 0.05, 0]} rotation={[0, 0, fallenRot]}>
        {[0.3, 0.95, 1.6].map((px) => (
          <mesh key={px} position={[px, 0.85, 0]} castShadow>
            <boxGeometry args={[0.3, 1.7, 0.12]} />
            <NoiseMaterial kind="wood" color="#8c5a32" repeat={[1, 2]} bumpScale={0.06} roughness={0.85} />
          </mesh>
        ))}
        {[0.45, 1.25].map((ry) => (
          <mesh key={ry} position={[0.95, ry, -0.1]} castShadow>
            <boxGeometry args={[1.9, 0.18, 0.08]} />
            <NoiseMaterial kind="wood" color="#6e4628" repeat={[2, 1]} bumpScale={0.06} roughness={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Small hammer (physical 3D prop) — handle + head, for the fence repair. */
const HammerProp: React.FC<{position: [number, number, number]; swing: number}> = ({
  position,
  swing,
}) => (
  <group position={position} rotation={[0, 0, -0.5 + swing]}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 0.62, 8]} />
      <NoiseMaterial kind="wood" color="#8c5a32" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.66, 0]} castShadow>
      <boxGeometry args={[0.42, 0.18, 0.18]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.65} roughness={0.35} />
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
      <NoiseMaterial kind="stucco" color="#e599f7" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Porch soup bowl (physical 3D prop) — step box + little bowl of orange soup. */
const PorchBowlProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.7, 0.36, 1.15]} />
      <NoiseMaterial kind="concrete" color="#ced4da" repeat={[2, 1]} bumpScale={0.07} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.46, 0]} castShadow>
      <cylinderGeometry args={[0.34, 0.22, 0.2, 12]} />
      <meshStandardMaterial color="#f8f9fa" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.55, 0]} castShadow>
      <cylinderGeometry args={[0.29, 0.29, 0.05, 12]} />
      <meshStandardMaterial color="#e8590c" roughness={0.5} />
    </mesh>
  </group>
);

// Character locks (spec section 9 + shared locks):
// Max (hero/narrator) — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Borrower — Mechanic_Coveralls + Bacon_Brown
// Night Chef — Chef_Checkered + Cute_Girl
// Watcher — GRANDMA lock: School_Cardigan + Blonde_Bob, skin #F5DEC9
// Loud One — Casual_Bacon_Jacket + Blonde
// Quiet One — Office_RedTie + Black_Messy_Anime
const MAX = {outfit: 'Street_Hoodie_Green', hair: 'Brown_Floof', skinColor: '#F2CCA8'} as const;
const BORROWER = {outfit: 'Mechanic_Coveralls', hair: 'Bacon_Brown', skinColor: '#E6B891'} as const;
const CHEF = {outfit: 'Chef_Checkered', hair: 'Cute_Girl', skinColor: '#F2CCA8'} as const;
const WATCHER = {outfit: 'School_Cardigan', hair: 'Blonde_Bob', skinColor: '#F5DEC9'} as const;
const LOUD = {outfit: 'Casual_Bacon_Jacket', hair: 'Blonde', skinColor: '#D9A173'} as const;
const QUIET = {outfit: 'Office_RedTie', hair: 'Black_Messy_Anime', skinColor: '#F2CCA8'} as const;

/**
 * 46.3-second 9:16 3D Roblox Short: "5 Types of Neighbors"
 *
 * List/showcase format: Max presents the five neighbor types of his street —
 * the Borrower (ladder), the Night Chef (soup pot), the Watcher (window +
 * binoculars), the Loud One (speaker), and the Quiet One (watering can) —
 * until the twist shows they all quietly take care of each other.
 * The counting lives ONLY in the narration/captions.
 *
 * - 13 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/five-neighbors.wav + src/data/five-neighbors-cues.json)
 * - Zero floating cards, number badges, rank cards, labels, UI popups, or
 *   Unicode emojis — ONLY clean <ShortsHUD /> captions; every story prop is
 *   a physical 3D mesh
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 * - Active-speaker close-up: Max on finale_2
 */
export const FiveNeighborsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor = frame >= B.twist_2[0] && frame < B.finale_1[0];

  let mood: TownMood = 'day';
  if (frame >= B.world_1[0] && frame < B.world_2[0]) mood = 'night';
  else if (frame >= B.stakes_2[0] && frame < B.climax_1[0]) mood = 'golden';
  else if (frame >= B.climax_2[0] && frame < B.twist_1[0]) mood = 'golden';
  else if (frame >= B.twist_1[0] && frame < B.twist_2[0]) mood = 'alert';
  else if (frame >= B.finale_1[0]) mood = 'golden';

  // --- Dynamic prop / character motion -------------------------------------
  // hook_2: the Borrower trudges along the north sidewalk, ladder on his shoulder
  const borrowT = Math.max(0, Math.min(1, (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0])));
  const borrowX = lerp(-7.5, -3.8, borrowT);

  // twist_1: the fallen fence section rises upright across the beat
  const fenceT = Math.max(0, Math.min(1, (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0])));
  const hammerSwing = Math.sin(frame * 0.32) * 0.18;

  // climax_2: water droplets arc from the can spout down to the plant
  const drops = [0, 1, 2, 3].map((i) => {
    const fall = (frame * 0.045 + i * 0.27) % 1;
    return {x: 0.62 + fall * 0.55, y: 2.15 - fall * 1.15, s: 0.07 - fall * 0.02};
  });

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 3.2, -5.2], fov: 54};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Wide street — Max center presents; all 5 neighbors at their spots (x -10..10)
    const t = (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0]);
    cam = {
      pos: [lerp(-3.2, 3.2, t), lerp(6.0, 5.4, t), lerp(8.2, 7.4, t)],
      lookAt: [lerp(-1.5, 1.5, t), 3.0, -5.4],
      fov: 56,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Tracking — the Borrower carries the ladder home (again)
    cam = {
      pos: [borrowX + 0.9, 4.2, lerp(1.8, 1.0, borrowT)],
      lookAt: [borrowX, 3.1, -6.2],
      fov: 46,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: NIGHT — the Night Chef stirs her soup pot on the sidewalk, steam rising
    const t = (frame - B.world_1[0]) / (B.world_1[1] - B.world_1[0]);
    cam = {
      pos: [lerp(-1.1, 0.5, t), 4.1, lerp(2.2, 1.2, t)],
      lookAt: [0, 3.1, -6.2],
      fov: 46,
    };
  } else if (frame < B.world_3[0]) {
    // 4. world_2: Morning — soup bowls appear on three porches; the Chef waves from far down the street
    const t = (frame - B.world_2[0]) / (B.world_2[1] - B.world_2[0]);
    cam = {
      pos: [lerp(-4.2, 2.6, t), 4.4, lerp(5.6, 4.6, t)],
      lookAt: [lerp(-1.0, 2.5, t), 2.7, -5.8],
      fov: 52,
    };
  } else if (frame < B.stakes_1[0]) {
    // 5. world_3: The Watcher — Grandma seated behind her window frame, chin up, smug
    const t = (frame - B.world_3[0]) / (B.world_3[1] - B.world_3[0]);
    cam = {
      pos: [lerp(0.9, 0.3, t), 4.0, lerp(1.6, 0.8, t)],
      lookAt: [0, 3.3, -6.2],
      fov: 45,
    };
  } else if (frame < B.stakes_2[0]) {
    // 6. stakes_1: The Watcher points — down the street the mailman trips
    const t = (frame - B.stakes_1[0]) / (B.stakes_1[1] - B.stakes_1[0]);
    cam = {
      pos: [lerp(-1.9, -1.2, t), 4.2, lerp(2.6, 1.8, t)],
      lookAt: [-1.5, 3.0, -6.1],
      fov: 48,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_2: DAWN (golden) — the Loud One dances by his speaker at 6 AM
    const t = (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0]);
    cam = {
      pos: [lerp(-0.9, 0.6, t), 4.2, lerp(2.4, 1.6, t)],
      lookAt: [0.4, 3.3, -6.0],
      fov: 46,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Street meeting — four neighbors seated in an arc facing the Loud One
    const t = (frame - B.climax_1[0]) / (B.climax_1[1] - B.climax_1[0]);
    cam = {
      pos: [lerp(-1.6, 1.0, t), lerp(5.4, 5.0, t), lerp(4.8, 4.0, t)],
      lookAt: [0, 2.8, -4.8],
      fov: 52,
    };
  } else if (frame < B.twist_1[0]) {
    // 9. climax_2: GOLDEN — the Quiet One waters the plants, alone and peaceful
    const t = (frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]);
    cam = {
      pos: [lerp(-0.7, 0.4, t), 4.1, lerp(2.0, 1.2, t)],
      lookAt: [0.1, 2.9, -6.0],
      fov: 46,
    };
  } else if (frame < B.twist_2[0]) {
    // 10. twist_1: NIGHT STORM (alert) — the fence is down; the Quiet One is already fixing it
    const t = (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]);
    cam = {
      pos: [lerp(-1.3, 0.6, t), 4.4, lerp(3.0, 2.2, t)],
      lookAt: [0.3, 2.8, -6.3],
      fov: 50,
    };
  } else if (frame < B.finale_1[0]) {
    // 11. twist_2: INDOOR — the Night Chef is sick in bed; the Borrower brings her soup
    const t = (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0]);
    cam = {
      pos: [lerp(-0.7, -0.2, t), 4.0, lerp(4.4, 3.4, t)],
      lookAt: [0, 3.0, -4.5],
      fov: 48,
    };
  } else if (frame < B.finale_2[0]) {
    // 12. finale_1: GOLDEN street — all five neighbors + Max, one family, waving
    const t = (frame - B.finale_1[0]) / (B.finale_1[1] - B.finale_1[0]);
    cam = {
      pos: [lerp(-1.8, 1.2, t), lerp(5.6, 5.0, t), lerp(8.2, 7.2, t)],
      lookAt: [0, 3.2, -5.6],
      fov: 54,
    };
  } else {
    // 13. finale_2: ACTIVE SPEAKER — Max medium close-up, center street, big smile
    const t = (frame - B.finale_2[0]) / Math.max(1, FIVE_NEIGHBORS_DURATION - B.finale_2[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.3, lerp(4.6, 3.9, t)],
      lookAt: [0, 3.7, -2.0],
      fov: 44,
    };
  }

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/five-neighbors.wav')} />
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

            {/* 11. twist_2: Sick Night Chef in bed — the Borrower brings the (borrowed) soup pot */}
            {frame >= B.twist_2[0] && frame < B.finale_1[0] && (
              <>
                <SimpleBedProp position={[1.7, 0.05, -4.9]} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="tired"
                  skinColor={CHEF.skinColor}
                  pose="sit"
                  position={[1.7, 0.95, -4.5]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={BORROWER.outfit}
                  hair={BORROWER.hair}
                  face="calmSmile"
                  skinColor={BORROWER.skinColor}
                  pose="talk"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <SoupPotProp position={[-0.55, 0.05, -3.9]} steam={false} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Max presents the street — all five neighbors at their spots */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[0, 0.2, -2.0]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit={BORROWER.outfit}
                  hair={BORROWER.hair}
                  face="neutral"
                  skinColor={BORROWER.skinColor}
                  pose="idle"
                  position={[-10, 0.2, -6.2]}
                  rotation={[0, 0.25, 0]}
                />
                <LadderProp position={[-9.1, 0.5, -6.2]} />
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="happy"
                  skinColor={CHEF.skinColor}
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-5, 0.2, -6.2]}
                  rotation={[0, 0.2, 0]}
                />
                <SoupPotProp position={[-4.1, 0.2, -5.5]} />
                <RobloxSeedCharacter
                  outfit={WATCHER.outfit}
                  hair={WATCHER.hair}
                  face="smug"
                  skinColor={WATCHER.skinColor}
                  pose="sit"
                  phaseOffset={0.9}
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0, 0]}
                />
                <WindowFrameProp position={[0, 0.2, -5.65]} />
                <RobloxSeedCharacter
                  outfit={LOUD.outfit}
                  hair={LOUD.hair}
                  face="bigSmile"
                  skinColor={LOUD.skinColor}
                  pose="wave"
                  phaseOffset={1.3}
                  position={[5, 0.2, -6.2]}
                  rotation={[0, -0.2, 0]}
                />
                <SpeakerProp position={[6.6, 0.2, -5.6]} />
                <RobloxSeedCharacter
                  outfit={QUIET.outfit}
                  hair={QUIET.hair}
                  face="calmSmile"
                  skinColor={QUIET.skinColor}
                  pose="idle"
                  phaseOffset={1.7}
                  position={[10, 0.2, -6.2]}
                  rotation={[0, -0.25, 0]}
                />
                <WateringCanProp position={[10.9, 0.2, -5.6]} />
                <PlantProp position={[11.9, 0.2, -6.1]} />
              </>
            )}

            {/* 2. hook_2: The Borrower — walking the ladder around like he owns it */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BORROWER.outfit}
                  hair={BORROWER.hair}
                  face="calmSmile"
                  skinColor={BORROWER.skinColor}
                  pose="walk"
                  position={[borrowX, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
                <LadderProp position={[borrowX + 0.85, 0.55, -6.2]} rotZ={0.3} />
              </>
            )}

            {/* 3. world_1: The Night Chef at 3 AM — stirring, steam curling into the night */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="closedSmile"
                  skinColor={CHEF.skinColor}
                  pose="talk"
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0.15, 0]}
                />
                <SoupPotProp position={[1.05, 0.2, -5.55]} />
              </>
            )}

            {/* 4. world_2: Soup on three porches by morning — the Chef waves, far away */}
            {frame >= B.world_2[0] && frame < B.world_3[0] && (
              <>
                <PorchBowlProp position={[-6, 0.2, -5.3]} />
                <PorchBowlProp position={[0, 0.2, -5.3]} />
                <PorchBowlProp position={[6, 0.2, -5.3]} />
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="happy"
                  skinColor={CHEF.skinColor}
                  pose="wave"
                  position={[11, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* 5. world_3: The Watcher — Grandma at the window, binoculars on the sill */}
            {frame >= B.world_3[0] && frame < B.stakes_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={WATCHER.outfit}
                  hair={WATCHER.hair}
                  face="smug"
                  skinColor={WATCHER.skinColor}
                  pose="sit"
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0, 0]}
                />
                <WindowFrameProp position={[0, 0.2, -5.65]} />
                <BinocularsProp position={[0.75, 0.85, -5.5]} />
              </>
            )}

            {/* 6. stakes_1: She saw the mailman fall — Watcher points, mailman trips */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={WATCHER.outfit}
                  hair={WATCHER.hair}
                  face="smug"
                  skinColor={WATCHER.skinColor}
                  pose="point"
                  position={[-3.6, 0.2, -6.2]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="shocked"
                  skinColor="#C68659"
                  pose="walk"
                  phaseOffset={0.7}
                  position={[0.8, 0.05, -6.0]}
                  rotation={[0.48, -0.2, 0.12]}
                />
              </>
            )}

            {/* 7. stakes_2: The Loud One — 6 AM karaoke warm-up, speaker thumping */}
            {frame >= B.stakes_2[0] && frame < B.climax_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={LOUD.outfit}
                  hair={LOUD.hair}
                  face="laugh"
                  skinColor={LOUD.skinColor}
                  pose="wave"
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0.1, 0]}
                />
                <SpeakerProp position={[1.9, 0.2, -5.6]} />
              </>
            )}

            {/* 8. climax_1: The monthly street meeting about him — he brought the speaker */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={LOUD.outfit}
                  hair={LOUD.hair}
                  face="bigSmile"
                  skinColor={LOUD.skinColor}
                  pose="talk"
                  position={[0, 0.2, -6.2]}
                  rotation={[0, 0, 0]}
                />
                <SpeakerProp position={[1.8, 0.2, -5.7]} />
                <RobloxSeedCharacter
                  outfit={BORROWER.outfit}
                  hair={BORROWER.hair}
                  face="neutral"
                  skinColor={BORROWER.skinColor}
                  pose="sit"
                  position={[-5.2, 0.2, -3.2]}
                  rotation={[0, 0.65, 0]}
                />
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="calmSmile"
                  skinColor={CHEF.skinColor}
                  pose="sit"
                  phaseOffset={0.5}
                  position={[-1.8, 0.2, -2.6]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={WATCHER.outfit}
                  hair={WATCHER.hair}
                  face="smug"
                  skinColor={WATCHER.skinColor}
                  pose="sit"
                  phaseOffset={0.9}
                  position={[1.8, 0.2, -2.6]}
                  rotation={[0, -0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit={QUIET.outfit}
                  hair={QUIET.hair}
                  face="neutral"
                  skinColor={QUIET.skinColor}
                  pose="sit"
                  phaseOffset={1.4}
                  position={[5.2, 0.2, -3.2]}
                  rotation={[0, -0.65, 0]}
                />
              </>
            )}

            {/* 9. climax_2: The Quiet One — watering your plants while you travel */}
            {frame >= B.climax_2[0] && frame < B.twist_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={QUIET.outfit}
                  hair={QUIET.hair}
                  face="calmSmile"
                  skinColor={QUIET.skinColor}
                  pose="idle"
                  position={[-1.5, 0.2, -6.2]}
                  rotation={[0, 0.35, 0]}
                />
                <WateringCanProp position={[-0.55, 0.2, -5.7]} rotY={0.5} />
                {drops.map((d, i) => (
                  <mesh key={i} position={[d.x - 0.55, d.y, -5.62]}>
                    <sphereGeometry args={[Math.max(0.04, d.s), 8, 8]} />
                    <meshStandardMaterial color="#74c0fc" roughness={0.2} transparent opacity={0.85} />
                  </mesh>
                ))}
                <PlantProp position={[1.9, 0.2, -6.0]} />
                <PlantProp position={[4.6, 0.2, -6.2]} />
              </>
            )}

            {/* 10. twist_1: Storm night — fence down at dawn, already rebuilt by the Quiet One */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={QUIET.outfit}
                  hair={QUIET.hair}
                  face="neutral"
                  skinColor={QUIET.skinColor}
                  pose="point"
                  position={[-1.8, 0.2, -6.2]}
                  rotation={[0, 0.4, 0]}
                />
                <HammerProp position={[-0.95, 1.35, -5.8]} swing={hammerSwing} />
                <FenceProp position={[1.6, 0.2, -6.5]} upright={fenceT} />
              </>
            )}

            {/* 12. finale_1: One family — all five neighbors + Max waving, golden hour */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={BORROWER.outfit}
                  hair={BORROWER.hair}
                  face="happy"
                  skinColor={BORROWER.skinColor}
                  pose="wave"
                  position={[-8.5, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit={CHEF.outfit}
                  hair={CHEF.hair}
                  face="bigSmile"
                  skinColor={CHEF.skinColor}
                  pose="wave"
                  phaseOffset={0.4}
                  position={[-5.1, 0.2, -5.6]}
                  rotation={[0, 0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit={WATCHER.outfit}
                  hair={WATCHER.hair}
                  face="happy"
                  skinColor={WATCHER.skinColor}
                  pose="wave"
                  phaseOffset={0.8}
                  position={[-1.7, 0.2, -5.6]}
                  rotation={[0, 0.05, 0]}
                />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="wave"
                  phaseOffset={1.1}
                  position={[1.7, 0.2, -5.6]}
                  rotation={[0, -0.05, 0]}
                />
                <RobloxSeedCharacter
                  outfit={LOUD.outfit}
                  hair={LOUD.hair}
                  face="laugh"
                  skinColor={LOUD.skinColor}
                  pose="wave"
                  phaseOffset={1.5}
                  position={[5.1, 0.2, -5.6]}
                  rotation={[0, -0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit={QUIET.outfit}
                  hair={QUIET.hair}
                  face="calmSmile"
                  skinColor={QUIET.skinColor}
                  pose="wave"
                  phaseOffset={1.9}
                  position={[8.5, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* 13. finale_2: ACTIVE SPEAKER — Max center street, big smile */}
            {frame >= B.finale_2[0] && (
              <RobloxSeedCharacter
                outfit={MAX.outfit}
                hair={MAX.hair}
                face="bigSmile"
                skinColor={MAX.skinColor}
                pose="talk"
                position={[0, 0.2, -2.0]}
                rotation={[0, 0, 0]}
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
