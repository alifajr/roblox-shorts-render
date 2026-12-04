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
import cuesData from '../data/streetlight-secrets-cues.json';
import {RobloxTown, type TownMood} from '../scene/RobloxTown';
import {RobloxSeedCharacter} from '../components/RobloxSeedCharacter';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {ShortsHUD, type CaptionCue} from '../components/ShortsHUD';
import type {FaceId} from '../assets/catalog';
import type {PoseName} from '../animation/poses';

export const STREETLIGHT_SECRETS_DURATION = cuesData.durationInFrames;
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
 * The law device itself: a tall street lamp (physical 3D prop).
 * state: steady warm / flicker (erratic) / dying (fading out) / dead.
 */
const SecretLampProp: React.FC<{
  position: [number, number, number];
  state?: 'steady' | 'flicker' | 'dying' | 'dead';
}> = ({position, state = 'steady'}) => {
  const frame = useCurrentFrame();
  let glow = 1.7;
  let lightPower = 18;
  if (state === 'flicker') {
    glow = Math.floor(frame / 4) % 3 === 0 ? 0.25 : 2.4;
    lightPower = glow > 1 ? 24 : 3;
  } else if (state === 'dying') {
    const fade = interpolate(frame, [2348, 2500], [1, 0.12], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    glow = 1.8 * fade * (Math.floor(frame / 6) % 2 === 0 ? 1 : 0.55);
    lightPower = 20 * fade;
  } else if (state === 'dead') {
    glow = 0.03;
    lightPower = 0;
  }
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.75, 0.5, 12]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.19, 6.4, 10]} />
        <NoiseMaterial kind="metal" color="#343a40" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 6.85, 0]} castShadow>
        <cylinderGeometry args={[0.62, 0.4, 0.5, 10]} />
        <NoiseMaterial kind="metal" color="#212529" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, 6.45, 0]} castShadow>
        <sphereGeometry args={[0.4, 14, 14]} />
        <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={glow} />
      </mesh>
      {/* Small brass year plaque on the pole (physical detail, no floating text) */}
      <mesh position={[0, 2.1, 0.22]} castShadow>
        <boxGeometry args={[0.55, 0.4, 0.06]} />
        <NoiseMaterial kind="metal" color="#c9a227" metalness={0.7} roughness={0.35} />
      </mesh>
      {lightPower > 0 && <pointLight position={[0, 6.4, 0]} color="#ffd984" intensity={lightPower} distance={15} />}
    </group>
  );
};

/** Wooden ladder leaning ready (physical 3D prop) */
const LadderProp: React.FC<{position: [number, number, number]; rotY?: number}> = ({position, rotY = 0}) => (
  <group position={position} rotation={[0.12, rotY, 0]}>
    {[-0.45, 0.45].map((x, i) => (
      <mesh key={i} position={[x, 2.6, 0]} castShadow>
        <boxGeometry args={[0.16, 5.4, 0.16]} />
        <NoiseMaterial kind="wood" color="#8a6844" repeat={[1, 3]} bumpScale={0.06} roughness={0.85} />
      </mesh>
    ))}
    {[0.7, 1.6, 2.5, 3.4, 4.3].map((y, i) => (
      <mesh key={i} position={[0, y, 0]} castShadow>
        <boxGeometry args={[1.0, 0.13, 0.13]} />
        <NoiseMaterial kind="wood" color="#a37e50" repeat={[1, 1]} roughness={0.85} />
      </mesh>
    ))}
  </group>
);

/** Spare bulb resting in a small crate (physical 3D prop) */
const BulbCrateProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <boxGeometry args={[1.1, 0.6, 1.1]} />
      <NoiseMaterial kind="wood" color="#6b4226" repeat={[1, 1]} bumpScale={0.07} roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.85, 0]} castShadow>
      <sphereGeometry args={[0.3, 12, 12]} />
      <meshStandardMaterial color="#fff3bf" emissive="#ffd97d" emissiveIntensity={0.7} />
    </mesh>
    <mesh position={[0, 1.2, 0]} castShadow>
      <cylinderGeometry args={[0.14, 0.14, 0.22, 8]} />
      <NoiseMaterial kind="metal" color="#868e96" metalness={0.7} roughness={0.3} />
    </mesh>
  </group>
);

