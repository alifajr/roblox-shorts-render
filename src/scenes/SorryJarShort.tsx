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
import cuesData from '../data/sorry-jar-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const SORRY_JAR_DURATION = cuesData.durationInFrames;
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

/** Physical glass jar of black beads (the law device), beads are spheres inside glass */
const BeadJarProp: React.FC<{
  position: [number, number, number];
  beadLevel?: number;
  greyBead?: boolean;
  dissolve?: number;
  scale?: number;
}> = ({position, beadLevel = 0.6, greyBead = false, dissolve = 0, scale = 1}) => {
  const visible = Math.max(0, Math.round(beadLevel * 9 * (1 - dissolve)));
  const beads: Array<[number, number, number]> = [
    [-0.22, 0.22, 0], [0.2, 0.22, 0.1], [0, 0.22, -0.18], [-0.15, 0.48, 0.12], [0.18, 0.48, -0.08],
    [0, 0.48, 0.18], [-0.2, 0.72, -0.05], [0.14, 0.72, 0.12], [0, 0.95, 0],
  ];
  return (
    <group position={position} scale={scale}>
      <mesh castShadow>
        <cylinderGeometry args={[0.52, 0.46, 1.5, 14, 1, true]} />
        <meshStandardMaterial color="#d3f9ff" roughness={0.12} transparent opacity={0.32} side={2} />
      </mesh>
      <mesh position={[0, -0.75, 0]} castShadow>
        <cylinderGeometry args={[0.46, 0.46, 0.08, 14]} />
        <meshStandardMaterial color="#a5d8ff" roughness={0.2} transparent opacity={0.6} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.12, 14]} />
        <NoiseMaterial kind="wood" color="#8a5a33" repeat={[1, 1]} bumpScale={0.03} roughness={0.8} />
      </mesh>
      {beads.slice(0, visible).map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <sphereGeometry args={[0.19, 10, 10]} />
          <meshStandardMaterial color="#141414" roughness={0.45} />
        </mesh>
      ))}
      {greyBead && (
        <mesh position={[0, 0.35, 0.22]} castShadow>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color="#868e96" roughness={0.5} />
        </mesh>
      )}
      {dissolve > 0.05 && dissolve < 0.95 && (
        <pointLight position={[0, 0.4, 0.6]} color="#ffe066" intensity={8 * dissolve} distance={3.5} />
      )}
    </group>
  );
};

/** Small phone prop */
const PhoneProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[0.55, 0.95, 0.09]} />
      <NoiseMaterial kind="metal" color="#212529" repeat={[1, 1]} metalness={0.5} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0, 0.06]}>
      <boxGeometry args={[0.45, 0.8, 0.02]} />
      <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={0.7} roughness={0.3} />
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
    <mesh position={[0, 1.2, 0.9]} castShadow>
      <boxGeometry args={[2.25, 0.25, 2.2]} />
      <NoiseMaterial kind="stucco" color="#d3f9ff" repeat={[2, 2]} bumpScale={0.05} roughness={0.88} />
    </mesh>
  </group>
);

/** Bedside table prop */
const BedsideTableProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[1.6, 1.1, 1.2]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.05} roughness={0.8} />
    </mesh>
  </group>
);

/** Inline interior (home / hospital share shell) */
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
    <pointLight position={[0, 6.5, 1]} color={hospital ? '#e7f5ff' : night ? '#ffb36b' : '#ffd9a0'} intensity={night ? 24 : 38} distance={22} />
  </group>
);

/**
 * Roblox Short: "Sorry Jar / One Bead Left" (R19)
 * One shot per beat, boundaries exactly from sorry-jar-cues.json beatTimings.
 * Law device: a physical glass jar with black bead spheres inside, carried at the
 * side or standing on a bedside table. No floating counters. Hero is Max (Kerem).
 */
