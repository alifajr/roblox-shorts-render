import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame} from 'remotion';

/* ------------------------------------------------------------------ */
/*  Segment: a tapered limb strut between two points.                  */
/* ------------------------------------------------------------------ */
export const Strut: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  r?: number;
  color?: string;
  roughness?: number;
}> = ({from, to, r = 0.012, color = '#241305', roughness = 0.45}) => {
  const {pos, quat, len} = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return {pos: a.add(b).multiplyScalar(0.5), quat: q, len: length};
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r * 0.75, r, len, 5]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
};

const CHITIN = '#2b180a';
const CHITIN_DARK = '#1d0f04';
const CHITIN_LIGHT = '#3d2410';

/* ------------------------------------------------------------------ */
/*  Ant — modelled to actually read as an ant:                         */
/*  three body segments with a pinched petiole waist, six jointed      */
/*  legs, elbowed antennae, mandibles. Model faces +X, ground = y 0.   */
/*  Overall length ~0.62, body height ~0.17 (before `scale`).          */
/* ------------------------------------------------------------------ */
export interface AntProps {
  position: [number, number, number];
  rotY?: number;
  scale?: number;
  /** phase offset for the stepping animation */
  phase?: number;
  /** legs step + body bobs (marching columns) */
  animate?: boolean;
  /** 0..1 tint variation so a column is not clones */
  tint?: number;
}

