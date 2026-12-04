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

interface ArmAngles {
  lz: number;
  lx: number;
  rz: number;
  rx: number;
}

function poseAngles(pose: EggPose, frame: number, phase: number): ArmAngles {
  const sway = Math.sin(frame * 0.06 + phase) * 0.05;
  switch (pose) {
    case 'point':
      return {lz: 0.16 + sway, lx: 0, rz: -0.1, rx: -1.45};
    case 'hold':
      return {lz: 0.12, lx: -1.05, rz: -0.12, rx: -1.05};
    case 'shrug':
      return {lz: 0.95, lx: -0.25, rz: -0.95, rx: -0.25};
    case 'wave':
      return {lz: 0.16 + sway, lx: 0, rz: -2.5 + Math.sin(frame * 0.35 + phase) * 0.28, rx: 0};
    case 'push':
      return {lz: 0.08, lx: -1.5, rz: -0.08, rx: -1.5};
    case 'carry':
      return {lz: 0.1, lx: -0.95, rz: -0.1, rx: -0.95};
    case 'facepalm':
      return {lz: 0.16 + sway, lx: 0, rz: -0.55, rx: -2.25};
    case 'armsCrossed':
      return {lz: -0.55, lx: -0.9, rz: 0.55, rx: -0.9};
    default:
      return {lz: 0.17 + sway, lx: 0, rz: -0.17 - sway, rx: 0};
  }
}

const Arm: React.FC<{
  side: 'L' | 'R';
  rotZ: number;
  rotX: number;
  skin: string;
  glossy?: boolean;
}> = ({side, rotZ, rotX, skin, glossy}) => {
  const x = side === 'L' ? -0.58 : 0.58;
  return (
    <group position={[x, 2.42, 0]} rotation={[rotX, 0, rotZ]}>
      <mesh castShadow position={[0, -0.72, 0]}>
        <cylinderGeometry args={[0.055, 0.05, 1.45, 8]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0, -1.46, 0]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color={skin} roughness={glossy ? 0.25 : 0.4} />
      </mesh>
    </group>
  );
};

/**
 * The family hero: oversized white egg head (~42% of height), tapered robe
 * column body, thin black stick arms, flat 2D face swapped per beat.
 */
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
  const bob = Math.sin(frame * 0.07 + phase) * 0.035;
  const lean = Math.sin(frame * 0.05 + phase) * 0.012;
  const ang = poseAngles(pose, frame, phase);
  const faceTex = faceTexture(face, glasses);
  const sweatTex = sweatTexture();
  const zTex = zzzTexture();
  const trim = trimColor ?? bodyColor;
  const headMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: glossy ? 0.12 : 0.34,
        metalness: 0,
      }),
    [glossy],
  );

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotationY, lean]} scale={scale}>
      {/* robe column body */}
      <mesh castShadow receiveShadow position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.54, 1.04, 2.7, 24]} />
        <meshStandardMaterial color={bodyColor} roughness={glossy ? 0.3 : 0.85} metalness={0} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[1.05, 1.09, 0.26, 24]} />
        <meshStandardMaterial color={trim} roughness={glossy ? 0.3 : 0.85} />
      </mesh>
      {sashColor ? (
        <mesh position={[0, 1.52, 0]}>
          <cylinderGeometry args={[0.83, 0.92, 0.34, 24]} />
          <meshStandardMaterial color={sashColor} roughness={0.6} />
        </mesh>
      ) : (
        <>
          {[2.05, 1.62, 1.19].map((y, i) => (
            <mesh key={i} position={[0, y, 0.62 - (2.05 - y) * 0.16]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
          ))}
        </>
      )}
      {/* collar */}
      <mesh position={[0, 2.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.46, 0.09, 10, 24]} />
        <meshStandardMaterial color={trim} roughness={glossy ? 0.3 : 0.8} />
      </mesh>

      <Arm side="L" rotZ={ang.lz} rotX={ang.lx} skin="#ffffff" glossy={glossy} />
      <Arm side="R" rotZ={ang.rz} rotX={ang.rx} skin="#ffffff" glossy={glossy} />

      {/* head */}
      <group position={[0, 2.62, 0]}>
        <mesh castShadow position={[0, 0.95, 0]} scale={[1, 1.14, 0.95]} material={headMat}>
          <sphereGeometry args={[0.86, 32, 24]} />
        </mesh>
        <mesh position={[0, 0.92, 0.79]} rotation={[-0.05, 0, 0]}>
          <planeGeometry args={[1.32, 1.32]} />
          <meshBasicMaterial map={faceTex} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {sweat && (
          <mesh position={[0.66, 1.42, 0.55]} rotation={[0, 0.65, 0]}>
            <planeGeometry args={[0.3, 0.38]} />
            <meshBasicMaterial map={sweatTex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        )}
        {zzz && (
          <mesh position={[0.85, 1.85 + Math.sin(frame * 0.05 + phase) * 0.05, 0.3]} rotation={[0, 0.4, 0]}>
            <planeGeometry args={[0.55, 0.55]} />
            <meshBasicMaterial map={zTex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        )}
        {hat === 'board' && (
          <group position={[0, 1.86, 0]}>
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
          <mesh castShadow position={[0, 1.06, 0]} scale={[1, 0.72, 1]}>
            <sphereGeometry args={[0.94, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={hatColor} roughness={0.35} metalness={0.65} />
          </mesh>
        )}
        {hat === 'cap' && (
          <group position={[0, 1.32, 0]}>
            <mesh castShadow scale={[1, 0.55, 1]}>
              <sphereGeometry args={[0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={hatColor} roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.02, 0.95]}>
              <boxGeometry args={[0.9, 0.06, 0.55]} />
              <meshStandardMaterial color={hatColor} roughness={0.7} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
