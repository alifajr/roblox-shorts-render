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
import cuesData from '../data/a-heart-of-glass-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const HEART_OF_GLASS_DURATION = cuesData.durationInFrames;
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

/** The law device: a glass tear bead (physical 3D prop) with a warm glow inside */
const GlassBeadProp: React.FC<{
  position: [number, number, number];
  radius?: number;
  glowColor?: string;
}> = ({position, radius = 0.32, glowColor = '#ffd9a0'}) => (
  <group position={position}>
    <mesh castShadow>
      <sphereGeometry args={[radius, 18, 18]} />
      <meshStandardMaterial
        color="#d6ecff"
        roughness={0.05}
        metalness={0.1}
        transparent
        opacity={0.45}
      />
    </mesh>
    <mesh>
      <sphereGeometry args={[radius * 0.45, 12, 12]} />
      <meshStandardMaterial color={glowColor} emissive={glowColor} emissiveIntensity={1.6} />
    </mesh>
  </group>
);

/** The giant locket bead on its silver ring (physical 3D prop) */
const LocketBeadProp: React.FC<{
  position: [number, number, number];
  radius?: number;
}> = ({position, radius = 0.85}) => (
  <group position={position}>
    <mesh position={[0, radius + 0.35, 0]} castShadow>
      <torusGeometry args={[0.34, 0.09, 10, 20]} />
      <NoiseMaterial kind="metal" color="#ced4da" metalness={0.85} roughness={0.25} />
    </mesh>
    <GlassBeadProp position={[0, 0, 0]} radius={radius} glowColor="#ffc9d6" />
  </group>
);

/** Wooden chest with an open lid (physical 3D prop) */
const BeadChestProp: React.FC<{
  position: [number, number, number];
  openAmount?: number;
  rotY?: number;
}> = ({position, openAmount = 1, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.6, 1.7, 2.2]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[3, 2]} bumpScale={0.09} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.78, 0]} castShadow>
      <boxGeometry args={[3.7, 0.16, 2.3]} />
      <NoiseMaterial kind="metal" color="#b08954" metalness={0.6} roughness={0.4} />
    </mesh>
    <group position={[0, 1.75, -1.1]} rotation={[openAmount * -1.85, 0, 0]}>
      <mesh position={[0, 0.14, 1.1]} castShadow>
        <boxGeometry args={[3.6, 0.3, 2.2]} />
        <NoiseMaterial kind="wood" color="#7a4a24" repeat={[3, 2]} bumpScale={0.09} roughness={0.8} />
      </mesh>
    </group>
  </group>
);

/** A glittering pile of loose glass beads inside / spilling from the chest */
const BeadPileProp: React.FC<{
  position: [number, number, number];
  count?: number;
  spread?: number;
}> = ({position, count = 26, spread = 1.4}) => {
  const beads: Array<[number, number, number, string]> = [];
  const colors = ['#ffd9a0', '#ffc9d6', '#a5d8ff', '#d3f9d8', '#ffe3e3'];
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    const r = spread * Math.sqrt((i + 0.5) / count);
    beads.push([
      Math.cos(a) * r,
      0.14 + (i % 3) * 0.13,
      Math.sin(a) * r * 0.6,
      colors[i % colors.length],
    ]);
  }
  return (
    <group position={position}>
      {beads.map((b, i) => (
        <GlassBeadProp key={i} position={[b[0], b[1], b[2]]} radius={0.15} glowColor={b[3]} />
      ))}
    </group>
  );
};

/** Simple inline room shell: floor + back wall + side wall (interior shots) */
const SimpleRoom: React.FC<{floorColor: string; wallColor: string; warm?: boolean}> = ({
  floorColor,
  wallColor,
  warm = false,
}) => (
  <group>
    <mesh position={[0, -0.26, -1]} receiveShadow>
      <boxGeometry args={[36, 0.5, 22]} />
      <NoiseMaterial kind="wood" color={floorColor} repeat={[6, 4]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 6.5, -7.2]} receiveShadow>
      <boxGeometry args={[36, 13.5, 0.6]} />
      <NoiseMaterial kind="stucco" color={wallColor} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-11.5, 6.5, -1]} receiveShadow>
      <boxGeometry args={[0.6, 13.5, 22]} />
      <NoiseMaterial kind="stucco" color={wallColor} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <pointLight
      position={[0, 7.5, 3]}
      color={warm ? '#ffd9a0' : '#cfe4ff'}
      intensity={warm ? 50 : 32}
      distance={30}
    />
    <ambientLight intensity={warm ? 0.7 : 0.55} />
  </group>
);

