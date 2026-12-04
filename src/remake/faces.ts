import * as THREE from 'three';

// Family-DNA face system: minimalist black line/dot faces on a white head,
// swapped per beat. One spec table drives both the canvas textures (3D/flat
// characters) and the SVG renderer (pure-2D method).

export type FaceKind =
  | 'neutral'
  | 'unimpressed'
  | 'worried'
  | 'angry'
  | 'mocking'
  | 'shocked'
  | 'asleep'
  | 'happy'
  | 'deadpan'
  | 'proud'
  | 'scared'
  | 'determined'
  | 'tired'
  | 'crying';

interface FaceSpec {
  eyes: 'dots' | 'lids' | 'wide' | 'closed' | 'happy' | 'winkL' | 'winkR';
  brows: 'none' | 'flat' | 'up' | 'down' | 'oneUp';
  mouth: 'flat' | 'smallO' | 'frown' | 'smirk' | 'smile' | 'wavy' | 'open' | 'firm';
  tears?: boolean;
}

export const FACES: Record<FaceKind, FaceSpec> = {
  neutral: {eyes: 'dots', brows: 'none', mouth: 'flat'},
  unimpressed: {eyes: 'lids', brows: 'flat', mouth: 'flat'},
  worried: {eyes: 'dots', brows: 'up', mouth: 'wavy'},
  angry: {eyes: 'dots', brows: 'down', mouth: 'frown'},
  mocking: {eyes: 'winkR', brows: 'oneUp', mouth: 'smirk'},
  shocked: {eyes: 'wide', brows: 'up', mouth: 'smallO'},
  asleep: {eyes: 'closed', brows: 'none', mouth: 'smallO'},
  happy: {eyes: 'happy', brows: 'none', mouth: 'smile'},
  deadpan: {eyes: 'dots', brows: 'none', mouth: 'flat'},
  proud: {eyes: 'closed', brows: 'oneUp', mouth: 'smirk'},
  scared: {eyes: 'wide', brows: 'up', mouth: 'wavy'},
  determined: {eyes: 'dots', brows: 'down', mouth: 'firm'},
  tired: {eyes: 'lids', brows: 'flat', mouth: 'wavy'},
  crying: {eyes: 'dots', brows: 'up', mouth: 'frown', tears: true},
};

const INK = '#191919';

