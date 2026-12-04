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
import cuesData from '../data/the-fading-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const THE_FADING_DURATION = cuesData.durationInFrames;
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
 * DEVIATION NOTE (fading): RobloxSeedCharacter exposes NO opacity prop, so Elias
 * is never made transparent directly. Fading is conveyed in-world instead:
 * (1) he alone has NO ShadowDiscProp under his feet while everyone else does,
 * (2) a translucent glass shell prop stands around his upper body in later
 * shots, (3) wallpaper shows behind him through that shell at his cottage door,
 * and (4) in the finale his shadow disc physically pools back under his feet.
 */

/** Flat dark shadow disc that lives under a solid person's feet (physical ground prop) */
const ShadowDiscProp: React.FC<{
  position: [number, number, number];
  scaleIn?: number;
}> = ({position, scaleIn = 1}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={Math.max(0.01, scaleIn)}>
    <circleGeometry args={[1.05, 20]} />
    <meshStandardMaterial color="#10131a" transparent opacity={0.55} roughness={1} />
  </mesh>
);

/** Translucent glass shell that stands around the fading man (physical 3D prop, NOT the character) */
const GlassShellProp: React.FC<{position: [number, number, number]; strength?: number}> = ({
  position,
  strength = 0.22,
}) => (
  <group position={position}>
    <mesh position={[0, 2.5, 0]}>
      <cylinderGeometry args={[1.05, 1.15, 3.4, 14, 1, true]} />
      <meshStandardMaterial color="#dbeeff" transparent opacity={strength} roughness={0.12} metalness={0.1} side={2} depthWrite={false} />
    </mesh>
    <mesh position={[0, 4.55, 0]}>
      <sphereGeometry args={[1.02, 14, 12]} />
      <meshStandardMaterial color="#e7f5ff" transparent opacity={strength + 0.05} roughness={0.12} depthWrite={false} />
    </mesh>
    <pointLight position={[0, 3.2, 1.2]} color="#a5d8ff" intensity={5} distance={7} />
  </group>
);

/** Paper grocery bag (physical 3D prop) */
const GroceryBagProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.55, 0]} castShadow>
      <boxGeometry args={[1.1, 1.1, 0.8]} />
      <NoiseMaterial kind="stucco" color="#c9a06a" repeat={[1, 1]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-0.25, 1.25, 0]} castShadow>
      <sphereGeometry args={[0.28, 8, 8]} />
      <NoiseMaterial kind="stucco" color="#e03131" repeat={[1, 1]} roughness={0.7} />
    </mesh>
    <mesh position={[0.3, 1.3, 0.1]} castShadow>
      <cylinderGeometry args={[0.1, 0.16, 0.6, 8]} />
      <NoiseMaterial kind="stucco" color="#69b34c" repeat={[1, 1]} roughness={0.7} />
    </mesh>
  </group>
);

/** Great town registry book on a lectern (physical 3D prop; its pale page is plain paper, no floating text) */
const RegistryProp: React.FC<{position: [number, number, number]; pale?: boolean}> = ({position, pale = false}) => (
  <group position={position}>
    <mesh position={[0, 1.0, 0]} castShadow>
      <boxGeometry args={[0.5, 2.0, 0.5]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} roughness={0.85} />
    </mesh>
    <group position={[0, 2.15, 0]} rotation={[-0.35, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.6, 0.16, 1.8]} />
        <NoiseMaterial kind="stucco" color="#5b2a2a" repeat={[1, 1]} roughness={0.8} />
      </mesh>
      <mesh position={[-0.62, 0.11, 0]}>
        <boxGeometry args={[1.15, 0.04, 1.6]} />
        <NoiseMaterial kind="stucco" color={pale ? '#f8f9fa' : '#fffdf2'} repeat={[1, 1]} roughness={0.95} />
      </mesh>
      <mesh position={[0.62, 0.11, 0]}>
        <boxGeometry args={[1.15, 0.04, 1.6]} />
        <NoiseMaterial kind="stucco" color={pale ? '#eef1f4' : '#fff8e6'} repeat={[1, 1]} roughness={0.95} />
      </mesh>
      {pale && (
        <mesh position={[0.62, 0.14, 0]}>
          <boxGeometry args={[0.9, 0.02, 0.18]} />
          <meshStandardMaterial color="#dee2e6" roughness={1} />
        </mesh>
      )}
    </group>
  </group>
);

