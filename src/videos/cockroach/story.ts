// Timeline of "The Bathroom Tenant": one shot per narration line, timed to the voice words
// (timeline.json, Kokoro am_adam, 64.72 s / 1942 frames). Camera grammar follows the kit's measured
// reference (story.ts of the bridge short): smootherstep glides of 18-40 f, every hold creeps (push-in
// 0.15-0.35 %/f, ~0.6 %/f punch on key words), hard cuts on big reframes, 4-5 deg rolls on emphasis,
// 7-frame flip kicks on impacts (here: the knocks inside the wall, the final door slam).
import type { LightName } from "./lights";
import timeline from "./timeline.json";

export const FPS = 30;
export const TOTAL = 1942;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- set layout (shared by build / cast / world) ----------------
// One connected flat at floor y = 0, plus a gym room and a shop room placed apart (camera cuts reach them).
export const SET = {
  drain: [0.95, 0, 0.75] as V3,
  shelfRoach: [0.98, 1.52, -2.4] as V3,       // on the bathroom shelf, behind the tall shampoo bottle
  shampooTall: [0.8, 1.5, -2.38] as V3,
  tubHero: [-1.85, 0.52, -1.72] as V3,
  bathDoorPivot: [-2.35, 0, 2.6] as V3,       // hinge; slab extends +x, width 0.9
  frontDoorPivot: [3.4, 0, 3.3] as V3,        // hinge; slab extends +z, width 1.0
  neighDoorPivot: [0.8, 0, 5.4] as V3,        // hinge; slab extends +x, width 1.0
  hallTable: [-1.2, 0.78, 4.55] as V3,        // top centre of the hall table (the bill lies on it)
  bedHero: [-0.7, 0.58, -3.2] as V3,
  knockWall: [-0.7, 1.78, -2.56] as V3,
  sofaRoach: [5.71, 0.97, 3.85] as V3,        // on the sofa arm inside, seen through the front-door window
  gymHero: [23.3, 0, 0.7] as V3,
  shopHero: [-10.6, 0, -1.5] as V3,
  kitchenHero: [-5.6, 0, 4.3] as V3,
  bucketSpot: [-1.2, 0, 3.55] as V3,
};

// ---------------- lines / words ----------------
type LineT = { id: string; startFrame: number; endFrame: number; words: { w: string; a: number; b: number }[] };
export const LINES = (timeline as unknown as { lines: LineT[] }).lines;
export const lineOf = (id: string) => LINES.find((l) => l.id === id)!;
/** frame at which a word starts (for staging reactions 0-3 f before it) */
export const wordFrame = (lineId: string, word: string) => {
  const L = lineOf(lineId);
  const w = L.words.find((x) => x.w.toLowerCase().replace(/[.,]/g, "") === word.toLowerCase());
  return w ? Math.round(w.a * FPS) : L.startFrame;
};

