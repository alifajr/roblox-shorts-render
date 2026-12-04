import React from 'react';
import * as THREE from 'three';
import {NoiseMaterial} from '../materials/robloxMaterials';
import {textTexture} from './faces';

/** Soft painterly lighting (Method A): warm key + hemisphere fill + fog. */
export const PainterlyLights: React.FC<{warm?: boolean; night?: boolean}> = ({warm = true, night = false}) => (
  <>
    <ambientLight intensity={night ? 0.32 : 0.5} />
    <hemisphereLight args={[night ? '#8fb4ff' : '#fff3da', night ? '#1c2333' : '#6b5136', night ? 0.35 : 0.55]} />
    <directionalLight
      position={[7, 12, 7]}
      intensity={night ? 0.5 : 1.5}
      color={night ? '#a9c4ff' : warm ? '#ffe7bd' : '#ffffff'}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-16}
      shadow-camera-right={16}
      shadow-camera-top={16}
      shadow-camera-bottom={-16}
    />
    <pointLight position={[-5, 6, 4]} intensity={night ? 12 : 26} color={warm ? '#ffd9a0' : '#dfe9ff'} distance={34} />
  </>
);

/** Bright glossy pastel lighting (Method C). */
export const GlossyLights: React.FC = () => (
  <>
    <ambientLight intensity={0.8} />
    <hemisphereLight args={['#ffffff', '#cdb8e8', 0.7]} />
    <directionalLight
      position={[6, 12, 8]}
      intensity={1.35}
      color="#ffffff"
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-16}
      shadow-camera-right={16}
      shadow-camera-top={16}
      shadow-camera-bottom={-16}
    />
    <pointLight position={[-6, 7, 5]} intensity={30} color="#ffe3f2" distance={36} />
    <pointLight position={[6, 4, 2]} intensity={16} color="#d8f4ff" distance={26} />
  </>
);

export interface RoomProps {
  floorColor: string;
  wallColor: string;
  floorKind?: 'wood' | 'concrete' | 'stucco';
  wallKind?: 'stucco' | 'brick' | 'wood';
  width?: number;
  depth?: number;
  height?: number;
  backZ?: number;
  sideWalls?: boolean;
  glossy?: boolean;
}

/** Simple room shell: floor + back wall (+ optional side walls). */
export const Room: React.FC<RoomProps> = ({
  floorColor,
  wallColor,
  floorKind = 'wood',
  wallKind = 'stucco',
  width = 30,
  depth = 20,
  height = 13,
  backZ = -6,
  sideWalls = true,
  glossy = false,
}) => (
  <group>
    <mesh position={[0, -0.25, backZ + depth / 2]} receiveShadow>
      <boxGeometry args={[width, 0.5, depth]} />
      <NoiseMaterial kind={floorKind} color={floorColor} repeat={[7, 5]} bumpScale={0.06} roughness={glossy ? 0.35 : 0.85} />
    </mesh>
    <mesh position={[0, height / 2, backZ]} receiveShadow>
      <boxGeometry args={[width, height, 0.6]} />
      <NoiseMaterial kind={wallKind} color={wallColor} repeat={[7, 2]} bumpScale={0.05} roughness={glossy ? 0.4 : 0.9} />
    </mesh>
    {sideWalls && (
      <>
        <mesh position={[-width / 2, height / 2, backZ + depth / 2]} receiveShadow>
          <boxGeometry args={[0.6, height, depth]} />
          <NoiseMaterial kind={wallKind} color={wallColor} repeat={[5, 2]} bumpScale={0.05} roughness={glossy ? 0.4 : 0.9} />
        </mesh>
        <mesh position={[width / 2, height / 2, backZ + depth / 2]} receiveShadow>
          <boxGeometry args={[0.6, height, depth]} />
          <NoiseMaterial kind={wallKind} color={wallColor} repeat={[5, 2]} bumpScale={0.05} roughness={glossy ? 0.4 : 0.9} />
        </mesh>
      </>
    )}
  </group>
);