export const Ant: React.FC<AntProps> = ({
  position,
  rotY = 0,
  scale = 1,
  phase = 0,
  animate = false,
  tint = 0,
}) => {
  const frame = useCurrentFrame();
  const step = animate ? frame * 0.55 + phase * 2.1 : 0;
  const bob = animate ? Math.abs(Math.sin(step)) * 0.012 : 0;
  const body = tint > 0.5 ? CHITIN_LIGHT : CHITIN;

  // legs: [hipX, kneeLift side-spread, footX offset] per pair (front/mid/rear)
  const legPairs = [
    {hipX: 0.055, footX: 0.17, kneeZ: 0.19, footZ: 0.30},
    {hipX: 0.0, footX: 0.01, kneeZ: 0.21, footZ: 0.33},
    {hipX: -0.055, footX: -0.18, kneeZ: 0.19, footZ: 0.30},
  ];

  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {/* gaster (abdomen) — big oval rear segment with faint banding */}
      <mesh position={[-0.205, 0.155, 0]} scale={[1.38, 1.0, 1.0]} castShadow>
        <sphereGeometry args={[0.135, 18, 14]} />
        <meshStandardMaterial color={body} roughness={0.34} metalness={0.08} />
      </mesh>
      {[-0.245, -0.175].map((x, i) => (
        <mesh key={i} position={[x, 0.155, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1, 1, 1.6]}>
          <torusGeometry args={[0.128 - i * 0.008, 0.007, 6, 24]} />
          <meshStandardMaterial color={CHITIN_DARK} roughness={0.5} />
        </mesh>
      ))}
      {/* pinched waist: petiole + post-petiole nodes — the ant signature */}
      <mesh position={[-0.082, 0.15, 0]} castShadow>
        <sphereGeometry args={[0.037, 10, 8]} />
        <meshStandardMaterial color={CHITIN_DARK} roughness={0.4} />
      </mesh>
      <mesh position={[-0.118, 0.152, 0]} castShadow>
        <sphereGeometry args={[0.042, 10, 8]} />
        <meshStandardMaterial color={body} roughness={0.38} />
      </mesh>
      {/* thorax */}
      <mesh position={[0.0, 0.155, 0]} scale={[1.3, 0.95, 0.92]} castShadow>
        <sphereGeometry args={[0.088, 16, 12]} />
        <meshStandardMaterial color={body} roughness={0.36} metalness={0.06} />
      </mesh>
      {/* head */}
      <mesh position={[0.155, 0.168, 0]} scale={[1.12, 0.95, 0.95]} castShadow>
        <sphereGeometry args={[0.10, 18, 14]} />
        <meshStandardMaterial color={body} roughness={0.33} metalness={0.06} />
      </mesh>
      {/* eyes */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0.185, 0.19, s * 0.078]}>
          <sphereGeometry args={[0.017, 8, 8]} />
          <meshStandardMaterial color="#0a0502" roughness={0.15} />
        </mesh>
      ))}
      {/* mandibles */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[0.252, 0.128, s * 0.034]}
          rotation={[s * -0.35, 0, -1.15]}
        >
          <coneGeometry args={[0.016, 0.075, 6]} />
          <meshStandardMaterial color={CHITIN_DARK} roughness={0.4} />
        </mesh>
      ))}
      {/* elbowed antennae */}
      {[-1, 1].map((s) => {
        const pts: [number, number, number][] = [
          [0.205, 0.235, s * 0.038],
          [0.27, 0.335, s * 0.085],
          [0.40, 0.365, s * 0.115],
          [0.50, 0.30, s * 0.125],
        ];
        return (
          <React.Fragment key={s}>
            <Strut from={pts[0]} to={pts[1]} r={0.010} />
            <Strut from={pts[1]} to={pts[2]} r={0.008} />
            <Strut from={pts[2]} to={pts[3]} r={0.0065} />
          </React.Fragment>
        );
      })}
      {/* six jointed legs with a stepping gait */}
      {legPairs.map((leg, i) =>
        [-1, 1].map((s) => {
          const lift = animate ? Math.max(0, Math.sin(step + (i + (s > 0 ? 1 : 0)) * Math.PI * 0.5)) * 0.045 : 0;
          const hip: [number, number, number] = [leg.hipX, 0.135, s * 0.05];
          const knee: [number, number, number] = [
            leg.hipX + leg.footX * 0.45,
            0.30 + lift * 0.5,
            s * leg.kneeZ,
          ];
          const foot: [number, number, number] = [leg.footX, lift, s * leg.footZ];
          return (
            <React.Fragment key={`${i}-${s}`}>
              <Strut from={hip} to={knee} r={0.0135} />
              <Strut from={knee} to={foot} r={0.010} />
            </React.Fragment>
          );
        }),
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/*  AntMarch — a column of ants flowing along a straight path.         */
/* ------------------------------------------------------------------ */
export const AntMarch: React.FC<{
  from: [number, number];
  to: [number, number];
  y: number;
  count: number;
  speed?: number;
  scale?: number;
}> = ({from, to, y, count, speed = 0.0011, scale = 1}) => {
  const frame = useCurrentFrame();
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const rotY = Math.atan2(dx, dz) + Math.PI / 2;
  const len = Math.hypot(dx, dz) || 1;
  const px = -dz / len; // perpendicular for a slight organic wiggle
  const pz = dx / len;
  return (
    <>
      {Array.from({length: count}).map((_, i) => {
        const t = (i / count + frame * speed) % 1;
        const wig = Math.sin(t * 22 + i * 1.7) * 0.05;
        return (
          <Ant
            key={i}
            position={[from[0] + dx * t + px * wig, y, from[1] + dz * t + pz * wig]}
            rotY={rotY}
            scale={scale * (0.92 + ((i * 37) % 10) / 55)}
            phase={i * 0.83}
            tint={i % 3 === 0 ? 1 : 0}
            animate
          />
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ */
/*  Cockroach — flattened oval wing-case body with a centre split,     */
/*  six spiky legs and long sweeping antennae. Faces +Z.               */
/* ------------------------------------------------------------------ */
export const Cockroach: React.FC<{
  position: [number, number, number];
  rotY?: number;
  scale?: number;
}> = ({position, rotY = 0, scale = 1}) => (
  <group position={position} rotation={[0, rotY, 0]} scale={scale}>
    {/* wing-case body: two shell halves with a centre groove */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.035, 0.105, -0.02]} scale={[0.78, 0.52, 1.5]} castShadow>
        <sphereGeometry args={[0.165, 16, 12]} />
        <meshStandardMaterial color="#71471f" roughness={0.28} metalness={0.08} />
      </mesh>
    ))}
    <mesh position={[0, 0.145, -0.02]}>
      <boxGeometry args={[0.014, 0.012, 0.42]} />
      <meshStandardMaterial color="#38200c" roughness={0.5} />
    </mesh>
    {/* pronotum shield + head */}
    <mesh position={[0, 0.115, 0.185]} scale={[1.15, 0.55, 0.8]} castShadow>
      <sphereGeometry args={[0.105, 14, 10]} />
      <meshStandardMaterial color="#5d3a1a" roughness={0.32} />
    </mesh>
    <mesh position={[0, 0.10, 0.27]} scale={[1, 0.8, 0.9]}>
      <sphereGeometry args={[0.07, 12, 10]} />
      <meshStandardMaterial color="#472a10" roughness={0.35} />
    </mesh>
    {/* long antennae sweeping forward */}
    {[-1, 1].map((s) => (
      <React.Fragment key={s}>
        <Strut from={[s * 0.04, 0.15, 0.31]} to={[s * 0.13, 0.22, 0.47]} r={0.008} color="#38200c" />
        <Strut from={[s * 0.13, 0.22, 0.47]} to={[s * 0.10, 0.27, 0.68]} r={0.006} color="#38200c" />
      </React.Fragment>
    ))}
    {/* six spiky legs */}
    {[0.14, 0.0, -0.14].map((z, i) =>
      [-1, 1].map((s) => (
        <React.Fragment key={`${i}-${s}`}>
          <Strut
            from={[s * 0.09, 0.09, z]}
            to={[s * 0.23, 0.17, z + (i === 0 ? 0.05 : i === 2 ? -0.05 : 0)]}
            r={0.011}
            color="#38200c"
          />
          <Strut
            from={[s * 0.23, 0.17, z + (i === 0 ? 0.05 : i === 2 ? -0.05 : 0)]}
            to={[s * 0.31, 0, z + (i === 0 ? 0.14 : i === 2 ? -0.14 : 0.01)]}
            r={0.008}
            color="#38200c"
          />
        </React.Fragment>
      )),
    )}
  </group>
);
