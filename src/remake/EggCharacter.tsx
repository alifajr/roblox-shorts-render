import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';
import {faceTexture, sweatTexture, zzzTexture, type FaceKind} from './faces';

export type EggPose =
  | 'idle'
  | 'point'
  | 'hold'
  | 'shrug'
  | 'wave'
  | 'push'
  | 'carry'
  | 'facepalm'
  | 'armsCrossed';

export type EggHat = 'none' | 'board' | 'helmet' | 'cap';

export interface EggCharacterProps {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  face: FaceKind;
  glasses?: boolean;
  sweat?: boolean;
  zzz?: boolean;
  bodyColor: string;
  trimColor?: string;
  sashColor?: string;
  hat?: EggHat;
  hatColor?: string;
  pose?: EggPose;
  phase?: number;
  /** 0..1 extra arm-raise blend for bespoke gestures */
  glossy?: boolean;
}

/* ------------------------------------------------------------------ */
/*  Hero v2 — a modelled stick figure in the reference family:         */
/*  smooth lathed egg head with volume, short neck, lathed pyjama      */
/*  tunic with collar/buttons/pocket, pyjama trousers + feet, and      */
/*  two-segment black stick arms ending in white mitten hands.         */
/*  Total height ~4.45 (same footprint as v1 so scene blocking and     */
/*  camera choreography carry over unchanged).                         */
/* ------------------------------------------------------------------ */

interface PoseAngles {
  lz: number;
  lx: number;
  le: number; // left elbow bend (extra rotX, negative folds forearm forward/up)
  rz: number;
  rx: number;
  re: number;
}

function poseAngles(pose: EggPose, frame: number, phase: number): PoseAngles {
  const sway = Math.sin(frame * 0.06 + phase) * 0.045;
  const idle: PoseAngles = {lz: 0.20 + sway, lx: -0.06, le: -0.38, rz: -0.20 - sway, rx: -0.06, re: -0.38};
  switch (pose) {
    case 'point':
      return {...idle, rz: -0.08, rx: -1.5, re: -0.06};
    case 'hold':
    case 'carry':
      return {lz: 0.14, lx: -0.78, le: -0.52, rz: -0.14, rx: -0.78, re: -0.52};
    case 'shrug':
      return {lz: 0.92, lx: -0.22, le: -0.88, rz: -0.92, rx: -0.22, re: -0.88};
    case 'wave':
      return {...idle, rz: -2.45 + Math.sin(frame * 0.35 + phase) * 0.26, rx: 0, re: -0.28};
    case 'push':
      return {lz: 0.08, lx: -1.46, le: -0.12, rz: -0.08, rx: -1.46, re: -0.12};
    case 'facepalm':
      return {...idle, rz: -0.38, rx: -1.18, re: -2.05};
    case 'armsCrossed':
      return {lz: -0.48, lx: -0.85, le: -1.55, rz: 0.48, rx: -0.85, re: -1.55};
    default:
      return idle;
  }
}

