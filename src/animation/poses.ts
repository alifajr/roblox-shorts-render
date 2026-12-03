export type PoseName =
  | 'idle'
  | 'walk'
  | 'run'
  | 'talk'
  | 'wave'
  | 'shocked'
  | 'point'
  | 'sit';

export type Vec3Tuple = [number, number, number];

export interface RigPoseState {
  torsoPosOffset: Vec3Tuple;
  torsoRot: Vec3Tuple;
  neckRot: Vec3Tuple;
  leftShoulderRot: Vec3Tuple;
  rightShoulderRot: Vec3Tuple;
  leftHipRot: Vec3Tuple;
  rightHipRot: Vec3Tuple;
}

export function evaluatePose(
  pose: PoseName,
  frame: number,
  fps: number,
  phaseOffset = 0,
): RigPoseState {
  const t = frame / fps + phaseOffset;

  switch (pose) {
    case 'walk': {
      const w = t * 6.5;
      const swing = Math.sin(w);
      const bounce = Math.abs(Math.cos(w)) * 0.12;
      return {
        torsoPosOffset: [0, bounce, 0],
        torsoRot: [0.05, Math.sin(w) * 0.08, Math.sin(w) * 0.03],
        neckRot: [-0.04, -Math.sin(w) * 0.06, 0],
        // Right leg forward when left arm forward
        leftShoulderRot: [-swing * 0.72, 0, 0.06],
        rightShoulderRot: [swing * 0.72, 0, -0.06],
        leftHipRot: [swing * 0.75, 0, 0],
        rightHipRot: [-swing * 0.75, 0, 0],
      };
    }

    case 'run': {
      const w = t * 11.5;
      const swing = Math.sin(w);
      const bounce = Math.abs(Math.cos(w)) * 0.24;
      return {
        torsoPosOffset: [0, bounce, 0],
        torsoRot: [0.22, Math.sin(w) * 0.14, Math.sin(w) * 0.05],
        neckRot: [-0.18, -Math.sin(w) * 0.08, 0],
        leftShoulderRot: [-swing * 1.15 - 0.15, 0, 0.1],
        rightShoulderRot: [swing * 1.15 - 0.15, 0, -0.1],
        leftHipRot: [swing * 1.1, 0, 0],
        rightHipRot: [-swing * 1.1, 0, 0],
      };
    }

    case 'talk': {
      const g1 = Math.sin(t * 5.2);
      const g2 = Math.cos(t * 3.8);
      return {
        torsoPosOffset: [0, Math.sin(t * 2.5) * 0.03, 0],
        torsoRot: [0, Math.sin(t * 1.6) * 0.06, 0],
        neckRot: [Math.sin(t * 4.5) * 0.08, Math.sin(t * 2.1) * 0.14, Math.sin(t * 1.8) * 0.05],
        leftShoulderRot: [-0.45 + g1 * 0.32, 0, 0.18 + Math.abs(g1) * 0.12],
        rightShoulderRot: [-0.55 + g2 * 0.36, 0, -0.18 - Math.abs(g2) * 0.12],
        leftHipRot: [0, 0, 0],
        rightHipRot: [0, 0, 0],
      };
    }

    case 'wave': {
      const wave = Math.sin(t * 10.0);
      return {
        torsoPosOffset: [0, Math.sin(t * 2.4) * 0.03, 0],
        torsoRot: [0, 0.08, -0.04],
        neckRot: [0, -0.08, 0.08 + wave * 0.03],
        leftShoulderRot: [0.06, 0, 0.08],
        // Character's right arm (-X side): raised cleanly to wave
        rightShoulderRot: [-2.15, 0, -0.35 + wave * 0.28],
        leftHipRot: [0, 0, 0],
        rightHipRot: [0, 0, 0],
      };
    }

    case 'shocked': {
      const shake = Math.sin(t * 26.0) * 0.04;
      return {
        torsoPosOffset: [shake, 0.06 + Math.abs(Math.sin(t * 9.0)) * 0.05, 0],
        torsoRot: [-0.14, 0, shake * 0.5],
        neckRot: [-0.12, shake * 1.5, 0],
        leftShoulderRot: [-2.35, 0, 0.32 + shake],
        rightShoulderRot: [-2.35, 0, -0.32 - shake],
        leftHipRot: [-0.1, 0, 0.06],
        rightHipRot: [-0.1, 0, -0.06],
      };
    }

    case 'point': {
      const pulse = Math.sin(t * 4.5) * 0.06;
      return {
        torsoPosOffset: [0, Math.sin(t * 2.2) * 0.02, 0],
        torsoRot: [0.06, -0.18, 0],
        neckRot: [-0.04, 0.16, 0],
        leftShoulderRot: [0.15, 0, 0.12],
        rightShoulderRot: [-1.45 + pulse, 0.15, -0.08],
        leftHipRot: [-0.08, 0, 0],
        rightHipRot: [0.1, 0, 0],
      };
    }

    case 'sit': {
      return {
        torsoPosOffset: [0, -1.25, 0],
        torsoRot: [0.04, 0, 0],
        neckRot: [0, Math.sin(t * 1.4) * 0.12, 0],
        leftShoulderRot: [-0.35, 0, 0.1],
        rightShoulderRot: [-0.35, 0, -0.1],
        leftHipRot: [-1.45, 0, 0.08],
        rightHipRot: [-1.45, 0, -0.08],
      };
    }

    case 'idle':
    default: {
      const breath = Math.sin(t * 2.2);
      return {
        torsoPosOffset: [0, breath * 0.03, 0],
        torsoRot: [0, Math.sin(t * 0.9) * 0.04, 0],
        neckRot: [breath * 0.03, Math.sin(t * 1.1) * 0.12, Math.sin(t * 0.7) * 0.03],
        leftShoulderRot: [Math.sin(t * 1.8) * 0.06, 0, 0.06 + breath * 0.02],
        rightShoulderRot: [-Math.sin(t * 1.8) * 0.06, 0, -0.06 - breath * 0.02],
        leftHipRot: [0, 0, 0],
        rightHipRot: [0, 0, 0],
      };
    }
  }
}
