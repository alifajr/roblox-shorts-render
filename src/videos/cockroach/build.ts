// Static scenery for "The Bathroom Tenant": one connected flat (bathroom, hall, kitchen, bedroom,
// living-room glimpse) plus a gym room and a shop room, all procedural: merged batches of boxes with
// HD Canvas2D painted textures (paint.ts ctex), two-tone lit via lam() (shade.ts). No external assets.
// Doors, tape and follow-props are separate objects posed per frame by world.ts.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ctex, rep, rng } from "./paint";
import { twoTone } from "./shade";
import { SET } from "./story";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};
const basic = (key: string, make: () => THREE.MeshBasicMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) { m = new THREE.MeshBasicMaterial(make()); mats.set(key, m); }
  return m;
};

// ---------------- geometry pieces (from the kit's build.ts) ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}
const M4 = (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz));
/** unit box scaled into place */
const UB = new THREE.BoxGeometry(1, 1, 1);
const ub = (b: Batch, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  b.add(UB, mat, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, x1 - x0, y1 - y0, z1 - z0));

// ---------------- painted textures ----------------
const jitter = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, col: string, aMax: number, sMax = 3) => {
  for (let i = 0; i < n; i++) { g.fillStyle = col; g.globalAlpha = r() * aMax; const s = 1 + r() * sMax; g.fillRect(r() * w, r() * h, s, s); }
  g.globalAlpha = 1;
};
export const tileTex = (key: string, base: string, grout: string, tile = 128, tint = "#ffffff") => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += tile) for (let x = 0; x < 1024; x += tile) {
    g.fillStyle = `rgba(255,255,255,${(r() * 0.07).toFixed(3)})`; g.fillRect(x, y, tile, tile);
    g.fillStyle = `rgba(30,40,50,${(r() * 0.05).toFixed(3)})`; g.fillRect(x, y, tile, tile);
  }
  g.strokeStyle = grout; g.lineWidth = 5;
  for (let i = 0; i <= 1024; i += tile) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  jitter(g, r, 1024, 1024, 2600, tint, 0.05);
});
export const plasterTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  jitter(g, r, 512, 512, 5200, "#ffffff", 0.05); jitter(g, r, 512, 512, 3800, "#3a3230", 0.045);
});
export const woodTex = (key: string, base: string, dark: string) => ctex(key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  const pw = 1024 / 6;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = `rgba(255,240,210,${(r() * 0.06).toFixed(3)})`; g.fillRect(0, i * pw, 1024, pw);
    g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.moveTo(0, i * pw); g.lineTo(1024, i * pw); g.stroke();
    g.strokeStyle = "rgba(90,55,25,0.25)"; g.lineWidth = 2;
    for (let k = 0; k < 5; k++) { const y = i * pw + 12 + r() * (pw - 24); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + 5 * (r() - 0.5), 700, y - 5 * (r() - 0.5), 1024, y); g.stroke(); }
    g.fillStyle = dark; g.fillRect(r() * 1024, i * pw, 4, pw);
  }
});
const doorTex = (key: string, base: string, panel: string) => ctex(key, 512, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 1024);
  jitter(g, r, 512, 1024, 2400, "#ffffff", 0.04);
  g.strokeStyle = panel; g.lineWidth = 10;
  for (const [x, y, w, h] of [[70, 70, 372, 360], [70, 500, 372, 200], [70, 760, 372, 190]] as const) { g.strokeRect(x, y, w, h); g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 3; g.strokeRect(x + 9, y + 9, w - 18, h - 18); g.strokeStyle = panel; g.lineWidth = 10; }
  g.fillStyle = "#c9a24e"; g.beginPath(); g.arc(452, 540, 17, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(60,40,20,0.5)"; g.beginPath(); g.arc(452, 540, 6, 0, Math.PI * 2); g.fill();
});
const mirrorTex = () => ctex("mirror", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 512, 512);
  gr.addColorStop(0, "#cfe4ee"); gr.addColorStop(0.5, "#a9c6d4"); gr.addColorStop(1, "#d7e9f2");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.35)";
  for (const [x, y, w, h] of [[70, 40, 60, 300], [170, 90, 26, 210], [330, 30, 40, 190]] as const) { g.save(); g.translate(x, y); g.rotate(0.35); g.fillRect(0, 0, w, h); g.restore(); }
  jitter(g, r, 512, 512, 500, "#ffffff", 0.1);
});
const billTex = () => ctex("bill", 512, 724, (g, r) => {
  g.fillStyle = "#f6efdd"; g.fillRect(0, 0, 512, 724);
  g.fillStyle = "rgba(120,90,40,0.16)"; g.fillRect(0, 0, 512, 64);
  g.strokeStyle = "rgba(70,60,50,0.75)"; g.lineWidth = 5; g.lineCap = "round";
  let y = 130;
  for (let row = 0; row < 9; row++) {
    const w = 200 + r() * 130;
    g.beginPath(); g.moveTo(46, y); g.bezierCurveTo(46 + w * 0.3, y - 5, 46 + w * 0.6, y + 5, 46 + w, y); g.stroke();
    g.beginPath(); g.moveTo(392, y); g.lineTo(392 + 40 + r() * 30, y); g.stroke();
    y += 52;
  }
  // the total: bold squiggle, circled twice in red
  g.strokeStyle = "#3a3230"; g.lineWidth = 8;
  g.beginPath(); g.moveTo(300, 640); g.bezierCurveTo(340, 618, 380, 662, 420, 636); g.bezierCurveTo(440, 624, 458, 644, 472, 632); g.stroke();
  g.strokeStyle = "#d42f2f"; g.lineWidth = 7;
  g.beginPath(); g.ellipse(386, 638, 108, 40, -0.06, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(388, 640, 116, 46, 0.05, 0, Math.PI * 2); g.stroke();
});
const signTex = () => ctex("curfewSign", 512, 384, (g) => {
  g.fillStyle = "#f6ecd2"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#241726"; g.lineWidth = 14; g.strokeRect(10, 10, 492, 364);
  // door pictogram
  g.strokeStyle = "#241726"; g.lineWidth = 12; g.strokeRect(56, 84, 130, 216);
  g.fillStyle = "#241726"; g.beginPath(); g.arc(162, 196, 10, 0, Math.PI * 2); g.fill();
  // clock at nine + moon
  g.beginPath(); g.arc(330, 150, 74, 0, Math.PI * 2); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 11; g.strokeStyle = "#241726"; g.stroke();
  g.lineWidth = 12; g.lineCap = "round";
  g.beginPath(); g.moveTo(330, 150); g.lineTo(330, 96); g.stroke();
  g.beginPath(); g.moveTo(330, 150); g.lineTo(278, 150); g.stroke();
  g.fillStyle = "#e8b93c"; g.beginPath(); g.arc(418, 268, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f6ecd2"; g.beginPath(); g.arc(442, 252, 36, 0, Math.PI * 2); g.fill();
  // red slash
  g.strokeStyle = "#d42f2f"; g.lineWidth = 26;
  g.beginPath(); g.moveTo(40, 344); g.lineTo(472, 40); g.stroke();
});
const skullTex = () => ctex("skullLabel", 256, 384, (g) => {
  g.fillStyle = "#e8e4da"; g.fillRect(0, 0, 256, 384);
  g.fillStyle = "#c8352c"; g.fillRect(0, 0, 256, 74); g.fillRect(0, 320, 256, 64);
  g.fillStyle = "#f4f1e6"; g.beginPath(); g.ellipse(128, 178, 74, 66, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(88, 218, 80, 42);
  g.fillStyle = "#241726";
  g.beginPath(); g.ellipse(100, 172, 17, 21, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(156, 172, 17, 21, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(128, 196); g.lineTo(116, 224); g.lineTo(140, 224); g.closePath(); g.fill();
  for (const x of [102, 128, 154]) g.fillRect(x - 3, 226, 6, 30);
  g.strokeStyle = "#241726"; g.lineWidth = 7; g.strokeRect(8, 84, 240, 226);
});
const matTex = () => ctex("welcomeMat", 512, 256, (g, r) => {
  g.fillStyle = "#7a4a35"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#d9b06a"; g.lineWidth = 10; g.strokeRect(18, 18, 476, 220);
  g.strokeStyle = "rgba(217,176,106,0.55)"; g.lineWidth = 5; g.strokeRect(44, 44, 424, 168);
  jitter(g, r, 512, 256, 1600, "#2e1c12", 0.25, 2);
  // little house pictogram in the middle
  g.strokeStyle = "#e8cf96"; g.lineWidth = 9; g.lineJoin = "round";
  g.beginPath(); g.moveTo(196, 150); g.lineTo(256, 96); g.lineTo(316, 150); g.stroke();
  g.strokeRect(216, 148, 80, 58);
});
const tvTex = () => ctex("tvGlow", 512, 288, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 288);
  gr.addColorStop(0, "#7fb2e8"); gr.addColorStop(1, "#3a5f9e");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
  g.fillStyle = "rgba(255,240,200,0.5)"; g.beginPath(); g.ellipse(150, 92, 62, 34, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(20,30,50,0.55)"; g.fillRect(0, 218, 512, 70);
  g.beginPath(); g.ellipse(330, 205, 90, 26, 0, 0, Math.PI * 2); g.fill();
  jitter(g, r, 512, 288, 700, "#ffffff", 0.08);
});
const curtainTex = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 42) { g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(x, 0, 12, 512); g.fillStyle = "rgba(255,255,255,0.13)"; g.fillRect(x + 14, 0, 8, 512); }
  jitter(g, r, 512, 512, 1500, "#ffffff", 0.05);
});
const blanketTex = () => ctex("blanket", 512, 512, (g, r) => {
  g.fillStyle = "#b5653f"; g.fillRect(0, 0, 512, 512);
  for (let y = 40; y < 512; y += 92) { g.fillStyle = "#e8cf96"; g.fillRect(0, y, 512, 20); g.fillStyle = "#7a4a68"; g.fillRect(0, y + 30, 512, 10); }
  jitter(g, r, 512, 512, 2600, "#ffffff", 0.05);
});

// ---------------- material shortcuts ----------------
const M = {
  bathFloor: () => lam("bathFloor", () => ({ map: rep(tileTex("bathFloorT", "#bcd8d2", "#7d9a94", 128), 3, 3) })),
  bathWallTile: () => lam("bathWallTile", () => ({ map: rep(tileTex("bathWallT", "#cfe4de", "#8aa89f", 86), 4, 1.4) })),
  plaster: () => lam("plaster", () => ({ map: rep(plasterTex("plasterT", "#e9dfca"), 3, 1.5) })),
  hallWall: () => lam("hallWall", () => ({ map: rep(plasterTex("hallWallT", "#e3d3ae"), 4, 1.5) })),
  bedWall: () => lam("bedWall", () => ({ map: rep(plasterTex("bedWallT", "#b9c2cc"), 3, 1.5) })),
  woodFloor: () => lam("woodFloor", () => ({ map: rep(woodTex("woodT", "#a9743f", "#6e4525"), 3, 3) })),
  kitchenFloor: () => lam("kitchenFloor", () => ({ map: rep(tileTex("kitchenFloorT", "#d8cdb2", "#a3946f", 128), 3, 3) })),
  gymFloor: () => lam("gymFloor", () => ({ map: rep(tileTex("gymFloorT", "#9fb4bd", "#6d838c", 128), 4, 4) })),
  shopFloor: () => lam("shopFloor", () => ({ map: rep(plasterTex("shopFloorT", "#b0a894"), 4, 4) })),
  white: () => lam("porcelain", () => ({ color: "#eef0ea" })),
  chrome: () => lam("chrome", () => ({ color: "#b9c0c6" })),
  tubIn: () => lam("tubIn", () => ({ color: "#dfe9e6" })),
  water: () => basic("bathWater", () => ({ color: "#7fc4d8", transparent: true, opacity: 0.75 })),
  glass: () => basic("glass", () => ({ color: "#cfe8f2", transparent: true, opacity: 0.22, side: THREE.DoubleSide })),
  mirror: () => basic("mirrorM", () => ({ map: mirrorTex() })),
  darkWood: () => lam("darkWood", () => ({ color: "#6e4b33" })),
  doorBath: () => lam("doorBath", () => ({ map: doorTex("doorBathT", "#7d9ab0", "#5d7a90") })),
  doorFront: () => lam("doorFront", () => ({ map: doorTex("doorFrontT", "#8a5a3c", "#6e4525") })),
  doorNeigh: () => lam("doorNeigh", () => ({ map: doorTex("doorNeighT", "#5d7a6a", "#47604f") })),
  sign: () => basic("signM", () => ({ map: signTex() })),
  bill: () => basic("billM", () => ({ map: billTex(), side: THREE.DoubleSide })),
  skull: () => basic("skullM", () => ({ map: skullTex() })),
  mat: () => basic("matM", () => ({ map: matTex() })),
  tv: () => basic("tvM", () => ({ map: tvTex() })),
  blanket: () => lam("blanket", () => ({ map: rep(blanketTex(), 1.6, 1.6) })),
  sheet: () => lam("sheet", () => ({ color: "#efe9da" })),
  sofa: () => lam("sofa", () => ({ color: "#7a8a4a" })),
  sofaDark: () => lam("sofaDark", () => ({ color: "#5f6d3a" })),
  curtainB: () => lam("curtainB", () => ({ map: rep(curtainTex("curtainBT", "#a8c8dc"), 1.4, 1.6), side: THREE.DoubleSide })),
  curtainG: () => lam("curtainG", () => ({ map: rep(curtainTex("curtainGT", "#b9c4cc"), 1.2, 1.6), side: THREE.DoubleSide })),
  shelfWood: () => lam("shelfWood", () => ({ color: "#8a6844" })),
  canRed: () => lam("canRed", () => ({ color: "#c8352c" })),
  canBlue: () => lam("canBlue", () => ({ color: "#3f6fb5" })),
  canGreen: () => lam("canGreen", () => ({ color: "#4a7a3a" })),
  canYellow: () => lam("canYellow", () => ({ color: "#e0a92e" })),
  tape: () => basic("tapeM", () => ({ color: "#e8c832", side: THREE.DoubleSide })),
  tapeStripe: () => basic("tapeStripeM", () => ({ color: "#2b2b30", side: THREE.DoubleSide })),
};

// ---------------- room shell helper ----------------
type Hole = { from: number; to: number; y0: number; y1: number };
/** wall along X at fixed z, spanning x0..x1, from yBase to H, with rectangular holes */
const wallX = (b: Batch, mat: THREE.Material, z: number, x0: number, x1: number, H: number, holes: Hole[] = [], th = 0.12, yBase = 0) => {
  const cuts = [...holes].sort((p, q) => p.from - q.from);
  let cur = x0;
  for (const h of cuts) {
    if (h.from > cur) ub(b, mat, cur, h.from, yBase, H, z - th / 2, z + th / 2);
    if (h.y0 > yBase) ub(b, mat, h.from, h.to, yBase, h.y0, z - th / 2, z + th / 2);
    if (h.y1 < H) ub(b, mat, h.from, h.to, h.y1, H, z - th / 2, z + th / 2);
    cur = Math.max(cur, h.to);
  }
  if (cur < x1) ub(b, mat, cur, x1, yBase, H, z - th / 2, z + th / 2);
};
/** wall along Z at fixed x, spanning z0..z1 */
const wallZ = (b: Batch, mat: THREE.Material, x: number, z0: number, z1: number, H: number, holes: Hole[] = [], th = 0.12, yBase = 0) => {
  const cuts = [...holes].sort((p, q) => p.from - q.from);
  let cur = z0;
  for (const h of cuts) {
    if (h.from > cur) ub(b, mat, x - th / 2, x + th / 2, yBase, H, cur, h.from);
    if (h.y0 > yBase) ub(b, mat, x - th / 2, x + th / 2, yBase, h.y0, h.from, h.to);
    if (h.y1 < H) ub(b, mat, x - th / 2, x + th / 2, h.y1, H, h.from, h.to);
    cur = Math.max(cur, h.to);
  }
  if (cur < z1) ub(b, mat, x - th / 2, x + th / 2, yBase, H, cur, z1);
};
const floorSlab = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y = 0) =>
  b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), Math.abs(x1 - x0) / 3, Math.abs(z1 - z0) / 3), mat);