/** Small glowing phone (physical 3D prop, held up like a torch) */
const PhoneProp: React.FC<{position: [number, number, number]; bright?: boolean}> = ({position, bright = false}) => {
  const frame = useCurrentFrame();
  const pulse = bright ? 2.4 + Math.sin(frame * 0.4) * 0.5 : 1.4;
  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.62, 1.05, 0.1]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.06]}>
        <boxGeometry args={[0.5, 0.9, 0.03]} />
        <meshStandardMaterial color="#a5d8ff" emissive="#74c0fc" emissiveIntensity={pulse} />
      </mesh>
      <pointLight position={[0, 0, 0.8]} color="#74c0fc" intensity={bright ? 12 : 5} distance={7} />
    </group>
  );
};

/** Simple bed (physical 3D prop) */
const BedProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.5, 4.6]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[2, 3]} bumpScale={0.08} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.95, 0.1]} castShadow receiveShadow>
      <boxGeometry args={[2.35, 0.42, 4.2]} />
      <NoiseMaterial kind="stucco" color="#f8f9fa" repeat={[2, 3]} bumpScale={0.05} roughness={0.85} />
    </mesh>
    <mesh position={[0, 1.05, 0.85]} castShadow>
      <boxGeometry args={[2.42, 0.3, 2.4]} />
      <NoiseMaterial kind="stucco" color="#b197fc" repeat={[2, 2]} bumpScale={0.07} roughness={0.88} />
    </mesh>
    <mesh position={[0, 1.28, -1.55]} rotation={[0.15, 0, 0]} castShadow>
      <boxGeometry args={[1.5, 0.3, 0.9]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.04} roughness={0.85} />
    </mesh>
  </group>
);

/** Inline room: floor, back wall, side wall, warm/cool light (interior set) */
const RoomSet: React.FC<{wallpaper?: boolean; warm?: boolean}> = ({wallpaper = false, warm = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[26, 0.1, 20]} />
      <NoiseMaterial kind="wood" color="#7d6647" repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5, -6]} receiveShadow>
      <boxGeometry args={[26, 10, 0.4]} />
      <NoiseMaterial kind="stucco" color={wallpaper ? '#a8c3a0' : warm ? '#e9dcc3' : '#cfd8e3'} repeat={[6, 2]} bumpScale={0.06} roughness={0.9} />
    </mesh>
    <mesh position={[-9, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 20]} />
      <NoiseMaterial kind="stucco" color={wallpaper ? '#93b189' : '#bcc9d6'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {wallpaper &&
      [-3, 0, 3].map((x) => (
        <mesh key={x} position={[x, 5, -5.75]}>
          <boxGeometry args={[0.18, 9, 0.06]} />
          <NoiseMaterial kind="stucco" color="#cfe3c8" repeat={[1, 3]} roughness={0.9} />
        </mesh>
      ))}
    <pointLight position={[0, 6.5, 2]} color={warm ? '#ffd9a0' : '#cfe4ff'} intensity={36} distance={30} />
  </group>
);

/** Framed photo on a wall (physical 3D prop) */
const PhotoFrameProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh castShadow>
      <boxGeometry args={[1.6, 2.0, 0.1]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.1, 0.07]}>
      <boxGeometry args={[1.3, 1.6, 0.04]} />
      <NoiseMaterial kind="stucco" color="#ffe8cc" repeat={[1, 1]} roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.45, 0.1]}>
      <sphereGeometry args={[0.3, 10, 10]} />
      <NoiseMaterial kind="stucco" color="#f2cca8" repeat={[1, 1]} roughness={0.85} />
    </mesh>
    <mesh position={[0, -0.35, 0.1]}>
      <boxGeometry args={[0.85, 0.9, 0.04]} />
      <NoiseMaterial kind="stucco" color="#364fc7" repeat={[1, 1]} roughness={0.85} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "Nobody Says His Name / The Fading" (R27)
 * One shot per beat; boundaries are the exact beatTimings startFrames from
 * src/data/the-fading-cues.json. See DEVIATION NOTE above for how fading is
 * shown without a character opacity prop. Max plays young Theo (scale 0.72).
 */