export const WindowProp: React.FC<{
  position: [number, number, number];
  w?: number;
  h?: number;
  glow?: string;
  night?: boolean;
}> = ({position, w = 4.6, h = 5.4, glow = '#ffe9b8', night = false}) => (
  <group position={position}>
    <mesh position={[0, 0, 0.05]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial color={night ? '#27436e' : glow} toneMapped={false} />
    </mesh>
    <mesh position={[0, 0, 0.12]} castShadow>
      <boxGeometry args={[w + 0.35, 0.28, 0.18]} />
      <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, -h / 2, 0.12]} castShadow>
      <boxGeometry args={[w + 0.35, 0.28, 0.18]} />
      <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.12]} castShadow>
      <boxGeometry args={[0.22, h, 0.16]} />
      <NoiseMaterial kind="wood" color="#6e4a26" repeat={[1, 2]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.12]} castShadow>
      <boxGeometry args={[w, 0.22, 0.16]} />
      <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 1]} roughness={0.8} />
    </mesh>
    {night &&
      [0.9, 1.9, 2.8].map((s, i) => (
        <mesh key={i} position={[-w / 3 + i * (w / 3), h / 4 - (i % 2) * 1.4, 0.09]}>
          <circleGeometry args={[0.09, 8]} />
          <meshBasicMaterial color="#fff6c9" toneMapped={false} />
        </mesh>
      ))}
  </group>
);

export const DoorProp: React.FC<{position: [number, number, number]; color?: string; open?: boolean}> = ({
  position,
  color = '#7a4a24',
  open = false,
}) => (
  <group position={position}>
    <mesh position={[0, 3.4, 0]} castShadow>
      <boxGeometry args={[3.4, 7.0, 0.35]} />
      <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[2, 3]} roughness={0.85} />
    </mesh>
    <group position={[-1.55, 0, 0.1]} rotation={[0, open ? -0.9 : 0, 0]}>
      <mesh position={[1.55, 3.3, 0]} castShadow>
        <boxGeometry args={[3.1, 6.6, 0.22]} />
        <NoiseMaterial kind="wood" color={color} repeat={[2, 3]} roughness={0.8} />
      </mesh>
      <mesh position={[2.75, 3.3, 0.2]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <NoiseMaterial kind="metal" color="#c9a227" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  </group>
);

