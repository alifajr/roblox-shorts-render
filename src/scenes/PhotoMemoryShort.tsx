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
import cuesData from '../data/photo-memory-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const PHOTO_MEMORY_DURATION = cuesData.durationInFrames;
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

/** Phone with a photo-gallery screen drawn on a canvas texture (physical prop) */
const PhoneProp: React.FC<{
  position: [number, number, number];
  scale?: number;
  dark?: boolean;
  rotX?: number;
}> = ({position, scale = 1, dark = false, rotX = 0}) => {
  const screenTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 224;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = dark ? '#14171c' : '#1d2733';
    ctx.fillRect(0, 0, 128, 224);
    if (!dark) {
      const cols = ['#ffa94d', '#74c0fc', '#b2f2bb', '#ffd6e8', '#ffe066', '#a5d8ff', '#ffc9c9', '#d3f9d8', '#e599f7'];
      for (let r = 0; r < 6; r++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = cols[(r * 3 + col) % cols.length];
          ctx.fillRect(8 + col * 38, 10 + r * 36, 32, 30);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [dark]);
  return (
    <group position={position} scale={scale} rotation={[rotX, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.68, 1.3, 0.1]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <planeGeometry args={[0.58, 1.16]} />
        <meshStandardMaterial
          map={screenTex}
          emissive="#ffffff"
          emissiveMap={screenTex}
          emissiveIntensity={dark ? 0.05 : 0.75}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
};

/** A wisp of memory light travelling between a head and a phone (world effect, physical light mote) */
const MemoryWispProp: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  t: number;
}> = ({from, to, t}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.3) * 0.12;
  return (
    <mesh
      position={[
        lerp(from[0], to[0], t),
        lerp(from[1], to[1], t) + bob + Math.sin(t * Math.PI) * 0.7,
        lerp(from[2], to[2], t),
      ]}
    >
      <sphereGeometry args={[0.22, 10, 10]} />
      <meshStandardMaterial color="#ffe9a8" emissive="#ffcf5c" emissiveIntensity={2.4} transparent opacity={0.92} />
    </mesh>
  );
};

/** Home printer with a photo sliding out (physical prop) */
const PrinterProp: React.FC<{
  position: [number, number, number];
  printT?: number;
}> = ({position, printT = -1}) => (
  <group position={position}>
    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.9, 1.1, 2.1]} />
      <NoiseMaterial kind="stucco" color="#dee2e6" repeat={[2, 1]} bumpScale={0.03} roughness={0.6} />
    </mesh>
    <mesh position={[0, 1.5, -0.5]} rotation={[-0.5, 0, 0]} castShadow>
      <boxGeometry args={[2.2, 0.06, 1.4]} />
      <meshStandardMaterial color="#ffffff" roughness={0.7} />
    </mesh>
    {printT >= 0 && (
      <mesh position={[0, 0.95, lerp(0.6, 1.75, printT)]} rotation={[0.35, 0, 0]} castShadow>
        <boxGeometry args={[1.7, 0.05, 1.25]} />
        <meshStandardMaterial color="#ffe9c9" emissive="#ffdf9e" emissiveIntensity={0.35} roughness={0.6} />
      </mesh>
    )}
    <mesh position={[1.1, 1.15, 1.06]}>
      <sphereGeometry args={[0.09, 8, 8]} />
      <meshStandardMaterial color="#51cf66" emissive="#2f9e44" emissiveIntensity={1.6} />
    </mesh>
  </group>
);

/** Wall clock (physical prop) */
const WallClockProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const clockTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f8f3df';
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5b4632';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 116, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      ctx.strokeStyle = '#3b2d20';
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.strokeStyle = '#212529';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128, 44);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(196, 128);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);
  return (
    <group position={position}>
      <mesh>
        <circleGeometry args={[1.05, 26]} />
        <meshStandardMaterial map={clockTex} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Dad's camera on a strap (physical prop) */
const CameraProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[1.15, 0.8, 0.55]} />
      <NoiseMaterial kind="metal" color="#2b2f36" metalness={0.55} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0, 0.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.24, 0.28, 0.4, 12]} />
      <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.05, 0.68]}>
      <circleGeometry args={[0.15, 12]} />
      <meshStandardMaterial color="#9fd8ff" roughness={0.1} metalness={0.4} />
    </mesh>
    <mesh position={[0.3, 0.52, 0]} castShadow>
      <boxGeometry args={[0.35, 0.25, 0.4]} />
      <NoiseMaterial kind="metal" color="#343a40" metalness={0.55} roughness={0.4} />
    </mesh>
  </group>
);