/** Town records ledger on a desk (physical 3D prop) */
const LedgerProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.8, 0.22, 2.4]} />
      <NoiseMaterial kind="wood" color="#52301a" repeat={[3, 1]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    {[[-2.1, -0.9], [2.1, -0.9], [-2.1, 0.9], [2.1, 0.9]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.6, z]} castShadow>
        <boxGeometry args={[0.22, 1.2, 0.22]} />
        <NoiseMaterial kind="wood" color="#3d2412" repeat={[1, 1]} roughness={0.85} />
      </mesh>
    ))}
    <group position={[0, 1.5, 0]} rotation={[-0.18, 0, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.4, 0.14, 1.7]} />
        <NoiseMaterial kind="stucco" color="#5b2a2a" repeat={[1, 1]} roughness={0.8} />
      </mesh>
      <mesh position={[-0.57, 0.09, 0]}>
        <boxGeometry args={[1.05, 0.04, 1.5]} />
        <NoiseMaterial kind="stucco" color="#fffdf2" repeat={[1, 1]} roughness={0.95} />
      </mesh>
      <mesh position={[0.57, 0.09, 0]}>
        <boxGeometry args={[1.05, 0.04, 1.5]} />
        <NoiseMaterial kind="stucco" color="#fff8e6" repeat={[1, 1]} roughness={0.95} />
      </mesh>
      {[0.1, 0.45, 0.8].map((z, i) => (
        <mesh key={i} position={[0.57, 0.12, -0.55 + z]}>
          <boxGeometry args={[0.8, 0.02, 0.08]} />
          <NoiseMaterial kind="stucco" color={i === 2 ? '#c92a2a' : '#868e96'} repeat={[1, 1]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  </group>
);

/** Inline room: floor, back wall with a childs window, side wall (interior set) */
const RoomSet: React.FC<{records?: boolean}> = ({records = false}) => (
  <group>
    <mesh position={[0, -0.05, 0]} receiveShadow>
      <boxGeometry args={[26, 0.1, 20]} />
      <NoiseMaterial kind="wood" color={records ? '#6d5a41' : '#5d7186'} repeat={[6, 5]} bumpScale={0.06} roughness={0.85} />
    </mesh>
    <mesh position={[0, 5, -6]} receiveShadow>
      <boxGeometry args={[26, 10, 0.4]} />
      <NoiseMaterial kind="stucco" color={records ? '#d8cbb2' : '#b8c8d8'} repeat={[6, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    <mesh position={[-9, 5, 0]} receiveShadow>
      <boxGeometry args={[0.4, 10, 20]} />
      <NoiseMaterial kind="stucco" color={records ? '#c6b696' : '#a5b8cc'} repeat={[4, 2]} bumpScale={0.05} roughness={0.9} />
    </mesh>
    {!records && (
      <>
        <mesh position={[3.5, 5.2, -5.75]} castShadow>
          <boxGeometry args={[3.4, 3.8, 0.18]} />
          <NoiseMaterial kind="wood" color="#495057" repeat={[1, 1]} roughness={0.8} />
        </mesh>
        <mesh position={[3.5, 5.2, -5.62]}>
          <boxGeometry args={[2.9, 3.3, 0.08]} />
          <meshStandardMaterial color="#16233d" emissive="#274268" emissiveIntensity={0.7} />
        </mesh>
      </>
    )}
    <pointLight position={[0, 6.5, 2]} color={records ? '#ffe3b3' : '#bcd6ff'} intensity={32} distance={30} />
  </group>
);

/** Closed front door with a brass knob (physical 3D prop) */
const DoorProp: React.FC<{position: [number, number, number]}> = ({position}) => (
  <group position={position}>
    <mesh position={[0, 2.9, 0]} castShadow>
      <boxGeometry args={[3.1, 5.9, 0.25]} />
      <NoiseMaterial kind="wood" color="#5d3a1a" repeat={[1, 2]} bumpScale={0.07} roughness={0.8} />
    </mesh>
    <mesh position={[1.05, 2.9, 0.22]} castShadow>
      <sphereGeometry args={[0.16, 10, 10]} />
      <NoiseMaterial kind="metal" color="#c9a227" metalness={0.75} roughness={0.3} />
    </mesh>
    <mesh position={[0, 6.05, 0]} castShadow>
      <boxGeometry args={[3.7, 0.35, 0.5]} />
      <NoiseMaterial kind="wood" color="#3d2412" repeat={[1, 1]} roughness={0.85} />
    </mesh>
  </group>
);

/**
 * Roblox Short: "What the Lamp Kept / Streetlight Secrets" (R28)
 * One shot per beat; boundaries are the exact beatTimings startFrames from
 * src/data/streetlight-secrets-cues.json. Law device = the physical street
 * lamp on Maras street. Max (scale 0.72) plays young Mara; Ben is a second
 * small character in a different outfit so the two never read as twins.
 */
export const StreetlightSecretsShort: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();

  const inRoom = (frame >= 841 && frame < 1013) || (frame >= 1216 && frame < 1416);

  let mood: TownMood = 'night';
  if (frame >= 1416 && frame < 2641) mood = 'warning';
  else if (frame >= 2641) mood = 'golden';

  let cam: ShotCamera = {pos: [0, 5.2, 7.6], lookAt: [0, 3.8, -10.5], fov: 48};

  if (frame < 181) {
    // Shot 1 (hook_1): Low angle up into a new lamp as a young couple whispers beneath it
    const t = frame / 181;
    cam = {pos: [lerp(-1.8, -1.0, t), lerp(2.6, 3.1, t), lerp(3.6, 2.8, t)], lookAt: [-2.9, 5.6, -6.3], fov: 46};
  } else if (frame < 322) {
    // Shot 2 (hook_2): Across town a lamp dies and speaks — the whole street freezes
    const t = (frame - 181) / 141;
    cam = {pos: [lerp(11.5, 12.6, t), 4.8, lerp(7.8, 6.8, t)], lookAt: [14.2, 4.2, -6.3], fov: 50};
  } else if (frame < 507) {
    // Shot 3 (world_1): Gags — a party secret blurts out; a ruined Mayor hurries away from a lamp
    const t = (frame - 322) / 185;
    cam = {pos: [lerp(-5.5, -4.2, t), 4.6, lerp(7.4, 6.4, t)], lookAt: [-3.2, 3.8, -6.3], fov: 49};
  } else if (frame < 655) {
    // Shot 4 (world_2): A wedding party hurries nervously past a flickering lamp
    const t = (frame - 507) / 148;
    cam = {pos: [lerp(4.5, 5.8, t), 4.7, lerp(7.6, 6.6, t)], lookAt: [7.0, 3.6, -6.3], fov: 50};
  } else if (frame < 841) {
    // Shot 5 (stakes_1): Reverent wide — Maras lamp, nine years burning, snow, dark house
    const t = (frame - 655) / 186;
    cam = {pos: [lerp(-0.8, 0.2, t), lerp(5.4, 5.0, t), lerp(9.5, 8.2, t)], lookAt: [0, 4.4, -6.4], fov: 49};
  } else if (frame < 1013) {
    // Shot 6 (stakes_2): Flashback from little Maras window — Dad walks away under the lamp
    const t = (frame - 841) / 172;
    cam = {pos: [lerp(2.2, 1.7, t), 4.4, lerp(2.8, 2.1, t)], lookAt: [3.4, 3.2, -4.8], fov: 45};
  } else if (frame < 1216) {
    // Shot 7 (climax_1): December night — Dad stands motionless under the lamp until dawn
    const t = (frame - 1013) / 203;
    cam = {pos: [lerp(-2.6, -1.8, t), 4.5, lerp(5.4, 4.6, t)], lookAt: [0, 3.6, -6.3], fov: 47};
  } else if (frame < 1416) {
    // Shot 8 (climax_2): Records office — Mara traces three bulbs in nine years in the ledger
    const t = (frame - 1216) / 200;
    cam = {pos: [lerp(1.7, 1.1, t), lerp(4.9, 4.3, t), lerp(3.4, 2.6, t)], lookAt: [0, 2.4, -3.4], fov: 44};
  } else if (frame < 1616) {
    // Shot 9 (climax_3): The lamp flickers hard; the electrician climbs down, shaking his head
    const t = (frame - 1416) / 200;
    cam = {pos: [lerp(-2.2, -1.5, t), lerp(3.2, 3.8, t), lerp(4.2, 3.4, t)], lookAt: [0, 5.2, -6.4], fov: 46};
  } else if (frame < 1679) {
    // Shot 10 (climax_4): ACTIVE SPEAKER — Ben, childs-eye view up at the huge flickering lamp
    const t = (frame - 1616) / 63;
    cam = {pos: [lerp(-2.4, -2.0, t), lerp(2.4, 2.7, t), lerp(2.4, 1.9, t)], lookAt: [-2.6, 4.4, -5.6], fov: 44};
  } else if (frame < 1919) {
    // Shot 11 (twist_1): Reveal pan — Mara runs in and finds Dad already standing guard
    const t = (frame - 1679) / 240;
    const maraX = lerp(-7.5, -3.4, Math.min(1, t * 1.5));
    cam = {pos: [lerp(-5.5, -1.6, t), 4.3, lerp(5.2, 4.2, t)], lookAt: [lerp(maraX, 0.4, t * 0.6), 3.5, -6.2], fov: 47};
  } else if (frame < 2139) {
    // Shot 12 (twist_2): ACTIVE SPEAKER — Dad under the dying light, looking up at the lamp
    const t = (frame - 1919) / 220;
    cam = {pos: [lerp(1.9, 1.3, t), 4.0, lerp(1.6, 0.9, t)], lookAt: [0.6, 3.7, -5.9], fov: 44};
  } else if (frame < 2348) {
    // Shot 13 (twist_3): Locked lamp-cam across the years — Dad appearing in snow, always guarding
    const t = (frame - 2139) / 209;
    cam = {pos: [lerp(-1.2, -0.6, t), 4.6, lerp(6.4, 5.6, t)], lookAt: [0, 3.4, -6.3], fov: 48};
  } else if (frame < 2529) {
    // Shot 14 (finale_1): Midnight push-in — Mara, Ben and Dad together as the light dims
    const t = (frame - 2348) / 181;
    cam = {pos: [lerp(-1.4, -0.7, t), lerp(4.4, 4.0, t), lerp(6.2, 4.6, t)], lookAt: [0, 3.9, -6.3], fov: 47};
  } else if (frame < 2641) {
    // Shot 15 (finale_2): The lamp speaks in Moms voice — hold on the three faces in its last light
    const t = (frame - 2529) / 112;
    cam = {pos: [lerp(0.9, 0.5, t), 3.9, lerp(1.4, 0.9, t)], lookAt: [0, 3.6, -6.1], fov: 43};
  } else {
    // Shot 16 (finale_3): Bright morning — Dad knocks on the family door like a normal man
    const t = (frame - 2641) / Math.max(1, STREETLIGHT_SECRETS_DURATION - 2641);
    cam = {pos: [lerp(-1.8, -0.8, t), lerp(5.0, 5.5, t), lerp(7.6, 9.4, t)], lookAt: [0, 3.6, -7.4], fov: 50};
  }

  const maraRunX = lerp(-7.5, -3.4, Math.min(1, Math.max(0, (frame - 1679) / 240) * 1.5));
  const maraPose: PoseName = frame < 1679 ? 'idle' : frame < 1919 ? 'idle' : frame < 2139 ? 'talk' : 'idle';
  const maraFace: FaceId = frame < 1416 ? 'neutral' : frame < 1679 ? 'confused' : frame < 1919 ? 'shocked' : frame < 2529 ? 'crying' : 'happy';
  const dadFace: FaceId = frame < 1919 ? 'neutral' : frame < 2139 ? 'calmSmile' : frame < 2529 ? 'calmSmile' : 'crying';

  return (
    <AbsoluteFill style={{backgroundColor: inRoom ? '#141a26' : '#0b1026'}}>
      <Audio src={staticFile('audio/streetlight-secrets.wav')} />
      <ThreeCanvas width={width} height={height} shadows dpr={1} camera={{fov: 46, near: 0.1, far: 280, position: [0, 5, 8]}}>
        <CameraController pos={cam.pos} lookAt={cam.lookAt} fov={cam.fov} />
        {inRoom ? (
          <>
            <RoomSet records={frame >= 1216} />
            {frame >= 841 && frame < 1013 && (
              <>
                <DoorProp position={[-4.5, 0, -5.6]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="crying" skinColor="#F2CCA8" pose="idle" scale={0.72} position={[1.2, 0, -2.6]} rotation={[0, 0.6, 0]} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face="neutral" skinColor="#E6B891" pose="walk" position={[4.6, 0, -3.2]} rotation={[0, Math.PI / 2, 0]} />
                <mesh position={[5.9, 0.9, -3.2]} castShadow>
                  <boxGeometry args={[0.7, 1.1, 0.45]} />
                  <NoiseMaterial kind="stucco" color="#7a4a2b" repeat={[1, 1]} roughness={0.85} />
                </mesh>
              </>
            )}
            {frame >= 1216 && frame < 1416 && (
              <>
                <LedgerProp position={[0, 0, -3.4]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="confused" skinColor="#F2CCA8" pose="point" scale={0.72} position={[-0.5, 0, -0.7]} rotation={[0, 0.1, 0]} />
                <RobloxSeedCharacter outfit="Teacher_Suspenders" hair="Bacon_Brown" face="neutral" skinColor="#F5DEC9" pose="idle" phaseOffset={0.6} position={[3.6, 0, -3.6]} rotation={[0, -0.5, 0]} />
              </>
            )}
          </>
        ) : (
          <>
            <RobloxTown mood={mood} showLawBillboard={false} hideSigns={true} />

            {/* Shot 1: new lamp, whispering couple */}
            {frame < 181 && (
              <>
                <SecretLampProp position={[-2.9, 0.2, -6.4]} />
                <RobloxSeedCharacter outfit="Casual_Bacon_Jacket" hair="Bacon_Brown" face="calmSmile" skinColor="#E6B891" pose="talk" position={[-4.3, 0.2, -5.2]} rotation={[0, 0.7, 0]} />
                <RobloxSeedCharacter outfit="School_Blazer_Girl" hair="Cute_Girl" face="calmSmile" skinColor="#F5DEC9" pose="idle" phaseOffset={0.7} position={[-1.5, 0.2, -5.2]} rotation={[0, -0.7, 0]} />
              </>
            )}

            {/* Shot 2: a lamp dies across town and speaks */}
            {frame >= 181 && frame < 322 && (
              <>
                <SecretLampProp position={[14.2, 0.2, -6.4]} state="dead" />
                <RobloxSeedCharacter outfit="Businessman_Suit" hair="Black_Messy_Anime" face="shocked" skinColor="#F5DEC9" pose="shocked" position={[11.6, 0.2, -5.4]} rotation={[0, 0.5, 0]} />
                <RobloxSeedCharacter outfit="Office_RedTie" hair="Blonde_Bob" face="woah" skinColor="#F2CCA8" pose="idle" phaseOffset={0.8} position={[16.8, 0.2, -5.4]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {/* Shot 3: party secret + ruined mayor */}
            {frame >= 322 && frame < 507 && (
              <>
                <SecretLampProp position={[-3.2, 0.2, -6.4]} state="flicker" />
                <RobloxSeedCharacter outfit="Waiter_Vest" hair="Black_Messy_Anime" face="shocked" skinColor="#E6B891" pose="shocked" position={[-5.6, 0.2, -5.2]} rotation={[0, 0.6, 0]} />
                <RobloxSeedCharacter outfit="Mayor_Tuxedo" hair="Bacon_Brown" face="angry" skinColor="#F5DEC9" pose="walk" phaseOffset={0.9} position={[-0.2, 0.2, -5.6]} rotation={[0, Math.PI / 2, 0]} />
              </>
            )}

            {/* Shot 4: wedding party hurries past a flickering lamp */}
            {frame >= 507 && frame < 655 && (
              <>
                <SecretLampProp position={[7.0, 0.2, -6.4]} state="flicker" />
                <RobloxSeedCharacter outfit="School_Cardigan" hair="Blonde" face="scared" skinColor="#F2CCA8" pose="walk" position={[4.6, 0.2, -5.4]} rotation={[0, Math.PI / 2, 0]} />
                <RobloxSeedCharacter outfit="Dark_Suit_Jacket" hair="Black_Messy_Anime" face="scared" skinColor="#F5DEC9" pose="walk" phaseOffset={0.7} position={[9.6, 0.2, -5.4]} rotation={[0, Math.PI / 2, 0]} />
              </>
            )}

            {/* Shots 5, 7, 13: Mara's lamp and Dad standing guard (shared set) */}
            {(frame >= 655 && frame < 841) || (frame >= 1013 && frame < 1216) || (frame >= 2139 && frame < 2348) ? (
              <>
                <SecretLampProp position={[0, 0.2, -6.4]} state={frame >= 2139 ? 'flicker' : 'steady'} />
                {frame >= 1013 && (
                  <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face="neutral" skinColor="#E6B891" pose="idle" phaseOffset={0.4} position={[0.9, 0.2, -5.6]} rotation={[0, -0.2, 0]} />
                )}
                {frame >= 2139 && <BulbCrateProp position={[-1.9, 0.2, -5.4]} />}
              </>
            ) : null}

            {/* Shot 9: electrician gives up on the dying socket */}
            {frame >= 1416 && frame < 1616 && (
              <>
                <SecretLampProp position={[0, 0.2, -6.4]} state="flicker" />
                <LadderProp position={[1.5, 0.2, -5.9]} rotY={0.4} />
                <RobloxSeedCharacter outfit="Worker_HiVis" hair="Bacon_Brown" face="hmph" skinColor="#C68659" pose="idle" position={[3.4, 0.2, -5.2]} rotation={[0, -0.5, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="scared" skinColor="#F2CCA8" pose="idle" scale={0.72} phaseOffset={0.6} position={[-3.2, 0.2, -4.6]} rotation={[0, 0.5, 0]} />
              </>
            )}

            {/* Shot 10: Ben asks his question under the lamp */}
            {frame >= 1616 && frame < 1679 && (
              <>
                <SecretLampProp position={[-1.2, 0.2, -6.4]} state="flicker" />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="confused" skinColor="#D9A173" pose="point" scale={0.72} position={[-2.7, 0.2, -4.9]} rotation={[0, 0.4, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face="neutral" skinColor="#F2CCA8" pose="idle" scale={0.72} phaseOffset={0.5} position={[0.6, 0.2, -4.4]} rotation={[0, -0.5, 0]} />
              </>
            )}

            {/* Shots 11-12: Mara runs in; Dad speaks */}
            {frame >= 1679 && frame < 2139 && (
              <>
                <SecretLampProp position={[0, 0.2, -6.4]} state="flicker" />
                <LadderProp position={[2.1, 0.2, -6.0]} rotY={-0.3} />
                <BulbCrateProp position={[3.3, 0.2, -5.2]} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face={dadFace} skinColor="#E6B891" pose={frame < 1919 ? 'idle' : 'talk'} position={[0.7, 0.2, -5.5]} rotation={[0, -0.25, 0]} />
                <RobloxSeedCharacter
                  outfit="Street_Hoodie_Green"
                  hair="Brown_Floof"
                  face={maraFace}
                  skinColor="#F2CCA8"
                  pose={frame < 1919 ? (maraRunX < -3.6 ? 'run' : 'idle') : maraPose}
                  scale={0.72}
                  position={[frame < 1919 ? maraRunX : -2.6, 0.2, -4.6]}
                  rotation={[0, frame < 1919 ? Math.PI / 2 - 0.3 : 0.6, 0]}
                />
              </>
            )}

            {/* Shots 14-15: the family under the lamp at midnight */}
            {frame >= 2348 && frame < 2641 && (
              <>
                <SecretLampProp position={[0, 0.2, -6.4]} state={frame < 2529 ? 'dying' : 'dead'} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face={frame < 2529 ? 'calmSmile' : 'crying'} skinColor="#E6B891" pose="idle" position={[0.4, 0.2, -5.4]} rotation={[0, -0.2, 0]} />
                <RobloxSeedCharacter outfit="Street_Hoodie_Green" hair="Brown_Floof" face={frame < 2529 ? 'neutral' : 'happy'} skinColor="#F2CCA8" pose="idle" scale={0.72} phaseOffset={0.5} position={[-2.5, 0.2, -4.9]} rotation={[0, 0.55, 0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face={frame < 2529 ? 'scared' : 'calmSmile'} skinColor="#D9A173" pose="idle" scale={0.72} phaseOffset={1.0} position={[3.1, 0.2, -4.9]} rotation={[0, -0.55, 0]} />
              </>
            )}

            {/* Shot 16: morning — Dad knocks, Ben opens the door */}
            {frame >= 2641 && (
              <>
                <DoorProp position={[0, 0.2, -7.6]} />
                <RobloxSeedCharacter outfit="Mechanic_Coveralls" hair="Black_Messy_Anime" face="happy" skinColor="#E6B891" pose="wave" position={[-0.4, 0.2, -5.4]} rotation={[0, 0.15, 0]} />
                <RobloxSeedCharacter outfit="Casual_GreyHoodie" hair="Blonde" face="bigSmile" skinColor="#D9A173" pose="wave" scale={0.72} phaseOffset={0.6} position={[3.0, 0.2, -6.9]} rotation={[0, -0.5, 0]} />
              </>
            )}
          </>
        )}
      </ThreeCanvas>
      <ShortsHUD captions={CAPTIONS} />
    </AbsoluteFill>
  );
};
