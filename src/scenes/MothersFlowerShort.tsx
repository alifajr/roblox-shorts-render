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
import cuesData from '../data/mothers-flower-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const MOTHERS_FLOWER_DURATION = cuesData.durationInFrames;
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

/** Physical garden flower (the law device): stem, centre and petal spheres in a bed */
const GardenFlowerProp: React.FC<{
  position: [number, number, number];
  petalCount?: number;
  droop?: number;
  lift?: number;
  color?: string;
  scale?: number;
}> = ({position, petalCount = 12, droop = 0, lift = 0, color = '#ff8fab', scale = 1}) => {
  const petals = Array.from({length: 12}, (_, i) => i);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[1.5, 0.18, 1.5]} />
        <NoiseMaterial kind="concrete" color="#5a4028" repeat={[1, 1]} bumpScale={0.05} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 1.5, 8]} />
        <meshStandardMaterial color="#2b8a3e" roughness={0.8} />
      </mesh>
      <mesh position={[0.28, 0.7, 0]} rotation={[0, 0, -0.6]} castShadow>
        <sphereGeometry args={[0.22, 8, 8]} />
        <meshStandardMaterial color="#37b24d" roughness={0.8} />
      </mesh>
      <group position={[0, 1.6, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.3, 12, 12]} />
          <meshStandardMaterial color="#ffd43b" roughness={0.6} />
        </mesh>
        {petals.map((i) => {
          if (i >= petalCount) return null;
          const angle = (i / 12) * Math.PI * 2;
          const isDrooping = i < Math.round(droop * 12);
          const tilt = isDrooping ? 0.85 - lift * 0.8 : 0.15 - lift * 0.12;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.52, -tilt * 0.28, Math.sin(angle) * 0.52]}
              rotation={[Math.sin(angle) * tilt, 0, -Math.cos(angle) * tilt]}
              castShadow
            >
              <sphereGeometry args={[0.26, 10, 10]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
          );
        })}
      </group>
      {/* Small name tag stake in the soil */}
      <group position={[0.55, 0, 0.45]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.08, 0.6, 0.08]} />
          <NoiseMaterial kind="wood" color="#8a5a33" repeat={[1, 1]} bumpScale={0.03} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.68, 0]} castShadow>
          <boxGeometry args={[0.62, 0.36, 0.05]} />
          <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.02} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

/** Blue watering can prop */
const WateringCanProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <cylinderGeometry args={[0.42, 0.48, 0.7, 12]} />
      <NoiseMaterial kind="metal" color="#1971c2" repeat={[1, 1]} metalness={0.4} roughness={0.45} />
    </mesh>
    <mesh position={[0.55, 0.15, 0]} rotation={[0, 0, -0.7]} castShadow>
      <cylinderGeometry args={[0.09, 0.13, 0.7, 8]} />
      <NoiseMaterial kind="metal" color="#1864ab" repeat={[1, 1]} metalness={0.4} roughness={0.45} />
    </mesh>
  </group>
);