/** A printed photo: a stiff card with a warm image face (physical prop) */
const PrintProp: React.FC<{
  position: [number, number, number];
  rotX?: number;
  rotY?: number;
  blankBack?: boolean;
  s?: number;
}> = ({position, rotX = 0, rotY = 0, blankBack = false, s = 1}) => (
  <group position={position} rotation={[rotX, rotY, 0]} scale={s}>
    <mesh castShadow>
      <boxGeometry args={[1.5, 1.1, 0.05]} />
      <meshStandardMaterial color="#f8f5ec" roughness={0.65} />
    </mesh>
    {!blankBack && (
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[1.32, 0.92]} />
        <meshStandardMaterial color="#ffca7a" emissive="#e8a34c" emissiveIntensity={0.3} roughness={0.6} />
      </mesh>
    )}
  </group>
);

/** Framed photo hanging on a wall (physical prop) */
const FrameProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[2.3, 1.8, 0.14]} />
      <NoiseMaterial kind="wood" color="#4a2f1b" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[0, 0, 0.1]}>
      <planeGeometry args={[1.95, 1.45]} />
      <meshStandardMaterial color="#ffd9a8" emissive="#e8a34c" emissiveIntensity={0.35} roughness={0.55} />
    </mesh>
  </group>
);

/** Open shoebox full of prints (physical prop) */
const ShoeboxProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.0, 0.9, 2.1]} />
      <NoiseMaterial kind="stucco" color="#97784f" repeat={[2, 1]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    {[-0.9, -0.3, 0.35, 0.95].map((x, i) => (
      <mesh key={i} position={[x, 1.0, (i % 2 === 0 ? -0.3 : 0.3)]} rotation={[0.2, i * 0.4, 0.08]} castShadow>
        <boxGeometry args={[1.35, 0.05, 1.0]} />
        <meshStandardMaterial color="#f8f5ec" roughness={0.65} />
      </mesh>
    ))}
    <mesh position={[1.9, 0.5, 0.9]} rotation={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[3.0, 0.14, 2.1]} />
      <NoiseMaterial kind="stucco" color="#7d6440" repeat={[2, 1]} bumpScale={0.05} roughness={0.85} />
    </mesh>
  </group>
);

/** Birthday cake with candles (physical prop) */
const CakeProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const flicker = 1.5 + Math.sin(frame * 0.55) * 0.4;
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[1.15, 1.25, 0.85, 18]} />
        <meshStandardMaterial color="#f8d7e3" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.85, 0.95, 0.35, 18]} />
        <meshStandardMaterial color="#ffffff" roughness={0.55} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.5, 0.95, Math.sin(a) * 0.5]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.5, 6]} />
              <meshStandardMaterial color="#74c0fc" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <sphereGeometry args={[0.09, 8, 8]} />
              <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={flicker} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Simple inline interior room */
