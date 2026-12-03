import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

export type SkyMode = 'day' | 'night' | 'sunset' | 'alert';

const SKYBOX_FILES: Record<SkyMode, string> = {
  day: 'assets/skyboxes/skybox-day.png',
  night: 'assets/skyboxes/skybox-night.png',
  sunset: 'assets/skyboxes/skybox-sunset.png',
  alert: 'assets/skyboxes/skybox-night.png',
};

const texLoader = new THREE.TextureLoader();
const skyTexCache = new Map<string, Promise<THREE.Texture>>();

function loadSkyTexture(url: string): Promise<THREE.Texture> {
  let p = skyTexCache.get(url);
  if (!p) {
    p = new Promise<THREE.Texture>((resolve, reject) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        reject,
      );
    });
    skyTexCache.set(url, p);
  }
  return p;
}

export interface RobloxSkyboxProps {
  mode?: SkyMode;
  /** Optional cloud drift speed in radians per second */
  driftSpeed?: number;
}

/**
 * 360° panoramic cloud Skybox + atmospheric lighting rig for Remotion ThreeCanvas.
 * Uses delayRender + gl.render() so skybox textures are guaranteed ready on frame 0.
 */
export const RobloxSkybox: React.FC<RobloxSkyboxProps> = ({
  mode = 'day',
  driftSpeed = 0.012,
}) => {
  const frame = useCurrentFrame();
  const {gl, scene, camera} = useThree();
  const url = staticFile(SKYBOX_FILES[mode]);

  const [initHandle] = useState(() => delayRender(`Load Skybox(${mode})`));
  const pendingRef = useRef<number | null>(initHandle);
  const [skyTex, setSkyTex] = useState<{url: string; tex: THREE.Texture} | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (pendingRef.current === null) {
      pendingRef.current = delayRender(`Switch Skybox(${mode})`);
    }
    loadSkyTexture(url)
      .then((tex) => {
        if (!cancelled) {
          setSkyTex({url, tex});
        }
      })
      .catch((err) => {
        console.error('Skybox load failed:', err);
        if (pendingRef.current !== null) {
          const h = pendingRef.current;
          pendingRef.current = null;
          continueRender(h);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [url, mode]);

  useLayoutEffect(() => {
    if (skyTex && skyTex.url === url) {
      gl.render(scene, camera);
      if (pendingRef.current !== null) {
        const h = pendingRef.current;
        pendingRef.current = null;
        continueRender(h);
      }
    }
  }, [skyTex, url, frame, gl, scene, camera]);

  const rotY = (frame / 30) * driftSpeed;
  const alertFlash = mode === 'alert' && Math.floor(frame / 4) % 2 === 0;

  const preset = {
    day: {
      bg: '#7cc4fa',
      fog: '#a8d8ff',
      ambient: 0.72,
      hemiSky: '#d8f1ff',
      hemiGround: '#537b42',
      hemiInt: 0.62,
      sunPos: [16, 26, 18] as [number, number, number],
      sunColor: '#fff9eb',
      sunInt: 1.4,
      domeTint: '#ffffff',
    },
    night: {
      bg: '#0c1630',
      fog: '#162447',
      ambient: 0.42,
      hemiSky: '#5c7ec7',
      hemiGround: '#1b263b',
      hemiInt: 0.5,
      sunPos: [-14, 24, 14] as [number, number, number],
      sunColor: '#b9d4ff',
      sunInt: 0.95,
      domeTint: '#d8e4ff',
    },
    sunset: {
      bg: '#f4a261',
      fog: '#f8c89c',
      ambient: 0.74,
      hemiSky: '#ffd9b3',
      hemiGround: '#5b4b49',
      hemiInt: 0.6,
      sunPos: [-22, 12, 16] as [number, number, number],
      sunColor: '#ffd29d',
      sunInt: 1.55,
      domeTint: '#fff5eb',
    },
    alert: {
      bg: '#1c2438',
      fog: '#28334e',
      ambient: 0.46,
      hemiSky: '#6b7fa8',
      hemiGround: '#242b38',
      hemiInt: 0.48,
      sunPos: [10, 18, 14] as [number, number, number],
      sunColor: '#d0dcff',
      sunInt: 0.85,
      domeTint: '#9fb2d8',
    },
  }[mode];

  return (
    <group>
      <color attach="background" args={[preset.bg]} />
      <fog attach="fog" args={[preset.fog, 32, 92]} />

      {/* Panoramic 360 Sky Dome */}
      {skyTex && (
        <mesh rotation={[0, rotY, 0]} scale={[-1, 1, 1]}>
          <sphereGeometry args={[120, 40, 24]} />
          <meshBasicMaterial
            map={skyTex.tex}
            color={preset.domeTint}
            side={THREE.BackSide}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      )}

      <ambientLight intensity={preset.ambient} />
      <hemisphereLight args={[preset.hemiSky, preset.hemiGround, preset.hemiInt]} />
      <directionalLight
        position={preset.sunPos}
        intensity={preset.sunInt}
        color={preset.sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      {mode === 'alert' && (
        <>
          <pointLight
            position={[-6, 6, -4]}
            color="#ff2222"
            intensity={alertFlash ? 42 : 4}
            distance={32}
          />
          <pointLight
            position={[6, 6, -4]}
            color="#2266ff"
            intensity={!alertFlash ? 42 : 4}
            distance={32}
          />
        </>
      )}
    </group>
  );
};
