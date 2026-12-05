// Our cast as lit flat sprites in the 3D world (kit cast.ts machinery, copied faithfully): each frame every
// character asks for a drawing (a key + a draw call); the pool keeps one canvas per distinct drawing.
// Characters are yaw-only billboards shaded by cardShade(); standing ones get a soft multiply contact blob.
// Effects are unlit cards. Cards, effects and blobs live on the NOINK layer so the world ink pass never
// outlines their quads. New here: the COCKROACH — a Pen drawing on the same 600 x 1000 design canvas
// (segmented abdomen, split wing cases, pronotum shield, two long antennae, six jointed legs), staged so it
// reads at a glance: landlord stand, bill walk with a pause on the total, antenna-up truce, high-five.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, townsfolk, fxBurst, fxCreak, fxRing, fxShadow, fxContact,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, SHOTS, SET, LINES, wordFrame, smooth, clamp01 } from "./story";
import { LightName } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool (kit, verbatim) ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes (kit, verbatim) ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements (kit types) ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[]; hero?: { x: number; y: number; z: number }; exterm?: { x: number; y: number; z: number } };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light (kit) ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: LightName = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks (kit) ----------------
const LEAD = 2 / FPS;
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

// ---------------- contact blobs (kit, night added) ----------------
const CONTACT: Record<LightName, [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.13, 0.15, 0.3] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- our people ----------------
const HERO: Outfit = { jacket: "#86b8dc", pants: "#5b84ad", boots: "#f4f1ea", hat: "hair", hair: "#3a2a1c", belt: "#5b84ad" };
const HERO_TOWEL: Outfit = { jacket: "#f5efe0", pants: "#e9e2d0", boots: "#f4f1ea", hat: "hair", hair: "#3a2a1c", belt: "#d9b06a" };
const EXTERM: Outfit = { ...townsfolk(2), jacket: "#5d7a4a", pants: "#4a4238", boots: "#3a2e22", hat: "cap", cap: "#47603a", moustache: "#2b2118", build: "stout" };
const NEIGHBOUR: Outfit = { ...townsfolk(4), jacket: "#b5653f", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#241a12" };
const HERO_WHO: Who = { i: 1, o: HERO, okey: "hero" };
const TOWEL_WHO: Who = { i: 1, o: HERO_TOWEL, okey: "heroTowel" };
const EXTERM_WHO: Who = { i: 5, o: EXTERM, okey: "exterm" };
const NEIGH_WHO: Who = { i: 7, o: NEIGHBOUR, okey: "neigh" };
const LINE_SWAPS = LINES.map((l) => l.startFrame / FPS);

// ---------------- THE COCKROACH ----------------
// Drawn on the standard 600 x 1000 card, facing +x, feet on the 975 sole line. Anatomy first (Hasan's note:
// creatures must READ): segmented abdomen, two wing cases with a centre split and a gloss streak, pronotum
// shield, head with eyes, TWO long curved antennae, six jointed legs. Poses: walk phase, stand (rear-up like
// a landlord), antenna raise, high-five front leg.
type RoachPose = { walk?: number; stand?: number; ant?: number; five?: number; sway?: number };
const quad = (a: [number, number], c: [number, number], b: [number, number], n = 14): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; pts.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]); }
  return pts;
};
const drawRoach = (p: Pen, pose: RoachPose) => {
  const walk = pose.walk, stand = pose.stand ?? 0, ant = pose.ant ?? 0, five = pose.five ?? 0, sway = pose.sway ?? 0;
  const sw = walk !== undefined ? Math.sin(walk * Math.PI * 2) : 0;
  const DARK = "#3a2312", MID = "#684325", LIGHT = "#7a4e2a", WING = "#8f653a", WING2 = "#835a33";
  const leg = (hipx: number, off: number, swing: number, col: string, w: number, lift = 0) => {
    const knee: [number, number] = [hipx + off, 950 - lift];
    const foot: [number, number] = [hipx + off * 1.9 + swing, 973 - lift * 1.6];
    p.stroke(quad([hipx, 928], knee, foot, 8), w, col);
  };
  // far legs (darker, thinner)
  leg(208, -26, -sw * 15, "#4a2e18", 10); leg(312, 2, sw * 15, "#4a2e18", 10); leg(414, 26, -sw * 15, "#4a2e18", 10);
  // rear near leg stays planted when rearing up
  leg(208, -26, sw * 15, DARK, 13);
  if (stand > 0.02) p.rot = [-0.82 * stand, 168, 958];
  // mid near leg (lifts with the body when standing)
  if (stand <= 0.02) leg(312, 2, -sw * 15, DARK, 13);
  else leg(312, 6, 0, DARK, 13, 26);
  // abdomen: five overlapping segments, rear to front
  const segX = [150, 205, 260, 315, 365];
  segX.forEach((cx, i) => {
    const cy = 894 - 7 * Math.sin(((cx - 150) / 215) * Math.PI);
    p.ell(cx, cy, 58, 47, i % 2 ? MID : LIGHT, 10);
  });
  // segment grooves
  for (const gx of [182, 237, 292, 342]) p.stroke(quad([gx, 852], [gx + 9, 895], [gx, 936], 8), 5, "#54341a");
  // wing cases: two long shells with the centre split + gloss
  p.ell(330, 866, 152, 30, WING2, 9, 0, 360, -4);
  p.ell(326, 884, 156, 32, WING, 9, 0, 360, -3);
  p.stroke(quad([188, 870], [330, 858], [476, 862], 16), 5, "#3a2312");
  p.ell(322, 858, 92, 10, "rgba(255,255,255,0.32)", 0, 0, 360, -4);
  p.ell(300, 876, 60, 7, "rgba(255,255,255,0.20)", 0, 0, 360, -3);
  // pronotum shield + pale spots
  p.ell(452, 884, 52, 46, "#5d3a1e", 11);
  p.ell(438, 870, 6, 6, "#c9a06a", 0); p.ell(466, 870, 6, 6, "#c9a06a", 0);
  // head + eyes
  p.ell(500, 898, 30, 25, "#4e3018", 10);
  p.ell(510, 889, 7, 9, "#140b06", 0); p.ell(512, 885, 2.6, 2.6, "#ffffff", 0);
  // antennae: two long arcs from the head, waving; `ant` raises them (the truce)
  const aw = sway * 12, raise = ant * 95;
  p.stroke(quad([492, 872], [572, 748 - raise * 0.5], [512 + aw, 622 - raise], 18), 6, "#2e1c10");
  p.stroke(quad([486, 878], [548, 770 - raise * 0.4], [468 + aw * 0.7, 668 - raise * 0.8], 18), 5, "#241608");
  // front near leg: planted, raised (stand) or high-fiving (five)
  if (five > 0.05) {
    p.stroke(quad([414, 926], [472, 856], [508, 792 - five * 10], 10), 13, DARK);
    p.ell(508, 788 - five * 10, 9, 9, DARK, 0);
  } else if (stand > 0.02) leg(414, 26, 0, DARK, 13, 44);
  else leg(414, 26, sw * 15, DARK, 13);
  p.rot = null;
};
type RoachOpts = RoachPose & { mirror?: boolean };
const roachPlace = (cam: CamInfo, x: number, y: number, z: number, scale: number, pose: RoachOpts): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.15, z)) / scale;
  const [w, h, k] = tier(d);
  const key = `R|${q(pose.walk ?? -1, 24)}|${q(pose.stand ?? 0, 14)}|${q(pose.ant ?? 0, 14)}|${q(pose.five ?? 0, 8)}|${q(pose.sway ?? 0, 10)}`;
  return { key, x, y, z, scale, mirror: pose.mirror, size: [w, h, k], draw: (p) => drawRoach(p, pose) };
};