const ceilSlab = (b: Batch, mat: THREE.Material, x0: number, x1: number, z0: number, z1: number, y: number) =>
  b.add(quad(V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1), Math.abs(x1 - x0) / 3, Math.abs(z1 - z0) / 3), mat);

const H = 2.75;

// ---------------- the sets ----------------
export type Dyn = {
  bathDoor: THREE.Group; frontDoor: THREE.Group; neighDoor: THREE.Group;
  tape: THREE.Group; waterBath: THREE.Mesh; waterGym: THREE.Mesh; tvMat: THREE.MeshBasicMaterial;
  sprayCan: THREE.Group; sealGun: THREE.Group; tank: THREE.Group; caddy: THREE.Group; gymBag: THREE.Group;
};

export const buildSets = (root: THREE.Object3D): Dyn => {
  const b = new Batch();
  const glassMeshes: THREE.Mesh[] = [];
  const glassPane = (w: number, h: number, x: number, y: number, z: number, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.glass());
    m.position.set(x, y, z); m.rotation.y = ry; glassMeshes.push(m); root.add(m);
    return m;
  };

  // ======== BATHROOM x[-3.2,3.2] z[-2.6,2.6] ========
  floorSlab(b, M.bathFloor(), -3.2, 3.2, -2.6, 2.6);
  ceilSlab(b, M.plaster(), -3.2, 3.2, -2.6, 2.6, H);
  // walls: lower half tile, upper plaster (two stacked runs, yBase avoids coplanar overlap)
  ub(b, M.bathWallTile(), -3.2, 3.2, 0, 1.35, -2.66, -2.54);
  ub(b, M.plaster(), -3.2, 3.2, 1.35, H, -2.66, -2.54);
  wallX(b, M.bathWallTile(), 2.6, -3.2, 3.2, 1.35, [{ from: -2.35, to: -1.45, y0: 0, y1: 2.15 }]);
  wallX(b, M.plaster(), 2.6, -3.2, 3.2, H, [{ from: -2.35, to: -1.45, y0: 0, y1: 2.15 }], 0.12, 1.35);
  wallZ(b, M.bathWallTile(), -3.2, -2.6, 2.6, 1.35);
  wallZ(b, M.plaster(), -3.2, -2.6, 2.6, H, [], 0.12, 1.35);
  // +x wall with the window
  wallZ(b, M.bathWallTile(), 3.2, -2.6, 2.6, 1.35, [{ from: -0.7, to: 0.5, y0: 0, y1: 1.35 }]);
  wallZ(b, M.plaster(), 3.2, -2.6, 2.6, H, [{ from: -0.7, to: 0.5, y0: 1.45, y1: 2.35 }], 0.12, 1.35);
  // window frame + sill + outside glow
  ub(b, M.white(), 3.14, 3.26, 1.4, 1.48, -0.74, 0.54); ub(b, M.white(), 3.14, 3.26, 2.32, 2.4, -0.74, 0.54);
  ub(b, M.white(), 3.14, 3.26, 1.45, 2.35, -0.74, -0.66); ub(b, M.white(), 3.14, 3.26, 1.45, 2.35, 0.46, 0.54);
  ub(b, M.white(), 3.14, 3.26, 1.45, 2.35, -0.14, -0.06);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), basic("winGlow", () => ({ color: "#b9d4e4" })));
  winGlow.position.set(3.45, 1.9, -0.1); winGlow.rotation.y = -Math.PI / 2; root.add(winGlow);
  glassPane(1.14, 0.86, 3.2, 1.9, -0.1, Math.PI / 2);
  // tub
  ub(b, M.white(), -3.0, -0.7, 0, 0.62, -2.5, -1.0);
  ub(b, M.tubIn(), -2.88, -0.82, 0.5, 0.63, -2.38, -1.12);
  // bath water (dynamic surface, sits in the tub)
  const waterBath = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.2), M.water());
  waterBath.rotation.x = -Math.PI / 2; waterBath.position.set(-1.85, 0.52, -1.75); root.add(waterBath);
  // tub faucet
  ub(b, M.chrome(), -1.95, -1.75, 0.62, 0.86, -2.52, -2.42);
  ub(b, M.chrome(), -1.92, -1.78, 0.8, 0.88, -2.44, -2.2);
  // shower stall: tray, back tiles accent, head + pipe, curtain (glass door read as curtain panel at z=-1.1)
  ub(b, M.white(), 1.75, 3.15, 0, 0.09, -2.5, -1.1);
  ub(b, M.chrome(), 2.38, 2.52, 1.15, 2.06, -2.48, -2.4);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.07, 18), M.chrome());
  head.position.set(2.45, 2.04, -2.28); root.add(head);
  ub(b, M.chrome(), 2.41, 2.49, 2.02, 2.1, -2.42, -2.26);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.95), M.curtainB());
  curtain.position.set(2.45, 1.06, -1.12); root.add(curtain);
  ub(b, M.chrome(), 1.72, 3.18, 2.02, 2.08, -1.14, -1.08);
  // vanity + basin + faucet + mirror + shelf + bottles
  ub(b, M.darkWood(), 0.05, 1.5, 0, 0.86, -2.55, -1.9);
  ub(b, M.white(), 0.02, 1.53, 0.86, 0.92, -2.58, -1.87);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.13, 22), M.white());
  basin.position.set(0.78, 0.97, -2.22); root.add(basin);
  ub(b, M.chrome(), 0.72, 0.84, 0.92, 1.14, -2.5, -2.42);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.9), M.mirror());
  mirror.position.set(0.78, 1.6, -2.53); root.add(mirror);
  ub(b, M.darkWood(), 0.1, 1.5, 1.47, 1.53, -2.5, -2.3); // the shelf
  // shampoo bottles on the shelf: the tall one hides the roach (SET.shampooTall)
  const bottle = (x: number, z: number, hgt: number, col: THREE.Material, cap = 0.05) => {
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, hgt, 14), col);
    bd.position.set(x, 1.53 + hgt / 2, z); root.add(bd);
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, cap + 0.03, 10), M.chrome());
    cp.position.set(x, 1.53 + hgt + cap / 2, z); root.add(cp);
  };
  bottle(0.8, -2.38, 0.34, M.canBlue()); bottle(1.12, -2.4, 0.24, M.canRed());
  bottle(0.3, -2.4, 0.2, M.canGreen()); bottle(1.34, -2.38, 0.17, M.canYellow());
  // toilet
  ub(b, M.white(), -0.52, -0.02, 0.55, 0.78, -2.52, -2.28);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.4, 18), M.white());
  bowl.position.set(-0.27, 0.2, -2.05); root.add(bowl);
  ub(b, M.white(), -0.5, -0.04, 0.4, 0.46, -2.26, -1.86);
  // drain (dark disc + chrome ring)
  const drainM = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), basic("drainM", () => ({ color: "#3c4148" })));
  drainM.rotation.x = -Math.PI / 2; drainM.position.set(SET.drain[0], 0.006, SET.drain[2]); root.add(drainM);
  // welcome mat by the drain (L14/L15)
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), M.mat());
  mat.rotation.x = -Math.PI / 2; mat.rotation.z = 0.25; mat.position.set(0.98, 0.008, 0.78); root.add(mat);
  // pipes in the corner by the drain (the roommate comes through these)
  ub(b, M.chrome(), 1.52, 1.62, 0, 1.1, 0.95, 1.05);
  ub(b, M.chrome(), 1.3, 1.62, 0.95, 1.05, 0.95, 1.05);

  // ======== HALL x[-3.4,3.4] z[2.6,5.4] ========
  floorSlab(b, M.woodFloor(), -3.4, 3.4, 2.6, 5.4);
  ceilSlab(b, M.plaster(), -3.4, 3.4, 2.6, 5.4, H);
  wallX(b, M.hallWall(), 5.4, -3.4, 3.4, H, [{ from: 0.8, to: 1.8, y0: 0, y1: 2.1 }]);   // neighbour door hole
  wallZ(b, M.hallWall(), 3.4, 2.6, 5.4, H, [{ from: 3.3, to: 4.3, y0: 0, y1: 2.15 }]); // front door hole
  wallZ(b, M.hallWall(), -3.4, 2.6, 5.4, H, [{ from: 3.1, to: 4.7, y0: 0, y1: 2.3 }]); // kitchen arch
  // hall table (the bill lies on it)
  ub(b, M.darkWood(), -1.78, -0.62, 0.72, 0.78, 4.32, 4.78);
  for (const [lx, lz] of [[-1.72, 4.38], [-0.68, 4.38], [-1.72, 4.72], [-0.68, 4.72]] as const)
    ub(b, M.darkWood(), lx - 0.03, lx + 0.03, 0, 0.72, lz - 0.03, lz + 0.03);
  // the bill: lying almost flat on the table with a gentle lectern tilt (0.22 rad) so the page reads
  // from the high camera; bottom edge rests on the table top (0.78), no prop needed underneath
  const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.52), M.bill());
  bill.rotation.x = -Math.PI / 2 + 0.22; bill.rotation.z = 0.06;
  bill.position.set(SET.hallTable[0], 0.845, 4.58); root.add(bill);
  // the bucket (L06) waits in the hall
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.3, 18, 1, true), M.canBlue());
  bucket.position.set(SET.bucketSpot[0], 0.15, SET.bucketSpot[2]); root.add(bucket);
  const bucketWater = new THREE.Mesh(new THREE.CircleGeometry(0.17, 18), M.water());
  bucketWater.rotation.x = -Math.PI / 2; bucketWater.position.set(SET.bucketSpot[0], 0.27, SET.bucketSpot[2]); root.add(bucketWater);

  // ======== KITCHEN x[-7.4,-3.4] z[2.6,5.4] ========
  floorSlab(b, M.kitchenFloor(), -7.4, -3.4, 2.6, 5.4);
  ceilSlab(b, M.plaster(), -7.4, -3.4, 2.6, 5.4, H);
  wallX(b, M.hallWall(), 5.4, -7.4, -3.4, H);
  wallX(b, M.hallWall(), 2.6, -7.4, -3.4, H);
  wallZ(b, M.hallWall(), -7.4, 2.6, 5.4, H);
  ub(b, M.darkWood(), -7.25, -3.55, 0, 0.86, 4.78, 5.34); // counter
  ub(b, M.white(), -7.28, -3.52, 0.86, 0.92, 4.75, 5.37);
  ub(b, M.chrome(), -5.95, -5.25, 0.84, 0.92, 4.82, 5.3); // sink inset
  ub(b, M.chrome(), -5.68, -5.52, 0.92, 1.18, 5.22, 5.3);
  ub(b, M.darkWood(), -7.25, -6.6, 1.5, 2.2, 5.1, 5.36);  // cupboards
  ub(b, M.darkWood(), -4.6, -3.9, 1.5, 2.2, 5.1, 5.36);

  // ======== BEDROOM x[-3.2,3.2] z[-8.4,-2.6] ========
  floorSlab(b, M.woodFloor(), -3.2, 3.2, -8.4, -2.6);
  ceilSlab(b, M.plaster(), -3.2, 3.2, -8.4, -2.6, H);
  wallX(b, M.bedWall(), -8.4, -3.2, 3.2, H);
  wallZ(b, M.bedWall(), -3.2, -8.4, -2.6, H);
  wallZ(b, M.bedWall(), 3.2, -8.4, -2.6, H);
  ub(b, M.bedWall(), -3.2, 3.2, 0, H, -2.72, -2.665); // shared wall, bedroom face (offset behind the bathroom wall)
  // bed: frame, headboard (against the shared wall), mattress, blanket, pillow
  ub(b, M.darkWood(), -1.75, 0.35, 0.08, 0.34, -4.8, -2.68);
  ub(b, M.darkWood(), -1.75, 0.35, 0.34, 1.25, -2.78, -2.66);
  ub(b, M.sheet(), -1.68, 0.28, 0.34, 0.58, -4.72, -2.76);
  ub(b, M.blanket(), -1.68, 0.28, 0.4, 0.6, -4.72, -3.02);
  ub(b, M.sheet(), -1.45, 0.05, 0.56, 0.72, -3.3, -2.82);
  // bedside lamp (warm dot for the night shot)
  ub(b, M.darkWood(), 0.62, 1.06, 0, 0.5, -3.1, -2.7);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.2, 14), basic("lampShade", () => ({ color: "#e8b93c" })));
  lampShade.position.set(0.84, 0.68, -2.9); root.add(lampShade);

  // ======== LIVING GLIMPSE x[3.4,7.6] z[2.6,5.4] ========
  floorSlab(b, M.woodFloor(), 3.4, 7.6, 2.6, 5.4);
  ceilSlab(b, M.plaster(), 3.4, 7.6, 2.6, 5.4, H);
  wallX(b, M.hallWall(), 5.4, 3.4, 7.6, H);
  wallX(b, M.hallWall(), 2.6, 3.4, 7.6, H);
  wallZ(b, M.hallWall(), 7.6, 2.6, 5.4, H);
  // sofa facing the TV (back toward the door), TV on the shared wall
  ub(b, M.sofaDark(), 5.6, 7.3, 0, 0.42, 3.15, 4.6);
  ub(b, M.sofa(), 5.75, 7.3, 0.42, 0.62, 3.3, 4.45);
  ub(b, M.sofaDark(), 6.9, 7.3, 0.42, 0.98, 3.15, 4.6);   // back rest (door side)
  ub(b, M.sofa(), 5.6, 5.82, 0.42, 0.95, 3.15, 4.6);      // near arm — the roach sits on this
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), M.tv());
  tv.position.set(3.48, 1.32, 3.85); tv.rotation.y = Math.PI / 2; root.add(tv);
  ub(b, M.darkWood(), 3.42, 3.52, 0, 0.5, 3.3, 4.4);

  // ======== GYM x[20,26.5] z[-3.2,3.2] ========
  floorSlab(b, M.gymFloor(), 20, 26.5, -3.2, 3.2);
  ceilSlab(b, M.plaster(), 20, 26.5, -3.2, 3.2, 3.0);
  wallX(b, M.gymFloor(), -3.2, 20, 26.5, 3.0);
  wallX(b, M.plaster(), 3.2, 20, 26.5, 3.0);
  wallZ(b, M.plaster(), 20, -3.2, 3.2, 3.0);
  wallZ(b, M.plaster(), 26.5, -3.2, 3.2, 3.0);
  // three shower stalls along the back wall
  for (const sx of [21.3, 23.3, 25.3]) {
    ub(b, M.white(), sx - 1.0, sx - 0.94, 0, 2.3, -3.2, -1.5);
    ub(b, M.white(), sx + 0.94, sx + 1.0, 0, 2.3, -3.2, -1.5);
    ub(b, M.chrome(), sx - 0.05, sx + 0.05, 1.2, 2.05, -3.16, -3.08);
    const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.07, 16), M.chrome());
    hd.position.set(sx, 2.02, -2.92); root.add(hd);
    const cur = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.9), M.curtainG());
    cur.position.set(sx, 1.05, -1.52); root.add(cur);
  }
  ub(b, M.darkWood(), 20.4, 24.5, 0.42, 0.5, 1.6, 2.0); // bench

  // ======== SHOP x[-14.5,-8] z[-3.2,3.2] ========
  floorSlab(b, M.shopFloor(), -14.5, -8, -3.2, 3.2);
  ceilSlab(b, M.plaster(), -14.5, -8, -3.2, 3.2, 3.0);
  wallX(b, M.plaster(), -3.2, -14.5, -8, 3.0);
  wallX(b, M.plaster(), 3.2, -14.5, -8, 3.0);
  wallZ(b, M.plaster(), -14.5, -3.2, 3.2, 3.0);
  wallZ(b, M.plaster(), -8, -3.2, 3.2, 3.0);
  // shelf units along the back wall, stocked with cans and bottles
  const canCols = [M.canRed(), M.canBlue(), M.canGreen(), M.canYellow()];
  const r = rng(7);
  for (const ux of [-12.7, -10.1]) {
    ub(b, M.shelfWood(), ux - 1.15, ux + 1.15, 0, 2.1, -3.05, -2.55);
    for (const sy of [0.55, 1.15, 1.75]) {
      ub(b, M.darkWood(), ux - 1.18, ux + 1.18, sy - 0.04, sy, -3.1, -2.5);
      for (let cx = ux - 0.95; cx < ux + 0.95; cx += 0.24) {
        if (r() < 0.16) continue;
        const hgt = 0.2 + r() * 0.14;
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, hgt, 12), canCols[Math.floor(r() * 4)]);
        can.position.set(cx, sy + hgt / 2, -2.8); root.add(can);
      }
    }
  }

  b.build(root);
  for (const m of glassMeshes) { m.castShadow = false; m.receiveShadow = false; }

  // ======== dynamic: doors ========
  const doorSlab = (mat: THREE.Material, w: number, hgt: number) => {
    const g = new THREE.Group();
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, 0.055), mat);
    s.position.set(w / 2, hgt / 2, 0); s.castShadow = true; s.receiveShadow = true;
    g.add(s);
    return g;
  };
  // bathroom door: hinge at SET.bathDoorPivot, slab extends +x
  const bathDoor = doorSlab(M.doorBath(), 0.9, 2.15);
  bathDoor.position.set(...SET.bathDoorPivot);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.39), M.sign());
  sign.position.set(0.45, 1.52, 0.036); bathDoor.add(sign);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), M.chrome());
  knob.position.set(0.8, 1.02, 0.05); bathDoor.add(knob);
  root.add(bathDoor);
  // front door: hinge at SET.frontDoorPivot, slab extends +z, with a window the roach is seen through
  const frontDoor = new THREE.Group();
  frontDoor.position.set(...SET.frontDoorPivot);
  {
    const fm = M.doorFront();
    const parts: [number, number, number, number, number, number][] = [
      // [cx, cy, cz, sx, sy, sz] in local space (slab along +z from the hinge)
      // the window is LOW and wide (y 0.95..1.95) so the sofa roach is visible through it from the hall
      [0, 0.475, 0.5, 0.055, 0.95, 1.0],  // below the window
      [0, 2.05, 0.5, 0.055, 0.2, 1.0],    // above the window
      [0, 1.45, 0.09, 0.055, 1.0, 0.18],  // hinge-side stile
      [0, 1.45, 0.91, 0.055, 1.0, 0.18],  // latch-side stile
    ];
    for (const [cx, cy, cz, sx, sy, sz] of parts) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), fm);
      m.position.set(cx, cy, cz); m.castShadow = true; m.receiveShadow = true; frontDoor.add(m);
    }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.0), M.glass());
    gl.position.set(0, 1.45, 0.5); gl.rotation.y = Math.PI / 2; frontDoor.add(gl);
    const kb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), M.chrome());
    kb.position.set(-0.06, 1.02, 0.9); frontDoor.add(kb);
  }
  root.add(frontDoor);
  // neighbour's door: hinge at SET.neighDoorPivot, slab extends +x
  const neighDoor = doorSlab(M.doorNeigh(), 1.0, 2.1);
  neighDoor.position.set(...SET.neighDoorPivot);
  root.add(neighDoor);

  // ======== dynamic: hazard tape across the bathroom door (shot 5) ========
  const tape = new THREE.Group();
  for (const [cy, rot] of [[1.5, 0.5], [0.95, -0.45], [1.22, 0.06]] as const) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.09), M.tape());
    strip.position.set(-1.9, cy, 2.68); strip.rotation.z = rot; tape.add(strip);
    for (let i = -2; i <= 2; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.092), M.tapeStripe());
      dash.position.set(-1.9 + Math.cos(rot) * i * 0.22, cy + Math.sin(rot) * i * 0.22, 2.685);
      dash.rotation.z = rot; tape.add(dash);
    }
  }
  root.add(tape);

  // ======== dynamic: shower water cones ========
  const waterCone = (x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.95, 18, 1, true),
      basic("showerWater", () => ({ color: "#a8d4ea", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })));
    m.position.set(x, 1.03, z); root.add(m);
    return m;
  };
  const waterBath2 = waterCone(2.45, -2.28);
  const waterGym = waterCone(23.3, -2.92);

  // ======== dynamic: follow props ========
  const sprayCan = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 18), M.canRed());
    body.position.y = 0.26; sprayCan.add(body);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), M.skull());
    label.position.set(0, 0.27, 0.112); sprayCan.add(label);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.09, 14), M.chrome());
    cap.position.y = 0.56; sprayCan.add(cap);
    sprayCan.traverse((o) => { o.castShadow = true; });
  }
  root.add(sprayCan);
  const sealGun = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 12), M.canBlue());
    body.rotation.x = Math.PI / 2; sealGun.add(body);
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 10), M.white());
    nozzle.rotation.x = Math.PI / 2; nozzle.position.z = 0.23; sealGun.add(nozzle);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.06), M.darkWood());
    grip.position.set(0, -0.1, -0.06); sealGun.add(grip);
    sealGun.traverse((o) => { o.castShadow = true; });
  }
  root.add(sealGun);
  const tank = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.55, 16), M.canGreen());
    body.position.y = 0.28; tank.add(body);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 20), M.chrome());
    hose.position.set(0.1, 0.62, 0); hose.rotation.x = 0.7; tank.add(hose);
    tank.traverse((o) => { o.castShadow = true; });
  }
  root.add(tank);
  const caddy = new THREE.Group();
  {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.2), M.canBlue());
    box.position.y = 0.08; caddy.add(box);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.2, 10), M.canRed());
    b1.position.set(-0.08, 0.24, 0); caddy.add(b1);
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 10), M.canYellow());
    b2.position.set(0.07, 0.22, 0.02); caddy.add(b2);
    caddy.traverse((o) => { o.castShadow = true; });
  }
  root.add(caddy);
  const gymBag = new THREE.Group();
  {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.24), M.canRed());
    bag.position.y = 0.14; gymBag.add(bag);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 18), M.darkWood());
    strap.position.y = 0.3; gymBag.add(strap);
    gymBag.traverse((o) => { o.castShadow = true; });
  }
  root.add(gymBag);

  // candles on the tub rim + a rubber duck (shot 8 dressing, always present but only lit by the golden grade)
  for (const [cx, cz] of [[-2.7, -1.12], [-1.0, -1.12], [-2.95, -1.8]] as const) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.09, 10), M.sheet());
    c.position.set(cx, 0.665, cz); root.add(c);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8),
      basic("flame", () => ({ color: new THREE.Color(2.4, 1.5, 0.55) })));
    fl.position.set(cx, 0.73, cz); root.add(fl);
  }
  const duck = new THREE.Group();
  {
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), lam("duck", () => ({ color: "#f2c230" })));
    bd.scale.set(1.25, 0.9, 1); duck.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), lam("duck", () => ({ color: "#f2c230" })));
    hd.position.set(0.05, 0.045, 0); duck.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 8), lam("beak", () => ({ color: "#e07b2a" })));
    bk.rotation.z = -Math.PI / 2; bk.position.set(0.095, 0.04, 0); duck.add(bk);
    duck.position.set(-0.88, 0.68, -1.18); duck.rotation.y = -0.5;
    root.add(duck);
  }
  // two tiny suitcases by the pipes (shot 15)
  for (const [sx, sz, ry] of [[1.42, 1.14, 0.3], [1.58, 1.22, -0.2]] as const) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.05), M.darkWood());
    s.position.set(sx, 0.055, sz); s.rotation.y = ry; root.add(s);
  }

  return {
    bathDoor, frontDoor, neighDoor, tape,
    waterBath: waterBath2, waterGym, tvMat: M.tv() as THREE.MeshBasicMaterial,
    sprayCan, sealGun, tank, caddy, gymBag,
  };
};