/** Hospital bed prop */
const HospitalBedProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 0.5, 4.4]} />
      <NoiseMaterial kind="metal" color="#ced4da" repeat={[2, 3]} metalness={0.4} roughness={0.5} />
    </mesh>
    <mesh position={[0, 1.1, 0.1]} castShadow>
      <boxGeometry args={[2.2, 0.35, 4.0]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Inline interior (home / hospital) */
const InteriorRoom: React.FC<{hospital?: boolean; night?: boolean}> = ({hospital = false, night = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[22, 0.1, 18]} />
      <NoiseMaterial kind={hospital ? 'concrete' : 'wood'} color={hospital ? '#dbe4ea' : night ? '#5a4028' : '#8a5a33'} repeat={[6, 5]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <boxGeometry args={[22, 9, 0.4]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#eef3f7' : night ? '#8a7a66' : '#e9d8c3'} repeat={[6, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <mesh position={[-8, 4.5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 9, 18]} />
      <NoiseMaterial kind="stucco" color={hospital ? '#d7e2ec' : '#dcc7a8'} repeat={[5, 3]} bumpScale={0.04} roughness={0.9} />
    </mesh>
    <pointLight position={[0, 6.5, 1]} color={hospital ? '#e7f5ff' : night ? '#ffb36b' : '#ffd9a0'} intensity={night ? 22 : 38} distance={22} />
  </group>
);

/** Garden ground patch used over the town plaza for garden shots */
const GardenPatch: React.FC = () => (
  <group>
    <mesh position={[0, 0.28, -6.1]} receiveShadow>
      <boxGeometry args={[18, 0.16, 3.4]} />
      <NoiseMaterial kind="stucco" color="#4a7c3a" repeat={[8, 2]} bumpScale={0.06} roughness={0.95} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "Mothers Flower / Her Flower" (R20)
 * One shot per beat, boundaries exactly from mothers-flower-cues.json beatTimings.
 * Law device: a physical flower in a garden bed with a name-tag stake; petal count
 * follows the story petal math (12 -> 10 -> 9 -> 7 -> 3 -> 11). No floating counters.
 * Hero is Max (narrator Lina), kid scale.
 */
export const MothersFlowerShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inGarden = frame < 626 || (frame >= 788 && frame < 976) || (frame >= 1162 && frame < 1318) || frame >= 1318;
  const inHospital = frame >= 1162 && frame < 1318;
  const inHome = (frame >= 626 && frame < 788) || (frame >= 976 && frame < 1162) || (frame >= 1707 && frame < 1886);
  const gardenPrimary = inGarden && !inHospital && !inHome;

  let mood: TownMood = 'day';
  if (frame >= 1162 && frame < 1318) mood = 'night';
  else if (frame >= 1318 && frame < 1707) mood = 'golden';
  else if (frame >= 2466) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 4, 6.5], lookAt: [0, 2.2, -6.1], fov: 48};

  if (frame < 158) {
    // Shot 1 (hook_1): Garden row push-in stopping on Lina tagged flower
    const t = frame / 158;
    cam = {pos: [lerp(-3.4, -0.6, t), lerp(4.4, 3.6, t), lerp(4.6, 3.2, t)], lookAt: [lerp(-2, 0, t), 1.9, -6.1], fov: 48};
  } else if (frame < 300) {
    // Shot 2 (hook_2): Two flower examples, one blooms, one wilts
    const t = (frame - 158) / 142;
    cam = {pos: [lerp(-2.4, 1.8, t), 3.5, lerp(3.4, 3, t)], lookAt: [lerp(-1.8, 1.8, t), 1.9, -6.1], fov: 46};
  } else if (frame < 466) {
    // Shot 3 (hook_3): Close on Lina flower, tilt up to her face
    const t = (frame - 300) / 166;
    cam = {pos: [lerp(0.8, 0.3, t), lerp(3, 3.7, t), lerp(2.2, 3.2, t)], lookAt: [0, lerp(1.8, 2.5, t), -6.1], fov: 45};
  } else if (frame < 626) {
    // Shot 4 (world_1): Wide row, neighbours tall, Lina flower lower
    const t = (frame - 466) / 160;
    cam = {pos: [lerp(-2.8, -1, t), lerp(4.6, 4.1, t), lerp(6, 5, t)], lookAt: [0, 2.1, -6.1], fov: 50};
  } else if (frame < 788) {
    // Shot 5 (world_2): Home dawn then sleeping Mom, garden cutaway feel
    const t = (frame - 626) / 162;
    cam = {pos: [lerp(-1.4, -0.5, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [0.2, 2.5, -3.6], fov: 47};
  } else if (frame < 976) {
    // Shot 6 (stakes_1): Garden cuts feel, drift locked ending on falling petals flower
    const t = (frame - 788) / 188;
    cam = {pos: [lerp(-1.8, 0.4, t), lerp(3.8, 3.3, t), lerp(4, 3, t)], lookAt: [0, 1.9, -6.1], fov: 47};
  } else if (frame < 1162) {
    // Shot 7 (stakes_2): Bright home montage drift, forced smile, flower held at 7
    const t = (frame - 976) / 186;
    cam = {pos: [lerp(-2.4, 1.6, t), 3.8, lerp(4.4, 3.8, t)], lookAt: [lerp(-1.2, 0.8, t), 2.5, -3.6], fov: 48};
  } else if (frame < 1318) {
    // Shot 8 (stakes_3): 3am garden close on lifting petal (garden side of the beat)
    const t = (frame - 1162) / 156;
    cam = {pos: [lerp(0.9, 0.3, t), 3.2, lerp(2.6, 1.9, t)], lookAt: [0, 1.9, -6.1], fov: 44};
  } else if (frame < 1527) {
    // Shot 9 (climax_1): Dawn garden long shot down the row, Mom watering
    const t = (frame - 1318) / 209;
    cam = {pos: [lerp(-4.2, -1.6, t), lerp(4.4, 3.9, t), lerp(5.4, 4.4, t)], lookAt: [lerp(-1.6, 0.6, t), 2.2, -6.1], fov: 49};
  } else if (frame < 1707) {
    // Shot 10 (climax_2): Push-in on Lina as understanding breaks through
    const t = (frame - 1527) / 180;
    cam = {pos: [lerp(0.9, 0.3, t), 3.6, lerp(3, 2.2, t)], lookAt: [-0.8, 2.4, -6], fov: 45};
  } else if (frame < 1886) {
    // Shot 11 (climax_3): Kitchen two-shot over the plate, then bag by door feel
    const t = (frame - 1707) / 179;
    cam = {pos: [lerp(-1.2, -0.4, t), 3.7, lerp(4.2, 3.5, t)], lookAt: [0, 2.4, -3.6], fov: 47};
  } else if (frame < 2071) {
    // Shot 12 (twist_1): Lina POV, bag slips, nearly dead 3-petal flower fills frame
    const t = (frame - 1886) / 185;
    cam = {pos: [lerp(-1, -0.2, t), lerp(3.8, 3.2, t), lerp(3.8, 2.6, t)], lookAt: [0, 1.8, -6.1], fov: 46};
  } else if (frame < 2209) {
    // Shot 13 (twist_2): Mom runs in, settles into still hug two-shot
    const t = (frame - 2071) / 138;
    cam = {pos: [lerp(1.8, 0.6, t), lerp(4, 3.6, t), lerp(4.6, 3.8, t)], lookAt: [0.2, 2.3, -6.1], fov: 47};
  } else if (frame < 2320) {
    // Shot 14 (twist_3): Close on flower lifting, Lina face soft behind
    const t = (frame - 2209) / 111;
    cam = {pos: [lerp(0.7, 0.25, t), 3.1, lerp(2.4, 1.8, t)], lookAt: [0, 1.9, -6.1], fov: 44};
  } else if (frame < 2466) {
    // Shot 15 (twist_4): Three-shot at flower height, gardener delivers the rule
    const t = (frame - 2320) / 146;
    cam = {pos: [lerp(-1.4, -0.5, t), 3.4, lerp(4, 3.4, t)], lookAt: [0.2, 2.1, -6.1], fov: 46};
  } else if (frame < 2556) {
    // Shot 16 (finale_1): Golden close circling flower head, 11 of 12 with one gap
    const t = (frame - 2466) / 90;
    cam = {pos: [lerp(-1.2, 0.9, t), 3.3, lerp(2.8, 2.4, t)], lookAt: [0, 1.9, -6.1], fov: 45};
  } else {
    // Shot 17 (finale_2): Still close, Mom fingertip at the empty space
    const t = (frame - 2556) / Math.max(1, MOTHERS_FLOWER_DURATION - 2556);
    cam = {pos: [lerp(0.6, 0.25, t), 3.2, lerp(2.4, 2, t)], lookAt: [0, 1.9, -6.1], fov: 44};
  }

  // Petal math from STORY.md
  let petalCount = 12;
  let droop = 5 / 12;
  let lift = 0;
  if (frame >= 788 && frame < 850) { petalCount = 10; droop = 0.3; }
  else if (frame >= 850 && frame < 910) { petalCount = 9; droop = 0.3; }
  else if (frame >= 910 && frame < 1886) { petalCount = 7; droop = 0.35; }
  if (frame >= 1162 && frame < 1318) { petalCount = 7; lift = interpolate(frame, [1162, 1260], [0, 0.5], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}); }
  if (frame >= 1886 && frame < 2209) { petalCount = 3; droop = 0.9; lift = 0; }
  if (frame >= 2209 && frame < 2466) { petalCount = 3; droop = 0.2; lift = interpolate(frame, [2209, 2310], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}); }
  if (frame >= 2466) { petalCount = 11; droop = 0; lift = 0.6; }

  const momRunX = lerp(7.5, 3.1, Math.max(0, Math.min(1, (frame - 2071) / 90)));
  const momWaterX = lerp(-3.4, 1.8, Math.max(0, Math.min(1, (frame - 1318) / 209)));

  const maxFace: FaceId =
    frame < 300 ? 'neutral' : frame < 466 ? 'neutral' : frame < 626 ? 'crying' : frame < 788 ? 'scared' : frame < 976 ? 'neutral' : frame < 1162 ? 'bigSmile' : frame < 1318 ? 'woah' : frame < 1527 ? 'shocked' : frame < 1707 ? 'crying' : frame < 1886 ? 'crying' : frame < 2071 ? 'shocked' : frame < 2209 ? 'crying' : 'calmSmile';
  const maxPose: PoseName = frame >= 976 && frame < 1162 ? 'talk' : 'idle';

  return (
    <AbsoluteFill style={{backgroundColor: gardenPrimary ? '#0b1026' : '#141a26'}}>
      <Audio src={staticFile('audio/mothers-flower.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {gardenPrimary ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            <GardenPatch />
            <GardenFlowerProp position={[-3.6, 0.35, -6.1]} petalCount={12} droop={0} color="#ffd43b" />
            <GardenFlowerProp position={[0, 0.35, -6.1]} petalCount={petalCount} droop={droop} lift={lift} color="#ff8fab" scale={1.15} />
            <GardenFlowerProp position={[3.6, 0.35, -6.1]} petalCount={12} droop={0.05} color="#b197fc" />
            {/* Max (hero, narrator Lina) */}
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={maxFace} skinColor="#F2CCA8" pose={maxPose} scale={0.72} position={frame >= 1318 && frame < 1707 ? [-1.7, 0.2, -3.4] : [0, 0.2, -3.2]} rotation={[0, 0.1, 0]} />
            {/* Other children in early garden beats */}
            {frame < 626 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="happy" skinColor="#D9A173" pose="idle" scale={0.72} position={[-3.6, 0.2, -3.2]} rotation={[0, 0.3, 0]} phaseOffset={0.7} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Black_Messy_Anime" face="happy" skinColor="#E6B891" pose="idle" scale={0.72} position={[3.6, 0.2, -3.2]} rotation={[0, -0.3, 0]} phaseOffset={1.2} />
              </>
            )}
            {/* Mom watering at dawn (climax_1) */}
            {frame >= 1318 && frame < 1527 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="tired" skinColor="#F5DEC9" pose="idle" position={[momWaterX, 0.2, -6]} rotation={[0, 0.2, 0]} phaseOffset={0.4} />
                <WateringCanProp position={[momWaterX + 0.8, 1.1, -5.4]} />
              </>
            )}
            {/* Mom searching / running / holding in twists and finale */}
            {frame >= 2071 && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face={frame >= 2556 ? 'calmSmile' : 'laugh'} skinColor="#F5DEC9" pose={frame >= 2071 && frame < 2209 ? 'run' : 'idle'} position={frame >= 2071 && frame < 2209 ? [momRunX, 0.2, -4.6] : [2.9, 0.2, -4.4]} rotation={[0, -0.35, 0]} phaseOffset={0.4} />
              </>
            )}
            {/* Gardener in twist_4 */}
            {frame >= 2320 && frame < 2466 && (
              <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="calmSmile" skinColor="#F5DEC9" pose="talk" position={[-3.1, 0.2, -4.4]} rotation={[0, 0.4, 0]} phaseOffset={0.2} />
            )}
            {/* Packed bag by Lina in twist_1 */}
            {frame >= 1886 && frame < 2071 && (
              <mesh position={[1.1, 0.55, -3.4]} castShadow>
                <boxGeometry args={[0.9, 1.1, 0.55]} />
                <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} bumpScale={0.04} roughness={0.8} />
              </mesh>
            )}
          </>
        ) : (
          <>
            <InteriorRoom hospital={inHospital} night={frame >= 1707 && frame < 1886} />
            {inHospital && <HospitalBedProp position={[2.6, 0, -4.4]} />}
            {inHospital && (
              <>
                <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Blonde_Bob" face="laugh" skinColor="#F5DEC9" pose="talk" position={[0.4, 0, -3.8]} rotation={[0, -0.3, 0]} phaseOffset={0.4} />
                <RobloxSeedCharacter outfit="Hospital_Patient" hair="Blonde" face="laugh" skinColor="#F2CCA8" pose="idle" position={[2.6, 0.55, -4.2]} rotation={[0, -0.2, 0]} phaseOffset={0.9} />
                {/* Garden flower visible as the other half of this beat: small bed by the window side */}
                <GardenFlowerProp position={[-3.4, 0, -3.6]} petalCount={7} droop={0.3} lift={lift} color="#ff8fab" />
              </>
            )}
            {!inHospital && (
              <>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={maxFace} skinColor="#F2CCA8" pose={maxPose} scale={0.72} position={[-1.4, 0, -3.5]} rotation={[0, 0.2, 0]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face={frame >= 1707 && frame < 1886 ? 'angry' : 'tired'} skinColor="#F5DEC9" pose="idle" position={[1.9, 0, -3.5]} rotation={[0, -0.3, 0]} phaseOffset={0.4} />
                {/* Replacement plate on the table in climax_3 */}
                {frame >= 1707 && frame < 1886 && (
                  <group position={[0.2, 0, -3.5]}>
                    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
                      <boxGeometry args={[2.6, 0.16, 1.6]} />
                      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 1]} bumpScale={0.05} roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 1.02, 0]} castShadow>
                      <cylinderGeometry args={[0.55, 0.45, 0.1, 16]} />
                      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[1, 1]} bumpScale={0.02} roughness={0.6} />
                    </mesh>
                  </group>
                )}
                {/* Packed bag in climax_3 bedroom half */}
                {frame >= 1790 && frame < 1886 && (
                  <mesh position={[-3.2, 0.55, -2.2]} castShadow>
                    <boxGeometry args={[0.9, 1.1, 0.55]} />
                    <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} bumpScale={0.04} roughness={0.8} />
                  </mesh>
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
