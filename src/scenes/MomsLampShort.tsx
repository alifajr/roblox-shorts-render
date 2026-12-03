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
import cuesData from '../data/moms-lamp-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {IndoorLoungeCorner} from '../locations/IndoorLoungeCorner';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';

export const MOMS_LAMP_DURATION = cuesData.durationInFrames;
const CAPTIONS = cuesData.captions as CaptionCue[];

// Beat frame ranges come straight from src/data/moms-lamp-cues.json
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

/**
 * Chest lamp (physical 3D prop) — the story's visible tension meter.
 * Rendered as a sibling group with the SAME position/rotation as its
 * character (never parented inside RobloxSeedCharacter, never a UI badge):
 * a small stem cylinder + emissive sphere sitting on the chest at local
 * [0, 2.62, 0.58], plus a real pointLight when lit.
 * level 0 = dark grey glass (#3a3f44, emissiveIntensity 0.03, no light);
 * level > 0 = warm emissive #ffd97d at level*2.6 + pointLight level*7.
 */
const LampProp: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  level: number;
  lightScale?: number;
}> = ({position, rotation = [0, 0, 0], level, lightScale = 1}) => {
  const lvl = Math.max(0, level);
  const lit = lvl > 0.02;
  return (
    <group position={position} rotation={rotation}>
      <group position={[0, 2.62, 0.58]}>
        <mesh position={[0, -0.2, -0.04]} castShadow>
          <cylinderGeometry args={[0.05, 0.08, 0.24, 8]} />
          <meshStandardMaterial color="#6c757d" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh castShadow>
          <sphereGeometry args={[0.21, 14, 12]} />
          <meshStandardMaterial
            color={lit ? '#ffe9a8' : '#3a3f44'}
            emissive="#ffd97d"
            emissiveIntensity={lit ? lvl * 2.6 : 0.03}
            roughness={0.35}
          />
        </mesh>
        {lvl > 0.05 && (
          <pointLight
            position={[0, 0.1, 0.3]}
            color="#ffd97d"
            intensity={lvl * 7 * lightScale}
            distance={6}
          />
        )}
      </group>
    </group>
  );
};

/** Gold school trophy (physical 3D prop) — tapered gold cylinder cup + sphere top. */
const TrophyProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({
  position,
  rotY = 0,
}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.06, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.34, 0.12, 14]} />
      <meshStandardMaterial color="#f5c542" emissive="#f5c542" emissiveIntensity={0.22} metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.08, 0.26, 10]} />
      <meshStandardMaterial color="#f5c542" emissive="#f5c542" emissiveIntensity={0.22} metalness={0.7} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.64, 0]} castShadow>
      <cylinderGeometry args={[0.36, 0.2, 0.56, 14]} />
      <meshStandardMaterial color="#ffd43b" emissive="#f5c542" emissiveIntensity={0.3} metalness={0.75} roughness={0.28} />
    </mesh>
    <mesh position={[0, 1.02, 0]} castShadow>
      <sphereGeometry args={[0.15, 12, 10]} />
      <meshStandardMaterial color="#ffd43b" emissive="#f5c542" emissiveIntensity={0.35} metalness={0.75} roughness={0.28} />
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
      <NoiseMaterial kind="stucco" color="#4dabf7" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

// Character locks (kit catalog, per scene-specs.md section 4):
// Max — Street_Hoodie_Green + Brown_Floof, skin #F2CCA8
// Mom — Teacher_Suspenders + Cute_Girl, skin #F2CCA8
// Grandma — School_Cardigan + Blonde_Bob, skin #F5DEC9
const MAX = {
  outfit: 'Street_Hoodie_Green',
  hair: 'Brown_Floof',
  skinColor: '#F2CCA8',
} as const;
const MOM = {
  outfit: 'Teacher_Suspenders',
  hair: 'Cute_Girl',
  skinColor: '#F2CCA8',
} as const;
const GRANDMA = {
  outfit: 'School_Cardigan',
  hair: 'Blonde_Bob',
  skinColor: '#F5DEC9',
} as const;