export const SignProp: React.FC<{
  position: [number, number, number];
  text: string;
  w?: number;
  h?: number;
  bg?: string;
  color?: string;
  font?: number;
  rotationY?: number;
}> = ({position, text, w = 3.2, h = 1.5, bg = '#f4ead2', color = '#333333', font = 92, rotationY = 0}) => {
  const tex = textTexture(text, {w: 512, h: Math.round((512 * h) / w), font, color, bg});
  return (
    <mesh position={position} rotation={[0, rotationY, 0]}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
};

export const SofaProp: React.FC<{
  position: [number, number, number];
  color?: string;
  cushionsOut?: boolean;
  glossy?: boolean;
}> = ({position, color = '#b5563c', cushionsOut = false, glossy = false}) => (
  <group position={position}>
    <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
      <boxGeometry args={[7.4, 1.9, 3.1]} />
      <NoiseMaterial kind="stucco" color={color} repeat={[3, 1]} bumpScale={0.05} roughness={glossy ? 0.35 : 0.9} />
    </mesh>
    <mesh position={[0, 2.6, -1.25]} castShadow>
      <boxGeometry args={[7.4, 2.6, 0.85]} />
      <NoiseMaterial kind="stucco" color={color} repeat={[3, 1]} bumpScale={0.05} roughness={glossy ? 0.35 : 0.9} />
    </mesh>
    {[-3.75, 3.75].map((x, i) => (
      <mesh key={i} position={[x, 1.9, 0]} castShadow>
        <boxGeometry args={[0.95, 2.6, 3.1]} />
        <NoiseMaterial kind="stucco" color={color} repeat={[1, 1]} bumpScale={0.05} roughness={glossy ? 0.35 : 0.9} />
      </mesh>
    ))}
    {!cushionsOut &&
      [-1.85, 1.85].map((x, i) => (
        <mesh key={i} position={[x, 2.05, 0.25]} castShadow>
          <boxGeometry args={[3.4, 0.5, 2.5]} />
          <NoiseMaterial kind="stucco" color={color} repeat={[2, 1]} bumpScale={0.06} roughness={glossy ? 0.35 : 0.95} />
        </mesh>
      ))}
    {cushionsOut &&
      [-1.9, 1.7].map((x, i) => (
        <mesh key={i} position={[x, 0.32, 3.4 + i * 0.8]} rotation={[0.2 * (i ? -1 : 1), 0.4 * i, 0]} castShadow>
          <boxGeometry args={[3.4, 0.55, 2.5]} />
          <NoiseMaterial kind="stucco" color={color} repeat={[2, 1]} bumpScale={0.06} roughness={0.95} />
        </mesh>
      ))}
  </group>
);

export const TVProp: React.FC<{
  position: [number, number, number];
  screenColor?: string;
  label?: string;
  rotationY?: number;
}> = ({position, screenColor = '#2b3a55', label, rotationY = 0}) => {
  const tex = label ? textTexture(label, {w: 512, h: 300, font: 64, color: '#cfe4ff', bg: screenColor}) : null;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[4.6, 1.5, 1.1]} />
        <NoiseMaterial kind="wood" color="#4a3520" repeat={[2, 1]} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.3, 0]} castShadow>
        <boxGeometry args={[5.6, 3.3, 0.22]} />
        <meshStandardMaterial color="#14161c" roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.3, 0.13]}>
        <planeGeometry args={[5.25, 2.95]} />
        {tex ? (
          <meshBasicMaterial map={tex} toneMapped={false} />
        ) : (
          <meshBasicMaterial color={screenColor} toneMapped={false} />
        )}
      </mesh>
    </group>
  );
};

export const ShelfProp: React.FC<{
  position: [number, number, number];
  color?: string;
  children?: React.ReactNode;
}> = ({position, color = '#6e4a26', children}) => (
  <group position={position}>
    {[-2.2, 2.2].map((x, i) => (
      <mesh key={i} position={[x, 3.4, 0]} castShadow>
        <boxGeometry args={[0.3, 6.8, 1.15]} />
        <NoiseMaterial kind="wood" color={color} repeat={[1, 3]} roughness={0.85} />
      </mesh>
    ))}
    {[0.4, 2.5, 4.6, 6.7].map((y, i) => (
      <mesh key={i} position={[0, y, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.7, 0.26, 1.15]} />
        <NoiseMaterial kind="wood" color={color} repeat={[2, 1]} roughness={0.85} />
      </mesh>
    ))}
    {children}
  </group>
);

export const BedProp: React.FC<{
  position: [number, number, number];
  blanketColor?: string;
  glossy?: boolean;
}> = ({position, blanketColor = '#7fb2e5', glossy = false}) => (
  <group position={position}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.4, 1.1, 7.6]} />
      <NoiseMaterial kind="wood" color="#6e4a26" repeat={[2, 3]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
      <boxGeometry args={[4.2, 0.5, 7.3]} />
      <NoiseMaterial kind="stucco" color="#f2ede2" repeat={[2, 3]} bumpScale={0.04} roughness={glossy ? 0.3 : 0.9} />
    </mesh>
    <mesh position={[0, 1.42, 1.15]} castShadow>
      <boxGeometry args={[4.2, 0.42, 4.9]} />
      <NoiseMaterial kind="stucco" color={blanketColor} repeat={[2, 2]} bumpScale={0.05} roughness={glossy ? 0.3 : 0.95} />
    </mesh>
    <mesh position={[0, 1.5, -2.95]} castShadow>
      <boxGeometry args={[3.1, 0.55, 1.5]} />
      <NoiseMaterial kind="stucco" color="#ffffff" repeat={[1, 1]} bumpScale={0.03} roughness={glossy ? 0.25 : 0.85} />
    </mesh>
    <mesh position={[0, 1.7, -3.95]} castShadow>
      <boxGeometry args={[4.4, 2.6, 0.3]} />
      <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[2, 1]} roughness={0.8} />
    </mesh>
  </group>
);

