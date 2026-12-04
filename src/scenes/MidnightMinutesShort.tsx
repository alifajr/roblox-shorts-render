import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import cuesData from '../data/midnight-minutes-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const MIDNIGHT_MINUTES_DURATION = cuesData.durationInFrames;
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

function makeClockTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8f3df';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d2f';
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
  // Hands at midnight: both straight up
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 42);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 58);
  ctx.stroke();
  ctx.fillStyle = '#c92a2a';
  ctx.beginPath();
  ctx.arc(128, 128, 11, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** The great clock tower (physical prop standing over the town) */
const ClockTowerProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const clockTex = useMemo(() => makeClockTexture(), []);
  return (
    <group position={position}>
      <mesh position={[0, 7, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 14, 5.4]} />
        <NoiseMaterial kind="brick" color="#7d6a58" repeat={[3, 6]} bumpScale={0.07} roughness={0.9} />
      </mesh>
      <mesh position={[0, 15.4, 0]} castShadow>
        <boxGeometry args={[6.4, 3.2, 6.4]} />
        <NoiseMaterial kind="brick" color="#6d5c4b" repeat={[3, 2]} bumpScale={0.07} roughness={0.9} />
      </mesh>
      <mesh position={[0, 15.4, 3.28]}>
        <circleGeometry args={[1.45, 28]} />
        <meshStandardMaterial map={clockTex} roughness={0.5} />
      </mesh>
      <mesh position={[0, 19.2, 0]} castShadow>
        <coneGeometry args={[4.6, 4.6, 4]} />
        <NoiseMaterial kind="roof" color="#3f4a5a" repeat={[2, 2]} bumpScale={0.06} roughness={0.85} />
      </mesh>
      <mesh position={[0, 4.2, 2.78]} castShadow>
        <boxGeometry args={[2.0, 4.6, 0.18]} />
        <NoiseMaterial kind="wood" color="#4a2f1b" repeat={[1, 2]} bumpScale={0.06} roughness={0.8} />
      </mesh>
      <mesh position={[0, 11.4, 2.76]}>
        <planeGeometry args={[1.3, 1.9]} />
        <meshStandardMaterial color="#ffe9a8" emissive="#ffcf5c" emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
};

/** Big brass key (physical prop — the keeper's key) */
const BrassKeyProp: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({position, scale = 1}) => (
  <group position={position} scale={scale}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[0.34, 0.09, 8, 18]} />
      <meshStandardMaterial color="#e8b93c" metalness={0.85} roughness={0.3} emissive="#8a6d1f" emissiveIntensity={0.35} />
    </mesh>
    <mesh position={[0, -0.62, 0]} castShadow>
      <boxGeometry args={[0.16, 0.95, 0.12]} />
      <meshStandardMaterial color="#e8b93c" metalness={0.85} roughness={0.3} emissive="#8a6d1f" emissiveIntensity={0.35} />
    </mesh>
    <mesh position={[0.2, -0.85, 0]} castShadow>
      <boxGeometry args={[0.3, 0.14, 0.12]} />
      <meshStandardMaterial color="#e8b93c" metalness={0.85} roughness={0.3} />
    </mesh>
    <mesh position={[0.17, -1.05, 0]} castShadow>
      <boxGeometry args={[0.24, 0.14, 0.12]} />
      <meshStandardMaterial color="#e8b93c" metalness={0.85} roughness={0.3} />
    </mesh>
  </group>
);

/** Stone well holding the glowing pool of minutes (tower interior, physical prop) */
const MinutePoolProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const glow = 1.5 + Math.sin(frame * 0.08) * 0.35;
  return (
    <group position={position}>
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.3, 2.6, 1.8, 18]} />
        <NoiseMaterial kind="concrete" color="#6c757d" repeat={[6, 2]} bumpScale={0.08} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <cylinderGeometry args={[2.0, 2.0, 0.1, 18]} />
        <meshStandardMaterial color="#ffe066" emissive="#ffb703" emissiveIntensity={glow} roughness={0.2} />
      </mesh>
      <pointLight position={[0, 3.4, 0]} color="#ffcf5c" intensity={22} distance={15} />
    </group>
  );
};