/**
 * 52-second 9:16 3D Roblox Short: "Mom Never Glows" (Mom's Lamp)
 *
 * Rule: everyone is born with a lamp on their chest that glows when they
 * are happy. Max's lamp is the brightest in his class — because every
 * night for nine years his mom has poured ALL of her light into his,
 * leaving her own lamp dark. The meter is physical: an emissive sphere
 * + pointLight mounted on each character's chest.
 *
 * - 16 beats, one hard-cut shot per beat, slow camera motion in every shot
 * - Narration: Kokoro am_adam, base_speed 1.02, pitch_factor 1.35
 *   (public/audio/moms-lamp.wav + src/data/moms-lamp-cues.json)
 * - Zero floating cards, badges, UI popups, or Unicode emojis — ONLY clean
 *   <ShortsHUD /> captions; all story props are physical 3D meshes
 * - Zero character clipping (all characters spaced >= 2.6 units apart,
 *   >= 3.2 when moving/gesturing)
 * - Lamp levels: crowd 0.5–1.0 varied, Max 1.0, Mom 0 until the twist
 *   (0.1 entering, ~0.3 flickering while pouring), finale_1 rises 0->0.7,
 *   finale_2 = 0.85
 */
export const MomsLampShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isIndoor = frame >= B.twist_2[0];

  let mood: TownMood = 'day';
  if (frame >= B.stakes_3[0] && frame < B.climax_1[0]) mood = 'golden';
  else if (frame >= B.climax_1[0] && frame < B.twist_2[0]) mood = 'night';

  // --- Dynamic prop / character motion -------------------------------------
  // stakes_3: Max walks home at golden hour, lamp bright
  const stakes3T = Math.max(0, Math.min(1, (frame - B.stakes_3[0]) / (B.stakes_3[1] - B.stakes_3[0])));
  const stakes3WalkX = lerp(-4.5, 2.5, stakes3T);

  // twist_2: Mom creeps in from the dark edge of the room toward Max's bed
  const twist2T = Math.max(0, Math.min(1, (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0])));
  const twist2MomX = lerp(-4.6, -1.7, twist2T);

  // twist_3: Mom's lamp flickers ~0.3 while pouring; Max's lamp flares 1.0 -> 1.3
  const twist3MomLamp = 0.3 + Math.sin(frame * 1.4) * 0.05;
  const twist3MaxLamp = interpolate(frame, [B.twist_3[0], B.twist_3[1]], [1.0, 1.3], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const twist3T = Math.max(0, Math.min(1, (frame - B.twist_3[0]) / (B.twist_3[1] - B.twist_3[0])));

  // twist_4: Mom slips back out of the room (x lerp out of frame)
  const twist4T = Math.max(0, Math.min(1, (frame - B.twist_4[0]) / (B.twist_4[1] - B.twist_4[0])));
  const twist4MomX = lerp(1.7, 6.2, twist4T);

  // finale_1: the pour reverses — Mom's lamp rises 0 -> 0.7 across the beat
  const finale1MomLamp = interpolate(frame, [B.finale_1[0], B.finale_1[1]], [0, 0.7], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let cam: ShotCamera = {pos: [0, 5.4, 7.8], lookAt: [0, 4.4, -10.2], fov: 54};

  if (frame < B.hook_2[0]) {
    // 1. hook_1: Plaza crowd row — every chest lamp glowing at varied levels, push-in
    const t = (frame - B.hook_1[0]) / (B.hook_1[1] - B.hook_1[0]);
    cam = {
      pos: [lerp(-1.4, 0.6, t), lerp(5.6, 4.9, t), lerp(8.2, 6.2, t)],
      lookAt: [0, lerp(4.2, 3.4, t), -5.8],
      fov: 54,
    };
  } else if (frame < B.world_1[0]) {
    // 2. hook_2: Mom solo close framing — her lamp dark, face neutral
    const t = (frame - B.hook_2[0]) / (B.hook_2[1] - B.hook_2[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.0, lerp(2.4, 1.4, t)],
      lookAt: [0, 3.5, -5.6],
      fov: 45,
    };
  } else if (frame < B.world_2[0]) {
    // 3. world_1: North sidewalk — two bright moms, MOM dark between them
    const t = (frame - B.world_1[0]) / (B.world_1[1] - B.world_1[0]);
    cam = {
      pos: [lerp(-14.9, -13.2, t), 4.3, lerp(3.4, 2.6, t)],
      lookAt: [-13.6, 3.1, -6.2],
      fov: 50,
    };
  } else if (frame < B.stakes_1[0]) {
    // 4. world_2: Street — Max offers his trophy to Mom; her lamp stays dark
    const t = (frame - B.world_2[0]) / (B.world_2[1] - B.world_2[0]);
    cam = {
      pos: [lerp(-0.8, 0.4, t), 4.1, lerp(3.0, 2.0, t)],
      lookAt: [0, 3.2, -5.8],
      fov: 48,
    };
  } else if (frame < B.stakes_2[0]) {
    // 5. stakes_1: Wide two-shot — Max alone on his side, looking across at Mom
    const t = (frame - B.stakes_1[0]) / (B.stakes_1[1] - B.stakes_1[0]);
    cam = {
      pos: [lerp(-1.0, 1.0, t), 4.6, lerp(5.4, 4.4, t)],
      lookAt: [0, 3.0, -5.8],
      fov: 52,
    };
  } else if (frame < B.stakes_3[0]) {
    // 6. stakes_2: Schoolyard row — 3 kids + Max, Max's lamp by far the strongest
    const t = (frame - B.stakes_2[0]) / (B.stakes_2[1] - B.stakes_2[0]);
    cam = {
      pos: [lerp(-1.0, 1.0, t), 4.8, lerp(7.6, 6.6, t)],
      lookAt: [0, 3.0, -5.8],
      fov: 54,
    };
  } else if (frame < B.climax_1[0]) {
    // 7. stakes_3: Golden hour — tracking shot, Max walks home, lamp bright
    cam = {
      pos: [stakes3WalkX + 1.0, 4.1, lerp(3.2, 2.4, stakes3T)],
      lookAt: [stakes3WalkX, 3.2, -5.9],
      fov: 48,
    };
  } else if (frame < B.climax_2[0]) {
    // 8. climax_1: Awards night, plaza stage — crowd lamps glowing, Max with trophy on steps
    const t = (frame - B.climax_1[0]) / (B.climax_1[1] - B.climax_1[0]);
    cam = {
      pos: [lerp(-1.6, 0.6, t), lerp(5.6, 4.9, t), lerp(8.0, 5.4, t)],
      lookAt: [0, lerp(4.2, 3.8, t), -9.8],
      fov: 50,
    };
  } else if (frame < B.climax_3[0]) {
    // 9. climax_2: ACTIVE SPEAKER — Max medium close-up on the steps, shouting, trophy up
    const t = (frame - B.climax_2[0]) / (B.climax_2[1] - B.climax_2[0]);
    cam = {
      pos: [lerp(0.8, 0.2, t), 4.8, lerp(-3.4, -4.2, t)],
      lookAt: [0, 4.3, -10.4],
      fov: 44,
    };
  } else if (frame < B.twist_1[0]) {
    // 10. climax_3: Mom close-up — crying, holding his face, lamp still dark
    const t = (frame - B.climax_3[0]) / (B.climax_3[1] - B.climax_3[0]);
    cam = {
      pos: [lerp(0.7, 0.2, t), 4.0, lerp(1.8, 1.0, t)],
      lookAt: [0, 3.5, -5.8],
      fov: 44,
    };
  } else if (frame < B.twist_2[0]) {
    // 11. twist_1: Night doorstep — ACTIVE SPEAKER Grandma medium close-up
    const t = (frame - B.twist_1[0]) / (B.twist_1[1] - B.twist_1[0]);
    cam = {
      pos: [lerp(-0.7, -0.2, t), 4.0, lerp(2.2, 1.2, t)],
      lookAt: [0, 3.5, -5.6],
      fov: 45,
    };
  } else if (frame < B.twist_3[0]) {
    // 12. twist_2: INDOOR night — Mom creeps in, Max asleep in the bed area
    const t = (frame - B.twist_2[0]) / (B.twist_2[1] - B.twist_2[0]);
    cam = {
      pos: [lerp(-0.8, -0.2, t), 4.0, lerp(4.4, 3.4, t)],
      lookAt: [0, 3.1, -4.5],
      fov: 48,
    };
  } else if (frame < B.twist_4[0]) {
    // 13. twist_3: INDOOR close two-shot — her light pours into his chest, drop by drop
    const t = (frame - B.twist_3[0]) / (B.twist_3[1] - B.twist_3[0]);
    cam = {
      pos: [lerp(0.5, 0.1, t), 4.0, lerp(3.0, 2.2, t)],
      lookAt: [0, 3.4, -4.5],
      fov: 45,
    };
  } else if (frame < B.finale_1[0]) {
    // 14. twist_4: INDOOR — Max asleep, lamp glowing with her gift; Mom slips out
    const t = (frame - B.twist_4[0]) / (B.twist_4[1] - B.twist_4[0]);
    cam = {
      pos: [lerp(-0.6, 0.0, t), 4.0, lerp(4.2, 3.2, t)],
      lookAt: [-0.4, 3.1, -4.5],
      fov: 47,
    };
  } else if (frame < B.finale_2[0]) {
    // 15. finale_1: INDOOR — reversed: Max holds HER hand, her lamp rises 0 -> 0.7
    const t = (frame - B.finale_1[0]) / (B.finale_1[1] - B.finale_1[0]);
    cam = {
      pos: [lerp(-0.7, -0.1, t), 4.0, lerp(4.4, 3.4, t)],
      lookAt: [0, 3.2, -4.5],
      fov: 48,
    };
  } else {
    // 16. finale_2: ACTIVE SPEAKER — two-shot, Max talking, Mom lit at 0.85 beside him
    const t = (frame - B.finale_2[0]) / Math.max(1, MOMS_LAMP_DURATION - B.finale_2[0]);
    cam = {
      pos: [lerp(-0.9, -0.3, t), 4.0, lerp(3.2, 2.3, t)],
      lookAt: [-0.5, 3.4, -4.5],
      fov: 45,
    };
  }

  // World-space endpoints of the two chest lamps for the twist_3 pour stream
  // (Mom at [-1.7, 0.05, -4.5] rot y +0.35, Max at [1.7, 0.05, -4.5] rot y -0.35;
  // lamp local offset [0, 2.62, 0.58] rotated into world space).
  const pourFrom: [number, number, number] = [-1.5, 2.67, -3.95];
  const pourTo: [number, number, number] = [1.5, 2.67, -3.95];

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      {/* Voiceover (Kokoro am_adam helium, with SFX + soft BGM baked in) */}
      <Audio src={staticFile('audio/moms-lamp.wav')} />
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

            {/* 12. twist_2: Mom creeps into Max's room at midnight, her lamp barely 0.1 */}
            {frame >= B.twist_2[0] && frame < B.twist_3[0] && (
              <>
                <SimpleBedProp position={[1.7, 0.05, -6.4]} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="tired"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[-0.12, -0.3, 0]}
                />
                <LampProp position={[1.7, 0.05, -4.5]} rotation={[-0.12, -0.3, 0]} level={1.0} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose={twist2T < 0.7 ? 'walk' : 'idle'}
                  position={[twist2MomX, 0.05, -4.5]}
                  rotation={[0, 0.4, 0]}
                />
                <LampProp position={[twist2MomX, 0.05, -4.5]} rotation={[0, 0.4, 0]} level={0.1} />
              </>
            )}

            {/* 13. twist_3: Close two-shot — her lamp pours its light into his, drop by drop */}
            {frame >= B.twist_3[0] && frame < B.twist_4[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <LampProp position={[-1.7, 0.05, -4.5]} rotation={[0, 0.35, 0]} level={twist3MomLamp} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="closedSmile"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.35, 0]}
                />
                <LampProp position={[1.7, 0.05, -4.5]} rotation={[0, -0.35, 0]} level={twist3MaxLamp} />
                {/* The pour itself: 8 small emissive spheres streaming lamp to lamp */}
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                  const p = (twist3T + i / 8) % 1;
                  return (
                    <mesh
                      key={i}
                      position={[
                        lerp(pourFrom[0], pourTo[0], p),
                        lerp(pourFrom[1], pourTo[1], p) + Math.sin(p * Math.PI) * 0.28,
                        lerp(pourFrom[2], pourTo[2], p),
                      ]}
                    >
                      <sphereGeometry args={[0.07, 8, 8]} />
                      <meshStandardMaterial
                        color="#ffe9a8"
                        emissive="#ffd97d"
                        emissiveIntensity={2.4}
                        roughness={0.3}
                      />
                    </mesh>
                  );
                })}
              </>
            )}

            {/* 14. twist_4: Max asleep, lamp glowing with her gift; Mom slips out of frame */}
            {frame >= B.twist_4[0] && frame < B.finale_1[0] && (
              <>
                <SimpleBedProp position={[-1.7, 0.05, -6.4]} rotY={Math.PI / 2} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="closedSmile"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.2, 0.16]}
                />
                <LampProp position={[-1.7, 0.05, -4.5]} rotation={[0, 0.2, 0.16]} level={0.95} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose={twist4T < 0.85 ? 'walk' : 'idle'}
                  position={[twist4MomX, 0.05, -4.5]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <LampProp
                  position={[twist4MomX, 0.05, -4.5]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                  level={0.08}
                />
              </>
            )}

            {/* 15. finale_1: Reversed — Max stays awake holding HER hand; her lamp rises */}
            {frame >= B.finale_1[0] && frame < B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.35, 0]}
                />
                <LampProp position={[-1.7, 0.05, -4.5]} rotation={[0, 0.35, 0]} level={1.0} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose="sit"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.35, 0]}
                />
                <LampProp position={[1.7, 0.05, -4.5]} rotation={[0, -0.35, 0]} level={finale1MomLamp} />
              </>
            )}

            {/* 16. finale_2: ACTIVE SPEAKER two-shot — Max talks, Mom glows 0.85 beside him */}
            {frame >= B.finale_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[-1.7, 0.05, -4.5]}
                  rotation={[0, 0.3, 0]}
                />
                <LampProp position={[-1.7, 0.05, -4.5]} rotation={[0, 0.3, 0]} level={1.0} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[1.7, 0.05, -4.5]}
                  rotation={[0, -0.3, 0]}
                />
                <LampProp position={[1.7, 0.05, -4.5]} rotation={[0, -0.3, 0]} level={0.85} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* 1. hook_1: Plaza crowd row — lamps varied 0.5–1.0, everyone's chest glowing */}
            {frame < B.hook_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="idle"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <LampProp position={[-3.8, 0.2, -5.6]} rotation={[0, 0.25, 0]} level={0.6} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 0.2, -5.6]} rotation={[0, 0, 0]} level={1.0} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                  phaseOffset={0.8}
                />
                <LampProp position={[3.8, 0.2, -5.6]} rotation={[0, -0.25, 0]} level={0.85} />
              </>
            )}

            {/* 2. hook_2: Mom solo — the lamp that has not glowed in nine years */}
            {frame >= B.hook_2[0] && frame < B.world_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 0.2, -5.6]} rotation={[0, 0, 0]} level={0} />
              </>
            )}

            {/* 3. world_1: North sidewalk — two moms lit up bright, MOM dark between them */}
            {frame >= B.world_1[0] && frame < B.world_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-16.8, 0.2, -6.2]}
                  rotation={[0, 0.3, 0]}
                />
                <LampProp position={[-16.8, 0.2, -6.2]} rotation={[0, 0.3, 0]} level={0.9} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[-13.6, 0.2, -6.2]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[-13.6, 0.2, -6.2]} rotation={[0, 0, 0]} level={0} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="talk"
                  phaseOffset={0.7}
                  position={[-10.4, 0.2, -6.2]}
                  rotation={[0, -0.3, 0]}
                />
                <LampProp position={[-10.4, 0.2, -6.2]} rotation={[0, -0.3, 0]} level={0.75} />
              </>
            )}

            {/* 4. world_2: Max offers Mom his school trophy — her lamp stays dark */}
            {frame >= B.world_2[0] && frame < B.stakes_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[-1.8, 0.2, -5.8]}
                  rotation={[0, 0.35, 0]}
                />
                <LampProp position={[-1.8, 0.2, -5.8]} rotation={[0, 0.35, 0]} level={1.0} />
                <TrophyProp position={[-0.55, 1.35, -5.35]} rotY={0.3} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[1.8, 0.2, -5.8]}
                  rotation={[0, -0.35, 0]}
                />
                <LampProp position={[1.8, 0.2, -5.8]} rotation={[0, -0.35, 0]} level={0} />
              </>
            )}

            {/* 5. stakes_1: Nothing works — Max looks across the street at his dark-lamped mom */}
            {frame >= B.stakes_1[0] && frame < B.stakes_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="neutral"
                  skinColor={MAX.skinColor}
                  pose="idle"
                  position={[-3.4, 0.2, -5.8]}
                  rotation={[0, 0.5, 0]}
                />
                <LampProp position={[-3.4, 0.2, -5.8]} rotation={[0, 0.5, 0]} level={1.0} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="neutral"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[3.4, 0.2, -5.8]}
                  rotation={[0, -0.5, 0]}
                />
                <LampProp position={[3.4, 0.2, -5.8]} rotation={[0, -0.5, 0]} level={0} />
              </>
            )}

            {/* 6. stakes_2: Schoolyard row — Max's lamp is the brightest in the whole class */}
            {frame >= B.stakes_2[0] && frame < B.stakes_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#E6B891"
                  pose="idle"
                  position={[-5.7, 0.2, -5.8]}
                  rotation={[0, 0.25, 0]}
                />
                <LampProp position={[-5.7, 0.2, -5.8]} rotation={[0, 0.25, 0]} level={0.65} />
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[-1.9, 0.2, -5.8]}
                  rotation={[0, 0.1, 0]}
                />
                <LampProp position={[-1.9, 0.2, -5.8]} rotation={[0, 0.1, 0]} level={1.0} lightScale={1.9} />
                <RobloxSeedCharacter
                  outfit="School_Blazer_Girl"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="idle"
                  phaseOffset={0.6}
                  position={[1.9, 0.2, -5.8]}
                  rotation={[0, -0.1, 0]}
                />
                <LampProp position={[1.9, 0.2, -5.8]} rotation={[0, -0.1, 0]} level={0.7} />
                <RobloxSeedCharacter
                  outfit="Casual_Bacon_Jacket"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="idle"
                  phaseOffset={1.1}
                  position={[5.7, 0.2, -5.8]}
                  rotation={[0, -0.25, 0]}
                />
                <LampProp position={[5.7, 0.2, -5.8]} rotation={[0, -0.25, 0]} level={0.55} />
              </>
            )}

            {/* 7. stakes_3: Golden hour — Max walks home to the dark, lamp blazing */}
            {frame >= B.stakes_3[0] && frame < B.climax_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="calmSmile"
                  skinColor={MAX.skinColor}
                  pose="walk"
                  position={[stakes3WalkX, 0.2, -5.9]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                />
                <LampProp
                  position={[stakes3WalkX, 0.2, -5.9]}
                  rotation={[0, Math.PI / 2 - 0.3, 0]}
                  level={1.0}
                />
              </>
            )}

            {/* 8. climax_1: Awards night — the whole hall glowing, Max on the steps with his trophy */}
            {frame >= B.climax_1[0] && frame < B.climax_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="bigSmile"
                  skinColor={MAX.skinColor}
                  pose="talk"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 1.0, -10.4]} rotation={[0, 0, 0]} level={1.0} />
                <TrophyProp position={[1.25, 1.0, -9.9]} rotY={-0.3} />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="happy"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[-3.8, 0.2, -5.6]}
                  rotation={[0, 0.25, 0]}
                />
                <LampProp position={[-3.8, 0.2, -5.6]} rotation={[0, 0.25, 0]} level={0.8} />
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="calmSmile"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 0.2, -5.6]} rotation={[0, 0, 0]} level={0} />
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="wave"
                  phaseOffset={0.8}
                  position={[3.8, 0.2, -5.6]}
                  rotation={[0, -0.25, 0]}
                />
                <LampProp position={[3.8, 0.2, -5.6]} rotation={[0, -0.25, 0]} level={0.65} />
              </>
            )}

            {/* 9. climax_2: ACTIVE SPEAKER — Max close-up, shouting, trophy held up high */}
            {frame >= B.climax_2[0] && frame < B.climax_3[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MAX.outfit}
                  hair={MAX.hair}
                  face="angry"
                  skinColor={MAX.skinColor}
                  pose="point"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 1.0, -10.4]} rotation={[0, 0, 0]} level={1.0} />
                <TrophyProp position={[1.05, 3.0, -10.0]} rotY={0.2} />
              </>
            )}

            {/* 10. climax_3: Mom close-up — silent, crying, hands shaking, lamp dark */}
            {frame >= B.climax_3[0] && frame < B.twist_1[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={MOM.outfit}
                  hair={MOM.hair}
                  face="crying"
                  skinColor={MOM.skinColor}
                  pose="idle"
                  position={[0, 0.2, -5.8]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 0.2, -5.8]} rotation={[0, 0, 0]} level={0} />
              </>
            )}

            {/* 11. twist_1: Night doorstep — ACTIVE SPEAKER Grandma tells him where to watch */}
            {frame >= B.twist_1[0] && frame < B.twist_2[0] && (
              <>
                <RobloxSeedCharacter
                  outfit={GRANDMA.outfit}
                  hair={GRANDMA.hair}
                  face="calmSmile"
                  skinColor={GRANDMA.skinColor}
                  pose="talk"
                  position={[0, 0.2, -5.6]}
                  rotation={[0, 0, 0]}
                />
                <LampProp position={[0, 0.2, -5.6]} rotation={[0, 0, 0]} level={0.5} />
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
