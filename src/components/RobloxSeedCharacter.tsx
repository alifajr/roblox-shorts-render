import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {GLTFLoader, type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {useThree} from '@react-three/fiber';
import {
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  FACE_EMOTIONS,
  HAIRSTYLES,
  OUTFITS,
  type FaceId,
  type HairId,
  type OutfitId,
} from '../assets/catalog';
import {evaluatePose, type PoseName} from '../animation/poses';

const gltfLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

const gltfPromiseCache = new Map<string, Promise<GLTF>>();
const texPromiseCache = new Map<string, Promise<THREE.Texture>>();

function loadGltfCached(url: string): Promise<GLTF> {
  let p = gltfPromiseCache.get(url);
  if (!p) {
    p = new Promise<GLTF>((resolve, reject) => {
      gltfLoader.load(url, resolve, undefined, reject);
    });
    gltfPromiseCache.set(url, p);
  }
  return p;
}

function loadTextureCached(url: string): Promise<THREE.Texture> {
  let p = texPromiseCache.get(url);
  if (!p) {
    p = new Promise<THREE.Texture>((resolve, reject) => {
      texLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        reject,
      );
    });
    texPromiseCache.set(url, p);
  }
  return p;
}

export interface RobloxSeedCharacterProps {
  outfit: OutfitId;
  hair?: HairId | null;
  face?: FaceId | null;
  /** Optional individual hat path under public/, e.g. 'assets/accessories/hats/...' */
  hatPath?: string | null;
  skinColor?: string;
  pose?: PoseName;
  phaseOffset?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  /** Optional fine-tuning for hair offset in HairMount local space */
  hairOffset?: [number, number, number];
  /** Optional cool 3D black sunglasses mounted directly over FaceMount */
  wearingShades?: boolean;
}

