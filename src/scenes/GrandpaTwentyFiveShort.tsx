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
import cuesData from '../data/grandpa-is-twenty-five-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const GRANDPA_TWENTY_FIVE_DURATION = cuesData.durationInFrames;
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

/**
 * The law device: a standing mirror (physical 3D prop). The aged reflection is a
 * real character standing behind the glass plane, inside the mirror alcove.
 */
const MirrorProp: React.FC<{
  position: [number, number, number];
  w?: number;
  h?: number;
  rotY?: number;
}> = ({position, w = 2.6, h = 6.2, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, h / 2, 0]} castShadow>
      <boxGeometry args={[w + 0.5, h + 0.5, 0.28]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[2, 3]} bumpScale={0.08} roughness={0.75} />
    </mesh>
    <mesh position={[0, h / 2, 0.16]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial
        color="#cfe8ff"
        roughness={0.05}
        metalness={0.35}
        transparent
        opacity={0.38}
      />
    </mesh>
    <mesh position={[0, 0.18, 0.5]} castShadow>
      <boxGeometry args={[w + 0.9, 0.36, 1.1]} />
      <NoiseMaterial kind="wood" color="#3f2712" repeat={[2, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
  </group>
);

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

/** Small tea cup (physical 3D prop) */
const TeaCupProp: React.FC<{position: [number, number, number]; color?: string}> = ({
  position,
  color = '#e03131',
}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.22, 0.16, 0.3, 12]} />
      <NoiseMaterial kind="stucco" color={color} repeat={[1, 1]} bumpScale={0.03} roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.17, 0]}>
      <cylinderGeometry args={[0.19, 0.19, 0.04, 12]} />
      <meshStandardMaterial color="#7a4a21" roughness={0.4} />
    </mesh>
  </group>
);

/** Party balloon on a string (physical 3D prop) */
const BalloonProp: React.FC<{
  position: [number, number, number];
  color: string;
}> = ({position, color}) => {
  const frame = useCurrentFrame();
  const sway = Math.sin(frame * 0.04 + position[0]) * 0.12;
  return (
    <group position={position}>
      <mesh position={[0, -1.6, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 3.2, 6]} />
        <NoiseMaterial kind="stucco" color="#e9ecef" repeat={[1, 1]} bumpScale={0.02} roughness={0.8} />
      </mesh>
      <mesh position={[sway, 0.35, 0]} castShadow>
        <sphereGeometry args={[0.62, 14, 14]} />
        <NoiseMaterial kind="stucco" color={color} repeat={[1, 1]} bumpScale={0.03} roughness={0.45} />
      </mesh>
    </group>
  );
};

/** Plain table (physical 3D prop) */
const TableProp: React.FC<{position: [number, number, number]; w?: number}> = ({
  position,
  w = 4.2,
}) => (
  <group position={position}>
    <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, 0.24, 2.1]} />
      <NoiseMaterial kind="wood" color="#7a4a24" repeat={[3, 2]} bumpScale={0.08} roughness={0.78} />
    </mesh>
    <mesh position={[-w / 2 + 0.3, 0.6, -0.75]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[w / 2 - 0.3, 0.6, -0.75]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[-w / 2 + 0.3, 0.6, 0.75]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[w / 2 - 0.3, 0.6, 0.75]} castShadow>
      <boxGeometry args={[0.3, 1.2, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 1]} bumpScale={0.08} roughness={0.8} />
    </mesh>
  </group>
);

/**
 * 94-second 9:16 3D Roblox Short: "Grandpa Is Twenty-Five"
 * One shot per narration beat; boundaries are the exact beatTimings startFrames
 * from src/data/grandpa-is-twenty-five-cues.json. Reflections live behind mirror glass.
 */
export const GrandpaTwentyFiveShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inInterior =
    (frame >= 110 && frame < 363) ||
    (frame >= 606 && frame < 843) ||
    (frame >= 1048 && frame < 1657) ||
    (frame >= 1657 && frame < 2167) ||
    (frame >= 2167 && frame < 2637);

  let mood: TownMood = 'day';
  if (frame >= 363 && frame < 479) mood = 'golden';
  else if (frame >= 2637) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4.5, 5], lookAt: [0, 3, -6], fov: 48};

  if (frame < 110) {
    // Shot 1 (hook_1): A woman waves at her grandmother-aged reflection in a shop window
    const t = frame / 110;
    cam = {
      pos: [lerp(-0.6, 0.4, t), lerp(4.6, 4.2, t), lerp(6.4, 5.4, t)],
      lookAt: [-0.4, 3.2, -6.6],
      fov: 48,
    };
  } else if (frame < 363) {
    // Shot 2 (hook_2): A man laughs at his young face — his reflection coughs, ancient
    const t = (frame - 110) / 253;
    cam = {
      pos: [lerp(1.8, 1.0, t), lerp(4.2, 3.9, t), lerp(2.6, 1.8, t)],
      lookAt: [0, 3.4, -5.2],
      fov: 46,
    };
  } else if (frame < 479) {
    // Shot 3 (world_1): Grandpa Aldo, 96 and looking 25, wins arm-wrestling two uncles
    const t = (frame - 363) / 116;
    cam = {
      pos: [lerp(-2.4, -1.2, t), lerp(4.6, 4.2, t), lerp(5.6, 4.8, t)],
      lookAt: [0.4, 3.0, -6.0],
      fov: 49,
    };
  } else if (frame < 606) {
    // Shot 4 (world_2): Sports day — Aldo sprints past the puffing grandpas
    const t = (frame - 479) / 127;
    cam = {
      pos: [lerp(-1.2, 0.8, t), 4.5, lerp(6.2, 5.4, t)],
      lookAt: [lerp(-1.6, 1.4, t), 3.2, -6.2],
      fov: 49,
    };
  } else if (frame < 843) {
    // Shot 5 (stakes_1): The barber's mirror, covered — Aldo never looks
    const t = (frame - 606) / 237;
    cam = {
      pos: [lerp(-2.6, -1.4, t), lerp(4.2, 3.9, t), lerp(4.8, 4.0, t)],
      lookAt: [0.2, 3.2, -3.4],
      fov: 47,
    };
  } else if (frame < 1048) {
    // Shot 6 (stakes_2): The selfie — Aldo flinches away from the front camera
    const t = (frame - 843) / 205;
    cam = {
      pos: [lerp(0.8, 0.2, t), lerp(4.2, 3.9, t), lerp(4.6, 3.8, t)],
      lookAt: [-0.2, 3.3, -6.0],
      fov: 46,
    };
  } else if (frame < 1240) {
    // Shot 7 (clues_1): 5 a.m. — Aldo talking to the old man in the bathroom mirror
    const t = (frame - 1048) / 192;
    cam = {
      pos: [lerp(2.6, 1.8, t), lerp(4.0, 3.7, t), lerp(3.4, 2.6, t)],
      lookAt: [0, 3.4, -5.0],
      fov: 46,
    };
  } else if (frame < 1446) {
    // Shot 8 (clues_2): Max at the door, listening — the reflection laughs along inside
    const t = (frame - 1240) / 206;
    cam = {
      pos: [lerp(3.6, 2.8, t), lerp(3.6, 3.3, t), lerp(3.8, 3.0, t)],
      lookAt: [lerp(1.6, 0.2, t), 2.9, -3.6],
      fov: 47,
    };
  } else if (frame < 1657) {
    // Shot 9 (clues_3): Forehead to the glass — the keeper of Grandpa's years
    const t = (frame - 1446) / 211;
    cam = {
      pos: [lerp(1.2, 0.5, t), lerp(3.9, 3.6, t), lerp(1.2, 0.2, t)],
      lookAt: [0, 3.5, -5.2],
      fov: 44,
    };
  } else if (frame < 1915) {
    // Shot 10 (climax_1): The birthday surprise — a giant mirror in gold paper
    const t = (frame - 1657) / 258;
    cam = {
      pos: [lerp(-3.4, -2.0, t), lerp(4.8, 4.4, t), lerp(6.4, 5.6, t)],
      lookAt: [0, 3.4, -4.6],
      fov: 50,
    };
  } else if (frame < 2167) {
    // Shot 11 (climax_2): That morning's mirror — the reflection, 97 and frail
    const t = (frame - 1915) / 252;
    cam = {
      pos: [lerp(1.6, 0.9, t), lerp(3.9, 3.6, t), lerp(2.8, 2.0, t)],
      lookAt: [0, 3.3, -5.2],
      fov: 45,
    };
  } else if (frame < 2366) {
    // Shot 12 (twist_1): Aldo unwraps it himself and greets his best friend
    const t = (frame - 2167) / 199;
    cam = {
      pos: [lerp(-2.2, -1.2, t), lerp(4.4, 4.1, t), lerp(5.2, 4.4, t)],
      lookAt: [0, 3.4, -4.8],
      fov: 48,
    };
  } else if (frame < 2440) {
    // Shot 13 (twist_2): ACTIVE SPEAKER — Grandpa, palm to the glass
    const t = (frame - 2366) / 74;
    cam = {
      pos: [lerp(0.9, 0.4, t), 3.8, lerp(0.2, -0.4, t)],
      lookAt: [0, 3.5, -5.0],
      fov: 44,
    };
  } else if (frame < 2637) {
    // Shot 14 (finale_1): The reflection sleeps — Grandpa wakes up ninety-seven
    const t = (frame - 2440) / 197;
    cam = {
      pos: [lerp(2.8, 0.6, t), lerp(4.2, 3.9, t), lerp(4.6, 4.2, t)],
      lookAt: [lerp(2.4, -1.2, t), 3.1, lerp(-4.8, -3.2, t)],
      fov: 48,
    };
  } else {
    // Shot 15 (finale_2): The parents' race — last place, loudest cheers
    const t = (frame - 2637) / Math.max(1, GRANDPA_TWENTY_FIVE_DURATION - 2637);
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(4.6, 4.3, t), lerp(6.4, 5.6, t)],
      lookAt: [lerp(-1.8, 1.2, t), 3.1, -6.2],
      fov: 49,
    };
  }

  // Animated values
  const aldoRunX = lerp(-3.2, 2.4, Math.max(0, Math.min(1, (frame - 479) / 127)));
  const grandpa1X = lerp(-5.7, -0.8, Math.max(0, Math.min(1, (frame - 479) / 127)));
  const grandpa2X = lerp(-6.7, -1.6, Math.max(0, Math.min(1, (frame - 479) / 127)));
  const flinchT = interpolate(frame, [948, 990], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const reflectionAlive = frame < 2545;
  const nodAngle = Math.sin(frame * 0.05) * 0.07;
  const paperFall = interpolate(frame, [2195, 2260], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const oldAldoRunX = lerp(-3.6, 1.8, Math.max(0, Math.min(1, (frame - 2637) / 204)));
  const coughTilt = frame >= 300 && frame < 340 ? Math.sin((frame - 300) * 0.55) * 0.09 : 0;

  const reflectionFace: FaceId =
    frame < 363 ? 'tired' : frame < 1657 ? 'calmSmile' : 'happy';
  const aldoPartyFace: FaceId = frame < 1850 ? 'happy' : 'simple';
  const aldoGardenFace: FaceId = frame < 948 ? 'calmSmile' : 'crying';
  const aldoGardenPose: PoseName = 'idle';

  return (
    <AbsoluteFill style={{backgroundColor: inInterior ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/grandpa-is-twenty-five.wav')} />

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
            {/* ==================== SHOT 2: THE ANCIENT REFLECTION ==================== */}
            {frame >= 110 && frame < 363 && (
              <>
                <SimpleRoom floorColor="#5e4630" wallColor="#7a6a8a" />
                <MirrorProp position={[0, 0, -5.6]} w={2.8} h={6.4} />
                {/* the ancient reflection, behind the glass */}
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face={frame < 322 ? 'tired' : 'closedSmile'}
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0, -6.9]}
                  rotation={[coughTilt, Math.PI, 0]}
                />
                {/* crack of light along the mirror's edge as his eyes close */}
                {frame >= 330 && (
                  <mesh position={[1.62, 3.2, -5.4]}>
                    <boxGeometry args={[0.07, 6.2, 0.07]} />
                    <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2.4} />
                  </mesh>
                )}
                <RobloxSeedCharacter
                  outfit="Casual_GreyHoodie"
                  hair="Bacon_Brown"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[0, 0, -3.3]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="simple"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[3.6, 0, -2.8]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 5: THE COVERED MIRROR ==================== */}
            {frame >= 606 && frame < 843 && (
              <>
                <SimpleRoom floorColor="#4f3d2c" wallColor="#6e5a78" warm />
                <MirrorProp position={[0.4, 0, -5.4]} w={2.4} h={5.6} />
                {/* the towel draped over the mirror */}
                <mesh position={[0.4, 3.6, -5.15]} castShadow>
                  <boxGeometry args={[3.0, 4.6, 0.18]} />
                  <NoiseMaterial kind="stucco" color="#f1f3f5" repeat={[2, 3]} bumpScale={0.05} roughness={0.95} />
                </mesh>
                {/* barber chair */}
                <mesh position={[0, 0.9, -2.6]} castShadow>
                  <cylinderGeometry args={[0.95, 1.1, 0.5, 14]} />
                  <NoiseMaterial kind="stucco" color="#862e9c" repeat={[2, 1]} bumpScale={0.05} roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.35, -2.6]} castShadow>
                  <cylinderGeometry args={[0.18, 0.5, 0.7, 10]} />
                  <NoiseMaterial kind="metal" color="#868e96" metalness={0.65} roughness={0.35} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face="calmSmile"
                  skinColor="#F2CCA8"
                  pose="sit"
                  position={[0, 1.15, -2.6]}
                />
                <RobloxSeedCharacter
                  outfit="Waiter_Vest"
                  hair="Black_Messy_Anime"
                  face="simple"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[3.2, 0, -2.6]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Bacon_Brown"
                  face="smug"
                  skinColor="#F5DEC9"
                  pose="talk"
                  phaseOffset={1.2}
                  position={[-3.4, 0, -2.3]}
                  rotation={[0, 0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 7-9: THE BATHROOM MIRROR, 5 A.M. ==================== */}
            {frame >= 1048 && frame < 1657 && (
              <>
                <SimpleRoom floorColor="#37424e" wallColor="#54626e" />
                <pointLight position={[0, 6.4, -3]} color="#ffd9a0" intensity={20} distance={13} />
                <MirrorProp position={[frame >= 1240 && frame < 1446 ? -1.6 : 0, 0, -5.5]} w={2.7} h={6.2} />
                {/* sink counter with two cups of tea — one on each side of the glass */}
                <mesh position={[frame >= 1240 && frame < 1446 ? -1.6 : 0, 0.75, -4.5]} castShadow>
                  <boxGeometry args={[3.6, 1.5, 1.1]} />
                  <NoiseMaterial kind="stucco" color="#dee2e6" repeat={[2, 1]} bumpScale={0.04} roughness={0.6} />
                </mesh>
                <TeaCupProp position={[frame >= 1240 && frame < 1446 ? -2.4 : -0.8, 1.68, -4.5]} />
                <TeaCupProp position={[frame >= 1240 && frame < 1446 ? -0.8 : 0.8, 1.68, -4.5]} color="#1971c2" />
                {/* the old reflection, behind the glass */}
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face={frame < 1240 ? 'calmSmile' : frame < 1446 ? 'laugh' : 'calmSmile'}
                  skinColor="#F5DEC9"
                  pose={frame < 1240 ? 'talk' : 'idle'}
                  position={[frame >= 1240 && frame < 1446 ? -1.6 : 0, 0, -6.85]}
                  rotation={[nodAngle, Math.PI, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face={frame < 1446 ? 'happy' : 'calmSmile'}
                  skinColor="#F2CCA8"
                  pose="talk"
                  position={[frame >= 1240 && frame < 1446 ? -1.6 : 0, 0, frame >= 1446 ? -4.15 : -3.55]}
                />
                {/* Max listening at the door (shots 7-9) */}
                {frame < 1240 ? (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="woah"
                    skinColor="#F2CCA8"
                    pose="idle"
                    position={[4.4, 0, -2.0]}
                    rotation={[0, -0.6, 0]}
                  />
                ) : frame < 1446 ? (
                  <>
                    {/* the bathroom door, a line of light beneath it */}
                    <mesh position={[2.6, 3.1, -3.4]} castShadow>
                      <boxGeometry args={[0.25, 6.2, 2.4]} />
                      <NoiseMaterial kind="wood" color="#5b3416" repeat={[1, 3]} bumpScale={0.08} roughness={0.8} />
                    </mesh>
                    <mesh position={[2.6, 0.1, -3.4]}>
                      <boxGeometry args={[0.3, 0.09, 2.4]} />
                      <meshStandardMaterial color="#ffd9a0" emissive="#ffb35c" emissiveIntensity={2} />
                    </mesh>
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="woah"
                      skinColor="#F2CCA8"
                      pose="sit"
                      scale={0.85}
                      position={[3.1, 0, -1.5]}
                      rotation={[0, -Math.PI / 2 + 0.3, 0]}
                    />
                  </>
                ) : (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="calmSmile"
                    skinColor="#F2CCA8"
                    pose="idle"
                    position={[4.3, 0, -2.4]}
                    rotation={[0, -0.6, 0]}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 10: THE GOLD-WRAPPED MIRROR ==================== */}
            {frame >= 1657 && frame < 1915 && (
              <>
                <SimpleRoom floorColor="#6e4525" wallColor="#a87f52" warm />
                {/* the giant mirror, still wrapped in gold paper on its trolley */}
                <group position={[0, 0, -5.0]}>
                  <mesh position={[0, 3.3, 0]} castShadow>
                    <boxGeometry args={[3.6, 6.6, 0.5]} />
                    <NoiseMaterial kind="stucco" color="#e8b923" repeat={[2, 3]} bumpScale={0.05} roughness={0.5} />
                  </mesh>
                  <mesh position={[0, 3.3, 0.28]} castShadow>
                    <boxGeometry args={[0.35, 6.6, 0.06]} />
                    <NoiseMaterial kind="stucco" color="#c2255c" repeat={[1, 6]} bumpScale={0.04} roughness={0.6} />
                  </mesh>
                  <mesh position={[0, 6.85, 0]} castShadow>
                    <sphereGeometry args={[0.42, 10, 10]} />
                    <NoiseMaterial kind="stucco" color="#c2255c" repeat={[1, 1]} bumpScale={0.04} roughness={0.6} />
                  </mesh>
                  {[-1.2, 1.2].map((cx, i) => (
                    <mesh key={i} position={[cx, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.3, 0.3, 0.25, 12]} />
                      <NoiseMaterial kind="metal" color="#343a40" metalness={0.5} roughness={0.5} />
                    </mesh>
                  ))}
                </group>
                <BalloonProp position={[-3.9, 4.4, -3.4]} color="#e03131" />
                <BalloonProp position={[4.1, 4.6, -3.6]} color="#1971c2" />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="wave"
                  position={[-3.4, 0, -3.2]}
                  rotation={[0, 0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face={aldoPartyFace}
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[3.2, 0, -3.6]}
                  rotation={[0, -0.4, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="scared"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0, 0, -0.4]}
                />
              </>
            )}

            {/* ==================== SHOT 11: NINETY-SEVEN, WRAPPED IN A BLANKET ==================== */}
            {frame >= 1915 && frame < 2167 && (
              <>
                <SimpleRoom floorColor="#37424e" wallColor="#54626e" />
                <pointLight position={[0, 6.4, -3]} color="#ffd9a0" intensity={18} distance={12} />
                <MirrorProp position={[0, 0, -5.5]} w={2.7} h={6.2} />
                {/* the frail reflection with a blanket over his shoulders */}
                <mesh position={[0, 3.1, -6.8]} castShadow>
                  <boxGeometry args={[1.7, 1.5, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#a63d40" repeat={[2, 2]} bumpScale={0.06} roughness={0.9} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[0, 0, -6.85]}
                  rotation={[0, Math.PI, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face="tired"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[0, 0, -3.55]}
                />
              </>
            )}

            {/* ==================== SHOTS 12-13: HE UNWRAPS IT HIMSELF ==================== */}
            {frame >= 2167 && frame < 2440 && (
              <>
                <SimpleRoom floorColor="#6e4525" wallColor="#a87f52" warm />
                <MirrorProp position={[0, 0, -5.5]} w={3.1} h={6.6} />
                {/* fallen gold wrapping panels */}
                <mesh position={[-2.3, 0.25, -4.2]} rotation={[paperFall * 0.4, 0.3, paperFall * 0.9]} castShadow>
                  <boxGeometry args={[1.8, 3.4, 0.12]} />
                  <NoiseMaterial kind="stucco" color="#e8b923" repeat={[1, 2]} bumpScale={0.05} roughness={0.5} />
                </mesh>
                <mesh position={[2.4, 0.2, -4.0]} rotation={[-paperFall * 0.3, -0.4, -paperFall * 1.1]} castShadow>
                  <boxGeometry args={[1.7, 3.1, 0.12]} />
                  <NoiseMaterial kind="stucco" color="#e8b923" repeat={[1, 2]} bumpScale={0.05} roughness={0.5} />
                </mesh>
                {/* the old reflection raising a trembling hand */}
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face={reflectionFace}
                  skinColor="#F5DEC9"
                  pose={frame < 2366 ? 'wave' : 'point'}
                  position={[0, 0, -6.9]}
                  rotation={[0, Math.PI, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face={frame < 2366 ? 'bigSmile' : 'happy'}
                  skinColor="#F2CCA8"
                  pose={frame < 2366 ? 'talk' : 'point'}
                  position={[0, 0, frame < 2366 ? -3.6 : -4.05]}
                />
                {frame < 2366 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="School_Blazer_Girl"
                      hair="Cute_Girl"
                      face="woah"
                      skinColor="#E6B891"
                      pose="idle"
                      position={[-3.5, 0, -3.2]}
                      rotation={[0, 0.4, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="woah"
                      skinColor="#F2CCA8"
                      pose="idle"
                      phaseOffset={0.6}
                      position={[3.5, 0, -3.2]}
                      rotation={[0, -0.4, 0]}
                    />
                  </>
                )}
              </>
            )}

            {/* ==================== SHOT 14: HE WAKES UP NINETY-SEVEN ==================== */}
            {frame >= 2440 && frame < 2637 && (
              <>
                <SimpleRoom
                  floorColor="#5e4630"
                  wallColor={frame < 2545 ? '#4a4458' : '#c9a878'}
                  warm={frame >= 2545}
                />
                <MirrorProp position={[3.1, 0, -5.5]} w={2.2} h={5.6} />
                {reflectionAlive && (
                  <RobloxSeedCharacter
                    outfit="Dark_Suit_Jacket"
                    hair={null}
                    face="closedSmile"
                    skinColor="#F5DEC9"
                    pose="idle"
                    position={[3.1, 0, -6.8]}
                    rotation={[0, Math.PI, 0]}
                  />
                )}
                <TableProp position={[-1.6, 0, -2.2]} w={4.4} />
                <TeaCupProp position={[-2.4, 1.6, -2.2]} color="#1971c2" />
                {/* old Aldo at the breakfast table, white-haired at last */}
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="sit"
                  position={[-1.6, 0.35, -3.6]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="shocked"
                  skinColor="#E6B891"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[1.9, 0, -3.1]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[-1.7, 0, 0.4]}
                  rotation={[0, 0.2, 0]}
                />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOT 1: YOUR REFLECTION AGES FOR YOU ==================== */}
            {frame < 110 && (
              <>
                {/* shop window glass */}
                <mesh position={[-1.7, 3.4, -7.3]} castShadow>
                  <boxGeometry args={[3.4, 5.6, 0.25]} />
                  <NoiseMaterial kind="metal" color="#495057" metalness={0.5} roughness={0.4} />
                </mesh>
                <mesh position={[-1.7, 3.4, -7.15]}>
                  <planeGeometry args={[3.0, 5.2]} />
                  <meshStandardMaterial color="#cfe8ff" roughness={0.05} metalness={0.35} transparent opacity={0.38} />
                </mesh>
                {/* her grandmother-aged reflection behind the glass */}
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[-1.7, 0.2, -8.7]}
                  rotation={[0, Math.PI, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="wave"
                  phaseOffset={0.5}
                  position={[-1.7, 0.2, -6.0]}
                />
                {/* puddle at Max's feet */}
                <mesh position={[2.4, 0.23, -4.6]} rotation={[-Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.95, 18]} />
                  <meshStandardMaterial color="#74c0fc" roughness={0.08} metalness={0.4} transparent opacity={0.75} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="woah"
                  skinColor="#F2CCA8"
                  pose="idle"
                  position={[2.4, 0.2, -6.0]}
                  rotation={[0.25, -0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 3: NINETY-SIX, LOOKING TWENTY-FIVE ==================== */}
            {frame >= 363 && frame < 479 && (
              <>
                <TableProp position={[0.2, 0.2, -5.2]} w={3.6} />
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[-1.8, 0.2, -6.1]}
                  rotation={[0, 0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#F5DEC9"
                  pose="point"
                  phaseOffset={0.6}
                  position={[2.2, 0.2, -6.1]}
                  rotation={[0, -0.5, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="wave"
                  phaseOffset={1.1}
                  position={[5.5, 0.2, -6.0]}
                  rotation={[0, -0.3, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: THE PARENTS' RACE, EVERY YEAR ==================== */}
            {frame >= 479 && frame < 606 && (
              <>
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="run"
                  position={[aldoRunX, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.2, 0]}
                />
                {/* his winner's medal, bouncing on its ribbon */}
                <mesh position={[aldoRunX + 0.15, 3.15, -5.55]} rotation={[0.3, 0, 0]} castShadow>
                  <torusGeometry args={[0.3, 0.09, 8, 16]} />
                  <NoiseMaterial kind="metal" color="#ffd43b" metalness={0.85} roughness={0.22} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="run"
                  phaseOffset={0.7}
                  position={[grandpa1X, 0.2, -8.6]}
                  rotation={[0, Math.PI / 2 - 0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Blonde_Bob"
                  face="tired"
                  skinColor="#E6B891"
                  pose="run"
                  phaseOffset={1.4}
                  position={[grandpa2X, 0.2, -4.0]}
                  rotation={[0, Math.PI / 2 - 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="wave"
                  position={[5.9, 0.2, -3.4]}
                  rotation={[0, -0.5, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 6: THE SELFIE HE COULD NOT TAKE ==================== */}
            {frame >= 843 && frame < 1048 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={frame < 980 ? 'happy' : 'crying'}
                  skinColor="#F2CCA8"
                  pose="point"
                  position={[-2.1, 0.2, -6.0]}
                  rotation={[0, 0.55, 0]}
                />
                {/* Max's phone, held up between them */}
                <group position={[-1.05, 2.95, -5.55]} rotation={[0, 0.55, 0]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.62, 1.05, 0.09]} />
                    <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0, 0.06]}>
                    <planeGeometry args={[0.5, 0.9]} />
                    <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={0.5} roughness={0.2} />
                  </mesh>
                </group>
                <RobloxSeedCharacter
                  outfit="Teacher_Suspenders"
                  hair="Black_Messy_Anime"
                  face={aldoGardenFace}
                  skinColor="#F2CCA8"
                  pose={aldoGardenPose}
                  position={[1.6, 0.2, -6.0]}
                  rotation={[0, lerp(-0.3, -1.35, flinchT), 0]}
                />
              </>
            )}

            {/* ==================== SHOT 15: LAST PLACE, LOUDEST CHEERS ==================== */}
            {frame >= 2637 && (
              <>
                {/* finish line stripe and posts */}
                <mesh position={[3.4, 0.24, -6.2]} receiveShadow>
                  <boxGeometry args={[0.7, 0.06, 7.5]} />
                  <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 6]} bumpScale={0.03} roughness={0.7} />
                </mesh>
                <mesh position={[3.4, 2.6, -9.6]} castShadow>
                  <cylinderGeometry args={[0.12, 0.12, 5.2, 8]} />
                  <NoiseMaterial kind="metal" color="#e03131" metalness={0.4} roughness={0.5} />
                </mesh>
                <mesh position={[3.4, 2.6, -2.8]} castShadow>
                  <cylinderGeometry args={[0.12, 0.12, 5.2, 8]} />
                  <NoiseMaterial kind="metal" color="#e03131" metalness={0.4} roughness={0.5} />
                </mesh>
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair={null}
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="walk"
                  position={[oldAldoRunX, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.2, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="laugh"
                  skinColor="#F2CCA8"
                  pose="run"
                  phaseOffset={0.6}
                  position={[oldAldoRunX + 3.3, 0.2, -6.2]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="laugh"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={1.0}
                  position={[-4.2, 0.2, -9.8]}
                />
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={1.5}
                  position={[4.6, 0.2, -9.8]}
                  rotation={[0, -0.2, 0]}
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
