import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame} from 'remotion';

export interface CamKey {
  frame: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  /** if true, the move INTO this key is eased (continuous travel);
   *  if false/absent in 'cut' sampling, the camera snaps at this key. */
  ease?: boolean;
}

function smooth(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerp3(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/** Continuous cinematic sampling: every segment eases between keys. */
export function sampleSmoothCam(keys: CamKey[], frame: number): CamKey {
  if (frame <= keys[0].frame) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i].frame) {
      const a = keys[i - 1];
      const b = keys[i];
      const t = smooth((frame - a.frame) / Math.max(1, b.frame - a.frame));
      return {frame, pos: lerp3(a.pos, b.pos, t), lookAt: lerp3(a.lookAt, b.lookAt, t), fov: lerp(a.fov, b.fov, t)};
    }
  }
  return keys[keys.length - 1];
}

/** Cut sampling: snap to each key, except segments whose key has ease=true
 *  (used for the single tracking move in the hybrid-static method). */
export function sampleCutCam(keys: CamKey[], frame: number): CamKey {
  let cur = keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (frame >= keys[i].frame) {
      cur = keys[i];
      continue;
    }
    const b = keys[i];
    if (b.ease) {
      const a = keys[i - 1];
      const t = smooth((frame - a.frame) / Math.max(1, b.frame - a.frame));
      return {frame, pos: lerp3(a.pos, b.pos, t), lookAt: lerp3(a.lookAt, b.lookAt, t), fov: lerp(a.fov, b.fov, t)};
    }
    return cur;
  }
  return cur;
}

export const CameraController: React.FC<{cam: CamKey}> = ({cam}) => {
  const {camera, gl, scene} = useThree();
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    if ('fov' in camera && typeof (camera as {fov: number}).fov === 'number') {
      (camera as {fov: number}).fov = cam.fov;
    }
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateProjectionMatrix();
    gl.render(scene, camera);
  }, [camera, gl, scene, cam.pos, cam.lookAt, cam.fov]);
  return null;
};

export function useSampledCam(keys: CamKey[], mode: 'smooth' | 'cut'): CamKey {
  const frame = useCurrentFrame();
  return mode === 'smooth' ? sampleSmoothCam(keys, frame) : sampleCutCam(keys, frame);
}
