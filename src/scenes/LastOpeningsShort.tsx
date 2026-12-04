import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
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
import cuesData from '../data/last-openings-cues.json';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {PoseName} from '../animation/poses';

export const LAST_OPENINGS_DURATION = cuesData.durationInFrames;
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

function makeDigitTexture(text: string, lit: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = lit ? '#20242c' : '#3a3f46';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = lit ? '#ffd43b' : '#6c757d';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = lit ? '#ffd43b' : '#868e96';
  ctx.font = '900 96px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * A door with its openings counter as a small canvas-digit plate
 * physically fixed ON the door (never a floating panel).
 */
const DoorProp: React.FC<{
  position: [number, number, number];
  value: string;
  lit?: boolean;
  openAmount?: number;
  rotY?: number;
  panelColor?: string;
}> = ({position, value, lit = true, openAmount = 0, rotY = 0, panelColor = '#7a4a21'}) => {
  const tex = useMemo(() => makeDigitTexture(value, lit), [value, lit]);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 2.9, 0]} castShadow>
        <boxGeometry args={[2.9, 5.8, 0.35]} />
        <NoiseMaterial kind="wood" color="#4a2f1b" repeat={[1, 2]} bumpScale={0.06} roughness={0.8} />
      </mesh>
      <group position={[-1.32, 0, 0.1]} rotation={[0, openAmount * -1.85, 0]}>
        <mesh position={[1.32, 2.85, 0]} castShadow>
          <boxGeometry args={[2.55, 5.5, 0.16]} />
          <NoiseMaterial kind="wood" color={panelColor} repeat={[1, 2]} bumpScale={0.06} roughness={0.75} />
        </mesh>
        <mesh position={[2.25, 2.8, 0.16]} castShadow>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#e8b93c" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* The counter plate, bolted to the top of the door itself */}
        <mesh position={[1.32, 5.05, 0.13]} castShadow>
          <boxGeometry args={[1.35, 0.85, 0.1]} />
          <NoiseMaterial kind="metal" color="#2b2f36" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[1.32, 5.05, 0.19]}>
          <planeGeometry args={[1.2, 0.72]} />
          <meshStandardMaterial
            map={tex}
            emissive="#ffffff"
            emissiveMap={tex}
            emissiveIntensity={lit ? 0.85 : 0.12}
            roughness={0.4}
          />
        </mesh>
      </group>
    </group>
  );
};

