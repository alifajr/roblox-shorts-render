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
import cuesData from '../data/skip-tokens-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';

export const SKIP_TOKENS_DURATION = cuesData.durationInFrames;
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

/** Glass jar on a small stand, holding glowing gold skip-token coins (physical law prop) */
const TokenJarProp: React.FC<{
  position: [number, number, number];
  tokens: number;
  dropT?: number;
}> = ({position, tokens, dropT = -1}) => (
  <group position={position}>
    <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.9, 1.2, 1.9]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.15, 0]} castShadow>
      <cylinderGeometry args={[0.82, 0.92, 1.9, 16]} />
      <meshStandardMaterial color="#d7ecff" roughness={0.12} metalness={0.05} transparent opacity={0.32} />
    </mesh>
    <mesh position={[0, 3.16, 0]} castShadow>
      <cylinderGeometry args={[0.9, 0.9, 0.14, 16]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.35} />
    </mesh>
    {[0, 1, 2].map((i) =>
      i < tokens ? (
        <mesh key={i} position={[0, 1.5 + i * 0.3, 0]} rotation={[0.12, i * 0.7, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 0.13, 18]} />
          <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={1.5} roughness={0.3} />
        </mesh>
      ) : (
        <mesh key={i} position={[0, 1.5 + i * 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.045, 8, 20]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffd43b" emissiveIntensity={0.55} roughness={0.4} />
        </mesh>
      ),
    )}
    {dropT >= 0 && (
      <mesh position={[0, lerp(5.4, 2.45, dropT), 0]} rotation={[0.3, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.13, 18]} />
        <meshStandardMaterial color="#ffd43b" emissive="#fab005" emissiveIntensity={1.8} roughness={0.3} />
      </mesh>
    )}
  </group>
);

/** Big harbour ship (physical 3D prop) */
const ShipProp: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({position, scale = 1}) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 2.2, 0]} castShadow>
      <boxGeometry args={[15, 3.6, 4.6]} />
      <NoiseMaterial kind="metal" color="#3d5a73" metalness={0.45} roughness={0.5} />
    </mesh>
    <mesh position={[-8.1, 2.2, 0]} rotation={[0, 0, 0.5]} castShadow>
      <boxGeometry args={[3.4, 3.4, 4.4]} />
      <NoiseMaterial kind="metal" color="#3d5a73" metalness={0.45} roughness={0.5} />
    </mesh>
    <mesh position={[0, 4.3, 0]} castShadow>
      <boxGeometry args={[14.2, 0.5, 4.2]} />
      <NoiseMaterial kind="wood" color="#7a5230" repeat={[6, 2]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[2.5, 6.1, 0]} castShadow>
      <boxGeometry args={[5.2, 3.1, 3.6]} />
      <NoiseMaterial kind="stucco" color="#e9ecef" repeat={[3, 2]} bumpScale={0.04} roughness={0.8} />
    </mesh>
    <mesh position={[-3.4, 6.6, 0]} castShadow>
      <cylinderGeometry args={[0.75, 0.9, 4.4, 12]} />
      <NoiseMaterial kind="metal" color="#c92a2a" metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[-6.8, 8.2, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.2, 9.5, 8]} />
      <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[1, 4]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    {[-5.4, -2.7, 0, 2.7, 5.4].map((x) => (
      <mesh key={x} position={[x, 2.5, 2.36]}>
        <circleGeometry args={[0.42, 14]} />
        <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={1.6} />
      </mesh>
    ))}
  </group>
);

/** Wooden pier the dock scenes stand on */
const PierProp: React.FC = () => (
  <group>
    <mesh position={[-19, 0.32, -6]} receiveShadow>
      <boxGeometry args={[15, 0.55, 5.4]} />
      <NoiseMaterial kind="wood" color="#77552f" repeat={[7, 3]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[-21, 0.02, -6]} receiveShadow>
      <boxGeometry args={[46, 0.18, 30]} />
      <meshStandardMaterial color="#1d4e68" roughness={0.25} metalness={0.15} />
    </mesh>
  </group>
);