// ---------------- shots ----------------
export type ShotDef = { id: number; a: number; b: number; light: LightName };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 113, light: "night" },     // L01 hook: bathroom doorway at night
  { id: 2, a: 113, b: 173, light: "day" },     // L02 a quiet shower before work
  { id: 3, a: 173, b: 320, light: "day" },     // L03 the cockroach behind the shampoo
  { id: 4, a: 320, b: 412, light: "day" },     // L04 the strongest spray on the shelf (shop)
  { id: 5, a: 412, b: 591, light: "day" },     // L05 sealed bathroom, fumes, roach strolls inside
  { id: 6, a: 591, b: 729, light: "day" },     // L06 kitchen / bucket / gym (3 cuts)
  { id: 7, a: 729, b: 827, light: "day" },     // L07 the exterminator arrives
  { id: 8, a: 827, b: 905, light: "golden" },  // L08 one glorious evening in the bath
  { id: 9, a: 905, b: 1058, light: "day" },    // L09 the bill, walked across slowly
  { id: 10, a: 1058, b: 1204, light: "day" },  // L10 seal the tiles / door / window (3 cuts)
  { id: 11, a: 1204, b: 1356, light: "night" },// L11 knocking inside the wall, 3 a.m.
  { id: 12, a: 1356, b: 1536, light: "day" },  // L12 showering at the neighbour's now
  { id: 13, a: 1536, b: 1685, light: "golden" },// L13 evicted: roach on the sofa, hero walks away
  { id: 14, a: 1685, b: 1842, light: "day" },  // L14 the tiny welcome mat, hand to antenna
  { id: 15, a: 1842, b: TOTAL, light: "night" },// L15 a roommate moves in; the door closes on him
];
/** crossfades (frames) at place/time changes */
export const XFADE: Record<number, number> = { 4: 8, 5: 6, 7: 6, 11: 8, 12: 6, 13: 6, 15: 6 };
export const FLASH_AT = -100; // no flash in this short

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- doors (world.ts poses the slabs from these) ----------------
/** bathroom door angle: 0 = closed, 1 = fully open (swung into the bathroom, against the +z wall) */
export const bathDoorAt = (id: number, f: number): number => {
  if (id === 1) return 0.92;                       // hook: door open, he stands in the doorway light
  if (id === 2) return 0.95;
  if (id === 5) return 0.16;                       // sealed shut, cracked a crack: fumes + a lit slit
  if (id === 15) {                                  // closes on him over the last words
    const u = smooth((f - 1898) / 30);
    return 0.9 * (1 - u);
  }
  return 0.9;
};
/** front door angle: 0 = closed, 1 = open */
export const frontDoorAt = (id: number, f: number): number => {
  if (id === 7) return f < 745 ? smooth((f - 729) / 14) : 1; // swings open as the exterminator arrives
  if (id === 13) return 0;                                    // closed: we see in through its window
  return 0;
};
/** neighbour's door angle */
export const neighDoorAt = (id: number, f: number): number => {
  if (id === 12) return smooth((f - 1372) / 16);   // opens just after the knock
  return 0;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

// ---- framings ----
// S1: straight down the hall axis into the night bathroom doorway, the hero framed IN the doorway
// (an angled first draft cropped him at the frame edge and filled half the frame with wall);
// punch-in on "curfew" (f ~97) steps inside toward the drain corner
const S1a = (f: number) => dolly([-1.9, 1.46, 5.28], [-1.9, 1.02, 2.28], pushK(f, 0, 0.0022), { fov: 43 });
const S1b = (f: number) => dolly([-1.86, 1.32, 4.15], [-1.35, 0.72, 1.15], pushK(f, 66, 0.002, 0.006, 30), { fov: 40, roll: -0.03 });
// S2: bright bathroom, gliding toward the shower corner (hero towelling by the stall)
const S2a = (f: number) => dolly([0.1, 1.6, 1.55], [2.0, 0.95, -1.35], pushK(f, 113, 0.0022), { fov: 44 });
const S2b = (f: number) => dolly([0.9, 1.5, 0.75], [2.3, 1.0, -1.1], pushK(f, 138, 0.002), { fov: 41 });
// S3: shelf close-up (roach + shampoo), hero frozen in the shower at frame right; push on "owned the place" (f 296)
const S3a = (f: number) => dolly([1.62, 1.62, -0.82], [1.08, 1.42, -2.35], pushK(f, 173, 0.0016), { fov: 40 });
const S3b = (f: number) => zoom([1.62, 1.62, -0.82], [0.99, 1.5, -2.4], 40, pushK(f, 268, 0.0012, 0.005, 30), { roll: 0.02 });
// S4: shop aisle MS; punch on "skull" (f 396)
const S4a = (f: number) => dolly([-13.1, 1.52, 0.85], [-10.65, 1.12, -1.55], pushK(f, 320, 0.0022), { fov: 42 });
const S4b = (f: number) => dolly([-12.35, 1.42, 0.1], [-10.7, 1.18, -1.6], pushK(f, 372, 0.0018, 0.006, 26), { fov: 39 });
// S5: the sealed door from the hall; hero hovering frame-left at a safe distance; fumes under the door
const S5a = (f: number) => dolly([0.75, 1.5, 5.2], [-2.15, 0.85, 2.9], pushK(f, 412, 0.0018), { fov: 42 });
const S5b = (f: number) => dolly([0.1, 1.35, 4.9], [-1.9, 0.6, 2.6], pushK(f, 520, 0.002, 0.005, 30), { fov: 39, roll: 0.025 });
// S6: three cuts — kitchen sink / hallway bucket / gym shower queue
const S6a = (f: number) => dolly([-3.8, 1.5, 3.0], [-5.65, 0.95, 4.55], pushK(f, 591, 0.002), { fov: 42 });
const S6b = (f: number) => dolly([-2.75, 1.3, 4.95], [-1.2, 0.5, 3.55], pushK(f, 640, 0.002), { fov: 40 });
const S6c = (f: number) => dolly([21.5, 1.62, 2.0], [23.3, 1.05, -0.7], pushK(f, 707, 0.002), { fov: 42 });
// S7: the front door from the hall's far corner: exterminator enters, handshake (wide enough for both men)
const S7a = (f: number) => dolly([-1.6, 1.55, 5.3], [2.45, 1.0, 3.75], pushK(f, 729, 0.002), { fov: 42 });
const S7b = (f: number) => dolly([-1.15, 1.45, 5.25], [2.3, 1.0, 3.9], pushK(f, 772, 0.002), { fov: 40 });
// S8: golden bath, slow push on the smug soak
const S8a = (f: number) => dolly([0.95, 1.38, 0.95], [-1.85, 0.72, -1.75], pushK(f, 827, 0.0018), { fov: 42 });
const S8b = (f: number) => dolly([0.35, 1.26, 0.35], [-1.85, 0.78, -1.75], pushK(f, 862, 0.0018), { fov: 40, roll: -0.02 });
// S9: over the bill on the hall table, steep enough to read the page; the roach crosses, pauses on the total (f 1048)
const S9a = (f: number) => dolly([-1.22, 1.98, 3.38], [-1.24, 0.82, 4.6], pushK(f, 905, 0.0016), { fov: 38 });
const S9b = (f: number) => zoom([-1.2, 1.9, 3.5], [-1.05, 0.82, 4.66], 38, pushK(f, 1018, 0.001, 0.005, 32), { roll: 0.02 });
// S10: three sealing cuts — tiles (1058) / door (cut 1110) / window (cut 1150)
const S10a = (f: number) => dolly([0.62, 1.52, 0.25], [2.25, 1.25, -2.25], pushK(f, 1058, 0.002), { fov: 41 });
const S10b = (f: number) => dolly([-0.55, 1.46, 4.65], [-1.92, 1.0, 2.55], pushK(f, 1110, 0.002), { fov: 41 });
const S10c = (f: number) => dolly([1.15, 1.52, 1.95], [3.12, 1.72, -0.12], pushK(f, 1150, 0.002), { fov: 41, roll: -0.02 });
// S11: bedroom, 3 a.m.; the wall behind the bed
const S11a = (f: number) => dolly([2.05, 1.52, -4.75], [-0.78, 1.05, -2.85], pushK(f, 1204, 0.0018), { fov: 40 });
const S11b = (f: number) => dolly([1.55, 1.44, -4.35], [-0.74, 1.2, -2.8], pushK(f, 1290, 0.0018, 0.005, 30), { fov: 38, roll: 0.025 });
// S12: the neighbour's door from the bathroom end of the hall; he steps aside like every day
const S12a = (f: number) => dolly([-2.2, 1.5, 2.85], [1.05, 1.0, 5.2], pushK(f, 1356, 0.002), { fov: 42 });
const S12b = (f: number) => dolly([-1.75, 1.44, 3.15], [1.15, 1.02, 5.15], pushK(f, 1440, 0.002), { fov: 40 });
// S13: down the hall AND through the front-door window (sight line threaded through the glass: the roach on
// the sofa arm); the hero walks away and exits frame as the push-in lands on the tenant
const S13a = (f: number) => dolly([-0.6, 1.66, 3.3], [3.4, 1.2, 3.9], pushK(f, 1536, 0.0015), { fov: 40 });
const S13b = (f: number) => dolly([1.3, 1.55, 3.45], [4.2, 1.1, 3.85], pushK(f, 1610, 0.0015), { fov: 40, roll: -0.02 });
// S14: bathroom floor close-up: the hero kneeling BESIDE the drain, the mat, hand to antenna (low wide
// camera: a kneeling man's head and a floor mat only share a portrait frame from low and wide)
const S14a = (f: number) => dolly([0.1, 0.62, 2.45], [0.72, 0.55, 0.6], pushK(f, 1685, 0.0018), { fov: 46 });
const S14b = (f: number) => zoom([0.1, 0.62, 2.45], [0.86, 0.36, 0.7], 42, pushK(f, 1770, 0.0012, 0.0035, 30));
// S15: INSIDE the bathroom by the door (the drain cannot be seen through the doorway from the hall — the
// door sits too far west; checked geometrically). The closing slab sweeps the foreground at the end.
const S15a = (f: number) => dolly([-1.7, 1.28, 1.6], [0.7, 0.4, 0.7], pushK(f, 1842, 0.0016), { fov: 42 });
const S15b = (f: number) => dolly([-1.45, 1.18, 1.35], [0.85, 0.35, 0.72], pushK(f, 1890, 0.0016), { fov: 42, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 66, dur: 30, s: S1b }],
  2: [{ f: 113, s: S2a }, { f: 138, dur: 24, s: S2b }],
  3: [{ f: 173, s: S3a }, { f: 268, dur: 26, s: S3b }],
  4: [{ f: 320, s: S4a }, { f: 372, dur: 22, s: S4b }],
  5: [{ f: 412, s: S5a }, { f: 520, dur: 26, s: S5b }],
  6: [{ f: 591, s: S6a }, { f: 640, cut: true, s: S6b }, { f: 707, cut: true, s: S6c }],
  7: [{ f: 729, s: S7a }, { f: 772, dur: 22, s: S7b }],
  8: [{ f: 827, s: S8a }, { f: 862, dur: 24, s: S8b }],
  9: [{ f: 905, s: S9a }, { f: 1018, dur: 26, s: S9b }],
  10: [{ f: 1058, s: S10a }, { f: 1110, cut: true, s: S10b }, { f: 1150, cut: true, s: S10c }],
  11: [{ f: 1204, s: S11a }, { f: 1290, dur: 26, s: S11b }],
  12: [{ f: 1356, s: S12a }, { f: 1440, dur: 24, s: S12b }],
  13: [{ f: 1536, s: S13a }, { f: 1610, dur: 26, s: S13b }],
  14: [{ f: 1685, s: S14a }, { f: 1770, dur: 26, s: S14b }],
  15: [{ f: 1842, s: S15a }, { f: 1890, dur: 24, s: S15b }],
};