export const TheFadingShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom =
    (frame >= 879 && frame < 1078) ||
    (frame >= 1295 && frame < 2104) ||
    (frame >= 2326 && frame < 2492);

  let mood: TownMood = 'day';
  if (frame >= 1845 && frame < 2492) mood = 'night';
  else if (frame >= 2492) mood = 'golden';
  if (frame >= 2104 && frame < 2326) mood = 'night';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 100) {
    // Shot 1 (hook_1): Long street at noon — every shadow crisp except one distant man with none
    const t = frame / 100;
    cam = {pos: [lerp(-13.2, -12.4, t), 4.6, lerp(8.0, 7.2, t)], lookAt: [-14.8, 3.0, -6.2], fov: 50};
  } else if (frame < 246) {
    // Shot 2 (hook_2): Close on Elias — no shadow disc, glass shell forming, voice thin
    const t = (frame - 100) / 146;
    cam = {pos: [lerp(-11.8, -12.3, t), 4.1, lerp(1.8, 1.0, t)], lookAt: [-14.6, 3.5, -6.0], fov: 44};
  } else if (frame < 479) {
    // Shot 3 (world_1): Bright noisy town — loud greetings, name-saying everywhere
    const t = (frame - 246) / 233;
    cam = {pos: [lerp(-4.5, -3.0, t), 4.8, lerp(7.8, 6.8, t)], lookAt: [-3.5, 3.2, -6.1], fov: 50};
  } else if (frame < 670) {
    // Shot 4 (world_2): Edge of town — Elias alone, passers-by do not greet him
    const t = (frame - 479) / 191;
    cam = {pos: [lerp(12.5, 13.6, t), 4.7, lerp(7.6, 6.6, t)], lookAt: [14.6, 3.0, -6.1], fov: 49};
  } else if (frame < 879) {
    // Shot 5 (stakes_1): Theo delivers groceries; neighbours greet Elias as sir, old man — never a name
    const t = (frame - 670) / 209;
    cam = {pos: [lerp(11.8, 12.6, t), 4.3, lerp(4.6, 3.8, t)], lookAt: [14.2, 3.3, -5.9], fov: 46};
  } else if (frame < 1078) {
    // Shot 6 (stakes_2): Cottage doorway — wallpaper visible behind Elias through the glass shell
    const t = (frame - 879) / 199;
    cam = {pos: [lerp(1.8, 1.1, t), 4.0, lerp(3.4, 2.6, t)], lookAt: [0.2, 3.4, -3.6], fov: 44};
  } else if (frame < 1295) {
    // Shot 7 (stakes_3): ACTIVE SPEAKER — the Postman counts on his fingers: 340 days, 25 left
    const t = (frame - 1078) / 217;
    cam = {pos: [lerp(-6.8, -7.4, t), 4.1, lerp(1.8, 1.0, t)], lookAt: [-9.4, 3.5, -6.0], fov: 44};
  } else if (frame < 1514) {
    // Shot 8 (climax_1): Library — Theo finds the registry, the name ELIAS written in pale ink
    const t = (frame - 1295) / 219;
    cam = {pos: [lerp(1.6, 1.0, t), lerp(4.8, 4.2, t), lerp(3.2, 2.4, t)], lookAt: [0, 2.6, -3.4], fov: 44};
  } else if (frame < 1632) {
    // Shot 9 (climax_2): ACTIVE SPEAKER — Elias raises a glass-shelled hand: Dont. It must be hers.
    const t = (frame - 1514) / 118;
    cam = {pos: [lerp(2.2, 1.7, t), 4.0, lerp(2.2, 1.5, t)], lookAt: [1.9, 3.5, -3.5], fov: 44};
  } else if (frame < 1845) {
    // Shot 10 (climax_3): Care home — Miriam awake and silent, the keeper photo on the wall
    const t = (frame - 1632) / 213;
    cam = {pos: [lerp(-3.2, -2.4, t), 4.3, lerp(5.6, 4.8, t)], lookAt: [0.6, 2.8, -4.2], fov: 47};
  } else if (frame < 2104) {
    // Shot 11 (climax_4): Night bedroom — Theos phone rings from the care home, he bolts upright
    const t = (frame - 1845) / 259;
    cam = {pos: [lerp(-1.8, -1.2, t), 4.0, lerp(3.0, 2.2, t)], lookAt: [-1.6, 3.4, -3.4], fov: 44};
  } else if (frame < 2326) {
    // Shot 12 (twist_1): Night run — Theo sprints through town, phone held high like a torch
    const t = (frame - 2104) / 222;
    const runX = lerp(-9.0, 3.5, t);
    cam = {pos: [runX + 1.4, 4.0, 2.8], lookAt: [runX, 3.1, -5.9], fov: 46};
  } else if (frame < 2465) {
    // Shot 13 (twist_2): Care home — Miriam looks at the pale shape on the phone, her mouth moves
    const t = (frame - 2326) / 139;
    cam = {pos: [lerp(1.8, 1.3, t), 3.9, lerp(2.6, 1.9, t)], lookAt: [0.8, 3.4, -3.6], fov: 44};
  } else if (frame < 2492) {
    // Shot 14 (finale_1): ACTIVE SPEAKER — Miriam whispers it at last: Elias. Elias.
    const t = (frame - 2465) / 27;
    cam = {pos: [lerp(1.2, 1.0, t), 3.8, lerp(1.8, 1.5, t)], lookAt: [0.8, 3.5, -3.6], fov: 42};
  } else if (frame < 2688) {
    // Shot 15 (finale_2): Ground level — Eliass shadow pools back under his feet like spilled ink
    const t = (frame - 2492) / 196;
    cam = {pos: [lerp(12.6, 13.2, t), lerp(2.2, 1.8, t), lerp(3.4, 2.6, t)], lookAt: [14.6, 1.2, -6.0], fov: 46};
  } else {
    // Shot 16 (finale_3): Golden pull-back — Elias laughing, the street saying his name again
    const t = (frame - 2688) / Math.max(1, THE_FADING_DURATION - 2688);
    cam = {pos: [lerp(12.8, 11.2, t), lerp(4.6, 5.6, t), lerp(5.0, 8.0, t)], lookAt: [14.4, 3.4, -6.1], fov: 50};
  }

  const shadowReturn = interpolate(frame, [2492, 2580], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const runX = lerp(-9.0, 3.5, Math.max(0, Math.min(1, (frame - 2104) / 222)));
  const eliasFace: FaceId = frame < 1514 ? 'tired' : frame < 1632 ? 'scared' : frame < 2492 ? 'neutral' : frame < 2688 ? 'shocked' : 'laugh';
  const eliasPose: PoseName = frame < 1514 ? 'idle' : frame < 1632 ? 'point' : frame < 2492 ? 'idle' : 'wave';
  const theoFace: FaceId = frame < 879 ? 'calmSmile' : frame < 1295 ? 'confused' : frame < 1845 ? 'shocked' : frame < 2104 ? 'woah' : 'happy';
  const miriamFace: FaceId = frame < 2326 ? 'neutral' : frame < 2465 ? 'ohMy' : 'calmSmile';

  // Reusable Elias block (town coords) is inlined per shot below for exact spacing control.
  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/the-fading.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomSet wallpaper={frame >= 879 && frame < 1078} warm={frame >= 1295 && frame < 1632} />

            {/* Shot 6: cottage doorway — Theo sees the wallpaper behind Elias */}
            {frame >= 879 && frame < 1078 && (
              <>
                <GlassShellProp position={[1.9, 0, -3.6]} strength={0.3} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair={null} face="tired" skinColor="#F5DEC9" pose="idle" position={[1.9, 0, -3.6]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="woah" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-1.6, 0, -3.2]} rotation={[0, 0.55, 0]} />
                <mesh position={[-4.4, 1.1, -2.6]} castShadow>
                  <cylinderGeometry args={[0.09, 0.13, 0.7, 8]} />
                  <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={1.8} />
                </mesh>
              </>
            )}

            {/* Shot 8: library registry */}
            {frame >= 1295 && frame < 1514 && (
              <>
                <RegistryProp position={[0, 0, -3.4]} pale />
                <NotebookBooksProp position={[-5.2, 0, -5.0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="point" scale={0.72} position={[-0.4, 0, -0.6]} rotation={[0, 0.15, 0]} />
              </>
            )}

            {/* Shot 9: Elias refuses — cottage interior two-shot */}
            {frame >= 1514 && frame < 1632 && (
              <>
                <GlassShellProp position={[1.9, 0, -3.5]} strength={0.26} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair={null} face={eliasFace} skinColor="#F5DEC9" pose={eliasPose} position={[1.9, 0, -3.5]} rotation={[0, -0.4, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-1.7, 0, -3.1]} rotation={[0, 0.6, 0]} />
              </>
            )}

            {/* Shots 10, 13, 14: care home — Miriam in bed */}
            {(frame >= 1632 && frame < 1845) || (frame >= 2326 && frame < 2492) ? (
              <>
                <BedProp position={[0.8, 0, -4.4]} />
                <PhotoFrameProp position={[-3.6, 4.6, -5.72]} />
                <RobloxSeedCharacter outfit="Hospital_Patient" hair="Blonde_Bob" face={miriamFace} skinColor="#F5DEC9" pose={frame >= 2326 ? 'talk' : 'idle'} position={[0.8, 0.55, -4.6]} rotation={[-0.3, 0, 0]} />
                {frame >= 2326 && (
                  <>
                    <PhoneProp position={[3.9, 2.6, -2.6]} bright />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="point" scale={0.72} position={[4.3, 0, -1.4]} rotation={[0, -0.7, 0]} />
                  </>
                )}
                {frame < 2326 && (
                  <RobloxSeedCharacter outfit="Doctor_LabCoat" hair="Cute_Girl" face="calmSmile" skinColor="#E6B891" pose="idle" phaseOffset={0.5} position={[-3.1, 0, -3.4]} rotation={[0, 0.5, 0]} />
                )}
              </>
            ) : null}

            {/* Shot 11: Theo's dark bedroom, phone ringing */}
            {frame >= 1845 && frame < 2104 && (
              <>
                <BedProp position={[2.8, 0, -4.4]} />
                <PhoneProp position={[-1.6, 1.6, -2.4]} bright />
                <mesh position={[-1.6, 0.75, -2.4]} castShadow>
                  <boxGeometry args={[1.4, 1.5, 1.2]} />
                  <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.06} roughness={0.8} />
                </mesh>
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="shocked" scale={0.72} position={[-1.5, 0, -3.3]} rotation={[0, 0.3, 0]} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* Shots 1-2: noon street, Elias distant and shadowless */}
            {frame < 246 && (
              <>
                <ShadowDiscProp position={[-17.2, 0.26, -6.2]} />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="happy" skinColor="#F5DEC9" pose="walk" position={[-17.2, 0.2, -6.2]} rotation={[0, Math.PI / 2, 0]} />
                <ShadowDiscProp position={[-11.8, 0.26, -6.2]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Cute_Girl" face="happy" skinColor="#D9A173" pose="walk" phaseOffset={0.8} position={[-11.8, 0.2, -6.2]} rotation={[0, -Math.PI / 2, 0]} />
                {frame >= 100 && <GlassShellProp position={[-14.6, 0.2, -6.0]} strength={0.18} />}
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair={null} face="tired" skinColor="#F5DEC9" pose="idle" phaseOffset={1.4} position={[-14.6, 0.2, -6.0]} />
              </>
            )}

            {/* Shot 3: loud greetings montage */}
            {frame >= 246 && frame < 479 && (
              <>
                <ShadowDiscProp position={[-6.4, 0.26, -6.1]} />
                <RobloxSeedCharacter outfit="Waiter_Vest" hair="Black_Messy_Anime" face="bigSmile" skinColor="#E6B891" pose="wave" position={[-6.4, 0.2, -6.1]} />
                <ShadowDiscProp position={[-3.4, 0.26, -6.1]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="laugh" skinColor="#F5DEC9" pose="wave" phaseOffset={0.7} position={[-3.4, 0.2, -6.1]} rotation={[0, -0.3, 0]} />
                <ShadowDiscProp position={[-0.4, 0.26, -6.1]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="calmSmile" skinColor="#F5DEC9" pose="talk" phaseOffset={1.2} position={[-0.4, 0.2, -6.1]} rotation={[0, 0.3, 0]} />
              </>
            )}

            {/* Shots 4-5: cottage step at the edge of town */}
            {frame >= 479 && frame < 879 && (
              <>
                <ShadowDiscProp position={[11.2, 0.26, -6.1]} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="neutral" skinColor="#C68659" pose="walk" position={[11.2, 0.2, -6.1]} rotation={[0, Math.PI / 2, 0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair={null} face={frame < 670 ? 'neutral' : 'calmSmile'} skinColor="#F5DEC9" pose="idle" phaseOffset={0.6} position={[14.6, 0.2, -6.0]} />
                {frame >= 670 && (
                  <>
                    <GroceryBagProp position={[12.5, 0.2, -4.6]} />
                    <ShadowDiscProp position={[12.9, 0.26, -3.4]} />
                    <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={theoFace} skinColor="#F2CCA8" pose="idle" scale={0.72} position={[12.9, 0.2, -3.4]} rotation={[0, -0.5, 0]} />
                    <ShadowDiscProp position={[17.4, 0.26, -6.1]} />
                    <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde" face="calmSmile" skinColor="#F2CCA8" pose="talk" phaseOffset={1.1} position={[17.4, 0.2, -6.1]} rotation={[0, -0.4, 0]} />
                  </>
                )}
              </>
            )}

            {/* Shot 7: postman delivers the countdown */}
            {frame >= 1078 && frame < 1295 && (
              <>
                <ShadowDiscProp position={[-9.4, 0.26, -6.0]} />
                <RobloxSeedCharacter outfit="Security_Guard" hair="Black_Messy_Anime" face="calmSmile" skinColor="#E6B891" pose="point" position={[-9.4, 0.2, -6.0]} />
                <ShadowDiscProp position={[-6.2, 0.26, -3.6]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[-6.2, 0.2, -3.6]} rotation={[0, -0.6, 0]} />
              </>
            )}

            {/* Shot 12: the night run */}
            {frame >= 2104 && frame < 2326 && (
              <>
                <ShadowDiscProp position={[runX, 0.26, -5.9]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="shocked" skinColor="#F2CCA8" pose="run" scale={0.72} position={[runX, 0.2, -5.9]} rotation={[0, Math.PI / 2 - 0.25, 0]} />
                <PhoneProp position={[runX + 0.9, 3.4, -5.4]} bright />
                <ShadowDiscProp position={[runX - 4.5, 0.26, 5.9]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="woah" skinColor="#D9A173" pose="wave" phaseOffset={0.5} position={[runX - 4.5, 0.2, 5.9]} rotation={[0, Math.PI, 0]} />
              </>
            )}

            {/* Shots 15-16: the shadow returns */}
            {frame >= 2492 && (
              <>
                <ShadowDiscProp position={[14.6, 0.26, -6.0]} scaleIn={shadowReturn} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair={null} face={eliasFace} skinColor="#F5DEC9" pose={eliasPose} position={[14.6, 0.2, -6.0]} />
                <ShadowDiscProp position={[11.6, 0.26, -3.8]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="bigSmile" skinColor="#F2CCA8" pose="wave" scale={0.72} phaseOffset={0.3} position={[11.6, 0.2, -3.8]} rotation={[0, -0.5, 0]} />
                <ShadowDiscProp position={[17.6, 0.26, -3.8]} />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde_Bob" face="laugh" skinColor="#F5DEC9" pose="wave" phaseOffset={0.9} position={[17.6, 0.2, -3.8]} rotation={[0, 0.5, 0]} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};

/** Shelf of library books (physical 3D prop) */
const NotebookBooksProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    {[0, 1, 2].map((row) => (
      <group key={row} position={[0, row * 1.6, 0]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[4.4, 0.14, 0.9]} />
          <NoiseMaterial kind="wood" color="#52301a" repeat={[2, 1]} roughness={0.85} />
        </mesh>
        {[-1.7, -1.0, -0.3, 0.4, 1.1, 1.8].map((x, i) => (
          <mesh key={i} position={[x, 0.75, 0]} castShadow>
            <boxGeometry args={[0.55, 1.3, 0.7]} />
            <NoiseMaterial kind="stucco" color={i % 3 === 0 ? '#7a4a2b' : i % 3 === 1 ? '#3f5d45' : '#74518c'} repeat={[1, 1]} roughness={0.85} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);
