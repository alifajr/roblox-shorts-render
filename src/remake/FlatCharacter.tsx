import React from 'react';
import {useCurrentFrame} from 'remotion';
import {flatBodyTexture, flatHeadTexture, sweatTexture, type FaceKind} from './faces';
import type {EggPose} from './EggCharacter';

export interface FlatCharacterProps {
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  face: FaceKind;
  glasses?: boolean;
  sweat?: boolean;
  bodyColor?: string;
  stripeColor?: string;
  pose?: EggPose;
  phase?: number;
}

function poseAngles(pose: EggPose, frame: number, phase: number): {lz: number; rz: number} {
  const sway = Math.sin(frame * 0.06 + phase) * 0.06;
  switch (pose) {
    case 'point':
      return {lz: sway, rz: -1.5};
    case 'hold':
    case 'carry':
      return {lz: 1.05, rz: -1.05};
    case 'shrug':
      return {lz: 1.9, rz: -1.9};
    case 'wave':
      return {lz: sway, rz: -2.6 + Math.sin(frame * 0.35 + phase) * 0.3};
    case 'push':
      return {lz: 1.5, rz: -1.5};
    case 'facepalm':
      return {lz: sway, rz: -2.3};
    case 'armsCrossed':
      return {lz: -0.7, rz: 0.7};
    default:
      return {lz: 0.15 + sway, rz: -0.15 - sway};
  }
}

const FlatArm: React.FC<{side: 'L' | 'R'; rotZ: number}> = ({side, rotZ}) => {
  const x = side === 'L' ? -0.82 : 0.82;
  return (
    <group position={[x, 2.5, 0.06]} rotation={[0, 0, rotZ]}>
      <mesh position={[0, -0.72, 0]}>
        <planeGeometry args={[0.15, 1.5]} />
        <meshBasicMaterial color="#1c1c1e" toneMapped={false} />
      </mesh>
      <mesh position={[0, -1.48, 0]}>
        <circleGeometry args={[0.11, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
};

/**
 * Paper-cutout hero for the hybrid methods: flat 2D head/body textures on
 * planes, composited inside real 3D sets. Same proportions and face system
 * as the 3D egg character.
 */
export const FlatCharacter: React.FC<FlatCharacterProps> = ({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  face,
  glasses = false,
  sweat = false,
  bodyColor = '#7fb2e5',
  stripeColor = '#ffffff',
  pose = 'idle',
  phase = 0,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.07 + phase) * 0.04;
  const ang = poseAngles(pose, frame, phase);
  const headTex = flatHeadTexture(face, glasses);
  const bodyTex = flatBodyTexture(bodyColor, stripeColor);
  const sweatTex = sweatTexture();

  return (
    <group position={[position[0], position[1], position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
      {/* contact shadow */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.15, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} toneMapped={false} depthWrite={false} />
      </mesh>
      <group position={[0, bob, 0]}>
        {/* body */}
        <mesh position={[0, 1.32, 0]}>
          <planeGeometry args={[2.35, 2.95]} />
          <meshBasicMaterial map={bodyTex} transparent toneMapped={false} />
        </mesh>
        <FlatArm side="L" rotZ={ang.lz} />
        <FlatArm side="R" rotZ={ang.rz} />
        {/* head */}
        <mesh position={[0, 3.62, 0.04]}>
          <planeGeometry args={[2.6, 2.93]} />
          <meshBasicMaterial map={headTex} transparent toneMapped={false} />
        </mesh>
        {sweat && (
          <mesh position={[1.05, 4.35, 0.08]} rotation={[0, 0, 0.2]}>
            <planeGeometry args={[0.34, 0.42]} />
            <meshBasicMaterial map={sweatTex} transparent toneMapped={false} depthWrite={false} />
          </mesh>
        )}
      </group>
    </group>
  );
};