// impact kicks: the knocks inside the wall (43.34 s + two polite repeats) and the final door slam (~63.9 s)
const KICKS: [number, number][] = [[43.34, 0.4], [43.87, 0.4], [44.4, 0.45], [63.93, 0.55]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
/** frame at which the current key's move has finished */
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const at = (p: V3) => () => p;
export const DOF: Dof[] = [
  { f: 0, cInf: 11, focus: at([-1.9, 1.2, 2.3]) },         // S1 hero in the doorway
  { f: 113, cInf: 5 },                                     // S2 wide bathroom
  { f: 173, cInf: 14, focus: at(SET.shelfRoach) },         // S3 the roach, sharp; hero soft
  { f: 268, dur: 26, cInf: 15, focus: at(SET.shelfRoach) },
  { f: 320, cInf: 10, focus: at([-10.6, 1.25, -1.5]) },    // S4 hero + can
  { f: 412, cInf: 8, focus: at([-1.85, 0.9, 2.6]) },       // S5 the sealed door
  { f: 591, cInf: 6 },                                     // S6 quick cuts stay readable
  { f: 729, cInf: 9, focus: at([2.6, 1.25, 3.95]) },       // S7 the handshake
  { f: 827, cInf: 10, focus: at([-1.85, 0.95, -1.72]) },   // S8 the soak
  { f: 905, cInf: 14, focus: at([-1.15, 0.84, 4.62]) },    // S9 the bill + roach
  { f: 1018, dur: 26, cInf: 15, focus: at([-1.05, 0.84, 4.66]) },
  { f: 1058, cInf: 7 },                                    // S10 sealing beats
  { f: 1204, cInf: 10, focus: at([-0.7, 1.25, -3.2]) },    // S11 hero in bed
  { f: 1356, cInf: 8, focus: at([1.0, 1.2, 4.9]) },        // S12 the doorway pair
  { f: 1536, cInf: 9, focus: at(SET.sofaRoach) },          // S13 through the window
  { f: 1685, cInf: 14, focus: at([0.97, 0.1, 0.74]) },     // S14 the mat
  { f: 1770, dur: 26, cInf: 15, focus: at([0.97, 0.1, 0.74]) },
  { f: 1842, cInf: 8, focus: at([1.05, 0.25, 0.7]) },      // S15 the two roaches
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