/** House front with a law door (physical set piece) */
const HouseFrontProp: React.FC<{
  position: [number, number, number];
  wallColor: string;
  value: string;
  lit?: boolean;
  openAmount?: number;
  night?: boolean;
}> = ({position, wallColor, value, lit = true, openAmount = 0, night = false}) => (
  <group position={position}>
    <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
      <boxGeometry args={[11, 7.2, 0.5]} />
      <NoiseMaterial kind="stucco" color={wallColor} repeat={[5, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[0, 7.9, 0]} rotation={[0, 0, 0]} castShadow>
      <boxGeometry args={[12.2, 1.1, 1.6]} />
      <NoiseMaterial kind="roof" color="#5a4632" repeat={[5, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    {[-3.9, 3.9].map((x) => (
      <group key={x} position={[x, 4.4, 0.32]}>
        <mesh castShadow>
          <boxGeometry args={[1.9, 2.1, 0.14]} />
          <NoiseMaterial kind="wood" color="#3b2d20" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.09]}>
          <planeGeometry args={[1.6, 1.8]} />
          <meshStandardMaterial
            color={night ? '#ffe9a8' : '#bfe3ff'}
            emissive={night ? '#ffcf5c' : '#7fb6d9'}
            emissiveIntensity={night ? 1.3 : 0.35}
            roughness={0.3}
          />
        </mesh>
      </group>
    ))}
    <DoorProp position={[0, 0, 0.3]} value={value} lit={lit} openAmount={openAmount} />
    <mesh position={[0, 0.12, 1.6]} receiveShadow>
      <boxGeometry args={[3.6, 0.24, 2.6]} />
      <NoiseMaterial kind="concrete" color="#9aa0a6" repeat={[2, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </group>
);

/** Street set: ground, sidewalk and sky light for the house exteriors */
const StreetSet: React.FC<{mode: 'day' | 'night' | 'golden'}> = ({mode}) => (
  <group>
    <ambientLight
      intensity={mode === 'night' ? 0.34 : 0.58}
      color={mode === 'night' ? '#aebfff' : mode === 'golden' ? '#ffd9a8' : '#eaf4ff'}
    />
    <directionalLight
      position={[6, 12, 8]}
      intensity={mode === 'night' ? 0.3 : 0.85}
      color={mode === 'golden' ? '#ffb35c' : '#fff2d8'}
      castShadow
    />
    {mode === 'night' && <pointLight position={[0, 7, 6]} color="#ffd9a0" intensity={13} distance={22} />}
    <mesh position={[0, -0.12, 4]} receiveShadow>
      <boxGeometry args={[70, 0.24, 26]} />
      <NoiseMaterial kind="asphalt" color="#4c5157" repeat={[14, 5]} bumpScale={0.05} roughness={0.95} />
    </mesh>
    <mesh position={[0, -0.05, -3.4]} receiveShadow>
      <boxGeometry args={[70, 0.14, 4.5]} />
      <NoiseMaterial kind="concrete" color="#a8adb3" repeat={[14, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[0, -0.08, -9]} receiveShadow>
      <boxGeometry args={[70, 0.18, 7]} />
      <NoiseMaterial kind="grass" color="#5d9153" repeat={[14, 3]} bumpScale={0.06} roughness={0.95} />
    </mesh>
  </group>
);

/** Simple inline interior room */
const InteriorRoom: React.FC<{night?: boolean; wall?: string}> = ({
  night = false,
  wall = '#d9c8a9',
}) => (
  <group>
    <ambientLight intensity={night ? 0.34 : 0.55} color={night ? '#bcd2ff' : '#fff4e0'} />
    <directionalLight position={[5, 10, 7]} intensity={night ? 0.28 : 0.75} color="#ffe9c4" castShadow />
    {night && <pointLight position={[0, 6.5, 2]} color="#ffd9a0" intensity={15} distance={18} />}
    <mesh position={[0, -0.1, 0]} receiveShadow>
      <boxGeometry args={[30, 0.2, 20]} />
      <NoiseMaterial kind="wood" color="#8a6844" repeat={[8, 5]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[30, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#57617a' : wall} repeat={[8, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 20]} />
      <NoiseMaterial kind="stucco" color={night ? '#49536a' : '#cbb894'} repeat={[5, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
  </group>
);

/** Simple table (physical furniture prop) */
const TableProp: React.FC<{
  position: [number, number, number];
  w?: number;
  d?: number;
}> = ({position, w = 4.4, d = 2.6}) => (
  <group position={position}>
    <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, 0.22, d]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[
      [-w / 2 + 0.3, -d / 2 + 0.3],
      [w / 2 - 0.3, -d / 2 + 0.3],
      [-w / 2 + 0.3, d / 2 - 0.3],
      [w / 2 - 0.3, d / 2 - 0.3],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.75, z]} castShadow>
        <cylinderGeometry args={[0.11, 0.11, 1.5, 8]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Simple bed (physical furniture prop) */
const BedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.0, 0.5, 5.2]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 3]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.0, -2.5]} castShadow>
      <boxGeometry args={[3.0, 1.9, 0.3]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.95, 0.15]} castShadow>
      <boxGeometry args={[2.7, 0.4, 4.7]} />
      <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[2, 3]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.05, 1.0]} castShadow>
      <boxGeometry args={[2.75, 0.28, 2.6]} />
      <NoiseMaterial kind="stucco" color="#ffa8c5" repeat={[2, 2]} bumpScale={0.06} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.25, -1.8]} castShadow>
      <boxGeometry args={[1.7, 0.3, 1.0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.85} />
    </mesh>
  </group>
);

/** Small phone (physical prop) */
const PhoneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.62, 1.15, 0.09]} />
      <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0, 0.06]}>
      <planeGeometry args={[0.52, 1.0]} />
      <meshStandardMaterial color="#9fd8ff" emissive="#5db2e8" emissiveIntensity={0.8} roughness={0.3} />
    </mesh>
  </group>
);