/** Plain table (physical 3D prop) */
const TableProp: React.FC<{position: [number, number, number]; w?: number}> = ({
  position,
  w = 4.6,
}) => (
  <group position={position}>
    <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, 0.24, 2.2]} />
      <NoiseMaterial kind="wood" color="#7a4a24" repeat={[3, 2]} bumpScale={0.08} roughness={0.78} />
    </mesh>
    <mesh position={[-w / 2 + 0.3, 0.6, -0.8]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[w / 2 - 0.3, 0.6, -0.8]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[-w / 2 + 0.3, 0.6, 0.8]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[w / 2 - 0.3, 0.6, 0.8]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
  </group>
);

/** Tiny birthday cake that plays inside a bead's memory (physical 3D prop) */
const MiniCakeProp: React.FC<{position: [number, number, number]; scale?: number}> = ({
  position,
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <mesh castShadow>
      <cylinderGeometry args={[0.42, 0.46, 0.3, 12]} />
      <NoiseMaterial kind="stucco" color="#fff0f6" repeat={[1, 1]} bumpScale={0.03} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.28, 0]}>
      <sphereGeometry args={[0.07, 8, 8]} />
      <meshStandardMaterial color="#ffd43b" emissive="#ffa94d" emissiveIntensity={2} />
    </mesh>
  </group>
);

/** Hospital IV stand (physical 3D prop) */
const IVStandProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.4, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 4.8, 8]} />
      <NoiseMaterial kind="metal" color="#adb5bd" metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.08, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.65, 0.14, 10]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0.05, 4.35, 0]} castShadow>
      <boxGeometry args={[0.62, 0.85, 0.2]} />
      <meshStandardMaterial color="#d3f9ff" roughness={0.25} transparent opacity={0.75} />
    </mesh>
  </group>
);

/** Moving truck with an open ramp (physical 3D prop) */
const TruckProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.5, 0]} castShadow>
      <boxGeometry args={[4.6, 4.4, 3.0]} />
      <NoiseMaterial kind="metal" color="#e9ecef" metalness={0.3} roughness={0.55} />
    </mesh>
    <mesh position={[3.4, 1.5, 0]} castShadow>
      <boxGeometry args={[2.2, 2.4, 2.8]} />
      <NoiseMaterial kind="metal" color="#1971c2" metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[4.15, 2.15, 0]} castShadow>
      <boxGeometry args={[0.75, 0.8, 2.2]} />
      <meshStandardMaterial color="#a5d8ff" roughness={0.15} metalness={0.4} />
    </mesh>
    {[-1.6, 1.6, 3.4].map((cx, i) => (
      <mesh key={i} position={[cx, 0.55, 1.55]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.3, 14]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.3} roughness={0.7} />
      </mesh>
    ))}
    {/* loading ramp slanting down to the street */}
    <mesh position={[-3.4, 0.75, 0]} rotation={[0, 0, 0.5]} castShadow>
      <boxGeometry args={[3.0, 0.16, 2.6]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.6} roughness={0.45} />
    </mesh>
  </group>
);