function drawFace(ctx: CanvasRenderingContext2D, spec: FaceSpec, S: number, glasses: boolean) {
  const u = S / 512;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 15 * u;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const eyeY = 218 * u;
  const lx = 168 * u;
  const rx = 344 * u;
  const eyeR = 17 * u;

  const drawEye = (cx: number, kind: FaceSpec['eyes'], side: 'L' | 'R') => {
    const wink = (kind === 'winkL' && side === 'L') || (kind === 'winkR' && side === 'R');
    ctx.beginPath();
    if (kind === 'wide') {
      ctx.fillStyle = '#ffffff';
      ctx.arc(cx, eyeY, 34 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = INK;
      ctx.arc(cx, eyeY + 4 * u, 11 * u, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'closed') {
      ctx.arc(cx, eyeY + 6 * u, 26 * u, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (kind === 'happy') {
      ctx.arc(cx, eyeY + 10 * u, 26 * u, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    } else if (wink) {
      ctx.moveTo(cx - 26 * u, eyeY);
      ctx.lineTo(cx + 26 * u, eyeY);
      ctx.stroke();
    } else if (kind === 'lids') {
      ctx.moveTo(cx - 28 * u, eyeY - 12 * u);
      ctx.lineTo(cx + 28 * u, eyeY - 12 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, eyeY + 8 * u, eyeR * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.arc(cx, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawEye(lx, spec.eyes, 'L');
  drawEye(rx, spec.eyes, 'R');

  // brows
  const browY = 148 * u;
  ctx.beginPath();
  if (spec.brows === 'flat') {
    ctx.moveTo(lx - 34 * u, browY);
    ctx.lineTo(lx + 34 * u, browY);
    ctx.moveTo(rx - 34 * u, browY);
    ctx.lineTo(rx + 34 * u, browY);
  } else if (spec.brows === 'up') {
    ctx.moveTo(lx - 34 * u, browY + 12 * u);
    ctx.quadraticCurveTo(lx, browY - 22 * u, lx + 34 * u, browY + 12 * u);
    ctx.moveTo(rx - 34 * u, browY + 12 * u);
    ctx.quadraticCurveTo(rx, browY - 22 * u, rx + 34 * u, browY + 12 * u);
  } else if (spec.brows === 'down') {
    ctx.moveTo(lx - 36 * u, browY - 16 * u);
    ctx.lineTo(lx + 36 * u, browY + 14 * u);
    ctx.moveTo(rx + 36 * u, browY - 16 * u);
    ctx.lineTo(rx - 36 * u, browY + 14 * u);
  } else if (spec.brows === 'oneUp') {
    ctx.moveTo(rx - 34 * u, browY + 10 * u);
    ctx.quadraticCurveTo(rx, browY - 24 * u, rx + 34 * u, browY + 10 * u);
    ctx.moveTo(lx - 30 * u, browY + 6 * u);
    ctx.lineTo(lx + 30 * u, browY + 6 * u);
  }
  ctx.stroke();

  // mouth
  const mY = 348 * u;
  const mcx = 256 * u;
  ctx.beginPath();
  if (spec.mouth === 'flat' || spec.mouth === 'firm') {
    ctx.moveTo(mcx - 44 * u, mY);
    ctx.lineTo(mcx + 44 * u, mY);
  } else if (spec.mouth === 'smallO') {
    ctx.arc(mcx, mY, 20 * u, 0, Math.PI * 2);
  } else if (spec.mouth === 'frown') {
    ctx.arc(mcx, mY + 34 * u, 40 * u, Math.PI * 1.15, Math.PI * 1.85);
  } else if (spec.mouth === 'smirk') {
    ctx.arc(mcx + 12 * u, mY - 8 * u, 42 * u, Math.PI * 0.15, Math.PI * 0.75);
  } else if (spec.mouth === 'smile') {
    ctx.arc(mcx, mY - 16 * u, 46 * u, Math.PI * 0.2, Math.PI * 0.8);
  } else if (spec.mouth === 'wavy') {
    ctx.moveTo(mcx - 46 * u, mY);
    ctx.quadraticCurveTo(mcx - 23 * u, mY - 18 * u, mcx, mY);
    ctx.quadraticCurveTo(mcx + 23 * u, mY + 18 * u, mcx + 46 * u, mY);
  } else if (spec.mouth === 'open') {
    ctx.fillStyle = INK;
    ctx.ellipse(mcx, mY + 6 * u, 30 * u, 40 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.stroke();

  if (spec.tears) {
    ctx.fillStyle = '#57b6ff';
    for (const cx of [lx - 6 * u, rx + 6 * u]) {
      ctx.beginPath();
      ctx.moveTo(cx, eyeY + 34 * u);
      ctx.quadraticCurveTo(cx + 16 * u, eyeY + 66 * u, cx, eyeY + 78 * u);
      ctx.quadraticCurveTo(cx - 16 * u, eyeY + 66 * u, cx, eyeY + 34 * u);
      ctx.fill();
    }
  }

  if (glasses) {
    ctx.lineWidth = 11 * u;
    ctx.beginPath();
    ctx.arc(lx, eyeY, 52 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY, 52 * u, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 52 * u, eyeY - 6 * u);
    ctx.lineTo(rx - 52 * u, eyeY - 6 * u);
    ctx.stroke();
  }
}

const texCache = new Map<string, THREE.CanvasTexture>();

export function faceTexture(face: FaceKind, glasses = false): THREE.CanvasTexture {
  const key = `face-${face}-${glasses ? 'g' : 'n'}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  drawFace(ctx, FACES[face], 512, glasses);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/** Full head (white egg + face) drawn on one canvas — for the flat billboard character. */
export function flatHeadTexture(face: FaceKind, glasses = false): THREE.CanvasTexture {
  const key = `flathead-${face}-${glasses ? 'g' : 'n'}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(320, 370, 268, 330, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(64, 104);
  ctx.scale(512 / 512, 512 / 512);
  drawFace(ctx, FACES[face], 512, glasses);
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

/** Pyjama / robe body texture for the flat billboard character. */
export function flatBodyTexture(bodyColor: string, stripeColor: string): THREE.CanvasTexture {
  const key = `flatbody-${bodyColor}-${stripeColor}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(156, 10);
  ctx.lineTo(356, 10);
  ctx.lineTo(452, 630);
  ctx.lineTo(60, 630);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = stripeColor;
  ctx.lineWidth = 16;
  for (const x of [196, 256, 316]) {
    ctx.beginPath();
    ctx.moveTo(x - 20, 14);
    ctx.lineTo(x + (x - 256) * 0.55, 626);
    ctx.stroke();
  }
  // collar
  ctx.fillStyle = stripeColor;
  ctx.beginPath();
  ctx.moveTo(196, 10);
  ctx.lineTo(316, 10);
  ctx.lineTo(256, 92);
  ctx.closePath();
  ctx.fill();
  // buttons
  ctx.fillStyle = '#ffffff';
  for (const y of [180, 300, 420]) {
    ctx.beginPath();
    ctx.arc(256, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

export function sweatTexture(): THREE.CanvasTexture {
  const key = 'sweat';
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#57b6ff';
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.quadraticCurveTo(112, 92, 100, 118);
  ctx.quadraticCurveTo(88, 152, 64, 152);
  ctx.quadraticCurveTo(40, 152, 28, 118);
  ctx.quadraticCurveTo(16, 92, 64, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(48, 104, 10, 20, 0.3, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

export function textTexture(
  text: string,
  opts: {w?: number; h?: number; font?: number; color?: string; bg?: string; weight?: number} = {},
): THREE.CanvasTexture {
  const w = opts.w ?? 512;
  const h = opts.h ?? 256;
  const key = `text-${text}-${w}x${h}-${opts.color ?? ''}-${opts.bg ?? ''}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  if (opts.bg) {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = opts.color ?? '#222222';
  ctx.font = `${opts.weight ?? 800} ${opts.font ?? 90}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = text.split('\n');
  const lh = (opts.font ?? 90) * 1.15;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}

export function zzzTexture(): THREE.CanvasTexture {
  return textTexture('Z z', {w: 256, h: 256, font: 130, color: '#7aa2ff', weight: 900});
}