const InteriorRoom: React.FC<{night?: boolean; wall?: string; warm?: boolean}> = ({
  night = false,
  wall = '#d9c8a9',
  warm = false,
}) => (
  <group>
    <ambientLight intensity={night ? 0.34 : 0.55} color={night ? '#bcd2ff' : '#fff4e0'} />
    <directionalLight position={[5, 10, 7]} intensity={night ? 0.28 : 0.75} color="#ffe9c4" castShadow />
    {(night || warm) && (
      <pointLight position={[0, 6.5, 2]} color="#ffd9a0" intensity={warm ? 18 : 15} distance={19} />
    )}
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
      <NoiseMaterial kind="stucco" color="#74c0fc" repeat={[2, 2]} bumpScale={0.06} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.25, -1.8]} castShadow>
      <boxGeometry args={[1.7, 0.3, 1.0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.85} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "The Unprinted Day" (every photo costs a memory)
 * One shot per beat; boundaries are the exact beatTimings from photo-memory-cues.json.
 * Law device = the physical phone, the home printer and the shoebox of prints.
 */
export const PhotoMemoryShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior = frame >= 124;

  let mood: TownMood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 124) {
    // Shot 1 (hook_1): A tourist photographs the view — a wisp leaves his head for the phone
    const t = frame / 117;
    cam = {
      pos: [lerp(-11.2, -12.6, t), lerp(4.6, 4.2, t), lerp(1.8, 0.8, t)],
      lookAt: [-15.2, 3.6, -6.0],
      fov: 48,
    };
  } else if (frame < 271) {
    // Shot 2 (hook_2): The printer beats the midnight clock — the wisp flows back
    const t = (frame - 124) / 145;
    cam = {
      pos: [lerp(4.0, 3.2, t), lerp(4.4, 4.0, t), lerp(5.2, 4.4, t)],
      lookAt: [-0.4, 2.8, -3.0],
      fov: 48,
    };
  } else if (frame < 459) {
    // Shot 3 (world_1): A grandpa at a birthday table, camera in hand, asking whose party it is
    const t = (frame - 271) / 186;
    cam = {
      pos: [lerp(4.4, 3.4, t), lerp(4.4, 4.0, t), lerp(5.4, 4.4, t)],
      lookAt: [-0.6, 3.0, -2.8],
      fov: 49,
    };
  } else if (frame < 611) {
    // Shot 4 (world_2): Over Sam's shoulder — four thousand photos, and a blank face
    const t = (frame - 459) / 150;
    cam = {
      pos: [lerp(2.2, 1.7, t), lerp(4.6, 4.1, t), lerp(2.6, 1.9, t)],
      lookAt: [0.2, 2.8, -2.4],
      fov: 46,
    };
  } else if (frame < 805) {
    // Shot 5 (stakes_1): The birthday cake — Sam stares at it, the wish already gone
    const t = (frame - 611) / 192;
    cam = {
      pos: [lerp(3.8, 3.0, t), lerp(4.3, 3.9, t), lerp(4.8, 3.9, t)],
      lookAt: [-0.4, 2.7, -2.6],
      fov: 48,
    };
  } else if (frame < 1038) {
    // Shot 6 (stakes_2): Sam holds the framed kitchen photo beside the real, laughing Mom
    const t = (frame - 805) / 231;
    cam = {
      pos: [lerp(3.6, 2.8, t), lerp(4.2, 3.9, t), lerp(4.4, 3.6, t)],
      lookAt: [0, 3.3, -3.4],
      fov: 47,
    };
  } else if (frame < 1314) {
    // Shot 7 (stakes_3): A wedding — Dad works the camera like a pro
    const t = (frame - 1038) / 274;
    cam = {
      pos: [lerp(5.2, 4.0, t), lerp(4.6, 4.2, t), lerp(6.0, 5.0, t)],
      lookAt: [-0.8, 3.2, -3.2],
      fov: 50,
    };
  } else if (frame < 1548) {
    // Shot 8 (climax_1): The shoebox — hundreds of prints, every back dated the same day
    const t = (frame - 1314) / 232;
    cam = {
      pos: [lerp(3.0, 2.2, t), lerp(5.2, 4.2, t), lerp(4.4, 3.4, t)],
      lookAt: [0, lerp(1.6, 2.6, t), -2.0],
      fov: 48,
    };
  } else if (frame < 1687) {
    // Shot 9 (climax_2): Bottom of the box — one photo, a newborn, and a blank back
    const t = (frame - 1548) / 137;
    cam = {
      pos: [lerp(2.0, 1.5, t), lerp(3.8, 3.3, t), lerp(2.6, 1.9, t)],
      lookAt: [0, 2.1, -2.2],
      fov: 44,
    };
  } else if (frame < 1913) {
    // Shot 10 (climax_3): The dark room blazes with light — surprise! Mom's face opens up
    const t = (frame - 1687) / 224;
    cam = {
      pos: [lerp(5.0, 4.0, t), lerp(4.6, 4.2, t), lerp(6.2, 5.2, t)],
      lookAt: [-0.6, 3.2, -3.2],
      fov: 50,
    };
  } else if (frame < 1947) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — Mom beams: "Sam! Take a picture of us!"
    const t = (frame - 1913) / 32;
    cam = {
      pos: [lerp(2.6, 2.3, t), 3.9, lerp(0.8, 0.3, t)],
      lookAt: [-1.2, 3.5, -3.2],
      fov: 43,
    };
  } else if (frame < 2080) {
    // Shot 12 (twist_1): ACTIVE SPEAKER — Dad's hand lowers the phone; he speaks quietly
    const t = (frame - 1947) / 131;
    cam = {
      pos: [lerp(3.4, 2.8, t), lerp(4.0, 3.8, t), lerp(2.6, 1.9, t)],
      lookAt: [0.6, 3.2, -2.8],
      fov: 45,
    };
  } else if (frame < 2336) {
    // Shot 13 (twist_2): Flashback hospital — the broken printer, the clock, the blank face
    const t = (frame - 2080) / 254;
    cam = {
      pos: [lerp(4.4, 3.4, t), lerp(4.4, 4.0, t), lerp(5.4, 4.4, t)],
      lookAt: [-0.6, 2.9, -3.2],
      fov: 48,
    };
  } else if (frame < 2504) {
    // Shot 14 (finale_1): The party again — phone in pocket, Sam laughs with his whole face
    const t = (frame - 2336) / 166;
    cam = {
      pos: [lerp(4.6, 3.6, t), lerp(4.4, 4.1, t), lerp(5.6, 4.6, t)],
      lookAt: [0, 3.2, -3.0],
      fov: 49,
    };
  } else if (frame < 2676) {
    // Shot 15 (finale_2): Quiet kitchen — one photo of Dad, printed within the hour, dated by hand
    const t = (frame - 2504) / 170;
    cam = {
      pos: [lerp(3.4, 2.4, t), lerp(4.2, 3.6, t), lerp(4.2, 3.2, t)],
      lookAt: [0.2, lerp(2.6, 1.9, t), -2.4],
      fov: 47,
    };
  } else {
    // Shot 16 (finale_3): Twelve prints on the bedroom wall; the phone lies face-down
    const t = (frame - 2676) / Math.max(1, PHOTO_MEMORY_DURATION - 2676);
    cam = {
      pos: [lerp(-3.4, 3.4, t), lerp(4.2, 4.0, t), lerp(3.8, 3.2, t)],
      lookAt: [lerp(-1.5, 1.5, t), 3.4, -5.6],
      fov: 49,
    };
  }

  // Animated values
  const wispT1 = interpolate(frame, [30, 100], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const printT2 = interpolate(frame, [150, 210], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const wispT2 = interpolate(frame, [215, 262], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const partyLights = frame < 1740 ? 0.12 : 1;
  const phoneRiseY = interpolate(frame, [1913, 1945, 1985, 2030], [2.2, 3.1, 3.1, 2.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const photoFlip = interpolate(frame, [1590, 1645], [0, Math.PI], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const flashT = frame >= 2560 && frame < 2572 ? 1 : 0;
  const printT15 = interpolate(frame, [2590, 2645], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/photo-memory.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {!inInterior ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            {/* ==================== SHOT 1: THE TOURIST'S WISP ==================== */}
            <mesh position={[-15.2, 1.35, -4.4]} castShadow>
              <boxGeometry args={[4.2, 0.18, 0.3]} />
              <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 1]} bumpScale={0.05} roughness={0.8} />
            </mesh>
            {[-16.9, -13.5].map((x) => (
              <mesh key={x} position={[x, 0.7, -4.4]} castShadow>
                <cylinderGeometry args={[0.09, 0.09, 1.4, 8]} />
                <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
              </mesh>
            ))}
            <PhoneProp position={[-14.35, 3.1, -5.2]} scale={1.1} />
            {wispT1 > 0 && wispT1 < 1 && (
              <MemoryWispProp from={[-15.2, 4.6, -6.0]} to={[-14.35, 3.3, -5.2]} t={wispT1} />
            )}
            <RobloxSeedCharacter
              outfit="Businessman_Suit"
              hair="Black_Messy_Anime"
              face={frame < 100 ? 'happy' : 'simple'}
              skinColor="#F5DEC9"
              pose="point"
              position={[-15.2, 0.2, -6.0]}
              rotation={[0, 0.35, 0]}
            />
          </>
        ) : (
          <>
            {/* ==================== SHOT 2: PRINT BEFORE MIDNIGHT ==================== */}
            {frame >= 124 && frame < 271 && (
              <>
                <InteriorRoom night />
                <WallClockProp position={[3.8, 4.6, -5.75]} />
                <PrinterProp position={[-2.6, 0, -3.2]} printT={printT2} />
                <TableProp position={[1.8, 0, -2.2]} w={3.0} d={2.0} />
                {wispT2 > 0 && wispT2 < 1 && (
                  <MemoryWispProp from={[-2.6, 2.2, -2.6]} to={[1.8, 4.4, -2.6]} t={wispT2} />
                )}
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[1.8, 0, -2.8]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 3: WHOSE PARTY IS THIS ==================== */}
            {frame >= 271 && frame < 459 && (
              <>
                <InteriorRoom warm />
                <TableProp position={[-0.6, 0, -1.8]} w={5.4} d={2.8} />
                <CakeProp position={[-0.6, 1.7, -1.8]} />
                <CameraProp position={[3.3, 2.9, -3.1]} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="confused"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[3.3, 0, -3.3]}
                  rotation={[0, -0.45, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={0.5}
                  position={[-3.6, 0, -3.0]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.62}
                  phaseOffset={1.0}
                  position={[-0.4, 0, -4.2]}
                  rotation={[0, 0.1, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: FOUR THOUSAND HOLES ==================== */}
            {frame >= 459 && frame < 611 && (
              <>
                <InteriorRoom />
                <BedProp position={[-3.6, 0, -3.0]} />
                <PhoneProp position={[0.55, 3.0, -2.2]} scale={1.5} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.2, 0, -2.6]}
                  rotation={[0, 0.15, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 5: THE FORGOTTEN WISH ==================== */}
            {frame >= 611 && frame < 805 && (
              <>
                <InteriorRoom warm />
                <TableProp position={[-0.6, 0, -1.8]} w={5.0} d={2.6} />
                <CakeProp position={[-0.6, 1.7, -1.8]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.2, 0, -3.6]}
                  rotation={[0, -0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={0.6}
                  position={[-3.8, 0, -3.2]}
                  rotation={[0, 0.55, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[2.8, 0, -3.4]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: HER FACE KNOWS ==================== */}
            {frame >= 805 && frame < 1038 && (
              <>
                <InteriorRoom />
                <FrameProp position={[-1.9, 3.9, -5.75]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[1.9, 0, -3.6]}
                  rotation={[0, -0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="confused"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.4}
                  position={[-1.6, 0, -2.2]}
                  rotation={[0, 0.55, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 7: DAD AT WORK ==================== */}
            {frame >= 1038 && frame < 1314 && (
              <>
                <InteriorRoom warm wall="#e9d8e8" />
                <CameraProp position={[2.9, 3.0, -2.9]} />
                <mesh position={[2.9, 0.75, -1.6]} castShadow>
                  <boxGeometry args={[1.0, 1.5, 0.55]} />
                  <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.45} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Black_Messy_Anime"
                  face="neutral"
                  skinColor="#E6B891"
                  pose="point"
                  position={[2.9, 0, -3.2]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[-2.2, 0, -3.8]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[-5.0, 0, -3.4]}
                  rotation={[0, 0.6, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={1.3}
                  position={[6.2, 0, -2.4]}
                  rotation={[0, -0.7, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 8: THE SHOEBOX ==================== */}
            {frame >= 1314 && frame < 1548 && (
              <>
                <InteriorRoom night />
                <TableProp position={[0, 0, -2.0]} w={4.2} d={2.4} />
                <ShoeboxProp position={[0, 1.66, -2.0]} />
                <PrintProp position={[2.9, 1.72, -1.6]} rotX={-1.2} rotY={0.4} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[0.3, 0, -4.2]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 9: THE UNDATED PHOTO ==================== */}
            {frame >= 1548 && frame < 1687 && (
              <>
                <InteriorRoom night />
                <TableProp position={[0, 0, -2.2]} w={4.2} d={2.4} />
                <group position={[0, 2.3, -2.2]} rotation={[photoFlip, 0, 0]}>
                  <PrintProp position={[0, 0, 0]} s={1.6} blankBack={photoFlip > Math.PI / 2} />
                </group>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.3, 0, -4.4]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 10-12: THE SURPRISE PARTY ==================== */}
            {frame >= 1687 && frame < 2080 && (
              <>
                <InteriorRoom wall="#e9d8e8" />
                <ambientLight intensity={partyLights * 0.5 + 0.12} color="#fff1d6" />
                <TableProp position={[-3.8, 0, -2.2]} w={3.4} d={2.2} />
                <CakeProp position={[-3.8, 1.7, -2.2]} />
                {frame >= 1913 && <PhoneProp position={[1.55, phoneRiseY, -2.3]} scale={1.15} />}
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face={frame < 1740 ? 'simple' : 'ohMy'}
                  skinColor="#F5DEC9"
                  pose={frame >= 1913 ? 'talk' : 'idle'}
                  position={[-1.2, 0, -3.4]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1913 ? 'happy' : 'neutral'}
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.4}
                  position={[1.3, 0, -2.7]}
                  rotation={[0, -0.25, 0]}
                />
                {frame >= 1947 && (
                  <RobloxSeedCharacter
                    outfit="Casual_Bacon_Jacket"
                    hair="Black_Messy_Anime"
                    face="calmSmile"
                    skinColor="#E6B891"
                    pose="talk"
                    phaseOffset={0.8}
                    position={[4.3, 0, -3.1]}
                    rotation={[0, -0.6, 0]}
                  />
                )}
                {frame < 1947 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Casual_Bacon_Jacket"
                      hair="Black_Messy_Anime"
                      face="happy"
                      skinColor="#E6B891"
                      pose="wave"
                      phaseOffset={0.8}
                      position={[4.6, 0, -3.6]}
                      rotation={[0, -0.5, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="happy"
                      skinColor="#F2CCA8"
                      pose="wave"
                      scale={0.62}
                      phaseOffset={1.2}
                      position={[-5.9, 0, -4.2]}
                      rotation={[0, 0.5, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== SHOT 13: THE BROKEN PRINTER (FLASHBACK) ==================== */}
            {frame >= 2080 && frame < 2336 && (
              <>
                <InteriorRoom wall="#dfe9ec" />
                <WallClockProp position={[4.6, 4.8, -5.75]} />
                <BedProp position={[-2.2, 0, -3.4]} />
                <PrinterProp position={[4.4, 0, -4.6]} />
                <mesh position={[-2.2, 1.5, -2.9]} rotation={[0.2, 0.3, 0]} castShadow>
                  <boxGeometry args={[1.1, 0.42, 0.8]} />
                  <meshStandardMaterial color="#ffd6e8" roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face={frame < 2240 ? 'calmSmile' : 'simple'}
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.9, 0, -3.0]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Cute_Girl"
                  face="hmph"
                  skinColor="#F5DEC9"
                  pose="talk"
                  phaseOffset={0.6}
                  position={[4.4, 0, -2.4]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 14: NO SCREEN BETWEEN THEM ==================== */}
            {frame >= 2336 && frame < 2504 && (
              <>
                <InteriorRoom warm wall="#e9d8e8" />
                <TableProp position={[-4.2, 0, -2.4]} w={3.2} d={2.0} />
                <CakeProp position={[-4.2, 1.7, -2.4]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[-1.5, 0, -3.4]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.4}
                  position={[1.4, 0, -3.0]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[4.6, 0, -3.6]}
                  rotation={[0, -0.55, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 15: ONE PHOTO, PRINTED IN TIME ==================== */}
            {frame >= 2504 && frame < 2676 && (
              <>
                <InteriorRoom night />
                <TableProp position={[0.4, 0, -2.2]} w={4.6} d={2.4} />
                <PrintProp position={[-1.9, 2.6, -2.9]} rotX={-0.35} rotY={0.3} s={1.25} />
                <PrinterProp position={[4.2, 0, -3.4]} printT={printT15} />
                {flashT > 0 && (
                  <mesh position={[1.8, 3.4, -1.2]}>
                    <sphereGeometry args={[0.3, 10, 10]} />
                    <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={3.2} />
                  </mesh>
                )}
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Black_Messy_Anime"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-2.1, 0, -3.3]}
                  rotation={[0, 0.45, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 2590 ? 'neutral' : 'bigSmile'}
                  skinColor="#F2CCA8"
                  pose={frame < 2590 ? 'point' : 'idle'}
                  phaseOffset={0.5}
                  position={[1.6, 0, -3.2]}
                  rotation={[0, -0.35, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 16: THE TWELVE ==================== */}
            {frame >= 2676 && (
              <>
                <InteriorRoom />
                <TableProp position={[3.4, 0, -2.0]} w={2.8} d={1.9} />
                <PhoneProp position={[3.4, 1.72, -2.0]} dark rotX={Math.PI / 2 + 0.35} scale={1.1} />
                {[-4.4, -3.0, -1.6, -0.2, 1.2, 2.6].map((x, i) => (
                  <PrintProp key={`top-${i}`} position={[x, 4.6, -5.72]} s={0.95} />
                ))}
                {[-4.4, -3.0, -1.6, -0.2, 1.2, 2.6].map((x, i) => (
                  <PrintProp key={`bot-${i}`} position={[x, 3.1, -5.72]} s={0.95} />
                ))}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.2, 0, -2.6]}
                  rotation={[0, 0.1, 0]}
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
