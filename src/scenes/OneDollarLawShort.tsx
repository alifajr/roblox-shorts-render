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
import cuesData from '../data/one-dollar-law-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {MayorsVault, SpinningGoldCoin} from '../locations/MayorsVault';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const ONE_DOLLAR_LAW_DURATION = cuesData.durationInFrames;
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

/** Grounded 3D Wedding Cake on wooden Bakery table (physical prop, zero floating cards) */
const BakeryCakeStand: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.1, 0.22, 1.3]} />
      <NoiseMaterial kind="wood" color="#8c5a32" repeat={[2, 1]} bumpScale={0.09} roughness={0.82} />
    </mesh>
    {[
      [-0.85, 0.6, -0.45],
      [0.85, 0.6, -0.45],
      [-0.85, 0.6, 0.45],
      [0.85, 0.6, 0.45],
    ].map((p, idx) => (
      <mesh key={idx} position={p as [number, number, number]} castShadow>
        <boxGeometry args={[0.16, 1.2, 0.16]} />
        <NoiseMaterial kind="wood" color="#6b4222" roughness={0.85} />
      </mesh>
    ))}
    <mesh position={[0, 1.78, 0]} castShadow>
      <cylinderGeometry args={[0.72, 0.76, 0.72, 16]} />
      <NoiseMaterial kind="stucco" color="#fff5f7" repeat={[2, 1]} bumpScale={0.04} roughness={0.72} />
    </mesh>
    <mesh position={[0, 2.38, 0]} castShadow>
      <cylinderGeometry args={[0.52, 0.56, 0.56, 16]} />
      <NoiseMaterial kind="stucco" color="#ffe0e9" repeat={[2, 1]} bumpScale={0.04} roughness={0.72} />
    </mesh>
    <mesh position={[0, 2.86, 0]} castShadow>
      <cylinderGeometry args={[0.32, 0.35, 0.44, 16]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.7} />
    </mesh>
    <mesh position={[0, 2.12, 0]}>
      <cylinderGeometry args={[0.58, 0.58, 0.1, 16]} />
      <meshStandardMaterial color="#ff6b9d" roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.66, 0]}>
      <cylinderGeometry args={[0.37, 0.37, 0.09, 16]} />
      <meshStandardMaterial color="#ff6b9d" roughness={0.4} />
    </mesh>
  </group>
);

/** Glowing Secret Trapdoor at the base of the City Hall steps */
const SecretStairHatch: React.FC<{position: [number, number, number]; open?: boolean}> = ({
  position,
  open = false,
}) => {
  const frame = useCurrentFrame();
  const pulse = 1.8 + Math.sin(frame * 0.25) * 0.6;
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.2, 1.8]} />
        <meshStandardMaterial
          color="#ffd43b"
          emissive="#ffbe0b"
          emissiveIntensity={pulse}
          roughness={0.3}
        />
      </mesh>
      <pointLight position={[0, 1.0, 0.3]} color="#ffcf40" intensity={22} distance={11} />
      <group position={[0, 0.12, -0.82]} rotation={[open ? -1.45 : -0.45, 0, 0]}>
        <mesh position={[0, 0, 0.82]} castShadow>
          <boxGeometry args={[2.3, 0.16, 1.8]} />
          <NoiseMaterial kind="metal" color="#495057" repeat={[2, 2]} metalness={0.68} roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 40-second 9:16 3D Roblox Short: "The One-Dollar Law"
 *
 * Strictly obeys every director rule:
 * - ZERO floating cards, head badges, UI popups, or Unicode emojis — ONLY clean captions
 * - Fast ADHD hard-cut editing every 2-4 seconds (14 distinct shots across 40.05s)
 * - Active-speaker camera framing on every spoken beat
 * - Zero character clipping (all characters spaced >= 3.8 units apart at every frame)
 * - Kokoro am_adam helium slightly fast voiceover
 */