/** Tower interior shell: stone walls and a warm window */
const TowerRoom: React.FC<{warm?: boolean}> = ({warm = false}) => (
  <group>
    <ambientLight intensity={0.36} color="#cdd8ff" />
    <directionalLight position={[4, 10, 6]} intensity={0.3} color="#bcd2ff" castShadow />
    <pointLight position={[-4, 6, 3]} color={warm ? '#ffc078' : '#ffd9a0'} intensity={14} distance={20} />
    <mesh position={[0, -0.1, 0]} receiveShadow>
      <boxGeometry args={[30, 0.2, 22]} />
      <NoiseMaterial kind="concrete" color="#5d6672" repeat={[8, 6]} bumpScale={0.08} roughness={0.95} />
    </mesh>
    <mesh position={[0, 5, -7]} receiveShadow>
      <boxGeometry args={[30, 10, 0.4]} />
      <NoiseMaterial kind="brick" color="#6d5c4b" repeat={[9, 4]} bumpScale={0.07} roughness={0.9} />
    </mesh>
    <mesh position={[-12, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 22]} />
      <NoiseMaterial kind="brick" color="#61503f" repeat={[6, 4]} bumpScale={0.07} roughness={0.9} />
    </mesh>
    <mesh position={[6.5, 5.6, -6.75]}>
      <planeGeometry args={[3.0, 4.2]} />
      <meshStandardMaterial color="#ffd9a0" emissive="#ffbf69" emissiveIntensity={warm ? 1.7 : 0.9} roughness={0.4} />
    </mesh>
  </group>
);

/** Simple inline interior room (hospital / cottage / bedroom) */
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

/** The great ledger: a huge open book with ruled pages (physical prop) */
const LedgerProp: React.FC<{
  position: [number, number, number];
  bigOne?: boolean;
  scale?: number;
}> = ({position, bigOne = false, scale = 1}) => {
  const pageTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f7efdb';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#b09a72';
    ctx.lineWidth = 2;
    for (let y = 42; y < 240; y += 26) {
      ctx.beginPath();
      ctx.moveTo(18, y);
      ctx.lineTo(238, y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(196, 24);
    ctx.lineTo(196, 244);
    ctx.stroke();
    ctx.fillStyle = '#5b4632';
    for (let y = 30; y < 230; y += 26) {
      ctx.fillRect(26, y, 90 + ((y * 7) % 50), 7);
    }
    if (bigOne) {
      ctx.fillStyle = '#8a1f1f';
      ctx.font = '900 64px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('1', 217, 130);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [bigOne]);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[3.6, 0.24, 2.6]} />
        <NoiseMaterial kind="stucco" color="#5c1f1f" repeat={[2, 1]} bumpScale={0.04} roughness={0.65} />
      </mesh>
      {[-0.88, 0.88].map((x) => (
        <mesh key={x} position={[x, 0.3, 0]} rotation={[0, 0, x > 0 ? -0.07 : 0.07]} castShadow>
          <boxGeometry args={[1.7, 0.06, 2.4]} />
          <meshStandardMaterial map={pageTex} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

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
      <NoiseMaterial kind="stucco" color="#e599f7" repeat={[2, 2]} bumpScale={0.06} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.25, -1.8]} castShadow>
      <boxGeometry args={[1.7, 0.3, 1.0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.85} />
    </mesh>
  </group>
);

/** Wooden chair (physical furniture prop) */
const ChairProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.15, 0]} castShadow>
      <boxGeometry args={[1.9, 0.18, 1.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.3, -0.9]} castShadow>
      <boxGeometry args={[1.9, 2.6, 0.18]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 2]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    {[
      [-0.8, -0.8],
      [0.8, -0.8],
      [-0.8, 0.8],
      [0.8, 0.8],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.55, z]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 1.1, 8]} />
        <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Little candle with a live flame (physical prop) */
const CandleProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const flicker = 1.5 + Math.sin(frame * 0.6 + position[0]) * 0.4;
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.65, 8]} />
        <meshStandardMaterial color="#f8f4e3" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={flicker} />
      </mesh>
    </group>
  );
};