// ---------------- small effects ----------------
/** green fumes on a 300 x 300 canvas (soft card) */
const fxFume = (p: Pen, u: number) => {
  for (let i = 0; i < 5; i++) {
    const a = (160 + i * 55) * (Math.PI / 180), d = 30 + 80 * u, r = (36 + 22 * (i % 2)) * (1 - 0.45 * u);
    p.ell(150 + d * Math.cos(a), 190 - d * 0.55 * Math.abs(Math.sin(a)) - u * 60, r, r * 0.8, `rgba(122,190,90,${(0.5 * (1 - u)).toFixed(3)})`, 0);
  }
};
/** shower droplets on a 200 x 300 canvas (soft card) */
const fxDrops = (p: Pen, u: number) => {
  for (let i = 0; i < 9; i++) {
    const x = 22 + hh(i, 21) * 156, y = ((hh(i, 22) + u) % 1) * 300;
    p.ell(x, y, 3.2, 7, "rgba(190,225,245,0.75)", 0);
  }
};

// ---------------- staging ----------------
const FRONT = { side: false, mirror: false };
const heroAt = (out: Stage, cam: CamInfo, who: Who, x: number, y: number, z: number, expr: Expr, t: number, opts: Partial<FrontOpts> = {}, view = FRONT, scale = 1) => {
  const fo: FrontOpts = { expr, mode: "stand", blink: lidAt(t, who.i, LINE_SWAPS), ...opts };
  const pl = person(cam, who, x, y, z, view, fo, { expr, mode: "stand", blink: lidAt(t, who.i, LINE_SWAPS) }, scale);
  out.places.push(pl);
  if (who.i === 1) out.hero = { x, y, z };
  blob(out, x, y, z, scale);
  return pl;
};
const roachAt = (out: Stage, cam: CamInfo, x: number, y: number, z: number, scale: number, pose: RoachOpts, withBlob = true) => {
  out.places.push(roachPlace(cam, x, y, z, scale, pose));
  if (withBlob) blob(out, x, y, z, scale * 0.85, 0.8);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  const f = Math.round(t * FPS);
  const sway = Math.sin(t * 2.1) * 0.5;

  switch (id) {
    case 1: { // hook: he stands in the doorway light, pyjamas, unimpressed
      heroAt(out, cam, HERO_WHO, -1.9, 0, 2.28, "stern", t, { look: 0.2 });
      break;
    }
    case 2: { // towelling off by the shower, relieved it is over (for now)
      heroAt(out, cam, TOWEL_WHO, 2.32, 0, -0.85, "relief_open", t);
      const u = q((t * 0.8) % 1, 12);
      out.fx.push({ key: `drops${u}`, cw: 200, ch: 300, draw: (p) => fxDrops(p, u), x: 2.45, y: 1.02, z: -2.26, w: 0.55, h: 1.9, soft: true });
      break;
    }
    case 3: { // brushing his teeth; the landlord reveals itself on the shelf
      const shock = f >= wordFrame("L03", "owned") - 2;
      heroAt(out, cam, HERO_WHO, 0.72, 0, -1.28, shock ? "shock" : "neutral", t, { look: shock ? -0.5 : 0 });
      const stand = smooth((f - 232) / 26);
      roachAt(out, cam, SET.shelfRoach[0], SET.shelfRoach[1], SET.shelfRoach[2], 0.3, { stand, ant: 0.35 + stand * 0.3, sway });
      break;
    }
    case 4: { // the strongest spray on the shelf; a second opinion watches from the cans
      const expr: Expr = f >= wordFrame("L04", "skull") - 2 ? "nervous" : "stern";
      heroAt(out, cam, HERO_WHO, SET.shopHero[0], 0, SET.shopHero[2], expr, t);
      roachAt(out, cam, -10.78, 2.1, -2.8, 0.2, { stand: 0.75, ant: 0.3, sway }, false);
      break;
    }
    case 5: { // sealed door, green fumes, hero coughing at a safe distance
      const expr: Expr = f >= wordFrame("L05", "survived") - 2 ? "dazed" : "nervous";
      heroAt(out, cam, HERO_WHO, -2.3, 0, 3.75, expr, t);
      for (let i = 0; i < 3; i++) {
        const u = q((t * 0.45 + i / 3) % 1, 16);
        out.fx.push({ key: `fume${i}|${u}`, cw: 300, ch: 300, draw: (p) => fxFume(p, u), x: -1.92 + (i - 1) * 0.16, y: 0.16 + u * 0.22, z: 2.7, w: 0.55 + u * 0.45, h: 0.55 + u * 0.45, soft: true });
      }
      break;
    }
    case 6: {
      if (f < 640) { // kitchen sink, washed like a raccoon
        heroAt(out, cam, HERO_WHO, SET.kitchenHero[0], 0, SET.kitchenHero[2], "dazed", t);
        roachAt(out, cam, -5.02, 0.93, 5.04, 0.28, { walk: (t * 2.2) % 1, mirror: true });
      } else if (f < 707) { // the bucket bath
        heroAt(out, cam, TOWEL_WHO, -0.42, 0, 3.98, "relief_open", t);
        const u = q((t * 0.9) % 1, 20);
        out.fx.push({ key: `bring${u}`, cw: 600, ch: 600, draw: (p) => fxRing(p, u), x: SET.bucketSpot[0], y: 0.3, z: SET.bucketSpot[2], w: 0.52, h: 0.52, flat: true });
      } else { // gym showers, second time this week
        heroAt(out, cam, HERO_WHO, SET.gymHero[0], 0, SET.gymHero[2], "stern", t);
        roachAt(out, cam, 21.6, 0.5, 1.8, 0.26, { walk: (t * 1.8) % 1 });
      }
      break;
    }
    case 7: { // the exterminator: tank, cap, total confidence
      const pl = person(cam, EXTERM_WHO, 2.5, 0, 3.7, FRONT, { expr: "stern", mode: "stand", blink: lidAt(t, 5, LINE_SWAPS) }, { expr: "stern", mode: "stand" });
      out.places.push(pl); out.exterm = { x: 2.5, y: 0, z: 3.7 };
      blob(out, 2.5, 0, 3.7);
      heroAt(out, cam, HERO_WHO, 1.55, 0, 4.75, "nervous", t);
      roachAt(out, cam, 3.3, 0, 3.36, 0.24, { stand: 0.8, ant: 0.3, sway, mirror: true });
      break;
    }
    case 8: { // one glorious evening: the soak, the duck, the candles
      const pl = person(cam, HERO_WHO, SET.tubHero[0], SET.tubHero[1], SET.tubHero[2], FRONT, { expr: "grin", mode: "sit", blink: lidAt(t, 1, LINE_SWAPS) }, { expr: "grin", mode: "stand" });
      out.places.push(pl); out.hero = { x: SET.tubHero[0], y: SET.tubHero[1], z: SET.tubHero[2] };
      roachAt(out, cam, -1.0, 0.635, -1.14, 0.25, { walk: (t * 0.7) % 1 });
      break;
    }
    case 9: { // the star beat: across the bill, pausing on the total
      let x: number, walking = true;
      if (f < 985) x = -1.56 + ((f - 905) / 80) * 0.53;
      else if (f < 1035) { x = -1.03; walking = false; }
      else x = -1.03 + Math.min(1, (f - 1035) / 23) * 0.17;
      const pose: RoachOpts = walking ? { walk: (f * 0.11) % 1 } : { stand: 0.22, ant: 0.55, sway };
      roachAt(out, cam, x, 0.833, 4.68, 0.42, pose);
      break;
    }
    case 10: {
      if (f < 1110) { // sealing the shower tiles
        heroAt(out, cam, HERO_WHO, 2.3, 0, -1.5, "stern", t);
        roachAt(out, cam, SET.drain[0], 0, SET.drain[2], 0.28, { stand: 0.3, ant: 0.3, sway });
      } else if (f < 1150) { // sealing the door, from inside
        heroAt(out, cam, HERO_WHO, -1.5, 0, 1.5, "stern", t);
      } else { // sealing the window — the roach is already on the sill
        const v = viewOf(cam, 2.5, 0.15, 1, 0);
        const pl = person(cam, HERO_WHO, 2.5, 0, 0.15, v, { expr: "stern", mode: "stand", blink: lidAt(t, 1, LINE_SWAPS) }, { expr: "stern", mode: "stand", blink: lidAt(t, 1, LINE_SWAPS) });
        out.places.push(pl); out.hero = { x: 2.5, y: 0, z: 0.15 };
        blob(out, 2.5, 0, 0.15);
        roachAt(out, cam, 3.12, 1.41, -0.1, 0.24, { stand: 0.6, ant: 0.4, sway });
      }
      break;
    }
    case 11: { // 3 a.m.: three polite knocks from inside the wall
      const KN = [wordFrame("L11", "knocks"), wordFrame("L11", "knocks") + 16, wordFrame("L11", "knocks") + 32];
      const shocked = KN.some((kf) => f >= kf - 2 && f < kf + 26);
      const pl = person(cam, HERO_WHO, SET.bedHero[0], SET.bedHero[1], SET.bedHero[2], FRONT,
        { expr: shocked ? "shock" : "nervous", mode: "sit", blink: lidAt(t, 1, KN.map((k) => k / FPS)) }, { expr: "nervous", mode: "stand" });
      out.places.push(pl); out.hero = { x: SET.bedHero[0], y: SET.bedHero[1], z: SET.bedHero[2] };
      for (const kf of KN) {
        const u = (f - kf) / 12;
        if (u >= 0 && u < 1) {
          const uu = q(u, 20);
          out.fx.push({ key: `knock${uu}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, uu), x: SET.knockWall[0], y: SET.knockWall[1], z: -2.48, w: 0.55, h: 0.55 });
        }
      }
      break;
    }
    case 12: { // the daily commute: hero with the caddy, the tenant follows
      const hx = 0.08 + Math.min(1, (f - 1356) / 84) * 0.62;
      const walking = f < 1440;
      const fo: FrontOpts = walking ? { expr: "neutral", mode: "stroll", phase: (t * 1.0) % 1, blink: lidAt(t, 1, LINE_SWAPS) } : { expr: "neutral", mode: "stand", blink: lidAt(t, 1, LINE_SWAPS) };
      const pl = person(cam, HERO_WHO, hx, 0, 4.32, FRONT, fo, { expr: "neutral", mode: "stand" });
      out.places.push(pl); out.hero = { x: hx, y: 0, z: 4.32 };
      blob(out, hx, 0, 4.32);
      if (f >= 1382) { // the neighbour steps aside, like every day
        const npl = person(cam, NEIGH_WHO, 1.34, 0, 5.02, FRONT, { expr: "neutral", mode: "stand", blink: 0.3 }, { expr: "neutral", mode: "stand" });
        out.places.push(npl);
        blob(out, 1.34, 0, 5.02);
      }
      roachAt(out, cam, hx - 0.95, 0, 4.82, 0.28, { walk: (t * 2.0) % 1 });
      break;
    }
    case 13: { // evicted: the tenant on HIS sofa; the hero walks away down the hall
      const hx = 2.6 - Math.min(1, (f - 1536) / 149) * 1.7;
      const v = viewOf(cam, hx, 4.7, -1, 0);
      const fo: FrontOpts = { expr: "dazed", mode: "stroll", phase: (t * 1.0) % 1, blink: lidAt(t, 1, LINE_SWAPS) };
      const pl = person(cam, HERO_WHO, hx, 0, 4.7, v, fo, { expr: "dazed", mode: "march", phase: (t * 1.0) % 1, stride: v.fs });
      out.places.push(pl); out.hero = { x: hx, y: 0, z: 4.7 };
      blob(out, hx, 0, 4.7);
      roachAt(out, cam, SET.sofaRoach[0], SET.sofaRoach[1], SET.sofaRoach[2], 0.3, { stand: 0.5, ant: 0.6, sway }, false);
      break;
    }
    case 14: { // the truce: a tiny welcome mat, hand to antenna
      const smile = f >= wordFrame("L14", "welcome") - 2;
      const pl = person(cam, HERO_WHO, 0.45, 0, 0.35, FRONT, { expr: smile ? "smile" : "relief", mode: "sit", blink: lidAt(t, 1, LINE_SWAPS) }, { expr: "relief", mode: "stand" });
      out.places.push(pl); out.hero = { x: 0.45, y: 0, z: 0.35 };
      blob(out, 0.45, 0, 0.35);
      const u = clamp01((f - 1685) / 74);
      const rx = 1.52 + (1.07 - 1.52) * u, rz = 1.03 + (0.87 - 1.03) * u;
      const arrived = f >= 1759;
      roachAt(out, cam, rx, 0, rz, 0.34, arrived ? { stand: 0.38, ant: 0.85, sway } : { walk: (f * 0.11) % 1 });
      if (f >= 1798 && f < 1814) {
        const uu = q((f - 1798) / 16, 16);
        out.fx.push({ key: `truce${uu}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, uu, "#ffe9a8", 8, 30, 170), x: 1.04, y: 0.3, z: 0.86, w: 0.34, h: 0.34 });
      }
      break;
    }
    case 15: { // a roommate moves in; two tenants, one high-five
      const pl = person(cam, HERO_WHO, 0.45, 0, 0.35, FRONT, { expr: "smile", mode: "sit", blink: lidAt(t, 1, LINE_SWAPS) }, { expr: "smile", mode: "stand" });
      out.places.push(pl); out.hero = { x: 0.45, y: 0, z: 0.35 };
      blob(out, 0.45, 0, 0.35);
      const five = f >= 1905 ? 1 : 0;
      roachAt(out, cam, 1.05, 0, 0.87, 0.34, { stand: 0.45, ant: 0.7, five, sway });
      if (f >= wordFrame("L15", "roommate") - 2) {
        const u = clamp01((f - 1871) / 34);
        const rx = 1.52 + (1.27 - 1.52) * u, rz = 1.06 + (0.96 - 1.06) * u;
        roachAt(out, cam, rx, 0, rz, 0.32, u < 1 ? { walk: (f * 0.11) % 1 } : { stand: 0.45, ant: 0.7, five, sway, mirror: true });
      }
      if (f >= 1905 && f < 1919) {
        const uu = q((f - 1905) / 14, 14);
        out.fx.push({ key: `five${uu}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, uu, "#ffe9a8", 10, 36, 200), x: 1.16, y: 0.3, z: 0.9, w: 0.4, h: 0.4 });
      }
      break;
    }
  }
  return out;
};
export { FPS };