/** Train carriage side with a lit window (physical 3D prop) */
const TrainProp: React.FC<{position: [number, number, number]; windowGlow?: boolean}> = ({
  position,
  windowGlow = false,
}) => (
  <group position={position}>
    <mesh position={[0, 3.1, 0]} castShadow>
      <boxGeometry args={[17, 5.6, 2.6]} />
      <NoiseMaterial kind="metal" color="#2f6690" metalness={0.45} roughness={0.45} />
    </mesh>
    <mesh position={[0, 6.15, 0]} castShadow>
      <boxGeometry args={[17, 0.55, 2.9]} />
      <NoiseMaterial kind="metal" color="#1d3557" metalness={0.5} roughness={0.4} />
    </mesh>
    {[-6.4, -3.2, 3.2, 6.4].map((cx, i) => (
      <mesh key={i} position={[cx, 3.9, 1.32]}>
        <planeGeometry args={[2.3, 1.9]} />
        <meshStandardMaterial
          color="#ffe9a8"
          emissive="#ffca3a"
          emissiveIntensity={windowGlow ? 0.9 : 0.35}
          roughness={0.3}
        />
      </mesh>
    ))}
    {[-5.5, 0, 5.5].map((cx, i) => (
      <mesh key={i} position={[cx, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 2.4, 12]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.4} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/**
 * 81-second 9:16 3D Roblox Short: "A Heart of Glass"
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/a-heart-of-glass-cues.json. Tears are physical glass bead props.
 */
export const HeartOfGlassShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior = frame >= 151 && frame < 1210;
  const atStation = frame >= 2064;

  const mood: TownMood = 'day';

  let cam: ShotCamera = {pos: [0, 4.5, 5], lookAt: [0, 3, -6], fov: 48};

  if (frame < 151) {
    // Shot 1 (hook_1): A stranger's tear hardens into a glass bead mid-air
    const t = frame / 151;
    cam = {
      pos: [lerp(1.9, 0.9, t), lerp(4.0, 3.5, t), lerp(3.2, 2.0, t)],
      lookAt: [0.2, lerp(3.2, 2.6, t), -5.8],
      fov: 45,
    };
  } else if (frame < 355) {
    // Shot 2 (hook_2): Push into a bead's memory — a second bead shatters and winks out
    const t = (frame - 151) / 204;
    cam = {
      pos: [lerp(-2.4, -0.7, t), lerp(3.4, 2.7, t), lerp(3.6, 2.2, t)],
      lookAt: [0, 1.9, -0.6],
      fov: 45,
    };
  } else if (frame < 501) {
    // Shot 3 (world_1): Mom opens the wooden chest of thousands of beads
    const t = (frame - 355) / 146;
    cam = {
      pos: [lerp(-3.2, -1.6, t), lerp(4.6, 4.1, t), lerp(5.6, 4.6, t)],
      lookAt: [0, 2.2, -2.9],
      fov: 49,
    };
  } else if (frame < 667) {
    // Shot 4 (world_2): The funeral — everyone cries beads, Mom stays dry-eyed
    const t = (frame - 501) / 166;
    cam = {
      pos: [lerp(2.8, 1.6, t), lerp(4.4, 4.0, t), lerp(5.4, 4.6, t)],
      lookAt: [0, 3.0, -2.6],
      fov: 49,
    };
  } else if (frame < 843) {
    // Shot 5 (world_3): Sunday — Mom polishes the biggest bead in its locket
    const t = (frame - 667) / 176;
    cam = {
      pos: [lerp(2.2, 1.2, t), lerp(3.6, 3.1, t), lerp(3.6, 2.4, t)],
      lookAt: [0.3, 2.2, -2.1],
      fov: 45,
    };
  } else if (frame < 1031) {
    // Shot 6 (stakes_1): Hospital corridor — Mom strides ahead, calm as glass
    const t = (frame - 843) / 188;
    cam = {
      pos: [lerp(-0.6, 0.6, t), 4.1, lerp(4.4, 3.6, t)],
      lookAt: [lerp(-1.4, -0.2, t), 3.0, -2.2],
      fov: 47,
    };
  } else if (frame < 1210) {
    // Shot 7 (stakes_2): Max alone, staring at the closed chest — heart of glass?
    const t = (frame - 1031) / 179;
    cam = {
      pos: [lerp(-2.2, -1.2, t), lerp(3.8, 3.4, t), lerp(4.6, 3.8, t)],
      lookAt: [0.4, 2.6, -2.2],
      fov: 47,
    };
  } else if (frame < 1394) {
    // Shot 8 (climax_1): Moving day — the chest bursts, beads flood the street
    const t = (frame - 1210) / 184;
    cam = {
      pos: [lerp(-4.6, -2.6, t), lerp(5.2, 4.7, t), lerp(7.2, 6.2, t)],
      lookAt: [0.4, 1.8, -5.6],
      fov: 51,
    };
  } else if (frame < 1603) {
    // Shot 9 (climax_2): Mom sprints past the piles, chasing ONE bead to the drain
    const t = (frame - 1394) / 209;
    const momX = lerp(4.6, -0.6, Math.min(1, t * 1.15));
    cam = {
      pos: [momX + 1.4, 3.9, lerp(2.8, 1.8, t)],
      lookAt: [momX - 0.6, 2.4, -4.6],
      fov: 47,
    };
  } else if (frame < 1829) {
    // Shot 10 (twist_1): ACTIVE SPEAKER — Mom kneels, holding up the giant bead
    const t = (frame - 1603) / 226;
    cam = {
      pos: [lerp(1.1, 0.4, t), lerp(3.8, 3.5, t), lerp(2.6, 1.9, t)],
      lookAt: [0.1, 3.0, -4.4],
      fov: 44,
    };
  } else if (frame < 2064) {
    // Shot 11 (twist_2): ACTIVE SPEAKER — Mom, locket back on, smiling through tears
    const t = (frame - 1829) / 235;
    cam = {
      pos: [lerp(0.8, 0.3, t), 3.6, lerp(1.6, 1.0, t)],
      lookAt: [0, 3.3, -4.4],
      fov: 44,
    };
  } else if (frame < 2233) {
    // Shot 12 (finale_1): The station goodbye — Mom finally cries one bead
    const t = (frame - 2064) / 169;
    cam = {
      pos: [lerp(-2.6, -1.4, t), lerp(4.4, 4.0, t), lerp(4.2, 3.4, t)],
      lookAt: [0.6, 3.0, -3.2],
      fov: 48,
    };
  } else if (frame < 2298) {
    // Shot 13 (finale_2): ACTIVE SPEAKER — Mom places the tiny bead in Max's hand
    const t = (frame - 2233) / 65;
    cam = {
      pos: [lerp(0.7, 0.2, t), lerp(3.1, 2.9, t), lerp(2.2, 1.7, t)],
      lookAt: [0, 2.3, -2.9],
      fov: 44,
    };
  } else {
    // Shot 14 (finale_3): Train window — the smallest bead holds the whole goodbye
    const t = (frame - 2298) / Math.max(1, HEART_OF_GLASS_DURATION - 2298);
    cam = {
      pos: [lerp(1.6, 0.8, t), lerp(4.2, 3.9, t), lerp(3.0, 2.2, t)],
      lookAt: [0.3, 3.4, -2.9],
      fov: 45,
    };
  }

  // Animated values
  const tearBeadY = interpolate(frame, [18, 95], [3.9, 2.15], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shatterBeadX = interpolate(frame, [230, 292], [1.7, 3.1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shatterBeadY = interpolate(frame, [292, 322], [1.72, 0.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shattered = frame >= 322;
  const momRunT = Math.max(0, Math.min(1, ((frame - 1394) / 209) * 1.15));
  const momRunX = lerp(4.6, -0.6, momRunT);
  const momDive = interpolate(frame, [1560, 1595], [0, 0.55], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const locketBeadX = lerp(5.6, 0.1, momRunT);
  const stationTearY = interpolate(frame, [2140, 2200], [3.85, 2.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{backgroundColor: inInterior || atStation ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/a-heart-of-glass.wav')} />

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
            {/* ==================== SHOT 2: INSIDE THE BEAD ==================== */}
            {frame >= 151 && frame < 355 && (
              <>
                <SimpleRoom floorColor="#4a3a2e" wallColor="#6b5a78" />
                <TableProp position={[0, 0, -0.6]} w={6.4} />
                {/* the bead under the camera, a tiny birthday glowing inside it */}
                <GlassBeadProp position={[0, 2.15, -0.6]} radius={0.95} />
                <MiniCakeProp position={[0, 1.85, -0.6]} scale={0.9} />
                {!shattered ? (
                  <GlassBeadProp position={[shatterBeadX, shatterBeadY, -0.4]} radius={0.3} glowColor="#a5d8ff" />
                ) : (
                  <>
                    <mesh position={[3.15, 0.18, -0.3]} rotation={[0.5, 0.4, 0.2]} castShadow>
                      <tetrahedronGeometry args={[0.22]} />
                      <meshStandardMaterial color="#d6ecff" roughness={0.1} transparent opacity={0.7} />
                    </mesh>
                    <mesh position={[3.5, 0.15, -0.7]} rotation={[0.2, 0.9, 0.5]} castShadow>
                      <tetrahedronGeometry args={[0.17]} />
                      <meshStandardMaterial color="#d6ecff" roughness={0.1} transparent opacity={0.7} />
                    </mesh>
                    <mesh position={[2.85, 0.14, -0.85]} rotation={[0.8, 0.2, 0.4]} castShadow>
                      <tetrahedronGeometry args={[0.14]} />
                      <meshStandardMaterial color="#d6ecff" roughness={0.1} transparent opacity={0.7} />
                    </mesh>
                  </>
                )}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-3.6, 0, -1.2]}
                  rotation={[0, 0.55, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 3: THE CHEST OF THOUSANDS ==================== */}
            {frame >= 355 && frame < 501 && (
              <>
                <SimpleRoom floorColor="#5e4630" wallColor="#8a6f8e" warm />
                <BeadChestProp position={[0, 0, -3.1]} openAmount={1} />
                <BeadPileProp position={[0, 1.75, -3.0]} count={30} spread={1.35} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-3.1, 0, -2.7]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.72}
                  position={[2.9, 0, -2.2]}
                  rotation={[0, -0.45, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: THE FUNERAL ==================== */}
            {frame >= 501 && frame < 667 && (
              <>
                <SimpleRoom floorColor="#3d3d46" wallColor="#5a5a66" />
                {/* plain coffin-shaped box on a stand */}
                <mesh position={[0, 1.15, -4.6]} castShadow>
                  <boxGeometry args={[4.4, 1.1, 1.9]} />
                  <NoiseMaterial kind="wood" color="#3b2a1c" repeat={[3, 1]} bumpScale={0.08} roughness={0.75} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="crying"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-3.3, 0, -2.6]}
                />
                <GlassBeadProp position={[-2.45, 1.8, -2.4]} radius={0.2} />
                <GlassBeadProp position={[-3.9, 0.5, -2.2]} radius={0.18} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[0, 0, -2.6]}
                />
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair="Black_Messy_Anime"
                  face="crying"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[3.3, 0, -2.6]}
                />
                <GlassBeadProp position={[2.45, 1.7, -2.4]} radius={0.19} />
              </>
            )}

            {/* ==================== SHOT 5: POLISHING THE LOCKET BEAD ==================== */}
            {frame >= 667 && frame < 843 && (
              <>
                <SimpleRoom floorColor="#6e5138" wallColor="#b09a7a" warm />
                <TableProp position={[0.2, 0, -1.2]} w={3.4} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[0, 0.35, -2.6]}
                />
                <LocketBeadProp position={[0.35, 2.05, -1.85]} radius={0.62} />
                {/* polishing cloth in front of the bead */}
                <mesh position={[-0.55, 1.62, -1.7]} rotation={[0.3, 0.2, 0]} castShadow>
                  <boxGeometry args={[0.7, 0.1, 0.6]} />
                  <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.03} roughness={0.9} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.8}
                  position={[3.7, 0, 0.6]}
                  rotation={[0, -0.6, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: HOSPITAL CORRIDOR ==================== */}
            {frame >= 843 && frame < 1031 && (
              <>
                <SimpleRoom floorColor="#9aa5ad" wallColor="#e8eef2" />
                <IVStandProp position={[-2.2, 0, -3.1]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[lerp(-1.5, -0.3, (frame - 843) / 188), 0, -2.3]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="crying"
                  skinColor="#F2CCA8"
                  pose="idle"
                  scale={0.8}
                  position={[3.0, 0, -2.1]}
                />
                {/* white sling band across little Max's torso */}
                <mesh position={[3.0, 1.85, -1.95]} rotation={[0, 0, 0.5]} castShadow>
                  <boxGeometry args={[1.15, 0.34, 0.6]} />
                  <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.03} roughness={0.85} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Blonde"
                  face="woah"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[-4.9, 0, -2.2]}
                  rotation={[0, 0.4, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 7: THE CLOSED CHEST ==================== */}
            {frame >= 1031 && frame < 1210 && (
              <>
                <SimpleRoom floorColor="#4f3d2c" wallColor="#77644e" />
                <BeadChestProp position={[3.0, 0, -3.6]} openAmount={0} rotY={-0.4} />
                {/* bench Max sits on */}
                <mesh position={[0, 0.55, -1.2]} castShadow receiveShadow>
                  <boxGeometry args={[3.2, 0.35, 1.1]} />
                  <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[0, 0.72, -1.2]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="walk"
                  phaseOffset={1.4}
                  position={[-3.8, 0, -4.1]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
              </>
            )}
          </>
        ) : atStation ? (
          <>
            {/* station platform shell */}
            <mesh position={[0, -0.26, -1]} receiveShadow>
              <boxGeometry args={[36, 0.5, 22]} />
              <NoiseMaterial kind="concrete" color="#6c757d" repeat={[6, 4]} bumpScale={0.06} roughness={0.9} />
            </mesh>
            <ambientLight intensity={0.65} />
            <pointLight position={[0, 8, 4]} color="#ffe3b3" intensity={45} distance={32} />

            {/* ==================== SHOTS 12-13: THE STATION GOODBYE ==================== */}
            {frame >= 2064 && frame < 2298 && (
              <>
                <TrainProp position={[0, 0, -8.6]} />
                {/* Max's suitcase */}
                <group position={[-2.9, 0, -2.6]}>
                  <mesh position={[0, 0.85, 0]} castShadow>
                    <boxGeometry args={[1.1, 1.7, 0.55]} />
                    <NoiseMaterial kind="stucco" color="#704214" repeat={[1, 1]} bumpScale={0.05} roughness={0.7} />
                  </mesh>
                  <mesh position={[0, 1.95, 0]} castShadow>
                    <boxGeometry args={[0.5, 0.14, 0.14]} />
                    <NoiseMaterial kind="metal" color="#495057" metalness={0.6} roughness={0.4} />
                  </mesh>
                </group>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 2233 ? 'crying' : 'happy'}
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-1.5, 0, -3.0]}
                  rotation={[0, 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face={frame < 2233 ? 'crying' : 'happy'}
                  skinColor="#F2CCA8"
                  pose={frame < 2233 ? 'idle' : 'talk'}
                  phaseOffset={0.5}
                  position={[1.5, 0, -3.0]}
                  rotation={[0, -0.3, 0]}
                />
                {frame < 2233 ? (
                  <GlassBeadProp position={[1.15, stationTearY, -2.7]} radius={0.2} glowColor="#a5d8ff" />
                ) : (
                  <GlassBeadProp position={[0, 2.05, -2.75]} radius={0.17} glowColor="#ffd9a0" />
                )}
              </>
            )}

            {/* ==================== SHOT 14: TRAIN WINDOW ==================== */}
            {frame >= 2298 && (
              <>
                <TrainProp position={[0, 0, -5.4]} windowGlow />
                {/* window frame around Max */}
                <mesh position={[0, 4.6, -3.9]} castShadow>
                  <boxGeometry args={[3.4, 0.3, 0.3]} />
                  <NoiseMaterial kind="metal" color="#1d3557" metalness={0.5} roughness={0.4} />
                </mesh>
                <mesh position={[0, 1.6, -3.9]} castShadow>
                  <boxGeometry args={[3.4, 0.3, 0.3]} />
                  <NoiseMaterial kind="metal" color="#1d3557" metalness={0.5} roughness={0.4} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0, 0.4, -4.6]}
                />
                {/* the tiny bead held up to the light, the goodbye glowing inside */}
                <GlassBeadProp position={[0.95, 3.3, -4.2]} radius={0.34} glowColor="#ffd9a0" />
                <group position={[0.95, 3.22, -4.2]} scale={0.16}>
                  <RobloxSeedCharacter
                    outfit="School_Cardigan"
                    hair="Cute_Girl"
                    face="happy"
                    skinColor="#F2CCA8"
                    pose="wave"
                  />
                </group>
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: A TEAR BECOMES GLASS ==================== */}
            {frame < 151 && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="crying"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0.2, -6.0]}
                />
                <GlassBeadProp position={[0.35, tearBeadY, -5.5]} radius={0.24} glowColor="#a5d8ff" />
                {/* her bead pouch, already full of beads */}
                <group position={[1.15, 1.5, -5.8]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.7, 0.9, 0.5]} />
                    <NoiseMaterial kind="stucco" color="#97744f" repeat={[1, 1]} bumpScale={0.05} roughness={0.85} />
                  </mesh>
                  <GlassBeadProp position={[0, 0.55, 0]} radius={0.16} />
                </group>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.5, 0.2, -6.0]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 8: TEN THOUSAND BEADS LIKE RAIN ==================== */}
            {frame >= 1210 && frame < 1394 && (
              <>
                <TruckProp position={[-5.4, 0.2, -7.4]} />
                <BeadChestProp position={[-1.2, 0.9, -6.2]} openAmount={0.85} rotY={0.9} />
                <BeadPileProp position={[1.2, 0.2, -4.4]} count={34} spread={2.6} />
                <BeadPileProp position={[-2.8, 0.2, -3.4]} count={20} spread={1.8} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="shocked"
                  position={[4.1, 0.2, -6.0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[7.3, 0.2, -5.2]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="woah"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.2}
                  position={[-4.4, 0.2, -3.4]}
                />
              </>
            )}

            {/* ==================== SHOT 9: SHE RUNS FOR ONE SINGLE BEAD ==================== */}
            {frame >= 1394 && frame < 1603 && (
              <>
                <BeadPileProp position={[3.4, 0.2, -3.6]} count={18} spread={1.5} />
                <BeadPileProp position={[-3.6, 0.2, -3.2]} count={14} spread={1.3} />
                {/* storm drain grate at the end of her run */}
                <mesh position={[0.1, 0.24, -4.3]} receiveShadow castShadow>
                  <boxGeometry args={[2.2, 0.12, 1.4]} />
                  <NoiseMaterial kind="metal" color="#343a40" repeat={[3, 2]} metalness={0.6} roughness={0.5} />
                </mesh>
                <LocketBeadProp position={[locketBeadX, 0.75, -4.15]} radius={0.55} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose={momDive > 0.2 ? 'shocked' : 'run'}
                  position={[momRunX, 0.2 - momDive * 0.35, -5.2]}
                  rotation={[momDive * 0.7, -Math.PI / 2 + 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="shocked"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-4.6, 0.2, -6.2]}
                  rotation={[0, 0.4, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 10-11: THE NIGHT MAX WAS BORN ==================== */}
            {frame >= 1603 && frame < 2064 && (
              <>
                <BeadPileProp position={[3.6, 0.2, -3.4]} count={16} spread={1.4} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face={frame < 1829 ? 'happy' : 'crying'}
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[0, 0.2, -4.5]}
                />
                {frame < 1829 ? (
                  <>
                    <LocketBeadProp position={[0.35, 2.75, -3.95]} radius={0.8} />
                    {/* the memory inside: a tiny hospital cot in the bead */}
                    <group position={[0.35, 2.6, -3.95]}>
                      <mesh castShadow>
                        <boxGeometry args={[0.85, 0.4, 0.5]} />
                        <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                      </mesh>
                      <mesh position={[0, 0.32, 0]}>
                        <sphereGeometry args={[0.16, 8, 8]} />
                        <meshStandardMaterial color="#f2cca8" roughness={0.6} />
                      </mesh>
                    </group>
                  </>
                ) : (
                  <LocketBeadProp position={[0, 3.15, -4.35]} radius={0.5} />
                )}
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 1980 ? 'shocked' : 'crying'}
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0, 0.2, -1.1]}
                  rotation={[0, Math.PI, 0]}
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