export const OneDollarLawShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const isVault = frame >= 763 && frame < 1075;

  let mood: TownMood = 'day';
  if (frame >= 463 && frame < 651) mood = 'night';
  else if (frame >= 651 && frame < 763) mood = 'alert';
  else if (frame >= 1075) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 95) {
    // Shot 1: Wide dynamic push-in on sunny City Hall plaza (z stays <= 7.8, clear of south houses!)
    const t = frame / 95;
    cam = {
      pos: [lerp(-1.4, 0.8, t), lerp(5.4, 4.8, t), lerp(7.8, 4.2, t)],
      lookAt: [0, lerp(4.6, 4.0, t), -10.2],
      fov: 48,
    };
  } else if (frame < 159) {
    // Shot 2: ACTIVE SPEAKER — Mayor medium close-up on City Hall steps (head + full upper torso & pointing arm)
    const t = (frame - 95) / 64;
    cam = {
      pos: [lerp(1.2, 0.5, t), lerp(4.9, 5.0, t), lerp(-2.2, -3.2, t)],
      lookAt: [0, 4.3, -10.4],
      fov: 44,
    };
  } else if (frame < 260) {
    // Shot 3: Bakery Street (south sidewalk z=+6.2, camera wide enough to fit Baker + Cake + Customer + Sky)
    const t = (frame - 159) / 101;
    cam = {
      pos: [lerp(14.4, 16.0, t), 4.4, lerp(-7.8, -6.2, t)],
      lookAt: [15.3, 3.0, 6.2],
      fov: 50,
    };
  } else if (frame < 370) {
    // Shot 4: Hospital Sidewalk (north sidewalk z=-6.2, camera on south sidewalk edge z=7.2 looking north)
    const t = (frame - 260) / 110;
    cam = {
      pos: [lerp(-16.4, -14.6, t), 4.3, lerp(7.2, 5.6, t)],
      lookAt: [-15.5, 3.3, -6.2],
      fov: 48,
    };
  } else if (frame < 463) {
    // Shot 5: Tracking front shot on Max walking briskly along sidewalk
    const t = (frame - 370) / 93;
    const maxX = lerp(-7.5, -2.0, t);
    cam = {
      pos: [maxX + 1.4, 4.0, 2.8],
      lookAt: [maxX, 3.1, -5.8],
      fov: 46,
    };
  } else if (frame < 570) {
    // Shot 6: NIGHT — Wide-medium view of shocked Max + entire gold coin trail + glowing Secret Hatch + night sky
    const t = (frame - 463) / 107;
    cam = {
      pos: [lerp(-0.8, 0.0, t), lerp(4.9, 4.3, t), lerp(7.6, 5.4, t)],
      lookAt: [lerp(-0.3, 0.1, t), lerp(2.6, 2.1, t), -6.5],
      fov: 50,
    };
  } else if (frame < 651) {
    // Shot 7: ACTIVE SPEAKER — Clean medium close-up on Max speaking ("Wait... why is there a trail...")
    const t = (frame - 570) / 81;
    cam = {
      pos: [lerp(-1.5, -2.0, t), 4.0, lerp(2.0, 0.9, t)],
      lookAt: [-2.2, 3.4, -6.0],
      fov: 43,
    };
  } else if (frame < 704) {
    // Shot 8: ACTIVE SPEAKER — ALERT NIGHT Police Officer sprints in & points (clean MCU, full upper body)
    const t = (frame - 651) / 53;
    const shake = Math.sin(frame * 2.4) * 0.07;
    const copX = lerp(6.6, 2.8, Math.min(1, t * 1.4));
    cam = {
      pos: [copX + 0.9 + shake, 4.0, lerp(3.4, 1.8, t)],
      lookAt: [copX, 3.3, -5.8],
      fov: 44,
    };
  } else if (frame < 763) {
    // Shot 9: ACTIVE SPEAKER — Medium close-up on Max pointing toward the hatch ("Officer, it is NOT mine!")
    const t = (frame - 704) / 59;
    cam = {
      pos: [lerp(-3.2, -2.2, t), 4.0, lerp(2.2, 1.2, t)],
      lookAt: [-2.2, 3.3, -6.0],
      fov: 44,
    };
  } else if (frame < 841) {
    // Shot 10: NEW LOCATION MayorsVault — Elevated wide reveal past Max & Officer onto towering gold hoard + Mayor!
    const t = (frame - 763) / 78;
    cam = {
      pos: [lerp(-0.5, 0.4, t), lerp(6.2, 5.4, t), lerp(11.4, 10.2, t)],
      lookAt: [0, 2.8, -4.5],
      fov: 54,
    };
  } else if (frame < 924) {
    // Shot 11: MayorsVault — Unobstructed shot directly in front of Mayor & towering 10M gold pyramid!
    // (Max & Officer are safely behind camera at z = 5.4 so zero limbs can ever cross the lens!)
    const t = (frame - 841) / 83;
    cam = {
      pos: [lerp(-1.4, 1.1, t), lerp(4.5, 4.1, t), lerp(3.4, 2.2, t)],
      lookAt: [0, 3.3, -5.2],
      fov: 48,
    };
  } else if (frame < 1001) {
    // Shot 12: ACTIVE SPEAKER — Medium close-up on Mayor panicking ("WAIT! I can explain!")
    const t = (frame - 924) / 77;
    const shake = frame >= 955 ? Math.sin(frame * 2.8) * 0.06 : 0;
    cam = {
      pos: [lerp(0.6, 0.0, t) + shake, 4.0, lerp(3.0, 2.0, t)],
      lookAt: [0, 3.4, -4.2],
      fov: 43,
    };
  } else if (frame < 1075) {
    // Shot 13: ACTIVE SPEAKER — Police Officer inside Vault arresting Mayor (clean MCU facing Officer!)
    const t = (frame - 1001) / 74;
    cam = {
      pos: [lerp(2.2, 2.8, t), 4.0, lerp(-2.4, -1.5, t)],
      lookAt: [3.4, 3.3, 5.2],
      fov: 44,
    };
  } else {
    // Shot 14: FINALE — Golden Sunset City Hall Plaza, open center corridor framing New Mayor Max + flanking cheering crowd!
    const t = (frame - 1075) / Math.max(1, ONE_DOLLAR_LAW_DURATION - 1075);
    cam = {
      pos: [lerp(1.5, -0.8, t), lerp(5.4, 5.8, t), lerp(7.4, 4.6, t)],
      lookAt: [0, lerp(3.8, 4.5, t), -9.6],
      fov: 50,
    };
  }

  // Dynamic character transforms (ALL characters strictly >= 4.2 units apart on every single frame!)
  const maxWalkX = lerp(-7.5, -2.0, (frame - 370) / 93);
  const copSprintT = Math.max(0, Math.min(1, ((frame - 651) / 53) * 1.4));
  const copSprintX = lerp(6.6, 2.8, copSprintT);
  const copSprintPose: PoseName = copSprintT < 0.85 ? 'run' : 'point';
  const customerRunT = Math.max(0, Math.min(1, ((frame - 159) / 101) * 1.15));
  const customerX = lerp(21.4, 18.0, customerRunT);

  const mayorVaultFace: FaceId = frame < 924 ? 'laugh' : frame < 955 ? 'smug' : 'scared';
  const mayorVaultPose: PoseName = frame < 924 ? 'wave' : frame < 955 ? 'talk' : 'shocked';

  return (
    <AbsoluteFill style={{backgroundColor: '#0f172a'}}>
      <Audio src={staticFile('audio/one-dollar-law.wav')} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}
      >
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />

        {isVault ? (
          <>
            <MayorsVault alertLights={frame >= 1001} />

            {/* Mayor at (0, 0.05, -4.2) — >= 9.6 units away from Max & Officer! */}
            <RobloxSeedCharacter
              outfit="Mayor_Tuxedo"
              hair="Bacon_Brown"
              face={mayorVaultFace}
              skinColor="#F5DEC9"
              pose={mayorVaultPose}
              position={[0, 0.05, -4.2]}
              rotation={[0, 0, 0]}
            />

            {/* Max at (-3.5, 0.05, 5.4) — 7.0 units away from Officer, 10.2 units from Mayor */}
            <RobloxSeedCharacter
              outfit="Street_Hoodie_Green"
              hair="Brown_Floof"
              face={frame >= 1001 ? 'bigSmile' : 'shocked'}
              skinColor="#F2CCA8"
              pose={frame >= 1001 ? 'talk' : 'shocked'}
              position={[-3.5, 0.05, 5.4]}
              rotation={[0, Math.PI - 0.25, 0]}
              phaseOffset={0.4}
            />

            {/* Police Officer at (3.4, 0.05, 5.2) — 6.9 units away from Max, 10.0 units from Mayor */}
            <RobloxSeedCharacter
              outfit="Police_Blue"
              hair="Black_Messy_Anime"
              face={frame >= 1001 ? 'angry' : 'shocked'}
              skinColor="#E6B891"
              pose={frame >= 1001 ? 'point' : 'shocked'}
              position={[3.4, 0.05, 5.2]}
              rotation={[0, Math.PI + 0.18, 0]}
              phaseOffset={1.1}
            />
          </>
        ) : (
          <>
            {/* Clean 3D RobloxTown with zero distracting signage/emojis */}
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* ==================== SHOTS 1–2: HOOK (City Hall Plaza) ==================== */}
            {frame < 159 && (
              <>
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Bacon_Brown"
                  face={frame < 95 ? 'smug' : 'angry'}
                  skinColor="#F5DEC9"
                  pose={frame < 95 ? 'talk' : 'point'}
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Police_Blue"
                  hair="Black_Messy_Anime"
                  face="hmph"
                  skinColor="#E6B891"
                  pose="walk"
                  position={[lerp(5.8, 3.8, frame / 159), 0.2, -5.8]}
                  rotation={[0, -Math.PI / 2, 0]}
                  phaseOffset={0.5}
                />
                <RobloxSeedCharacter
                  outfit="Office_RedTie"
                  hair="Blonde_Bob"
                  face="tired"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[lerp(-6.8, -3.8, frame / 159), 0.2, -5.6]}
                  rotation={[0, Math.PI / 2, 0]}
                  phaseOffset={1.2}
                />
                <SpinningGoldCoin position={[0, 2.1, -6.8]} scale={1.7} phase={0.3} />
              </>
            )}

            {/* ==================== SHOT 3: BAKERY CAKE FOR ONE COIN ==================== */}
            {frame >= 159 && frame < 260 && (
              <>
                {/* Baker at x=12.4, z=6.2 facing north (-Z) toward camera — 5.6u from Customer! */}
                <RobloxSeedCharacter
                  outfit="Chef_Checkered"
                  hair="Blonde_Bob"
                  face="bigSmile"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[12.4, 0.2, 6.2]}
                  rotation={[0, Math.PI - 0.2, 0]}
                />
                <BakeryCakeStand position={[15.2, 0.2, 6.2]} />
                <SpinningGoldCoin position={[15.2, 3.7, 6.2]} scale={0.85} phase={0.6} />
                {/* Customer running in at x=21.4 -> 18.0 (always >= 5.6u from Baker!) */}
                <RobloxSeedCharacter
                  outfit="School_Cardigan"
                  hair="Cute_Girl"
                  face="happy"
                  skinColor="#D9A173"
                  pose={customerRunT < 0.85 ? 'run' : 'wave'}
                  position={[customerX, 0.2, 6.2]}
                  rotation={[0, customerRunT < 0.85 ? -Math.PI / 2 : Math.PI + 0.25, 0]}
                  phaseOffset={0.8}
                />
              </>
            )}

            {/* ==================== SHOT 4: HOSPITAL ONE-DOLLAR SURGERY ==================== */}
            {frame >= 260 && frame < 370 && (
              <>
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="calmSmile"
                  skinColor="#F5DEC9"
                  pose="talk"
                  position={[-17.6, 0.2, -6.2]}
                  rotation={[0, 0.28, 0]}
                />
                <SpinningGoldCoin position={[-15.5, 2.2, -6.0]} scale={0.8} phase={1.2} />
                <RobloxSeedCharacter
                  outfit="Hospital_Patient"
                  hair="Blonde"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="wave"
                  position={[-13.4, 0.2, -6.2]}
                  rotation={[0, -0.28, 0]}
                  phaseOffset={0.9}
                />
              </>
            )}

            {/* ==================== SHOT 5: MAX WORKING / WALKING ==================== */}
            {frame >= 370 && frame < 463 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face="happy"
                  skinColor="#F2CCA8"
                  pose="walk"
                  position={[maxWalkX, 0.2, -5.8]}
                  rotation={[0, Math.PI / 2 - 0.35, 0]}
                />
                <RobloxSeedCharacter
                  outfit="Worker_HiVis"
                  hair="Bacon_Brown"
                  face="calmSmile"
                  skinColor="#C68659"
                  pose="walk"
                  position={[lerp(2.0, -4.0, (frame - 370) / 93), 0.2, 5.8]}
                  rotation={[0, -Math.PI / 2, 0]}
                  phaseOffset={1.6}
                />
              </>
            )}

            {/* ==================== SHOTS 6–9: NIGHT DISCOVERY & POLICE CONFRONTATION ==================== */}
            {frame >= 463 && frame < 763 && (
              <>
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={
                    frame < 570
                      ? 'woah'
                      : frame < 651
                        ? 'confused'
                        : frame < 704
                          ? 'scared'
                          : 'ohMy'
                  }
                  skinColor="#F2CCA8"
                  pose={
                    frame < 570
                      ? 'shocked'
                      : frame < 651
                        ? 'talk'
                        : frame < 704
                          ? 'shocked'
                          : 'point'
                  }
                  position={[-2.2, 0.2, -6.0]}
                  rotation={[0, frame >= 704 ? 0.55 : 0.22, 0]}
                />

                <SpinningGoldCoin position={[-0.2, 0.72, -6.0]} scale={0.78} phase={0.0} />
                <SpinningGoldCoin position={[0.9, 0.72, -6.5]} scale={0.78} phase={1.1} />
                <SpinningGoldCoin position={[1.8, 0.72, -7.0]} scale={0.78} phase={2.2} />
                <SecretStairHatch position={[2.8, 0.22, -7.2]} open={frame >= 704} />

                {frame >= 651 && (
                  <RobloxSeedCharacter
                    outfit="Police_Blue"
                    hair="Black_Messy_Anime"
                    face="angry"
                    skinColor="#E6B891"
                    pose={copSprintPose}
                    position={[copSprintX, 0.2, -5.8]}
                    rotation={[0, copSprintT < 0.85 ? -Math.PI / 2 : -0.35, 0]}
                    phaseOffset={0.3}
                  />
                )}
              </>
            )}

            {/* ==================== SHOT 14: GOLDEN SUNSET FINALE ==================== */}
            {frame >= 1075 && (
              <>
                {/* Max elected as Brand New Mayor! Center stage on City Hall steps, 100% unobstructed! */}
                <RobloxSeedCharacter
                  outfit="Mayor_Tuxedo"
                  hair="Brown_Floof"
                  face="bigSmile"
                  skinColor="#F2CCA8"
                  pose="wave"
                  position={[0, 1.0, -10.4]}
                  rotation={[0, 0, 0]}
                />

                {/* Flanking cheering townspeople (center x=0 kept wide open; >= 6.8u apart!) */}
                <RobloxSeedCharacter
                  outfit="Chef_Checkered"
                  hair="Blonde_Bob"
                  face="laugh"
                  skinColor="#F5DEC9"
                  pose="wave"
                  position={[-3.6, 0.2, -5.4]}
                  rotation={[0, 0.35, 0]}
                  phaseOffset={0.2}
                />
                <RobloxSeedCharacter
                  outfit="Doctor_LabCoat"
                  hair="Black_Messy_Anime"
                  face="bigSmile"
                  skinColor="#E6B891"
                  pose="wave"
                  position={[3.6, 0.2, -5.4]}
                  rotation={[0, -0.35, 0]}
                  phaseOffset={1.1}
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