export const RobloxSeedCharacter: React.FC<RobloxSeedCharacterProps> = ({
  outfit,
  hair = null,
  face = null,
  hatPath = null,
  skinColor = '#F2CCA8',
  pose = 'idle',
  phaseOffset = 0,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  hairOffset = [0, 0.05, 0],
  wearingShades = false,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {gl, scene, camera} = useThree();

  const outfitUrl = staticFile(OUTFITS[outfit]);
  const hairUrl = hair ? staticFile(HAIRSTYLES[hair]) : null;
  const hatUrl = hatPath ? staticFile(hatPath) : null;
  const faceUrl = face ? staticFile(FACE_EMOTIONS[face]) : null;

  // Synchronous delayRender on mount so Remotion waits until GLBs + textures are drawn
  const [initHandle] = useState(() =>
    delayRender(`Init RobloxSeedCharacter(${outfit}, ${hair ?? 'none'}, ${face})`),
  );
  const pendingHandleRef = useRef<number | null>(initHandle);

  const [loaded, setLoaded] = useState<{
    key: string;
    body: THREE.Object3D;
  } | null>(null);

  const assetKey = `${outfitUrl}|${hairUrl ?? ''}|${hatUrl ?? ''}|${faceUrl}|${skinColor}|${hairOffset.join(',')}|${wearingShades}`;

  useEffect(() => {
    let cancelled = false;
    if (pendingHandleRef.current === null) {
      pendingHandleRef.current = delayRender(`Reload RobloxSeedCharacter(${outfit}, ${face})`);
    }
    const handle = pendingHandleRef.current;

    Promise.all([
      loadGltfCached(outfitUrl),
      hairUrl ? loadGltfCached(hairUrl) : Promise.resolve(null),
      hatUrl ? loadGltfCached(hatUrl) : Promise.resolve(null),
      faceUrl ? loadTextureCached(faceUrl) : Promise.resolve(null),
    ])
      .then(([bodyGltf, hairGltf, hatGltf, faceTex]) => {
        if (cancelled) return;

        const body = bodyGltf.scene.clone(true);
        body.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.name === 'Head' && obj.material instanceof THREE.MeshStandardMaterial) {
              const mat = obj.material.clone();
              mat.color = new THREE.Color(skinColor);
              obj.material = mat;
            }
          }
        });

        const hairObj = hairGltf ? hairGltf.scene.clone(true) : null;
        if (hairObj) {
          hairObj.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
        }

        const hatObj = hatGltf ? hatGltf.scene.clone(true) : null;
        if (hatObj) {
          hatObj.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
        }

        const faceMount = body.getObjectByName('FaceMount');
        if (faceMount && faceTex) {
          const faceGeo = new THREE.PlaneGeometry(0.92, 0.92);
          const faceMat = new THREE.MeshBasicMaterial({
            map: faceTex,
            transparent: true,
            alphaTest: 0.05,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          });
          const faceMesh = new THREE.Mesh(faceGeo, faceMat);
          faceMesh.name = 'AttachedFace';
          faceMesh.position.set(0, 0, 0.015);
          faceMount.add(faceMesh);
        }

        if (faceMount && wearingShades) {
          const shadesGroup = new THREE.Group();
          shadesGroup.name = 'AttachedShades';
          shadesGroup.position.set(0, 0.14, 0.08);
          const lensMat = new THREE.MeshStandardMaterial({
            color: '#090d16',
            metalness: 0.72,
            roughness: 0.16,
          });
          const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.07), lensMat);
          leftLens.position.set(-0.24, 0, 0);
          const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.07), lensMat);
          rightLens.position.set(0.24, 0, 0);
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), lensMat);
          bridge.position.set(0, 0.04, 0);
          shadesGroup.add(leftLens, rightLens, bridge);
          faceMount.add(shadesGroup);
        }

        const hairMount = body.getObjectByName('HairMount');
        if (hairMount) {
          if (hairObj) {
            hairObj.position.set(hairOffset[0], hairOffset[1], hairOffset[2]);
            hairMount.add(hairObj);
          }
          if (hatObj) {
            hatObj.position.set(0, 0.06, 0);
            hairMount.add(hatObj);
          }
        }

        setLoaded({key: assetKey, body});
      })
      .catch((err) => {
        console.error('Failed loading character assets:', err);
        if (handle !== null) {
          cancelRender(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [assetKey]);

  const joints = useMemo(() => {
    if (!loaded) return null;
    const b = loaded.body;
    return {
      torso: b.getObjectByName('Torso'),
      neck: b.getObjectByName('NeckPivot'),
      lShoulder: b.getObjectByName('LeftShoulder'),
      rShoulder: b.getObjectByName('RightShoulder'),
      lHip: b.getObjectByName('LeftHip'),
      rHip: b.getObjectByName('RightHip'),
    };
  }, [loaded]);

  // Apply deterministic pose synchronously AND force R3F WebGL render (ThreeCanvas uses frameloop="never")
  useLayoutEffect(() => {
    if (!joints) return;
    const p = evaluatePose(pose, frame, fps, phaseOffset);
    if (joints.torso) {
      joints.torso.position.set(
        p.torsoPosOffset[0],
        3.0 + p.torsoPosOffset[1],
        p.torsoPosOffset[2],
      );
      joints.torso.rotation.set(p.torsoRot[0], p.torsoRot[1], p.torsoRot[2]);
    }
    if (joints.neck) {
      joints.neck.rotation.set(p.neckRot[0], p.neckRot[1], p.neckRot[2]);
    }
    if (joints.lShoulder) {
      joints.lShoulder.rotation.set(p.leftShoulderRot[0], p.leftShoulderRot[1], p.leftShoulderRot[2]);
    }
    if (joints.rShoulder) {
      joints.rShoulder.rotation.set(p.rightShoulderRot[0], p.rightShoulderRot[1], p.rightShoulderRot[2]);
    }
    if (joints.lHip) {
      joints.lHip.rotation.set(p.leftHipRot[0], p.leftHipRot[1], p.leftHipRot[2]);
    }
    if (joints.rHip) {
      joints.rHip.rotation.set(p.rightHipRot[0], p.rightHipRot[1], p.rightHipRot[2]);
    }

    gl.render(scene, camera);

    if (loaded && loaded.key === assetKey && pendingHandleRef.current !== null) {
      const h = pendingHandleRef.current;
      pendingHandleRef.current = null;
      continueRender(h);
    }
  }, [joints, loaded, assetKey, pose, frame, fps, phaseOffset, gl, scene, camera]);

  if (!loaded) {
    return null;
  }

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={loaded.body} />
    </group>
  );
};