/** Simple inline interior room: floor, back wall, one side wall, optional harbour window */
const InteriorRoom: React.FC<{night?: boolean; harbourWindow?: boolean}> = ({
  night = false,
  harbourWindow = false,
}) => (
  <group>
    <ambientLight intensity={night ? 0.32 : 0.55} color={night ? '#a8c4ff' : '#fff4e0'} />
    <directionalLight position={[5, 10, 7]} intensity={night ? 0.25 : 0.75} color="#ffe9c4" castShadow />
    {night && <pointLight position={[0, 6.5, 2]} color="#ffd9a0" intensity={16} distance={18} />}
    <mesh position={[0, -0.1, 0]} receiveShadow>
      <boxGeometry args={[30, 0.2, 20]} />
      <NoiseMaterial kind="wood" color="#8a6844" repeat={[8, 5]} bumpScale={0.06} roughness={0.8} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[30, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={night ? '#5a6478' : '#d9c8a9'} repeat={[8, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 20]} />
      <NoiseMaterial kind="stucco" color={night ? '#4c5568' : '#cbb894'} repeat={[5, 3]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {harbourWindow && (
      <group position={[4.5, 4.6, -5.75]}>
        <mesh castShadow>
          <boxGeometry args={[4.6, 3.4, 0.18]} />
          <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 2]} bumpScale={0.05} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <planeGeometry args={[4.0, 2.8]} />
          <meshStandardMaterial color="#0a1428" roughness={0.4} />
        </mesh>
        {[
          [-1.2, -0.5],
          [0.1, -0.75],
          [1.3, -0.45],
          [0.6, 0.15],
        ].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.2]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={2.4} />
          </mesh>
        ))}
      </group>
    )}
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

/** Open family album with blank white pages (physical prop) */
const AlbumProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.1, 0]} castShadow>
      <boxGeometry args={[3.1, 0.2, 2.2]} />
      <NoiseMaterial kind="stucco" color="#7a1f1f" repeat={[2, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[-0.78, 0.3, 0]} rotation={[0, 0, 0.1]} castShadow>
      <boxGeometry args={[1.45, 0.08, 2.0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
    <mesh position={[0.78, 0.3, 0]} rotation={[0, 0, -0.1]} castShadow>
      <boxGeometry args={[1.45, 0.08, 2.0]} />
      <meshStandardMaterial color="#ffffff" roughness={0.6} />
    </mesh>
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
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Boxy TV on a stand (physical prop) */
const TVProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.8, 0]} castShadow>
      <boxGeometry args={[2.6, 1.6, 0.5]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.9, 0]} castShadow>
      <boxGeometry args={[4.6, 2.7, 0.22]} />
      <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.9, 0.14]}>
      <planeGeometry args={[4.2, 2.3]} />
      <meshStandardMaterial color="#3d7ea6" emissive="#2b5d80" emissiveIntensity={0.9} roughness={0.35} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "The Boy Who Never Cried" (skip tokens)
 * One shot per beat; boundaries are the exact beatTimings from skip-tokens-cues.json.
 * Law device = physical glass token jar; no floating UI, captions only.
 */