/** Park bench (physical prop) */
const BenchProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.6, 0.18, 1.1]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[3, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.0, -0.55]} castShadow>
      <boxGeometry args={[4.6, 1.3, 0.16]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    {[-1.9, 1.9].map((x) => (
      <mesh key={x} position={[x, 0.5, 0]} castShadow>
        <boxGeometry args={[0.22, 1.0, 0.9]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
    ))}
  </group>
);

/** Moving truck (physical prop) */
const TruckProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 3.1, 0]} castShadow>
      <boxGeometry args={[9.5, 5.4, 4.4]} />
      <NoiseMaterial kind="stucco" color="#e9ecef" repeat={[4, 2]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[6.4, 2.0, 0]} castShadow>
      <boxGeometry args={[3.2, 3.2, 4.2]} />
      <NoiseMaterial kind="metal" color="#1971c2" metalness={0.4} roughness={0.45} />
    </mesh>
    <mesh position={[6.9, 2.9, 2.14]}>
      <planeGeometry args={[2.2, 1.1]} />
      <meshStandardMaterial color="#bfe3ff" roughness={0.2} metalness={0.3} />
    </mesh>
    {[-3.4, 3.2, 6.6].map((x) => (
      <mesh key={x} position={[x, 0.75, 2.25]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.75, 0.75, 0.4, 14]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.4} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/** Simple car (physical prop) */
const CarProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow>
      <boxGeometry args={[6.4, 1.5, 3.0]} />
      <NoiseMaterial kind="metal" color="#c2255c" metalness={0.5} roughness={0.35} />
    </mesh>
    <mesh position={[-0.3, 2.15, 0]} castShadow>
      <boxGeometry args={[3.6, 1.3, 2.7]} />
      <NoiseMaterial kind="metal" color="#a61e4d" metalness={0.5} roughness={0.35} />
    </mesh>
    {[1.05, -1.65].map((x) => (
      <mesh key={x} position={[x, 2.2, 1.38]}>
        <planeGeometry args={[1.15, 0.95]} />
        <meshStandardMaterial color="#bfe3ff" roughness={0.15} metalness={0.3} />
      </mesh>
    ))}
    {[-2.2, 2.2].map((x) =>
      [-1.55, 1.55].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.55, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.3, 14]} />
          <NoiseMaterial kind="metal" color="#212529" metalness={0.4} roughness={0.6} />
        </mesh>
      )),
    )}
  </group>
);

/** Cardboard moving box (physical prop) */
const MovingBoxProp: React.FC<{
  position: [number, number, number];
  s?: number;
}> = ({position, s = 1}) => (
  <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={[1.7 * s, 1.4 * s, 1.7 * s]} />
    <NoiseMaterial kind="stucco" color="#c8a165" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
  </mesh>
);

/**
 * Roblox Short: "The Last Opening" (every door counts its openings)
 * One shot per beat; boundaries are the exact beatTimings from last-openings-cues.json.
 * Law device = small canvas-digit plates physically fixed ON each door.
 */