export const LampProp: React.FC<{
  position: [number, number, number];
  color?: string;
  on?: boolean;
}> = ({position, color = '#ffb35c', on = true}) => (
  <group position={position}>
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.42, 0.5, 0.14, 12]} />
      <NoiseMaterial kind="metal" color="#3a3f4a" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 1.15, 0]}>
      <cylinderGeometry args={[0.06, 0.06, 1.3, 8]} />
      <NoiseMaterial kind="metal" color="#3a3f4a" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.0, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.8, 0.85, 14, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.8} side={THREE.DoubleSide} emissive={on ? color : '#000000'} emissiveIntensity={on ? 0.55 : 0} />
    </mesh>
    {on && <pointLight position={[0, 1.9, 0]} color={color} intensity={9} distance={11} />}
  </group>
);

export const TubProp: React.FC<{position: [number, number, number]; glossy?: boolean}> = ({position, glossy = false}) => (
  <group position={position}>
    <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.4, 1.9, 6.8]} />
      <NoiseMaterial kind="stucco" color="#eef4f6" repeat={[2, 3]} bumpScale={0.03} roughness={glossy ? 0.15 : 0.5} />
    </mesh>
    <mesh position={[0, 1.93, 0]}>
      <boxGeometry args={[2.7, 0.1, 6.1]} />
      <meshStandardMaterial color="#bfe3ef" roughness={0.15} metalness={0.1} />
    </mesh>
    <mesh position={[0, 2.6, -3.2]} castShadow>
      <cylinderGeometry args={[0.09, 0.09, 1.4, 8]} />
      <NoiseMaterial kind="metal" color="#9aa7b1" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0, 3.25, -2.85]} rotation={[0.5, 0, 0]} castShadow>
      <boxGeometry args={[0.5, 0.14, 0.9]} />
      <NoiseMaterial kind="metal" color="#9aa7b1" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);

export const SinkProp: React.FC<{
  position: [number, number, number];
  glossy?: boolean;
}> = ({position, glossy = false}) => (
  <group position={position}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.6, 2.1, 1.9]} />
      <NoiseMaterial kind="wood" color="#7d8ea3" repeat={[2, 1]} roughness={glossy ? 0.3 : 0.8} />
    </mesh>
    <mesh position={[0, 2.2, 0]} castShadow>
      <boxGeometry args={[3.8, 0.22, 2.05]} />
      <NoiseMaterial kind="stucco" color="#f4f7f8" repeat={[2, 1]} bumpScale={0.02} roughness={glossy ? 0.12 : 0.4} />
    </mesh>
    <mesh position={[0, 2.42, 0.1]}>
      <cylinderGeometry args={[0.85, 0.6, 0.34, 18]} />
      <meshStandardMaterial color="#ffffff" roughness={glossy ? 0.1 : 0.3} />
    </mesh>
    <mesh position={[0, 2.95, -0.72]} castShadow>
      <cylinderGeometry args={[0.07, 0.07, 0.85, 8]} />
      <NoiseMaterial kind="metal" color="#9aa7b1" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0, 3.32, -0.45]} rotation={[0.9, 0, 0]} castShadow>
      <boxGeometry args={[0.42, 0.12, 0.7]} />
      <NoiseMaterial kind="metal" color="#9aa7b1" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);

export const MirrorProp: React.FC<{position: [number, number, number]; w?: number; h?: number}> = ({
  position,
  w = 3.0,
  h = 3.6,
}) => (
  <group position={position}>
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[w + 0.25, h + 0.25, 0.12]} />
      <NoiseMaterial kind="wood" color="#5b3a1e" repeat={[1, 1]} roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.08]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial color="#cfe8f5" roughness={0.05} metalness={0.55} />
    </mesh>
  </group>
);
