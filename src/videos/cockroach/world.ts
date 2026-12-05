// The world: one connected flat + gym + shop (build.ts), posed per frame from story.ts, following the kit
// world.ts pattern: camera-relative sun frozen per shot, two-tone uniforms (shade.ts TONE/CHAR), fog from
// the light preset, cast staged by cast.ts through the canvas Pool, doors and follow-props posed here.
// Interiors only: no sky dome — the scene background is the preset fog colour, and every camera lives
// inside a room shell, so nothing void can show.
import * as THREE from "three";
import { FPS, SHOTS, camAt, focusAt, bathDoorAt, frontDoorAt, neighDoorAt } from "./story";
import { LIGHTS } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { buildSets, Dyn, V } from "./build";
import { Pool, Actor, Fx, stage } from "./cast";

export class World {
  root = new THREE.Group();
  private dyn: Dyn;
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private fill = new THREE.DirectionalLight("#ffffff", 0);
  private fog = new THREE.Fog("#b8d0ec", 25, 300);
  private bg = new THREE.Color("#b8d0ec");
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4();
  private sph = new THREE.Sphere();
  private v = new THREE.Vector3();

  constructor() {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.root.add(this.hemi, this.sun, this.sun.target, this.fill);
    this.dyn = buildSets(this.root);
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az, lifted by el (kit) */
  private shotSun(id: number): THREE.Vector3 {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1], L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 300; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...focusAt(id, f)), dist = cam.position.distanceTo(focus);
    cam.layers.enable(3); // NOINK layer (cards, blobs) still renders, just without ink outlines
    // ---- light rig: camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const sunDir = this.shotSun(id);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.3 + 6, 10, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 60); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 10; sc.far = 160; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(0, 0, 0); TONE.uSat.value = 1.05;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- fog + background (interiors: the fog colour IS the backdrop) ----
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog;
    this.bg.copy(this.fog.color); scene.background = this.bg;
    // ---- doors ----
    this.dyn.bathDoor.rotation.y = bathDoorAt(id, f) * 1.9;
    this.dyn.frontDoor.rotation.y = frontDoorAt(id, f) * 1.7;
    this.dyn.neighDoor.rotation.y = -neighDoorAt(id, f) * 1.7;
    // ---- set dressing toggles ----
    this.dyn.tape.visible = id === 5;
    this.dyn.waterBath.visible = id === 2;
    this.dyn.waterGym.visible = id === 6 && f >= 707;
    if (id === 13) { const k = 0.82 + 0.1 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29 + 1.7); this.dyn.tvMat.color.setScalar(k); }
    else this.dyn.tvMat.color.setScalar(1);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    // ---- follow props (posed off the cast anchors) ----
    const toCam = (a: { x: number; y: number; z: number }) => this.v.set(cam.position.x - a.x, 0, cam.position.z - a.z).normalize();
    const D = this.dyn;
    D.sprayCan.visible = id === 4 && !!st.hero;
    if (D.sprayCan.visible && st.hero) {
      const d = toCam(st.hero);
      D.sprayCan.position.set(st.hero.x + d.x * 0.42, st.hero.y + 0.78, st.hero.z + d.z * 0.42);
      D.sprayCan.rotation.y = Math.atan2(d.x, d.z);
    }
    D.sealGun.visible = id === 10 && !!st.hero;
    if (D.sealGun.visible && st.hero) {
      const target = f < 1110 ? [2.45, 1.5, -2.42] : f < 1150 ? [-1.9, 1.35, 2.58] : [3.18, 1.9, -0.1];
      const d = toCam(st.hero);
      const px = st.hero.x + d.x * 0.38, pz = st.hero.z + d.z * 0.38;
      D.sealGun.position.set(px, st.hero.y + 1.12, pz);
      D.sealGun.rotation.y = Math.atan2(target[0] - px, target[2] - pz);
    }
    D.tank.visible = id === 7 && !!st.exterm;
    if (D.tank.visible && st.exterm) {
      const d = toCam(st.exterm);
      // behind him AND offset to his side, so it peeks out as equipment instead of reading as a bin between his legs
      D.tank.position.set(st.exterm.x - d.x * 0.3 - d.z * 0.34, 0, st.exterm.z - d.z * 0.3 + d.x * 0.34);
      D.tank.rotation.y = Math.atan2(d.x, d.z);
    }
    D.caddy.visible = (id === 12 || id === 13 || id === 15) && !!st.hero;
    if (D.caddy.visible && st.hero) {
      const rx = right.x, rz = right.z;
      D.caddy.position.set(st.hero.x + rx * 0.37, st.hero.y + 0.42, st.hero.z + rz * 0.37);
      D.caddy.rotation.y = Math.atan2(cam.position.x - st.hero.x, cam.position.z - st.hero.z);
    }
    D.gymBag.visible = id === 6 && f >= 707 && !!st.hero;
    if (D.gymBag.visible && st.hero) D.gymBag.position.set(st.hero.x + 0.42, 0, st.hero.z + 0.25);
    return focus;
  }
}
