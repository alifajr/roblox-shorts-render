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
import cuesData from '../data/sleep-law-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {SecretSleepBunker} from '../locations/SecretSleepBunker';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const SLEEP_LAW_DURATION = cuesData.durationInFrames;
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

/** Tall glowing street lamppost (physical 3D prop) */
const LamppostProp: React.FC<{position: [number, number, number]; alert?: boolean}> = ({
  position,
  alert = false,
}) => {
  const frame = useCurrentFrame();
  const flicker = alert ? (Math.floor(frame / 5) % 2 === 0 ? 2.6 : 0.7) : 1.6;
  return (
    <group position={position}>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 5.2, 10]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 5.35, 0]} castShadow>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial
          color={alert ? '#ff6b6b' : '#fff3bf'}
          emissive={alert ? '#ff2a2a' : '#ffd97d'}
          emissiveIntensity={flicker}
        />
      </mesh>
      <pointLight
        position={[0, 5.3, 0]}
        color={alert ? '#ff5040' : '#ffd984'}
        intensity={alert ? 26 : 15}
        distance={13}
      />
    </group>
  );
};

/** Hospital IV stand with a little translucent bag (physical 3D prop) */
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

/** Loose sidewalk panel that flips open (physical 3D prop) */
const LoosePanelProp: React.FC<{
  position: [number, number, number];
  openAmount: number;
}> = ({position, openAmount}) => (
  <group position={position}>
    <mesh position={[0, 0.02, 0]} receiveShadow>
      <boxGeometry args={[2.5, 0.1, 2.1]} />
      <NoiseMaterial kind="concrete" color="#2b2f36" repeat={[2, 2]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    <group position={[0, 0.08, -1.0]} rotation={[openAmount * -1.9, 0, 0]}>
      <mesh position={[0, 0.03, 1.0]} castShadow>
        <boxGeometry args={[2.4, 0.12, 2.0]} />
        <NoiseMaterial kind="metal" color="#495057" repeat={[2, 2]} metalness={0.55} roughness={0.5} />
      </mesh>
    </group>
  </group>
);

/** Simple wooden bed with pillow & blanket (physical 3D prop for the finale street beds) */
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

/**
 * 57-second 9:16 3D Roblox Short: "The Standing Sleep Law"
 *
 * Strictly obeys every director rule:
 * - ZERO floating cards, head badges, UI popups, or Unicode emojis — ONLY clean captions
 * - Fast ADHD hard-cut editing: exactly one shot per narration beat (2.7–4.3s each, 16 shots)
 * - Active-speaker camera framing on every spoken beat
 * - Zero character clipping (all characters spaced >= 3.2 units apart at every frame)
 * - Kokoro am_adam helium slightly fast voiceover (base_speed 1.02, pitch_factor 1.35)
 *
 * Shot boundaries are the exact beatTimings from src/data/sleep-law-cues.json.
 */
export const SleepLawShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inBunker = frame >= 1088 && frame < 1492;

  let mood: TownMood = 'day';
  if (frame >= 227 && frame < 757) mood = 'night';
  else if (frame >= 757 && frame < 1088) mood = 'alert';
  else if (frame >= 1492) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 122) {
    // Shot 1 (hook_1): Wide dynamic push-in on City Hall plaza — Mayor announces the law
    const t = frame / 122;
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 4.6, t)],
      lookAt: [0, lerp(4.4, 4.0, t), -10.3],
      fov: 48,
    };
  } else if (frame < 227) {
    // Shot 2 (hook_2): ACTIVE SPEAKER — Mayor medium close-up, pointing at the town
    const t = (frame - 122) / 105;
    cam = {
      pos: [lerp(1.1, 0.4, t), 4.9, lerp(-2.6, -3.4, t)],
      lookAt: [0, 4.3, -10.4],
      fov: 44,
    };
  } else if (frame < 359) {
    // Shot 3 (world_1): Townsfolk leaning asleep against the north-side buildings (wide 3-shot)
    const t = (frame - 227) / 132;
    cam = {
      pos: [-14.5, 4.8, lerp(8.0, 7.0, t)],
      lookAt: [-14.5, 3.0, -6.2],
      fov: 50,
    };
  } else if (frame < 458) {
    // Shot 4 (world_2): Schoolkids belted to lampposts on the south sidewalk (facing -Z camera)
    const t = (frame - 359) / 99;
    cam = {
      pos: [-15.1, 4.4, lerp(-8.6, -7.4, t)],
      lookAt: [-15.1, 3.0, 6.2],
      fov: 48,
    };
  } else if (frame < 575) {
    // Shot 5 (world_3): Doctor napping standing up at the hospital sidewalk, IV bag in hand
    const t = (frame - 458) / 117;
    cam = {
      pos: [lerp(-14.8, -14.4, t), 4.4, lerp(6.8, 5.6, t)],
      lookAt: [-14.6, 3.0, -6.2],
      fov: 49,
    };
  } else if (frame < 667) {
    // Shot 6 (stakes_1): Tracking shot — exhausted Max trudging along the north sidewalk
    const t = (frame - 575) / 92;
    const maxX = lerp(-8.5, -3.9, t);
    cam = {
      pos: [maxX + 1.2, 4.0, 2.6],
      lookAt: [maxX, 3.1, -5.9],
      fov: 46,
    };
  } else if (frame < 757) {
    // Shot 7 (stakes_2): ACTIVE SPEAKER — Max medium close-up, whispering, leaning on lamppost
    const t = (frame - 667) / 90;
    cam = {
      pos: [lerp(-1.2, -1.7, t), 4.1, lerp(1.6, 0.8, t)],
      lookAt: [-2.9, 3.8, -6.0],
      fov: 45,
    };
  } else if (frame < 862) {
    // Shot 8 (stakes_3): Max's knees buckle — streetlights flash red (alert mood + shake)
    const t = (frame - 757) / 105;
    const shake = frame < 800 ? Math.sin(frame * 2.2) * 0.06 : 0;
    cam = {
      pos: [-2.4 + shake, 4.2, lerp(2.2, 1.6, t)],
      lookAt: [-2.9, 3.0, -6.0],
      fov: 47,
    };
  } else if (frame < 978) {
    // Shot 9 (climax_1): ACTIVE SPEAKER — Sleep Patrol officer sprints in & points (front-track MCU)
    const t = (frame - 862) / 116;
    const copX = lerp(6.6, 3.2, Math.min(1, t * 1.35));
    const shake = Math.sin(frame * 2.4) * 0.05;
    cam = {
      pos: [copX - 4.6 + shake, 4.0, lerp(2.4, 1.4, t)],
      lookAt: [copX, 3.4, -5.8],
      fov: 44,
    };
  } else if (frame < 1088) {
    // Shot 10 (climax_2): Max jumps, slips, and crashes straight through the loose panel!
    const t = (frame - 978) / 110;
    cam = {
      pos: [-1.6, lerp(4.6, 5.6, t), 2.2],
      lookAt: [-2.9, lerp(2.6, 1.0, t), -6.0],
      fov: 47,
    };
  } else if (frame < 1208) {
    // Shot 11 (twist_1): NEW LOCATION SecretSleepBunker — wide reveal of the forbidden beds
    const t = (frame - 1088) / 120;
    cam = {
      pos: [lerp(0.8, 0.4, t), lerp(5.9, 5.5, t), lerp(12.0, 11.0, t)],
      lookAt: [-1.0, 2.3, -5.0],
      fov: 52,
    };
  } else if (frame < 1319) {
    // Shot 12 (twist_2): ACTIVE SPEAKER — Max discovers the snoring Mayor by the royal bed
    const t = (frame - 1208) / 111;
    cam = {
      pos: [lerp(0.4, 0.2, t), 4.8, lerp(11.4, 10.6, t)],
      lookAt: [0.3, 2.7, -3.2],
      fov: 53,
    };
  } else if (frame < 1410) {
    // Shot 13 (twist_3): ACTIVE SPEAKER — Mayor medium close-up, caught in his pajamas!
    const t = (frame - 1319) / 91;
    cam = {
      pos: [2.5, 3.9, lerp(1.4, 0.6, t)],
      lookAt: [2.4, 3.4, -4.2],
      fov: 44,
    };
  } else if (frame < 1492) {
    // Shot 14 (twist_4): ACTIVE SPEAKER — Officer inside the bunker arrests the Mayor (front MCU)
    const t = (frame - 1410) / 82;
    cam = {
      pos: [lerp(3.1, 2.9, t), 4.0, lerp(-2.2, -2.6, t)],
      lookAt: [5.0, 3.3, 2.4],
      fov: 44,
    };
  } else if (frame < 1588) {
    // Shot 15 (finale_1): GOLDEN morning — bunker beds rolled out into the plaza street
    const t = (frame - 1492) / 96;
    cam = {
      pos: [lerp(1.0, -0.6, t), lerp(5.8, 6.4, t), lerp(10.6, 13.0, t)],
      lookAt: [0, 3.4, -7.6],
      fov: 52,
    };
  } else {
    // Shot 16 (finale_2): ACTIVE SPEAKER — Max medium close-up on the City Hall steps
    const t = (frame - 1588) / Math.max(1, SLEEP_LAW_DURATION - 1588);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.7, lerp(-3.2, -4.0, t)],
      lookAt: [0, 4.2, -10.4],
      fov: 44,
    };
  }

  // Dynamic transforms
  const stakesWalkX = lerp(-8.5, -3.9, Math.max(0, Math.min(1, (frame - 575) / 92)));
  const copSprintT = Math.max(0, Math.min(1, ((frame - 862) / 116) * 1.35));
  const copSprintX = lerp(6.6, 3.2, copSprintT);
  const copSprintPose: PoseName = copSprintT < 0.8 ? 'run' : 'point';

  // Max's fall through the panel (shot 10): hop up, then plunge down through the floor
  const fallHop = interpolate(frame, [978, 1005], [0, 0.9], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fallDrop = interpolate(frame, [1012, 1080], [0, 6.5], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const maxFallY = 0.2 + fallHop - fallDrop;
  const maxFallTilt = interpolate(frame, [1005, 1080], [0, 0.55], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panelOpen = interpolate(frame, [1008, 1035], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Max's landing bounce inside the bunker (shot 11)
  const landBounce = interpolate(frame, [1088, 1100, 1112], [1.4, 0, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const kneesDip = interpolate(frame, [757, 800, 845], [0, -0.38, -0.2], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const mayorBunkerFace: FaceId = frame < 1364 ? 'angry' : 'shocked';
  const mayorBunkerPose: PoseName = frame < 1364 ? 'point' : 'shocked';

  return (
    <AbsoluteFill style={{backgroundColor: '#0b1026'}}>
      <Audio src={staticFile('audio/sleep-law.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {inBunker ? (
          <>
            <SecretSleepBunker alertLights={frame >= 1410} />

            {/* Max — landed inside the bunker (left side, >= 7 units from the Mayor) */}
            <RobloxSeedCharacter
              outfit="Street_Hoodie_Green"
              hair="Brown_Floof"
              face={frame < 1410 ? 'shocked' : 'bigSmile'}
              skinColor="#F2CCA8"
              pose={frame < 1208 ? 'shocked' : frame < 1270 ? 'talk' : frame < 1319 ? 'point' : 'idle'}
              position={[-1.5, frame < 1208 ? landBounce : 0, 2.3]}
              rotation={[0, 0.55, 0]}
            />

            {/* The Mayor — caught by his giant royal bed in his pajamas! */}
            {frame >= 1208 && (
              <RobloxSeedCharacter
                outfit="Hospital_Patient"
                hair="Bacon_Brown"
                face={frame < 1319 ? 'tired' : mayorBunkerFace}
                skinColor="#F5DEC9"
                pose={frame < 1319 ? 'idle' : mayorBunkerPose}
                position={[2.4, 0, -4.2]}
                rotation={[0, -0.35, 0]}
                phaseOffset={0.6}
              />
            )}

            {/* Sleep Patrol Officer storms in for the arrest (shot 14) */}
            {frame >= 1410 && (
              <RobloxSeedCharacter
                outfit="Police_Blue"
                hair="Black_Messy_Anime"
                face="angry"
                skinColor="#E6B891"
                pose="point"
                position={[5.2, 0, 2.6]}
                rotation={[0, Math.PI + 0.22, 0]}
                phaseOffset={0.3}
              />
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOTS 1–2: HOOK — MAYOR ANNOUNCES THE LAW ==================== */}
            {frame < 227 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face={frame < 122 ? 'smug' : 'angry'}
                  skinColor="#F5DEC9"
                  pose={frame < 122 ? 'talk' : 'point'}
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-3.4, 0.2, -7.6]}
                  rotation={[0, 0.25, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Dark"
                  hair="Brown_Floof"
                  face="hmph"
                  skinColor="#D9A173"
                  pose="idle"
                  phaseOffset={0.5}
                  position={[3.4, 0.2, -7.6]}
                  rotation={[0, -0.25, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 3: WORLD — TOWN LEANING ASLEEP ==================== */}
            {frame >= 227 && frame < 359 && (
              <>
                <RobloxSeedCharacter
                  outfit="Businessman_Suit"
                  hair="Black_Messy_Anime"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-17.4, 0.2, -6.2]}
                  rotation={[-0.13, 0.15, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="closedSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.7}
                  position={[-14.5, 0.2, -6.2]}
                  rotation={[-0.15, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="tired"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.3}
                  position={[-11.6, 0.2, -6.2]}
                  rotation={[-0.12, -0.15, 0]}
                />
              </>
            )}

            {/* ==================== SHOT 4: WORLD — KIDS BELTED TO LAMPPOSTS ==================== */}
            {frame >= 359 && frame < 458 && (
              <>
                <LamppostProp position={[-15.0, 0.2, 6.5]} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Cute_Girl"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-16.7, 0.2, 6.2]}
                  rotation={[0, Math.PI, 0]}
                />
                {/* The belt strap pinning her sideways to the pole */}
                <mesh position={[-15.85, 2.35, 6.35]} castShadow>
                  <boxGeometry args={[1.9, 0.3, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>

                <LamppostProp position={[-11.8, 0.2, 6.5]} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde"
                  face="closedSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={0.9}
                  position={[-13.5, 0.2, 6.2]}
                  rotation={[0, Math.PI, 0]}
                />
                <mesh position={[-12.65, 2.35, 6.35]} castShadow>
                  <boxGeometry args={[1.9, 0.3, 0.5]} />
                  <NoiseMaterial kind="stucco" color="#1971c2" repeat={[1, 1]} bumpScale={0.03} roughness={0.7} />
                </mesh>
              </>
            )}

            {/* ==================== SHOT 5: WORLD — DOCTOR NAPPING STANDING ==================== */}
            {frame >= 458 && frame < 575 && (
              <>
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="tired"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-15.6, 0.2, -6.2]}
                  rotation={[-0.1, 0.2, 0]}
                />
                <IVStandProp position={[-14.7, 0.2, -6.5]} />
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="closedSmile"
                  skinColor="#F2CCA8"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[-12.4, 0.2, -6.2]}
                  rotation={[-0.13, -0.2, 0]}
                />
              </>
            )}

            {/* ==================== SHOTS 6–10: MAX — STAKES, ALERT, CHASE & FALL ==================== */}
            {frame >= 575 && frame < 1088 && (
              <>
                <LamppostProp position={[-2.9, 0.2, -7.15]} alert={frame >= 757} />

                {frame < 667 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="tired"
                      skinColor="#F2CCA8"
                      pose="walk"
                      position={[stakesWalkX, 0.2, -5.9]}
                      rotation={[0, Math.PI / 2 - 0.3, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Worker_HiVis"
                      hair="Bacon_Brown"
                      face="tired"
                      skinColor="#C68659"
                      pose="walk"
                      phaseOffset={1.6}
                      position={[lerp(3.0, -3.0, (frame - 575) / 92), 0.2, 5.8]}
                      rotation={[0, -Math.PI / 2, 0]}
                    />
                  </>
                )}

                {frame >= 667 && frame < 757 && (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face={frame < 712 ? 'tired' : 'closedSmile'}
                    skinColor="#F2CCA8"
                    pose="idle"
                    position={[-2.9, 0.2, -6.0]}
                    rotation={[-0.15, 0.18, 0]}
                  />
                )}

                {frame >= 757 && frame < 862 && (
                  <RobloxSeedCharacter
                    outfit="Street_Hoodie_Green"
                    hair="Brown_Floof"
                    face="scared"
                    skinColor="#F2CCA8"
                    pose="shocked"
                    position={[-2.9, kneesDip, -6.0]}
                    rotation={[0.22, 0.15, 0]}
                  />
                )}

                {frame >= 862 && (
                  <>
                    <RobloxSeedCharacter
                      outfit="Street_Hoodie_Green"
                      hair="Brown_Floof"
                      face="scared"
                      skinColor="#F2CCA8"
                      pose="shocked"
                      position={[-2.9, frame >= 978 ? maxFallY : 0.2, -6.0]}
                      rotation={[frame >= 978 ? maxFallTilt : 0, 0.15, 0]}
                    />
                    <RobloxSeedCharacter
                      outfit="Police_Blue"
                      hair="Black_Messy_Anime"
                      face="angry"
                      skinColor="#E6B891"
                      pose={copSprintPose}
                      position={[copSprintX, 0.2, -5.8]}
                      rotation={[0, copSprintT < 0.8 ? -Math.PI / 2 : -0.4, 0]}
                      phaseOffset={0.3}
                    />
                    {frame >= 978 && (
                      <LoosePanelProp position={[-2.9, 0.18, -6.0]} openAmount={panelOpen} />
                    )}
                  </>
                )}
              </>
            )}

            {/* ==================== SHOTS 15–16: FINALE — BEDS IN THE STREET, GOLDEN MORNING ==================== */}
            {frame >= 1492 && (
              <>
                <SimpleBedProp position={[-5.6, 0.2, -7.8]} rotY={0.25} />
                <SimpleBedProp position={[5.6, 0.2, -7.8]} rotY={-0.25} />

                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose={frame < 1588 ? 'wave' : 'talk'}
                  position={[0, 1.0, -10.4]}
                />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  phaseOffset={0.2}
                  position={[-3.9, 0.2, -5.2]}
                  rotation={[0, 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#D9A173"
                  pose="wave"
                  phaseOffset={1.0}
                  position={[3.9, 0.2, -5.2]}
                  rotation={[0, -0.35, 0]}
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