export const SorryJarShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inTown = frame < 322;
  const inHospital = frame >= 1307;

  let mood: TownMood = 'day';
  if (frame >= 2350) mood = 'night';

  let cam: ShotCamera = {pos: [0, 4.2, 7], lookAt: [0, 2.6, -6.1], fov: 48};

  if (frame < 167) {
    // Shot 1 (hook_1): Town street push-in on Max jar in frame 1, crowd jars around
    const t = frame / 167;
    cam = {pos: [lerp(-1.6, 0.3, t), lerp(4.8, 4, t), lerp(7.4, 5.4, t)], lookAt: [-0.8, 2.2, -6.1], fov: 49};
  } else if (frame < 322) {
    // Shot 2 (hook_2): Close on two jars, one bead dissolves, grey bead does not
    const t = (frame - 167) / 155;
    cam = {pos: [lerp(0.9, 0.3, t), 3.4, lerp(2, 1.3, t)], lookAt: [0.4, 1.8, -6.1], fov: 44};
  } else if (frame < 463) {
    // Shot 3 (hook_3): Home doorway medium, Max heavy jar swinging
    const t = (frame - 322) / 141;
    cam = {pos: [lerp(-1.2, -0.4, t), 3.7, lerp(4.4, 3.6, t)], lookAt: [-1.2, 2.3, -3.5], fov: 46};
  } else if (frame < 616) {
    // Shot 4 (world_1): Kitchen then garden feel, drift ending on jar
    const t = (frame - 463) / 153;
    cam = {pos: [lerp(-2.6, 0.6, t), 3.8, lerp(4.6, 3.8, t)], lookAt: [lerp(-1.6, 0, t), 2.3, -3.6], fov: 47};
  } else if (frame < 780) {
    // Shot 5 (world_2): Bedroom over-shoulder feel, phone then jar close
    const t = (frame - 616) / 164;
    cam = {pos: [lerp(1.1, 0.4, t), 3.6, lerp(3, 2.2, t)], lookAt: [-1.2, 2.3, -3.5], fov: 45};
  } else if (frame < 919) {
    // Shot 6 (stakes_1): Living room push-in on Mom jar, grey bead centred
    const t = (frame - 780) / 139;
    cam = {pos: [lerp(-0.8, -0.2, t), 3.5, lerp(3.2, 2.3, t)], lookAt: [1.6, 2, -3.5], fov: 45};
  } else if (frame < 1068) {
    // Shot 7 (stakes_2): Still slow two-shot, Mom explains the grey bead
    const t = (frame - 919) / 149;
    cam = {pos: [lerp(0.7, 0.2, t), 3.6, lerp(3.8, 3.1, t)], lookAt: [0.4, 2.4, -3.5], fov: 46};
  } else if (frame < 1307) {
    // Shot 8 (stakes_3): Flashback doorway POV, Aras walks out, one-bead jar passes close
    const t = (frame - 1068) / 239;
    cam = {pos: [lerp(-1.8, -0.8, t), lerp(4, 3.6, t), lerp(4.8, 3.8, t)], lookAt: [lerp(0.4, 1.6, t), 2.4, -3.6], fov: 47};
  } else if (frame < 1474) {
    // Shot 9 (climax_1): Hospital waiting room, doors open, Aras enters
    const t = (frame - 1307) / 167;
    cam = {pos: [lerp(-2, -0.6, t), lerp(4.4, 3.9, t), lerp(6.2, 5, t)], lookAt: [lerp(0, 1.4, t), 2.6, -3.8], fov: 49};
  } else if (frame < 1644) {
    // Shot 10 (climax_2): Max POV push-in on Aras jar, still exactly one bead
    const t = (frame - 1474) / 170;
    cam = {pos: [lerp(0.8, 0.2, t), 3.5, lerp(2.8, 1.9, t)], lookAt: [1.8, 1.9, -3.5], fov: 44};
  } else if (frame < 1809) {
    // Shot 11 (climax_3): Through doorway long shot, Dad asleep, his jar by the bed
    const t = (frame - 1644) / 165;
    cam = {pos: [lerp(-1.4, -0.6, t), 3.7, lerp(4.4, 3.6, t)], lookAt: [0.8, 2.1, -4.2], fov: 46};
  } else if (frame < 1936) {
    // Shot 12 (twist_1): Slow lateral move connecting both one-bead jars
    const t = (frame - 1809) / 127;
    cam = {pos: [lerp(-2.6, 2.6, t), 3.7, lerp(4.6, 4.6, t)], lookAt: [lerp(-1.6, 1.6, t), 2.2, -3.8], fov: 48};
  } else if (frame < 2068) {
    // Shot 13 (twist_2): Bedside close, Aras bead dissolves into light
    const t = (frame - 1936) / 132;
    cam = {pos: [lerp(1, 0.4, t), 3.5, lerp(3, 2.3, t)], lookAt: [1.2, 2, -3.8], fov: 44};
  } else if (frame < 2207) {
    // Shot 14 (twist_3): Close on Dad face then his jar emptying
    const t = (frame - 2068) / 139;
    cam = {pos: [lerp(-0.8, -0.2, t), 3.5, lerp(3, 2.3, t)], lookAt: [0.2, 2.2, -4], fov: 44};
  } else if (frame < 2350) {
    // Shot 15 (twist_4): Still close on two empty jars side by side
    const t = (frame - 2207) / 143;
    cam = {pos: [lerp(0.6, 0.15, t), 3.2, lerp(2.6, 2, t)], lookAt: [0.6, 1.8, -4.1], fov: 43};
  } else if (frame < 2488) {
    // Shot 16 (finale_1): Night bedroom, Max counts his jar then picks up phone
    const t = (frame - 2350) / 138;
    cam = {pos: [lerp(-1, -0.3, t), lerp(3.8, 3.4, t), lerp(3.8, 3, t)], lookAt: [-0.8, 2.2, -3.5], fov: 46};
  } else {
    // Shot 17 (finale_2): Still medium, Max listening to the ringing phone
    const t = (frame - 2488) / Math.max(1, SORRY_JAR_DURATION - 2488);
    cam = {pos: [lerp(0.7, 0.3, t), 3.6, lerp(3.6, 3.1, t)], lookAt: [-0.8, 2.4, -3.5], fov: 45};
  }

  const dissolveAras = interpolate(frame, [1990, 2060], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const dissolveDad = interpolate(frame, [2140, 2200], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const dissolveTown = interpolate(frame, [190, 260], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const arasWalkX = lerp(5.4, 2.4, Math.max(0, Math.min(1, (frame - 1068) / 239)));
  const arasEnterX = lerp(6.2, 2.6, Math.max(0, Math.min(1, (frame - 1360) / 110)));

  const maxFace: FaceId =
    frame < 322 ? 'neutral' : frame < 463 ? 'smug' : frame < 616 ? 'neutral' : frame < 780 ? 'neutral' : frame < 919 ? 'woah' : frame < 1068 ? 'neutral' : frame < 1307 ? 'confused' : frame < 1474 ? 'scared' : frame < 1809 ? 'shocked' : frame < 1936 ? 'neutral' : frame < 2350 ? 'calmSmile' : 'yeah';
  const maxPose: PoseName = frame >= 2350 ? 'talk' : 'idle';

  return (
    <AbsoluteFill style={{backgroundColor: inTown ? '#0b1026' : '#141a26'}}>
      <Audio src={staticFile('audio/sorry-jar.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inTown ? (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />
            <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={maxFace} skinColor="#F2CCA8" pose="walk" scale={0.72} position={[-1.6, 0.2, -6.1]} rotation={[0, 0.3, 0]} />
            <BeadJarProp position={[-0.7, 1.6, -5.55]} beadLevel={0.85} dissolve={0} />
            <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="calmSmile" skinColor="#F5DEC9" pose="idle" position={[2.2, 0.2, -6.1]} rotation={[0, -0.2, 0]} phaseOffset={0.5} />
            <BeadJarProp position={[3.1, 1.9, -5.55]} beadLevel={0.35} dissolve={frame >= 167 ? dissolveTown : 0} />
            <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="neutral" skinColor="#D9A173" pose="walk" position={[-5.2, 0.2, -6.1]} rotation={[0, 0.4, 0]} phaseOffset={1.1} />
            <BeadJarProp position={[-4.3, 1.9, -5.55]} beadLevel={0.2} greyBead />
          </>
        ) : (
          <>
            <InteriorRoom hospital={inHospital} night={frame >= 2350} />
            {inHospital && <HospitalBedProp position={[0.2, 0, -4.6]} />}
            {inHospital && <BedsideTableProp position={[3.1, 0.55, -4.3]} />}
            {/* Dad in hospital bed */}
            {inHospital && frame >= 1644 && (
              <RobloxSeedCharacter outfit="Hospital_Patient" hair="Bacon_Brown" face={frame >= 2068 ? 'calmSmile' : 'tired'} skinColor="#F5DEC9" pose="idle" position={[0.2, 0.55, -4.4]} rotation={[0, 0, 0]} />
            )}
            {/* Max (hero, narrator Kerem) — not in bedside close shots where Aras/Dad dominate, keep present at doorway distance */}
            <RobloxSeedCharacter
              outfit="Street_Hoodie_Green"
              hair="Brown_Floof"
              face={maxFace}
              skinColor="#F2CCA8"
              pose={maxPose}
              scale={0.72}
              position={inHospital ? [-3.6, 0, -2.6] : [-1.4, 0, -3.5]}
              rotation={[0, 0.25, 0]}
            />
            <BeadJarProp
              position={inHospital ? [-2.8, 1.35, -2.1] : [-0.55, 1.35, -2.95]}
              beadLevel={0.95}
            />
            {frame >= 616 && frame < 780 && <PhoneProp position={[-0.5, 2.1, -2.7]} />}
            {frame >= 2350 && <PhoneProp position={[-0.55, 2.3, -2.8]} />}
            {/* Mom */}
            {((frame >= 463 && frame < 616) || (frame >= 780 && frame < 1068) || (frame >= 1307 && frame < 1474) || frame >= 2207) && (
              <>
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face={frame >= 780 ? 'calmSmile' : 'neutral'} skinColor="#F5DEC9" pose={frame >= 919 && frame < 1068 ? 'talk' : 'idle'} position={[1.9, 0, -3.5]} rotation={[0, -0.3, 0]} phaseOffset={0.4} />
                {(frame >= 780 && frame < 1068) && <BeadJarProp position={[2.75, 1.7, -2.95]} beadLevel={0.3} greyBead />}
              </>
            )}
            {/* Little sister blamed in world_1 */}
            {frame >= 463 && frame < 616 && (
              <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="shocked" skinColor="#F2CCA8" pose="shocked" scale={0.72} position={[2.4, 0, -1.4]} rotation={[0, -0.5, 0]} phaseOffset={0.8} />
            )}
            {/* Aras: flashback walk-out, hospital arrival, bedside */}
            {((frame >= 1068 && frame < 1307) || frame >= 1307) && (
              <>
                <RobloxSeedCharacter
                  outfit="Dark_Suit_Jacket"
                  hair="Black_Messy_Anime"
                  face={frame < 1307 ? 'angry' : frame < 1936 ? 'tired' : 'crying'}
                  skinColor="#E6B891"
                  pose={frame < 1307 ? 'walk' : frame >= 1307 && frame < 1474 ? 'walk' : 'idle'}
                  position={frame < 1307 ? [arasWalkX, 0, -3.6] : frame < 1474 ? [arasEnterX, 0, -3.6] : [1.9, 0, -3.4]}
                  rotation={[0, frame < 1307 ? -0.5 : -0.25, 0]}
                  phaseOffset={0.3}
                />
                <BeadJarProp
                  position={frame < 1307 ? [arasWalkX + 0.85, 1.9, -3.05] : frame < 1474 ? [arasEnterX + 0.85, 1.9, -3.05] : [2.75, 1.9, -2.85]}
                  beadLevel={0.12}
                  dissolve={frame >= 1936 ? dissolveAras : 0}
                />
              </>
            )}
            {/* Dad's one-bead jar by the bed / flashback Dad in doorway */}
            {frame >= 1068 && frame < 1307 && (
              <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="angry" skinColor="#F5DEC9" pose="idle" position={[-3.4, 0, -3.6]} rotation={[0, 0.4, 0]} />
            )}
            {inHospital && frame >= 1644 && (
              <BeadJarProp position={[3.1, 1.85, -4.3]} beadLevel={0.12} dissolve={frame >= 2068 ? dissolveDad : 0} />
            )}
            {frame >= 2207 && frame < 2350 && (
              <BeadJarProp position={[1.7, 1.85, -4.3]} beadLevel={0.12} dissolve={1} />
            )}
            {/* Dinner table collapse staging in climax_1 first half */}
            {frame >= 1307 && frame < 1380 && (
              <RobloxSeedCharacter outfit="Businessman_Suit" hair="Bacon_Brown" face="shocked" skinColor="#F5DEC9" pose="shocked" position={[-3.8, 0, -4.4]} rotation={[0, 0.3, 0]} phaseOffset={0.2} />
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