/** Old dog built from boxes, tail wagging (physical prop character) */
const DogProp: React.FC<{position: [number, number, number]}> = ({position}) => {
  const frame = useCurrentFrame();
  const wag = Math.sin(frame * 0.7) * 0.45;
  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[1.9, 0.85, 0.85]} />
        <NoiseMaterial kind="stucco" color="#a98a68" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
      </mesh>
      <mesh position={[1.25, 1.35, 0]} castShadow>
        <boxGeometry args={[0.85, 0.75, 0.8]} />
        <NoiseMaterial kind="stucco" color="#bfa07a" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
      </mesh>
      <mesh position={[1.75, 1.2, 0]} castShadow>
        <boxGeometry args={[0.35, 0.3, 0.4]} />
        <NoiseMaterial kind="stucco" color="#8a6d4f" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
      </mesh>
      {[-0.28, 0.28].map((z) => (
        <mesh key={z} position={[1.15, 1.9, z]} rotation={[0, 0, -0.3]} castShadow>
          <boxGeometry args={[0.22, 0.55, 0.14]} />
          <NoiseMaterial kind="stucco" color="#8a6d4f" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
        </mesh>
      ))}
      {[
        [-0.7, -0.28],
        [-0.7, 0.28],
        [0.7, -0.28],
        [0.7, 0.28],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.6, 8]} />
          <NoiseMaterial kind="stucco" color="#8a6d4f" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
        </mesh>
      ))}
      <group position={[-1.0, 1.25, 0]} rotation={[0, 0, wag]}>
        <mesh position={[-0.4, 0.15, 0]} rotation={[0, 0, 0.7]} castShadow>
          <boxGeometry args={[0.85, 0.16, 0.16]} />
          <NoiseMaterial kind="stucco" color="#a98a68" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

/** Garden gate and fence (physical prop) */
const GateProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {[-4.4, -1.6, 1.6, 4.4].map((x) => (
      <mesh key={x} position={[x, 1.5, 0]} castShadow>
        <boxGeometry args={[0.35, 3.0, 0.3]} />
        <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 2]} bumpScale={0.06} roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 2.2, 0]} castShadow>
      <boxGeometry args={[9.6, 0.3, 0.22]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[5, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.1, 0]} castShadow>
      <boxGeometry args={[9.6, 0.3, 0.22]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[5, 1]} bumpScale={0.06} roughness={0.85} />
    </mesh>
  </group>
);