/** Smooth lathe profile through control points (x = radius, y = height). */
function latheFromProfile(ctrl: [number, number][], samples = 56): THREE.LatheGeometry {
  const curve = new THREE.SplineCurve(ctrl.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = curve.getPoints(samples);
  return new THREE.LatheGeometry(pts, 40);
}

const HEAD_CTRL: [number, number][] = [
  [0.001, 0.0],
  [0.27, 0.01],
  [0.49, 0.06],
  [0.67, 0.18],
  [0.81, 0.38],
  [0.895, 0.62],
  [0.93, 0.88],
  [0.925, 1.12],
  [0.88, 1.36],
  [0.795, 1.58],
  [0.655, 1.76],
  [0.455, 1.90],
  [0.215, 1.99],
  [0.001, 2.03],
];

const BODY_CTRL: [number, number][] = [
  [0.001, 0.8],
  [0.55, 0.8],
  [0.74, 0.84],
  [0.70, 1.02],
  [0.655, 1.28],
  [0.63, 1.56],
  [0.615, 1.86],
  [0.60, 2.14],
  [0.565, 2.4],
  [0.485, 2.55],
  [0.33, 2.63],
  [0.001, 2.65],
];

/** Pyjama cloth: white base with soft vertical stripes, tinted by material color. */
function pyjamaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(30,40,70,0.10)';
  for (let x = 8; x < 256; x += 42) ctx.fillRect(x, 0, 13, 256);
  ctx.fillStyle = 'rgba(30,40,70,0.05)';
  for (let x = 29; x < 256; x += 42) ctx.fillRect(x, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const Arm: React.FC<{
  side: 'L' | 'R';
  rotZ: number;
  rotX: number;
  elbow: number;
  glossy?: boolean;
}> = ({side, rotZ, rotX, elbow, glossy}) => {
  const s = side === 'L' ? -1 : 1;
  return (
    <group position={[s * 0.52, 2.34, 0]} rotation={[rotX, 0, rotZ]}>
      {/* upper arm — thin black stick segment */}
      <mesh castShadow position={[0, -0.27, 0]}>
        <capsuleGeometry args={[0.068, 0.4, 4, 10]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.55} />
      </mesh>
      {/* forearm + mitten hand */}
      <group position={[0, -0.54, 0]} rotation={[elbow, 0, 0]}>
        <mesh castShadow position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.058, 0.32, 4, 10]} />
          <meshStandardMaterial color="#1c1c1e" roughness={0.55} />
        </mesh>
        <group position={[0, -0.5, 0]}>
          <mesh castShadow scale={[0.88, 1.12, 0.88]}>
            <sphereGeometry args={[0.105, 14, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.25 : 0.38} />
          </mesh>
          <mesh castShadow position={[-s * 0.075, -0.02, 0.055]}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.25 : 0.38} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const EggCharacter: React.FC<EggCharacterProps> = ({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  face,
  glasses = false,
  sweat = false,
  zzz = false,
  bodyColor,
  trimColor,
  sashColor,
  hat = 'none',
  hatColor = '#33415c',
  pose = 'idle',
  phase = 0,
  glossy = false,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.07 + phase) * 0.03;
  const lean = Math.sin(frame * 0.05 + phase) * 0.012;
  const ang = poseAngles(pose, frame, phase);
  const faceTex = faceTexture(face, glasses);
  const sweatTex = sweatTexture();
  const zTex = zzzTexture();
  const trim = trimColor ?? bodyColor;

  const headGeo = useMemo(() => latheFromProfile(HEAD_CTRL), []);
  const bodyGeo = useMemo(() => latheFromProfile(BODY_CTRL), []);
  const clothTex = useMemo(() => pyjamaTexture(), []);
  // face patch: the same egg profile, restricted to the face band and a
  // ±38° wedge around +Z, pushed 0.02 out so the ink hugs the surface.
  const faceGeo = useMemo(() => {
    const band = HEAD_CTRL.filter(([, y]) => y >= 0.42 && y <= 1.78);
    const curve = new THREE.SplineCurve(band.map(([x, y]) => new THREE.Vector2(x + 0.02, y)));
    const pts = curve.getPoints(36);
    return new THREE.LatheGeometry(pts, 24, -0.66, 1.32);
  }, []);
  const trouserColor = useMemo(
    () => new THREE.Color(bodyColor).multiplyScalar(0.8),
    [bodyColor],
  );

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotationY, lean]} scale={scale}>
      {/* pyjama trousers + feet */}
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <mesh castShadow position={[s * 0.21, 0.5, 0]}>
            <cylinderGeometry args={[0.175, 0.19, 0.74, 14]} />
            <meshStandardMaterial map={clothTex} color={trouserColor} roughness={0.85} />
          </mesh>
          <mesh position={[s * 0.21, 0.155, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.182, 0.032, 8, 18]} />
            <meshStandardMaterial color={trim} roughness={0.8} />
          </mesh>
          <mesh castShadow position={[s * 0.21, 0.075, 0.07]} scale={[0.95, 0.5, 1.6]}>
            <sphereGeometry args={[0.155, 14, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.25 : 0.4} />
          </mesh>
        </React.Fragment>
      ))}

      {/* pyjama tunic */}
      <mesh castShadow receiveShadow geometry={bodyGeo}>
        <meshStandardMaterial map={clothTex} color={bodyColor} roughness={glossy ? 0.35 : 0.85} />
      </mesh>
      {/* hem band */}
      <mesh position={[0, 0.845, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.735, 0.045, 8, 28]} />
        <meshStandardMaterial color={trim} roughness={0.8} />
      </mesh>
      {/* collar */}
      <mesh position={[0, 2.585, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.335, 0.07, 10, 24]} />
        <meshStandardMaterial color={trim} roughness={glossy ? 0.3 : 0.8} />
      </mesh>
      {sashColor ? (
        <mesh position={[0, 1.52, 0]}>
          <cylinderGeometry args={[0.635, 0.66, 0.32, 24]} />
          <meshStandardMaterial color={sashColor} roughness={0.6} />
        </mesh>
      ) : (
        <>
          {/* buttons down the front */}
          {[2.18, 1.84, 1.5].map((y, i) => {
            const r = y > 2 ? 0.60 : y > 1.7 ? 0.617 : 0.632;
            return (
              <mesh key={i} position={[0, y, r - 0.005]} scale={[1, 1, 0.45]}>
                <sphereGeometry args={[0.052, 10, 8]} />
                <meshStandardMaterial color="#ffffff" roughness={0.35} />
              </mesh>
            );
          })}
          {/* chest pocket */}
          <mesh position={[0.34, 1.98, 0.5]} rotation={[0.1, 0.5, 0]} castShadow>
            <boxGeometry args={[0.3, 0.28, 0.045]} />
            <meshStandardMaterial color={trim} roughness={0.8} />
          </mesh>
        </>
      )}

      <Arm side="L" rotZ={ang.lz} rotX={ang.lx} elbow={ang.le} glossy={glossy} />
      <Arm side="R" rotZ={ang.rz} rotX={ang.rx} elbow={ang.re} glossy={glossy} />

      {/* neck */}
      <mesh position={[0, 2.5, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.25, 0.34, 14]} />
        <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.22 : 0.38} />
      </mesh>

      {/* head — lathed egg with volume */}
      <group position={[0, 2.44, 0]}>
        <mesh castShadow geometry={headGeo}>
          <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.16 : 0.36} metalness={0} />
        </mesh>
        {/* swapped 2D face, wrapped onto the egg surface */}
        <mesh geometry={faceGeo} renderOrder={2}>
          <meshBasicMaterial map={faceTex} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {sweat && (
          <mesh position={[0.74, 1.52, 0.42]} rotation={[0, 0.62, 0]}>
            <planeGeometry args={[0.3, 0.38]} />
            <meshBasicMaterial map={sweatTex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        )}
        {zzz && (
          <mesh position={[0.88, 2.1 + Math.sin(frame * 0.05 + phase) * 0.05, 0.28]} rotation={[0, 0.4, 0]}>
            <planeGeometry args={[0.55, 0.55]} />
            <meshBasicMaterial map={zTex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        )}
        {hat === 'board' && (
          <group position={[0, 2.02, 0]}>
            <mesh castShadow>
              <boxGeometry args={[1.5, 0.08, 1.06]} />
              <meshStandardMaterial color={hatColor} roughness={0.6} />
            </mesh>
            <mesh position={[0.6, -0.18, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.3, 6]} />
              <meshStandardMaterial color="#d4a017" roughness={0.5} />
            </mesh>
          </group>
        )}
        {hat === 'helmet' && (
          <mesh castShadow position={[0, 1.14, 0]} scale={[1, 0.74, 1]}>
            <sphereGeometry args={[0.99, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hatColor} roughness={0.35} metalness={0.65} />
          </mesh>
        )}
        {hat === 'cap' && (
          <group position={[0, 1.52, 0]}>
            <mesh castShadow scale={[1, 0.55, 1]}>
              <sphereGeometry args={[0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={hatColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.02, 0.98]}>
              <boxGeometry args={[0.9, 0.06, 0.55]} />
              <meshStandardMaterial color={hatColor} roughness={0.7} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