export const LastOpeningsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 876 && frame < 1060) ||
    (frame >= 1282 && frame < 1372) ||
    (frame >= 2251 && frame < 2430);

  let streetMode: 'day' | 'night' | 'golden' = 'day';
  if (frame >= 1060 && frame < 1282) streetMode = 'night';
  else if (frame >= 1931 && frame < 2135) streetMode = 'night';
  else if (frame >= 2430 && frame < 2578) streetMode = 'golden';
  else if (frame >= 2578) streetMode = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 119) {
    // Shot 1 (hook_1): A street of glowing door numbers; a kid walks through one, it ticks
    const t = frame / 112;
    cam = {
      pos: [lerp(-6.0, -3.5, t), lerp(5.6, 5.0, t), lerp(13.5, 11.5, t)],
      lookAt: [0, 3.8, -5.6],
      fov: 52,
    };
  } else if (frame < 288) {
    // Shot 2 (hook_2): Tight on a door — the plate drops 1 to 0, goes dark, the door won't budge
    const t = (frame - 119) / 167;
    cam = {
      pos: [lerp(2.2, 1.6, t), lerp(4.6, 4.2, t), lerp(4.6, 3.6, t)],
      lookAt: [0, 4.0, -5.3],
      fov: 44,
    };
  } else if (frame < 487) {
    // Shot 3 (world_1): School door 180, dentist door 2 — Ana brushes her teeth very carefully
    const t = (frame - 288) / 197;
    cam = {
      pos: [lerp(-4.5, -2.5, t), lerp(5.0, 4.6, t), lerp(12.0, 10.5, t)],
      lookAt: [0.5, 3.8, -5.6],
      fov: 51,
    };
  } else if (frame < 697) {
    // Shot 4 (world_2): Party — guests climb in the window, a baby passes over the fence
    const t = (frame - 487) / 208;
    cam = {
      pos: [lerp(-7.5, -4.5, t), lerp(5.2, 4.8, t), lerp(12.5, 11.0, t)],
      lookAt: [0, 3.6, -5.4],
      fov: 52,
    };
  } else if (frame < 876) {
    // Shot 5 (stakes_1): Low angle — the glowing 2 over Zoe's front door, Ana looking up
    const t = (frame - 697) / 177;
    cam = {
      pos: [lerp(2.6, 1.8, t), lerp(3.2, 2.8, t), lerp(6.4, 5.4, t)],
      lookAt: [0, lerp(4.2, 4.8, t), -5.4],
      fov: 47,
    };
  } else if (frame < 1060) {
    // Shot 6 (stakes_2): Zoe's room — Ana wastes the visit on her phone and leaves early
    const t = (frame - 876) / 182;
    cam = {
      pos: [lerp(4.2, 3.2, t), lerp(4.4, 4.0, t), lerp(5.4, 4.4, t)],
      lookAt: [lerp(-0.6, -3.4, t), 3.0, -3.0],
      fov: 49,
    };
  } else if (frame < 1282) {
    // Shot 7 (stakes_3): Night — the 1 glows over Zoe's door; Zoe waits alone on the bench
    const t = (frame - 1060) / 220;
    cam = {
      pos: [lerp(-5.5, -3.5, t), lerp(4.8, 4.4, t), lerp(11.0, 9.5, t)],
      lookAt: [1.5, 3.6, -5.2],
      fov: 51,
    };
  } else if (frame < 1372) {
    // Shot 8 (climax_1): ACTIVE SPEAKER — Nico, mouth full of cereal, asks the question
    const t = (frame - 1282) / 88;
    cam = {
      pos: [lerp(3.2, 2.6, t), lerp(3.9, 3.6, t), lerp(3.4, 2.7, t)],
      lookAt: [-0.8, 3.0, -2.6],
      fov: 45,
    };
  } else if (frame < 1555) {
    // Shot 9 (climax_2): Ana sprints to her own door and looks up — Zoe's number says 1
    const t = (frame - 1372) / 181;
    cam = {
      pos: [lerp(-7.5, -2.2, t), lerp(4.4, 3.6, t), lerp(8.5, 5.2, t)],
      lookAt: [lerp(-4.0, 0, t), lerp(3.2, 4.7, t), -5.4],
      fov: 48,
    };
  } else if (frame < 1756) {
    // Shot 10 (climax_3): Zoe waves from the park bench — the 1 behind her stays untouched
    const t = (frame - 1555) / 199;
    cam = {
      pos: [lerp(4.5, 3.4, t), lerp(4.6, 4.2, t), lerp(9.5, 8.2, t)],
      lookAt: [-1.0, 3.4, -4.6],
      fov: 50,
    };
  } else if (frame < 1931) {
    // Shot 11 (climax_4): The moving truck at Zoe's house; Ana watches the 1 across the street
    const t = (frame - 1756) / 173;
    cam = {
      pos: [lerp(-8.5, -6.0, t), lerp(5.0, 4.6, t), lerp(12.5, 11.0, t)],
      lookAt: [1.0, 3.9, -5.6],
      fov: 51,
    };
  } else if (frame < 2116) {
    // Shot 12 (twist_1): Evening — Zoe on Ana's step; the plate over Ana's door ticks 1 to 0
    const t = (frame - 1931) / 183;
    cam = {
      pos: [lerp(3.0, 2.2, t), lerp(3.9, 3.6, t), lerp(6.2, 5.0, t)],
      lookAt: [0, lerp(3.2, 4.6, t), -5.4],
      fov: 47,
    };
  } else if (frame < 2135) {
    // Shot 13 (twist_2): ACTIVE SPEAKER — tight on Zoe: "Your turn."
    const t = (frame - 2116) / 17;
    cam = {
      pos: [lerp(1.9, 1.7, t), 3.7, lerp(-0.8, -1.3, t)],
      lookAt: [0, 3.5, -4.2],
      fov: 42,
    };
  } else if (frame < 2251) {
    // Shot 14 (finale_1): Ana pushes Zoe's door open herself — one, to zero
    const t = (frame - 2135) / 114;
    cam = {
      pos: [lerp(2.4, 1.2, t), lerp(3.9, 3.5, t), lerp(4.8, 1.8, t)],
      lookAt: [0, 3.4, -5.2],
      fov: 47,
    };
  } else if (frame < 2430) {
    // Shot 15 (finale_2): Zoe's empty room — noodles on the floor among the boxes
    const t = (frame - 2251) / 177;
    cam = {
      pos: [lerp(4.6, 3.6, t), lerp(4.4, 3.9, t), lerp(5.6, 4.6, t)],
      lookAt: [0, 1.9, -2.2],
      fov: 50,
    };
  } else if (frame < 2578) {
    // Shot 16 (finale_3): Morning — the car drives away; both doors sit dark at zero
    const t = (frame - 2430) / 146;
    cam = {
      pos: [lerp(-5.0, -8.5, t), lerp(5.2, 6.2, t), lerp(12.0, 15.0, t)],
      lookAt: [0, 3.6, -5.6],
      fov: 52,
    };
  } else {
    // Shot 17 (finale_4): Golden porch between the houses — two chairs, two mugs, no door
    const t = (frame - 2578) / Math.max(1, LAST_OPENINGS_DURATION - 2578);
    cam = {
      pos: [lerp(3.6, 2.6, t), lerp(4.2, 3.9, t), lerp(7.4, 6.4, t)],
      lookAt: [-0.8, 2.8, -3.4],
      fov: 49,
    };
  }

  // Animated values
  const kidThroughX = lerp(-1.5, 0.4, Math.max(0, Math.min(1, (frame - 30) / 55)));
  const door1Value = frame < 62 ? '12' : '11';
  const door1Open = interpolate(frame, [30, 55, 95], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const door2Value = frame < 190 ? '1' : '0';
  const door2Lit = frame < 190;
  const door2Shake = frame >= 235 && frame < 280 ? Math.sin(frame * 2.6) * 0.02 : 0;
  const anaLeaveX = lerp(0.8, -3.2, Math.max(0, Math.min(1, (frame - 990) / 60)));
  const roomDoorValue = frame < 1035 ? '2' : '1';
  const anaRunX = lerp(-7.5, -0.6, Math.max(0, Math.min(1, (frame - 1372) / 120)));
  const anaRunPose: PoseName = frame < 1492 ? 'run' : 'idle';
  const anaDoorValue = frame < 2010 ? '1' : '0';
  const anaDoorLit = frame < 2010;
  const zoeDoorValue = frame < 2195 ? '1' : '0';
  const zoeDoorLit = frame < 2195;
  const zoeDoorOpen = interpolate(frame, [2160, 2200, 2240], [0, 1, 0.25], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const anaCrossX = lerp(2.8, 0.2, Math.max(0, Math.min(1, (frame - 2150) / 80)));
  const carDriveX = lerp(-3.5, 14, Math.max(0, Math.min(1, (frame - 2460) / 105)));
  const flashPulse = 1.6 + Math.sin(frame * 0.5) * 0.5;

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/last-openings.wav')} />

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
            {/* ==================== SHOT 6: THE WASTED VISIT ==================== */}
            {frame >= 876 && frame < 1060 && (
              <>
                <InteriorRoom />
                <BedProp position={[2.8, 0, -3.4]} />
                <DoorProp position={[-4.6, 0, -5.7]} value={roomDoorValue} />
                <PhoneProp position={[0.75, 2.6, -2.5]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose={frame < 990 ? 'sit' : 'walk'}
                  position={frame < 990 ? [1.1, 0.45, -2.7] : [anaLeaveX, 0, -3.4]}
                  rotation={[0, frame < 990 ? 0.2 : -Math.PI / 2 + 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Cute_Girl"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[5.2, 0, -2.4]}
                  rotation={[0, -0.7, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 8: NICO'S QUESTION ==================== */}
            {frame >= 1282 && frame < 1372 && (
              <>
                <InteriorRoom />
                <TableProp position={[-0.6, 0, -1.8]} w={4.6} d={2.4} />
                <mesh position={[-2.2, 1.85, -1.8]} castShadow>
                  <cylinderGeometry args={[0.42, 0.34, 0.5, 12]} />
                  <meshStandardMaterial color="#ffd43b" roughness={0.5} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="simple"
                  skinColor="#D9A173"
                  pose="talk"
                  scale={0.62}
                  position={[-2.2, 0, -3.2]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[1.4, 0, -3.3]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 15: NOODLES ON THE FLOOR ==================== */}
            {frame >= 2251 && frame < 2430 && (
              <>
                <InteriorRoom night />
                <MovingBoxProp position={[-4.6, 0.7, -4.4]} />
                <MovingBoxProp position={[-4.4, 2.05, -4.5]} s={0.8} />
                <MovingBoxProp position={[4.8, 0.7, -4.2]} />
                <MovingBoxProp position={[5.0, 0.7, -1.6]} s={0.85} />
                <pointLight position={[0, 1.6, -2.0]} color="#ffd9a0" intensity={flashPulse * 6} distance={9} />
                <mesh position={[0, 0.75, -2.0]} castShadow>
                  <cylinderGeometry args={[0.09, 0.13, 1.5, 8]} />
                  <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.4} />
                </mesh>
                {[-1.5, 1.5].map((x) => (
                  <mesh key={x} position={[x, 0.28, -1.6]} castShadow>
                    <cylinderGeometry args={[0.5, 0.38, 0.42, 12]} />
                    <meshStandardMaterial color="#f1f3f5" roughness={0.6} />
                  </mesh>
                ))}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[-1.6, -0.5, -2.9]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="sit"
                  phaseOffset={0.6}
                  position={[1.7, -0.5, -3.0]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <StreetSet mode={streetMode} />

            {/* ==================== SHOT 1: A STREET OF NUMBERS ==================== */}
            {frame < 119 && (
              <>
                <HouseFrontProp position={[-13, 0, -5.8]} wallColor="#c9b8a3" value="47" />
                <HouseFrontProp position={[0, 0, -5.8]} wallColor="#a8bfce" value={door1Value} openAmount={door1Open} />
                <HouseFrontProp position={[13, 0, -5.8]} wallColor="#b5c4a8" value="300" />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="happy"
                  skinColor="#D9A173"
                  pose="walk"
                  scale={0.72}
                  position={[kidThroughX, 0, -3.4]}
                  rotation={[0, Math.PI + 0.15, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 2: ONE, TO ZERO, FOREVER ==================== */}
            {frame >= 119 && frame < 288 && (
              <group position={[door2Shake, 0, 0]}>
                <HouseFrontProp position={[0, 0, -5.8]} wallColor="#a8bfce" value={door2Value} lit={door2Lit} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 235 ? 'neutral' : 'shocked'}
                  skinColor="#F2CCA8"
                  pose={frame < 235 ? 'point' : 'shocked'}
                  position={[0.4, 0, -3.2]}
                  rotation={[0, Math.PI + 0.1, 0]}
                />
              </group>
            )}

            {/* ==================== SHOT 3: SCHOOL 180, DENTIST 2 ==================== */}
            {frame >= 288 && frame < 487 && (
              <>
                <HouseFrontProp position={[-8.5, 0, -5.8]} wallColor="#d3b8a0" value="180" />
                <HouseFrontProp position={[8.5, 0, -5.8]} wallColor="#dfe9ec" value="2" />
                <mesh position={[3.1, 3.3, -1.9]} rotation={[0.4, 0, 0.5]} castShadow>
                  <cylinderGeometry args={[0.05, 0.05, 0.85, 8]} />
                  <meshStandardMaterial color="#4dabf7" roughness={0.5} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[2.6, 0, -2.2]}
                  rotation={[0, 0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: NOBODY WASTES OPENINGS ==================== */}
            {frame >= 487 && frame < 697 && (
              <>
                <HouseFrontProp position={[0, 0, -5.8]} wallColor="#c9b8a3" value="58" />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-4.1, 2.6, -5.2]}
                  rotation={[0.35, 0.2, 0.25]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="point"
                  phaseOffset={0.5}
                  position={[4.6, 0, -2.6]}
                  rotation={[0, -0.4, 0]}
                />
                <mesh position={[4.6, 3.4, -3.9]} rotation={[0.15, 0.3, 0]} castShadow>
                  <boxGeometry args={[1.1, 0.42, 0.8]} />
                  <meshStandardMaterial color="#ffd6e8" roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="point"
                  scale={0.9}
                  phaseOffset={1.0}
                  position={[-5.4, 0, -1.8]}
                  rotation={[0, 0.6, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 5 & 11: ZOE'S DOOR ==================== */}
            {(frame >= 697 && frame < 876) || (frame >= 1756 && frame < 1931) ? (
              <>
                <HouseFrontProp
                  position={[0, 0, -5.8]}
                  wallColor="#b5a8ce"
                  value={frame < 876 ? '2' : '1'}
                  night={streetMode === 'night'}
                />
                {frame < 876 ? (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="neutral"
                    skinColor="#F2CCA8"
                    pose="idle"
                    position={[0.3, 0, -2.6]}
                    rotation={[0, Math.PI + 0.05, 0]}
                  />
                ) : (
                  <>
                    <TruckProp position={[9.5, 0, -3.4]} />
                    <MovingBoxProp position={[-3.4, 0.7, -3.2]} />
                    <MovingBoxProp position={[-3.2, 2.05, -3.3]} s={0.8} />
                    <RobloxSeedCharacter
                      outfit="Worker_HiVis"
                      hair="Bacon_Brown"
                      face="neutral"
                      skinColor="#C68659"
                      pose="walk"
                      phaseOffset={0.4}
                      position={[3.8, 0, -3.6]}
                      rotation={[0, Math.PI / 2 - 0.2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="scared"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.8}
                      position={[-8.6, 0, 1.8]}
                      rotation={[0, Math.PI - 0.5, 0]}
                    />
                  </>
                )}
              </>
            ) : null}

            {/* ==================== SHOT 7: THE GLOWING ONE AT NIGHT ==================== */}
            {frame >= 1060 && frame < 1282 && (
              <>
                <HouseFrontProp position={[6.5, 0, -5.8]} wallColor="#b5a8ce" value="1" night />
                <BenchProp position={[-3.5, 0, -1.6]} />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Cute_Girl"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-3.5, 0.35, -1.7]}
                  rotation={[0, 0.15, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 9: HER NUMBER ON ANA'S DOOR ==================== */}
            {frame >= 1372 && frame < 1555 && (
              <>
                <HouseFrontProp position={[0, 0, -5.8]} wallColor="#a8bfce" value="1" />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1492 ? 'scared' : 'shocked'}
                  skinColor="#F2CCA8"
                  pose={anaRunPose}
                  position={[anaRunX, 0, -2.8]}
                  rotation={[0, frame < 1492 ? Math.PI / 2 - 0.2 : Math.PI, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 10: SAVING IT ==================== */}
            {frame >= 1555 && frame < 1756 && (
              <>
                <HouseFrontProp position={[7.5, 0, -5.8]} wallColor="#b5a8ce" value="1" />
                <BenchProp position={[-2.6, 0, -1.8]} />
                <PhoneProp position={[1.9, 2.7, -1.5]} />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[-2.6, 0, -2.2]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[1.6, 0, -1.9]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 12-13: YOUR TURN ==================== */}
            {frame >= 1931 && frame < 2135 && (
              <>
                <HouseFrontProp
                  position={[0, 0, -5.8]}
                  wallColor="#a8bfce"
                  value={anaDoorValue}
                  lit={anaDoorLit}
                  night
                />
                <mesh position={[2.5, 0.55, -3.6]} rotation={[0, 0.4, 0]} castShadow>
                  <boxGeometry args={[1.15, 1.1, 0.75]} />
                  <NoiseMaterial kind="stucco" color="#845ef7" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
                </mesh>
                <mesh position={[3.15, 0.3, -3.2]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
                  <cylinderGeometry args={[0.32, 0.32, 1.5, 10]} />
                  <NoiseMaterial kind="stucco" color="#ffa94d" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose={frame < 2116 ? 'wave' : 'talk'}
                  position={[0.9, 0, -3.9]}
                  rotation={[0, Math.PI - 0.15, 0]}
                />
                {frame >= 2116 && (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="shocked"
                    skinColor="#F2CCA8"
                    pose="idle"
                    phaseOffset={0.5}
                    position={[-2.6, 0, -2.6]}
                    rotation={[0, Math.PI - 0.6, 0]}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 14: ANA SPENDS HERS ==================== */}
            {frame >= 2135 && frame < 2251 && (
              <>
                <HouseFrontProp
                  position={[0, 0, -5.8]}
                  wallColor="#b5a8ce"
                  value={zoeDoorValue}
                  lit={zoeDoorLit}
                  openAmount={zoeDoorOpen}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[anaCrossX, 0, -3.6]}
                  rotation={[0, Math.PI + 0.1, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 16: BOTH AT ZERO ==================== */}
            {frame >= 2430 && frame < 2578 && (
              <>
                <HouseFrontProp position={[-8.5, 0, -5.8]} wallColor="#a8bfce" value="0" lit={false} />
                <HouseFrontProp position={[8.5, 0, -5.8]} wallColor="#b5a8ce" value="0" lit={false} />
                <group position={[carDriveX, 0, 0.5]}>
                  <CarProp position={[0, 0, 0]} />
                  <RobloxSeedCharacter
                    outfit="Casual_Bacon_Jacket"
                    hair="Cute_Girl"
                    face="calmSmile"
                    skinColor="#F5DEC9"
                    pose="wave"
                    scale={0.8}
                    position={[-0.3, 1.15, 0]}
                    rotation={[0, 0.15, 0]}
                  />
                </group>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="crying"
                  skinColor="#F2CCA8"
                  pose="wave"
                  phaseOffset={0.5}
                  position={[-6.5, 0, -2.2]}
                  rotation={[0, 0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 17: THE PORCH WITH NO DOOR ==================== */}
            {frame >= 2578 && (
              <>
                <mesh position={[-7.5, 3.4, -4.6]} castShadow receiveShadow>
                  <boxGeometry args={[6.5, 6.8, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#a8bfce" repeat={[3, 3]} bumpScale={0.05} roughness={0.9} />
                </mesh>
                <mesh position={[7.5, 3.4, -4.6]} castShadow receiveShadow>
                  <boxGeometry args={[6.5, 6.8, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#b5a8ce" repeat={[3, 3]} bumpScale={0.05} roughness={0.9} />
                </mesh>
                <mesh position={[0, 0.35, -3.2]} receiveShadow>
                  <boxGeometry args={[9.5, 0.7, 4.6]} />
                  <NoiseMaterial kind="wood" color="#7a5230" repeat={[5, 2]} bumpScale={0.06} roughness={0.8} />
                </mesh>
                {[-2.2, 2.2].map((x) => (
                  <group key={x} position={[x, 0.7, -3.4]}>
                    <mesh position={[0, 1.0, 0]} castShadow>
                      <boxGeometry args={[1.7, 0.16, 1.6]} />
                      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 1.9, -0.75]} castShadow>
                      <boxGeometry args={[1.7, 1.9, 0.14]} />
                      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                  </group>
                ))}
                <TableProp position={[0, 0.7, -3.2]} w={2.2} d={1.4} />
                {[-0.5, 0.5].map((x) => (
                  <mesh key={x} position={[x, 2.45, -3.2]} castShadow>
                    <cylinderGeometry args={[0.17, 0.14, 0.34, 10]} />
                    <meshStandardMaterial color={x < 0 ? '#e8590c' : '#1971c2'} roughness={0.5} />
                  </mesh>
                ))}
                <PhoneProp position={[-1.35, 3.1, -2.6]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[-2.2, 1.15, -3.3]}
                  rotation={[0, 0.35, 0]}
                />
              </>
            )}
          </>
        )}
      </ThreeCanvas>

      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