/** Baby crib with a small wrapped bundle (physical prop) */
const CribProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.3, 1.6]} />
      <NoiseMaterial kind="wood" color="#a9743f" repeat={[2, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    {[-1.2, 1.2].map((x) =>
      [-0.7, 0.7].map((z) => (
        <mesh key={`${x}-${z}`} position={[x, 0.45, z]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.9, 8]} />
          <NoiseMaterial kind="wood" color="#8a5a2b" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
        </mesh>
      )),
    )}
    {[-0.85, -0.28, 0.28, 0.85].map((x) => (
      <mesh key={x} position={[x, 1.45, -0.78]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 1.4, 8]} />
        <NoiseMaterial kind="wood" color="#a9743f" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 1.15, 0]} rotation={[0, 0.2, 0]} castShadow>
      <boxGeometry args={[1.5, 0.4, 0.95]} />
      <meshStandardMaterial color="#ffd6e8" roughness={0.8} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "One Minute" (the clock tower takes a minute a night)
 * One shot per beat; boundaries are the exact beatTimings from midnight-minutes-cues.json.
 * Law device = the physical clock tower, its glowing minute pool and the keeper's ledger.
 */
export const MidnightMinutesShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inTower =
    (frame >= 148 && frame < 315) ||
    (frame >= 1173 && frame < 1541) ||
    (frame >= 1719 && frame < 1822) ||
    (frame >= 2258 && frame < 2444);
  const inRoom =
    (frame >= 315 && frame < 497) ||
    (frame >= 683 && frame < 875) ||
    (frame >= 1822 && frame < 2097) ||
    (frame >= 2097 && frame < 2258);

  let mood: TownMood = 'night';
  if (frame >= 497 && frame < 683) mood = 'golden';
  else if (frame >= 875 && frame < 1173) mood = 'day';
  else if (frame >= 1541 && frame < 1719) mood = 'night';
  else if (frame >= 2444) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 148) {
    // Shot 1 (hook_1): Night — golden minute-streams rise from the rooftops to the tower
    const t = frame / 141;
    cam = {
      pos: [lerp(-3.5, -1.0, t), lerp(7.5, 9.5, t), lerp(10.5, 8.0, t)],
      lookAt: [10, lerp(9.0, 11.5, t), -14],
      fov: 52,
    };
  } else if (frame < 315) {
    // Shot 2 (hook_2): Inside the tower — tilt down from the gears to the glowing pool
    const t = (frame - 148) / 165;
    cam = {
      pos: [lerp(3.4, 2.6, t), lerp(6.4, 5.2, t), lerp(9.6, 8.2, t)],
      lookAt: [-1.6, lerp(4.6, 2.2, t), -3.4],
      fov: 52,
    };
  } else if (frame < 497) {
    // Shot 3 (world_1): Hospital room — a young mother holds her baby, bought one hour
    const t = (frame - 315) / 180;
    cam = {
      pos: [lerp(4.2, 3.4, t), lerp(4.2, 3.9, t), lerp(4.8, 3.8, t)],
      lookAt: [-0.6, 2.8, -3.0],
      fov: 48,
    };
  } else if (frame < 683) {
    // Shot 4 (world_2): Dusk gate — the old dog waits; its soldier finally comes up the path
    const t = (frame - 497) / 184;
    cam = {
      pos: [lerp(-8.2, -10.4, t), lerp(3.2, 2.8, t), lerp(3.4, 2.4, t)],
      lookAt: [-14.6, 1.8, -4.6],
      fov: 49,
    };
  } else if (frame < 875) {
    // Shot 5 (stakes_1): Years ago — the keeper refuses a minute for his own wife
    const t = (frame - 683) / 190;
    cam = {
      pos: [lerp(3.8, 3.0, t), lerp(4.4, 4.1, t), lerp(5.2, 4.4, t)],
      lookAt: [-1.2, 3.3, -2.8],
      fov: 48,
    };
  } else if (frame < 961) {
    // Shot 6 (stakes_2): ACTIVE SPEAKER — Grandpa locks the tower door with the brass key
    const t = (frame - 875) / 84;
    cam = {
      pos: [lerp(5.2, 4.4, t), lerp(4.2, 3.9, t), lerp(-2.6, -3.6, t)],
      lookAt: [9.2, 3.4, -10.6],
      fov: 45,
    };
  } else if (frame < 1173) {
    // Shot 7 (stakes_3): Tracking — Eli walks the gossipy square under the tower, head down
    const t = (frame - 961) / 210;
    cam = {
      pos: [lerp(-4.5, 5.5, t), 4.4, lerp(3.4, 2.6, t)],
      lookAt: [lerp(-5.5, 4.5, t), 3.1, -5.8],
      fov: 49,
    };
  } else if (frame < 1343) {
    // Shot 8 (climax_1): Tower interior — Eli turns the huge pages of the ledger by lamplight
    const t = (frame - 1173) / 168;
    cam = {
      pos: [lerp(3.2, 2.4, t), lerp(5.6, 4.6, t), lerp(5.6, 4.4, t)],
      lookAt: [0, lerp(1.8, 2.6, t), -2.2],
      fov: 49,
    };
  } else if (frame < 1541) {
    // Shot 9 (climax_2): Extreme close on the old page — Grandpa's name, one single minute
    const t = (frame - 1343) / 196;
    cam = {
      pos: [lerp(1.7, 1.2, t), lerp(4.0, 3.5, t), lerp(1.6, 0.9, t)],
      lookAt: [0, 2.0, -2.2],
      fov: 43,
    };
  } else if (frame < 1719) {
    // Shot 10 (climax_3): Winter night — a river of candlelight climbs toward the tower
    const t = (frame - 1541) / 176;
    cam = {
      pos: [lerp(-4.0, -2.0, t), lerp(5.6, 6.6, t), lerp(9.0, 10.5, t)],
      lookAt: [7.5, 5.5, -12.5],
      fov: 52,
    };
  } else if (frame < 1790) {
    // Shot 11 (climax_4): ACTIVE SPEAKER — the doctor kneels by the keeper's chair
    const t = (frame - 1719) / 69;
    cam = {
      pos: [lerp(3.6, 3.0, t), lerp(3.9, 3.6, t), lerp(3.4, 2.6, t)],
      lookAt: [0.2, 2.8, -3.4],
      fov: 45,
    };
  } else if (frame < 1822) {
    // Shot 12 (twist_1): ACTIVE SPEAKER — Grandpa raises one finger: "One minute. Same as her."
    const t = (frame - 1790) / 30;
    cam = {
      pos: [lerp(2.4, 2.1, t), 3.6, lerp(0.2, -0.4, t)],
      lookAt: [-0.9, 3.3, -3.6],
      fov: 42,
    };
  } else if (frame < 2097) {
    // Shot 13 (twist_2): Warm flashback — young Grandma spends her minute on one sentence
    const t = (frame - 1822) / 273;
    cam = {
      pos: [lerp(3.6, 2.8, t), lerp(4.0, 3.7, t), lerp(3.8, 3.0, t)],
      lookAt: [-0.8, 2.7, -3.0],
      fov: 47,
    };
  } else if (frame < 2258) {
    // Shot 14 (finale_1): Across town — a baby takes its first breath; the nurse writes it down
    const t = (frame - 2097) / 159;
    cam = {
      pos: [lerp(3.8, 3.0, t), lerp(4.2, 3.8, t), lerp(4.6, 3.8, t)],
      lookAt: [-0.8, 2.4, -3.2],
      fov: 48,
    };
  } else if (frame < 2444) {
    // Shot 15 (finale_2): Grandpa holds Eli's hand and spends his whole minute speaking
    const t = (frame - 2258) / 184;
    cam = {
      pos: [lerp(4.4, 3.2, t), lerp(4.0, 3.6, t), lerp(4.2, 3.0, t)],
      lookAt: [0, 2.8, -3.4],
      fov: 46,
    };
  } else {
    // Shot 16 (finale_3): Dawn — Eli wears the key now; below, the town wakes on time
    const t = (frame - 2444) / Math.max(1, MIDNIGHT_MINUTES_DURATION - 2444);
    cam = {
      pos: [lerp(4.0, 1.5, t), lerp(5.4, 6.4, t), lerp(2.5, 5.0, t)],
      lookAt: [10, 3.6, -11.0],
      fov: 51,
    };
  }

  // Animated values
  const streamT = (frame % 90) / 90;
  const soldierX = lerp(-7.6, -11.6, Math.max(0, Math.min(1, (frame - 560) / 110)));
  const eliWalkX = lerp(-5.5, 4.5, Math.max(0, Math.min(1, (frame - 961) / 210)));

  return (
    <AbsoluteFill style={{backgroundColor: inTower || inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/midnight-minutes.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {inTower ? (
          <>
            <TowerRoom warm={frame >= 1719} />

            {/* ==================== SHOT 2: THE POOL OF MINUTES ==================== */}
            {frame >= 148 && frame < 315 && (
              <>
                <MinutePoolProp position={[-1.8, 0, -3.6]} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[2.2, 0, -3.8]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={0.6}
                  position={[2.4, 0, -0.6]}
                  rotation={[0, -0.7, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 8-9: THE LEDGER ==================== */}
            {frame >= 1173 && frame < 1541 && (
              <>
                <TableProp position={[0, 0, -2.2]} w={5.0} d={3.0} />
                <LedgerProp position={[0, 1.66, -2.2]} bigOne={frame >= 1343} scale={frame >= 1343 ? 1.5 : 1.15} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1343 ? 'neutral' : 'shocked'}
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[0.3, 0, -4.6]}
                  rotation={[0, 0, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 11-12: HOW MUCH TIME DO YOU WANT ==================== */}
            {frame >= 1719 && frame < 1822 && (
              <>
                <MinutePoolProp position={[-4.6, 0, -4.4]} />
                <ChairProp position={[-0.9, 0, -3.9]} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face={frame < 1790 ? 'tired' : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame < 1790 ? 'sit' : 'point'}
                  position={[-0.9, 0.35, -3.6]}
                  rotation={[0, 0.3, 0]}
                />
                {frame < 1790 && (
                  <RobloxSeedCharacter
                    outfit="Doctor_LabCoat"
                    hair="Black_Messy_Anime"
                    face="neutral"
                    skinColor="#F5DEC9"
                    pose="talk"
                    position={[2.2, 0, -3.0]}
                    rotation={[0, -0.6, 0]}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 15: THE KEEPER'S MINUTE ==================== */}
            {frame >= 2258 && frame < 2444 && (
              <>
                <MinutePoolProp position={[-4.8, 0, -4.6]} />
                <ChairProp position={[-0.9, 0, -3.9]} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-0.9, 0.35, -3.6]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="crying"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[1.9, 0, -3.1]}
                  rotation={[0, -0.55, 0]}
                />
              </>
            )}
          </>
        ) : inRoom ? (
          <>
            {/* ==================== SHOT 3: THE YOUNG MOTHER'S HOUR ==================== */}
            {frame >= 315 && frame < 497 && (
              <>
                <InteriorRoom wall="#dfe9ec" />
                <BedProp position={[-1.4, 0, -3.2]} />
                <mesh position={[-1.4, 1.45, -2.6]} rotation={[0.2, 0.3, 0]} castShadow>
                  <boxGeometry args={[1.1, 0.42, 0.8]} />
                  <meshStandardMaterial color="#ffd6e8" roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-1.4, 0.8, -3.4]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[2.2, 0, -2.8]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 5: THE REFUSAL ==================== */}
            {frame >= 683 && frame < 875 && (
              <>
                <InteriorRoom />
                <TableProp position={[-0.8, 0, -2.0]} w={3.6} d={2.2} />
                <LedgerProp position={[-0.8, 1.66, -2.0]} scale={0.8} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair="Bacon_Brown"
                  face="hmph"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-3.4, 0, -3.0]}
                  rotation={[0, 0.55, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[1.6, 0, -3.4]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 13: HER ONE SENTENCE (FLASHBACK) ==================== */}
            {frame >= 1822 && frame < 2097 && (
              <>
                <InteriorRoom wall="#e8d3ae" />
                <pointLight position={[0, 6, 2]} color="#ffca7a" intensity={13} distance={17} />
                <BedProp position={[-1.6, 0, -3.2]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-1.6, 0.8, -3.4]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="crying"
                  skinColor="#F2CCA8"
                  pose="talk"
                  phaseOffset={0.4}
                  position={[1.9, 0, -2.9]}
                  rotation={[0, -0.55, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 14: THE YOUNGEST NAME IN THE LEDGER ==================== */}
            {frame >= 2097 && frame < 2258 && (
              <>
                <InteriorRoom night wall="#dfe9ec" />
                <CribProp position={[-1.6, 0, -3.4]} />
                <TableProp position={[3.2, 0, -2.6]} w={2.4} d={1.8} />
                <LedgerProp position={[3.2, 1.66, -2.6]} scale={0.55} />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="point"
                  position={[3.2, 0, -4.4]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[-4.6, 0, -2.8]}
                  rotation={[0, 0.6, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            <ClockTowerProp position={[10, 0.2, -14]} />

            {/* ==================== SHOT 1: MINUTE-STREAMS AT MIDNIGHT ==================== */}
            {frame < 148 && (
              <>
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const lt = (streamT + i / 6) % 1;
                  return (
                    <mesh
                      key={i}
                      position={[lerp(-8 + i * 3.4, 9.4, lt), lerp(4.5, 13.5, lt), lerp(-4 - (i % 3), -12.5, lt)]}
                    >
                      <sphereGeometry args={[0.17, 8, 8]} />
                      <meshStandardMaterial color="#ffe066" emissive="#ffb703" emissiveIntensity={2.2} />
                    </mesh>
                  );
                })}
              </>
            )}

            {/* ==================== SHOT 4: THE DOG AT THE GATE ==================== */}
            {frame >= 497 && frame < 683 && (
              <>
                <GateProp position={[-14.6, 0.2, -7.6]} />
                <DogProp position={[-14.6, 0.2, -4.8]} />
                <RobloxSeedCharacter
                  outfit="Security_Guard"
                  hair="Bacon_Brown"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="walk"
                  position={[soldierX, 0.2, -4.9]}
                  rotation={[0, -Math.PI / 2 + 0.15, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: THE KEEPER'S RULE ==================== */}
            {frame >= 875 && frame < 961 && (
              <>
                <BrassKeyProp position={[10, 3.1, -11.1]} scale={1.15} />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="hmph"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[8.3, 0.2, -9.6]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={0.5}
                  position={[11.6, 0.2, -8.6]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 7: RICHEST MAN IN TOWN ==================== */}
            {frame >= 961 && frame < 1173 && (
              <>
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-3.4, 0.2, -6.4]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="smug"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[-0.6, 0.2, -6.6]}
                  rotation={[0, -0.2, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[6.8, 0.2, -6.4]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="tired"
                  skinColor="#F2CCA8"
                  pose="walk"
                  phaseOffset={0.3}
                  position={[eliWalkX, 0.2, -5.4]}
                  rotation={[0, Math.PI / 2 - 0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 10: A RIVER OF CANDLELIGHT ==================== */}
            {frame >= 1541 && frame < 1719 && (
              <>
                {[
                  [-2.5, -6.5],
                  [0.5, -5.6],
                  [3.4, -6.6],
                  [6.2, -5.8],
                ].map(([x, z], i) => (
                  <group key={i}>
                    <CandleProp position={[x + 0.55, 2.6, z + 0.55]} />
                    <RobloxSeedCharacter
                      outfit={i % 2 === 0 ? 'Businessman_Suit' : 'School_Cardigan'}
                      hair={i % 2 === 0 ? 'Black_Messy_Anime' : 'Blonde_Bob'}
                      face="calmSmile"
                      skinColor={i % 2 === 0 ? '#F5DEC9' : '#E6B891'}
                      pose="idle"
                      phaseOffset={i * 0.5}
                      position={[x, 0.2, z]}
                      rotation={[0, 0.5, 0]}
                    />
                  </group>
                ))}
              </>
            )}

            {/* ==================== SHOT 16: THE NEW KEEPER ==================== */}
            {frame >= 2444 && (
              <>
                <BrassKeyProp position={[10, 3.0, -9.9]} scale={0.62} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[10, 0.2, -10.6]}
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