export const SkipTokensShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 303 && frame < 646) ||
    (frame >= 817 && frame < 928) ||
    (frame >= 1290 && frame < 1821) ||
    (frame >= 2113 && frame < 2154) ||
    (frame >= 2289 && frame < 2512);

  let mood: TownMood = 'day';
  if (frame >= 646 && frame < 817) mood = 'golden';
  else if (frame >= 1821 && frame < 1881) mood = 'golden';
  else if (frame >= 1881 && frame < 2113) mood = 'night';
  else if (frame >= 2512) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 180) {
    // Shot 1 (hook_1): Push-in on the token jar in the plaza as a coin drops in
    const t = frame / 175;
    cam = {
      pos: [lerp(3.4, 1.7, t), lerp(4.6, 3.6, t), lerp(1.8, -0.6, t)],
      lookAt: [0, 2.5, -6.2],
      fov: 47,
    };
  } else if (frame < 303) {
    // Shot 2 (hook_2): Slow zoom on the jar's one faintly glowing empty slot
    const t = (frame - 180) / 121;
    cam = {
      pos: [lerp(1.5, 0.9, t), lerp(3.4, 3.0, t), lerp(-3.2, -3.9, t)],
      lookAt: [0, 2.4, -6.2],
      fov: 44,
    };
  } else if (frame < 501) {
    // Shot 3 (world_1): Classroom — confused teacher, grinning boy, his jar down to two
    const t = (frame - 303) / 198;
    cam = {
      pos: [lerp(4.6, 3.4, t), lerp(4.4, 4.0, t), lerp(6.4, 5.2, t)],
      lookAt: [-0.6, 2.8, -2.2],
      fov: 50,
    };
  } else if (frame < 646) {
    // Shot 4 (world_2): Living room — family flips the album onto a pure-white page
    const t = (frame - 501) / 143;
    cam = {
      pos: [lerp(2.6, 1.8, t), lerp(4.6, 4.1, t), lerp(5.2, 4.2, t)],
      lookAt: [0, 1.9, -1.2],
      fov: 49,
    };
  } else if (frame < 817) {
    // Shot 5 (stakes_1): Dawn dock — little Max holds his sailor dad's hand, ship towering
    const t = (frame - 646) / 169;
    cam = {
      pos: [lerp(-8.6, -10.2, t), lerp(3.4, 2.9, t), lerp(0.6, -0.6, t)],
      lookAt: [-17.5, 3.4, -6.2],
      fov: 50,
    };
  } else if (frame < 928) {
    // Shot 6 (stakes_2): Night bedroom — little Max sobs; a token fades out of the jar
    const t = (frame - 817) / 109;
    cam = {
      pos: [lerp(3.6, 2.6, t), lerp(3.8, 3.3, t), lerp(4.6, 3.6, t)],
      lookAt: [1.2, 2.2, -3.4],
      fov: 47,
    };
  } else if (frame < 1116) {
    // Shot 7 (stakes_3): Dock montage — Max waves calmly as the years tick past
    const t = (frame - 928) / 186;
    cam = {
      pos: [lerp(-9.4, -10.6, t), 3.6, lerp(-0.8, -1.8, t)],
      lookAt: [-16.5, 3.2, -6.0],
      fov: 49,
    };
  } else if (frame < 1290) {
    // Shot 8 (stakes_4): Dock two-shot — Max's stiff grin, Dad laughs and ruffles his hair
    const t = (frame - 1116) / 172;
    cam = {
      pos: [lerp(-11.4, -12.2, t), 4.0, lerp(-0.6, -1.4, t)],
      lookAt: [-17.2, 3.5, -6.2],
      fov: 46,
    };
  } else if (frame < 1482) {
    // Shot 9 (climax_1): Kitchen — Max counts eleven white pages, horror dawning
    const t = (frame - 1290) / 190;
    cam = {
      pos: [lerp(2.2, 1.4, t), lerp(5.2, 4.2, t), lerp(4.4, 3.4, t)],
      lookAt: [0, lerp(1.8, 3.2, t), -1.4],
      fov: 48,
    };
  } else if (frame < 1663) {
    // Shot 10 (climax_2): Quiet dinner — Mom speaks gently, Max frozen mid-bite
    const t = (frame - 1482) / 179;
    cam = {
      pos: [lerp(3.4, 2.6, t), lerp(4.2, 3.9, t), lerp(3.6, 2.8, t)],
      lookAt: [0.6, 3.3, -1.6],
      fov: 45,
    };
  } else if (frame < 1821) {
    // Shot 11 (climax_3): Night room — one token left, ship lights through the window
    const t = (frame - 1663) / 156;
    cam = {
      pos: [lerp(-2.8, -2.0, t), lerp(3.6, 3.2, t), lerp(1.8, 1.0, t)],
      lookAt: [-3.4, 2.5, -4.6],
      fov: 46,
    };
  } else if (frame < 1881) {
    // Shot 12 (climax_4): ACTIVE SPEAKER — Dad kneels at sunrise, forcing a cheerful smile
    const t = (frame - 1821) / 58;
    cam = {
      pos: [lerp(-12.6, -13.2, t), 3.7, lerp(-1.2, -1.9, t)],
      lookAt: [-17.0, 3.4, -6.2],
      fov: 44,
    };
  } else if (frame < 2113) {
    // Shot 13 (twist_1): Night — Dad alone on the pier, looking at a photo of smiling Max
    const t = (frame - 1881) / 230;
    cam = {
      pos: [lerp(-10.6, -12.4, t), lerp(3.8, 3.5, t), lerp(-0.4, -1.2, t)],
      lookAt: [-16.8, 3.2, -6.2],
      fov: 47,
    };
  } else if (frame < 2154) {
    // Shot 14 (twist_2): Max's reach toward the jar stops — and pulls back
    const t = (frame - 2113) / 39;
    cam = {
      pos: [lerp(1.8, 1.3, t), 3.3, lerp(0.8, 0.2, t)],
      lookAt: [-1.6, 2.5, -3.6],
      fov: 45,
    };
  } else if (frame < 2289) {
    // Shot 15 (finale_1): Dock — Max cries openly as the ship shrinks away, Wren beside him
    const t = (frame - 2154) / 133;
    cam = {
      pos: [lerp(-9.2, -10.8, t), lerp(4.2, 4.6, t), lerp(0.8, 1.8, t)],
      lookAt: [-16.0, 3.0, -6.2],
      fov: 50,
    };
  } else if (frame < 2512) {
    // Shot 16 (finale_2): Dark living room — storm news on TV; Max takes the last token for Wren
    const t = (frame - 2289) / 221;
    cam = {
      pos: [lerp(3.8, 2.2, t), lerp(4.2, 3.7, t), lerp(5.4, 4.4, t)],
      lookAt: [lerp(1.4, -2.6, t), 2.6, -3.2],
      fov: 49,
    };
  } else {
    // Shot 17 (finale_3): Golden harbour — Dad steps off the ship into everyone's arms
    const t = (frame - 2512) / Math.max(1, SKIP_TOKENS_DURATION - 2512);
    cam = {
      pos: [lerp(-8.8, -10.4, t), lerp(4.6, 5.2, t), lerp(1.6, 2.8, t)],
      lookAt: [-16.6, 3.2, -6.4],
      fov: 50,
    };
  }

  // Animated values
  const dropT = frame < 180 ? Math.max(0, Math.min(1, (frame - 40) / 70)) : -1;
  const jarTokensBedroom = frame < 875 ? 3 : 2;
  const jarTokensMontage = frame < 1022 ? 2 : 1;
  const jarTokensFinale = frame < 2450 ? 1 : 0;
  const reachT = interpolate(frame, [2113, 2132, 2152], [0, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const maxReachX = lerp(0.6, -0.7, reachT);
  const dadReturnX = lerp(-21.5, -18.6, Math.max(0, Math.min(1, (frame - 2512) / 160)));
  const dadBoardX = lerp(-20.5, -18.4, Math.max(0, Math.min(1, (frame - 1116) / 172)));
  const tvWalkX = lerp(0.8, -1.9, Math.max(0, Math.min(1, (frame - 2380) / 110)));
  const momFace: FaceId = frame < 1570 ? 'calmSmile' : 'neutral';
  const montageScale = frame < 1022 ? 0.72 : 0.86;

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/skip-tokens.wav')} />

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
            {/* ==================== SHOT 3: CLASSROOM ==================== */}
            {frame >= 303 && frame < 501 && (
              <>
                <InteriorRoom />
                <TableProp position={[-0.4, 0, -1.6]} w={3.4} d={2.0} />
                <TableProp position={[3.4, 0, -1.8]} w={2.6} d={1.8} />
                <TokenJarProp position={[3.4, 1.66, -1.8]} tokens={2} />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face="confused"
                  skinColor="#E6B891"
                  pose="talk"
                  position={[-3.6, 0, -3.2]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-0.4, 0, -3.4]}
                  rotation={[0, 0.1, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="silly"
                  skinColor="#D9A173"
                  pose="idle"
                  scale={0.72}
                  phaseOffset={0.8}
                  position={[3.4, 0, -3.9]}
                  rotation={[0, -0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: LIVING ROOM ALBUM ==================== */}
            {frame >= 501 && frame < 646 && (
              <>
                <InteriorRoom />
                <TableProp position={[0, 0, -1.2]} />
                <AlbumProp position={[0, 1.66, -1.2]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-3.1, 0, -2.6]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[0.2, 0, -3.3]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="simple"
                  skinColor="#F5DEC9"
                  pose="idle"
                  scale={0.62}
                  phaseOffset={1.1}
                  position={[3.1, 0, -2.6]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: BEDROOM, TOKEN FADES ==================== */}
            {frame >= 817 && frame < 928 && (
              <>
                <InteriorRoom night />
                <BedProp position={[-3.4, 0, -2.6]} />
                <TokenJarProp position={[2.6, 0, -3.6]} tokens={jarTokensBedroom} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="crying"
                  skinColor="#F2CCA8"
                  pose="sit"
                  scale={0.72}
                  position={[-3.4, 0.55, -2.2]}
                  rotation={[0, 0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 9-10: KITCHEN / DINNER ==================== */}
            {frame >= 1290 && frame < 1663 && (
              <>
                <InteriorRoom night={frame >= 1482} />
                <TableProp position={[0, 0, -1.4]} w={5.2} d={2.8} />
                <AlbumProp position={[0, 1.66, -1.4]} />
                {frame < 1482 ? (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="shocked"
                    skinColor="#F2CCA8"
                    pose="point"
                    position={[0.2, 0, -3.6]}
                    rotation={[0, 0, 0]}
                  />
                ) : (
                  <>
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Blonde_Bob"
                      face={momFace}
                      skinColor="#F5DEC9"
                      pose="talk"
                      position={[-3.2, 0, -2.8]}
                      rotation={[0, 0.55, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="neutral"
                      skinColor="#F2CCA8"
                      pose="idle"
                      position={[0.8, 0, -3.4]}
                      rotation={[0, -0.15, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="simple"
                      skinColor="#F5DEC9"
                      pose="idle"
                      scale={0.62}
                      phaseOffset={0.6}
                      position={[3.6, 0, -2.8]}
                      rotation={[0, -0.5, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== SHOT 11: ONE TOKEN LEFT ==================== */}
            {frame >= 1663 && frame < 1821 && (
              <>
                <InteriorRoom night harbourWindow />
                <TokenJarProp position={[-3.4, 0, -4.4]} tokens={1} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0.4, 0, -3.4]}
                  rotation={[0, -0.45, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 14: THE HAND PULLS BACK ==================== */}
            {frame >= 2113 && frame < 2154 && (
              <>
                <InteriorRoom night />
                <TokenJarProp position={[-1.8, 0, -3.8]} tokens={1} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="neutral"
                  skinColor="#F2CCA8"
                  pose={reachT > 0.15 && reachT < 0.9 ? 'point' : 'idle'}
                  position={[maxReachX, 0, -3.2]}
                  rotation={[0, -0.4, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 16: STORM NEWS, LAST TOKEN SPENT ==================== */}
            {frame >= 2289 && frame < 2512 && (
              <>
                <InteriorRoom night />
                <TVProp position={[0.6, 0, -5.2]} />
                <TokenJarProp position={[-3.6, 0, -3.4]} tokens={jarTokensFinale} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="scared"
                  skinColor="#F5DEC9"
                  pose="talk"
                  scale={0.62}
                  position={[3.4, 0, -3.0]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 2380 ? 'shocked' : 'neutral'}
                  skinColor="#F2CCA8"
                  pose={frame < 2380 ? 'idle' : 'walk'}
                  position={[tvWalkX, 0, -2.4]}
                  rotation={[0, frame < 2380 ? 0.2 : -Math.PI / 2 + 0.3, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOTS 1-2: THE JAR IN THE PLAZA ==================== */}
            {frame < 303 && (
              <>
                <TokenJarProp position={[0, 0.2, -6.2]} tokens={frame < 180 ? 2 : 2} dropT={dropT} />
                {frame < 180 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Businessman_Suit"
                      hair="Black_Messy_Anime"
                      face="neutral"
                      skinColor="#F5DEC9"
                      pose="point"
                      position={[3.1, 0.2, -6.2]}
                      rotation={[0, -Math.PI / 2 + 0.2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Office_RedTie"
                      hair="Blonde_Bob"
                      face="simple"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.7}
                      position={[-3.1, 0.2, -6.4]}
                      rotation={[0, 0.3, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== DOCK SHOTS (5, 7, 8, 12, 13, 15, 17) ==================== */}
            {frame >= 646 && (
              <>
                <PierProp />
                {frame < 817 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="calmSmile"
                      skinColor="#E6B891"
                      pose="idle"
                      position={[-18.6, 0.6, -6.6]}
                      rotation={[0, 0.5, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="ohMy"
                      skinColor="#F2CCA8"
                      pose="idle"
                      scale={0.72}
                      position={[-15.7, 0.6, -5.4]}
                      rotation={[0, -0.5, 0]}
                    />
                  </>
                )}
                {frame >= 928 && frame < 1116 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <TokenJarProp position={[-12.6, 0.6, -3.2]} tokens={jarTokensMontage} />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="calmSmile"
                      skinColor="#F2CCA8"
                      pose="wave"
                      scale={montageScale}
                      position={[-15.9, 0.6, -5.6]}
                      rotation={[0, -0.3, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="happy"
                      skinColor="#E6B891"
                      pose="wave"
                      phaseOffset={0.5}
                      position={[-20.4, 0.6, -6.8]}
                      rotation={[0, 0.6, 0]}
                    />
                  </>
                )}
                {frame >= 1116 && frame < 1290 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="bigSmile"
                      skinColor="#F2CCA8"
                      pose="wave"
                      position={[-15.6, 0.6, -5.6]}
                      rotation={[0, -0.35, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="laugh"
                      skinColor="#E6B891"
                      pose="point"
                      phaseOffset={0.4}
                      position={[dadBoardX, 0.6, -6.8]}
                      rotation={[0, 0.55, 0]}
                    />
                  </>
                )}
                {frame >= 1821 && frame < 1881 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="calmSmile"
                      skinColor="#E6B891"
                      pose="talk"
                      position={[-18.3, 0.6, -6.6]}
                      rotation={[0, 0.55, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="scared"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.3}
                      position={[-15.5, 0.6, -5.5]}
                      rotation={[0, -0.5, 0]}
                    />
                  </>
                )}
                {frame >= 1881 && frame < 2113 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <mesh position={[-16.8, 1.15, -4.6]} castShadow>
                      <boxGeometry args={[1.6, 1.1, 0.5]} />
                      <NoiseMaterial kind="wood" color="#7a5230" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                    <mesh position={[-16.8, 1.95, -4.55]} rotation={[-0.25, 0, 0]} castShadow>
                      <boxGeometry args={[0.95, 1.15, 0.08]} />
                      <NoiseMaterial kind="wood" color="#3b2d20" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                    </mesh>
                    <mesh position={[-16.8, 1.97, -4.5]} rotation={[-0.25, 0, 0]}>
                      <planeGeometry args={[0.75, 0.95]} />
                      <meshStandardMaterial color="#ffe9c9" emissive="#ffdf9e" emissiveIntensity={0.5} roughness={0.6} />
                    </mesh>
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="tired"
                      skinColor="#E6B891"
                      pose="idle"
                      position={[-16.8, 0.6, -6.9]}
                      rotation={[0, 0.15, 0]}
                    />
                  </>
                )}
                {frame >= 2154 && frame < 2289 && (
                  <>
                    <ShipProp position={[-38, 0, -6]} scale={0.62} />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="crying"
                      skinColor="#F2CCA8"
                      pose="idle"
                      position={[-15.9, 0.6, -5.6]}
                      rotation={[0, -0.4, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="crying"
                      skinColor="#F5DEC9"
                      pose="idle"
                      scale={0.62}
                      phaseOffset={0.9}
                      position={[-13.1, 0.6, -6.4]}
                      rotation={[0, -0.2, 0]}
                    />
                  </>
                )}
                {frame >= 2512 && (
                  <>
                    <ShipProp position={[-31, 0, -6]} />
                    <RobloxSeedCharacter
                      outfit="Pilot_Captain"
                      hair="Bacon_Brown"
                      face="laugh"
                      skinColor="#E6B891"
                      pose="walk"
                      position={[dadReturnX, 0.6, -6.8]}
                      rotation={[0, Math.PI / 2 - 0.2, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Cardigan"
                      hair="Blonde_Bob"
                      face="laugh"
                      skinColor="#F5DEC9"
                      pose="wave"
                      phaseOffset={0.3}
                      position={[-15.7, 0.6, -5.2]}
                      rotation={[0, -0.4, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="calmSmile"
                      skinColor="#F2CCA8"
                      pose="wave"
                      phaseOffset={0.7}
                      position={[-12.9, 0.6, -6.7]}
                      rotation={[0, -0.3, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="happy"
                      skinColor="#F5DEC9"
                      pose="wave"
                      scale={0.62}
                      phaseOffset={1.2}
                      position={[-15.5, 0.6, -9.3]}
                      rotation={[0, 0.2, 0]}
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
      </ThreeCanvas>

      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
