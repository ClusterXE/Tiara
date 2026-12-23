import * as T from "three/webgpu";
import { createNpcs } from "./npcView";
import { createWildView } from "./wildView";
import { createLifeView } from "./lifeView";
import { createPathView } from "./pathView";
import { createCaveView } from "./caveView";
import { createBuildView } from "./buildView";
import {
  Game,
  Layer,
  FoeKind,
  height,
  colors,
  layerSites,
  takenKey,
  LAYER_INFO,
  FOE_INFO,
  houseStage,
  telegraph,
  bossPhase,
  conditions,
} from "./model";
import {
  Kit,
  group,
  easeOutBack,
  type Ctx,
} from "./gfx";
import { createHero, createEnemy, type EnemyRig } from "./actors";
import { addSites, addMotes } from "./sites";
import { buildSurface, buildHouseVisual } from "./surface";
import { buildCave, buildTowerFloor } from "./caveTower";
import { buildRift } from "./rift";
import { buildSwamp, buildPeaks } from "./biomes";
import { createHeroAnim } from "./heroAnim";
import { createBraziers } from "./brazierView";
import { createPostFX } from "./postfx";
import { createDDGI } from "./ddgi";
import { WIND_BASIS_SIZE, windAtInto, windClock, windPrepared, type WindSample } from "./wind";

const ENV: Record<
  Layer,
  {
    sky: string;
    fog: number;
    sun: string;
    sunI: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiI: number;
  }
> = {
  surface: { sky: "#b4e2e2", fog: 0.019, sun: "#ffdfac", sunI: 2.1, sunPos: [-10, 15, 6], hemiSky: "#e1faff", hemiGround: "#92736b", hemiI: 1.65 },
  cave: { sky: "#0a141f", fog: 0.042, sun: "#8fc7e8", sunI: 0.8, sunPos: [4, 14, 4], hemiSky: "#4a7d99", hemiGround: "#1c2430", hemiI: 1.5 },
  tower1: { sky: "#2a2030", fog: 0.03, sun: "#ffd9a0", sunI: 1.55, sunPos: [-6, 14, 8], hemiSky: "#ffd9b0", hemiGround: "#4a3d4a", hemiI: 1.3 },
  tower2: { sky: "#241a3f", fog: 0.032, sun: "#c9a8ff", sunI: 1.5, sunPos: [-6, 14, 8], hemiSky: "#cdb4ff", hemiGround: "#3d3356", hemiI: 1.3 },
  rift: { sky: "#2a1445", fog: 0.028, sun: "#ff9ae6", sunI: 1.75, sunPos: [-10, 15, 6], hemiSky: "#b98aff", hemiGround: "#3a2358", hemiI: 1.45 },
  swamp: { sky: "#2f4638", fog: 0.05, sun: "#c2d68a", sunI: 1.1, sunPos: [-7, 12, 5], hemiSky: "#a7c68d", hemiGround: "#263a2b", hemiI: 1.35 },
  peaks: { sky: "#8fb7d6", fog: 0.032, sun: "#eaf6ff", sunI: 2.3, sunPos: [-9, 16, 5], hemiSky: "#e8f7ff", hemiGround: "#6d8ba6", hemiI: 1.7 },
};
const CAM: Record<Layer, { y: number; z: number; lookY: number; lookZ: number; fov: number }> = {
  surface: { y: 11, z: 10, lookY: 0.6, lookZ: -1, fov: 45 },
  cave: { y: 11.5, z: 10.5, lookY: 0.6, lookZ: -1, fov: 46 },
  tower1: { y: 9.6, z: 8.8, lookY: 0.8, lookZ: -0.6, fov: 48 },
  tower2: { y: 9.6, z: 8.8, lookY: 0.8, lookZ: -0.6, fov: 48 },
  rift: { y: 12, z: 10.5, lookY: 0.6, lookZ: -1, fov: 46 },
  swamp: { y: 10.5, z: 10, lookY: 0.6, lookZ: -1, fov: 46 },
  peaks: { y: 11.5, z: 10.5, lookY: 0.6, lookZ: -1, fov: 47 },
};
const SHADOW: Record<Layer, string> = {
  surface: "#4c5f36",
  cave: "#0a0e13",
  tower1: "#2e2a2a",
  tower2: "#252138",
  rift: "#150b26",
  swamp: "#1c2a20",
  peaks: "#7d9ab5",
};

function angDiff(a: number, b: number) {
  return ((((a - b + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
}

type EnemyView = {
  kind: FoeKind;
  index: number;
  rig: EnemyRig;
  lx: number;
  lz: number;
  prevHp: number;
  yaw: number;
  phase: number;
  phase0: number;
  hitAt: number;
  deadAt: number;
  ring: T.Mesh;
  ringMat: T.MeshBasicMaterial;
  flash: T.Mesh;
  flashMat: T.MeshBasicMaterial;
};

export async function createView(
  canvas: HTMLCanvasElement,
  g: Game,
  quality: number,
  progress: (n: number) => void,
) {
  const r = new T.WebGPURenderer({
    canvas,
    antialias: quality >= 2,
    alpha: false,
  });
  await r.init();
  progress(55);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(45, 1, 0.1, 130);
  const kit = new Kit();
  kit.geo("box", () => new T.BoxGeometry(1, 1, 1));
  kit.geo("ball", () => new T.DodecahedronGeometry(0.5));
  kit.geo("cone", () => new T.ConeGeometry(0.5, 1, 8));
  kit.geo("cyl", () => new T.CylinderGeometry(0.5, 0.5, 1, 8));
  kit.geo("octa", () => new T.OctahedronGeometry(0.5));
  kit.geo("shadow", () => new T.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2));

  const sky = new T.Color(0xb4e2e2);
  scene.background = sky;
  scene.fog = new T.FogExp2(0xb4e2e2, 0.019);
  const sun = new T.DirectionalLight(0xffdfac, 2.1);
  const hemi = new T.HemisphereLight(0xe1faff, 0x92736b, 1.65);
  scene.add(sun, hemi);
  const world = group(scene);
  const actors = group(scene);

  const hero = createHero(kit, colors[g.cloak] ?? colors[0]);
  scene.add(hero.root);
  const braziers = createBraziers();
  scene.add(braziers.group);
  const npcs = createNpcs();
  scene.add(npcs.group);
  const wilds = createWildView(quality);
  scene.add(wilds.group);
  const life = createLifeView();
  scene.add(life.group);
  const paths = createPathView();
  scene.add(paths.group);
  const caveViews = createCaveView();
  scene.add(caveViews.group, sun.target);
  r.shadowMap.enabled = true;
  sun.castShadow = true;
  // Ultra+ (the top setting) gets sharp, soft-edged shadows.
  const shadowSize = quality >= 4 ? 4096 : quality >= 3 ? 2048 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  if (quality >= 3) sun.shadow.radius = 3;
  sun.shadow.bias = -0.002;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 80 });
  const builds = createBuildView();
  scene.add(builds.group);
  const slashMat = new T.MeshBasicMaterial({
    color: "#ffe9a8",
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const slash = new T.Mesh(
    new T.RingGeometry(0.75, 1.45, 10, 1, 0, Math.PI * 0.95).rotateX(-Math.PI / 2),
    slashMat,
  );
  slash.position.set(0, 1.02, 0.3);
  slash.visible = false;
  hero.tilt.add(slash);
  const pulseMat = new T.MeshBasicMaterial({
    color: "#9ff5d0",
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false,
  });
  const pulse = new T.Mesh(
    new T.TorusGeometry(0.72, 0.06, 6, 18).rotateX(Math.PI / 2),
    pulseMat,
  );
  pulse.visible = false;
  hero.root.add(pulse);
  const heroAnim = createHeroAnim(g, hero, slash, slashMat, pulse, pulseMat);
  const postfx = createPostFX(r, scene, cam, quality);
  const ddgi = quality >= 4 ? createDDGI(r, scene) : null;

  const ctx: Ctx = {
    kit,
    g,
    world,
    quality,
    inst: [],
    ticks: [],
    markers: [],
    geos: new Set(),
    mats: new Set(),
    dummy: new T.Object3D(),
  };

  let builtLayer: Layer | null = null;
  let activeEnv = ENV.surface;
  const baseSky = new T.Color(ENV.surface.sky);
  let houseGroup: T.Group | null = null;
  let houseStageBuilt = -1;
  let housePop = 0;
  let houseSmoke: T.Mesh[] = [];
  let enemyViews: EnemyView[] = [];
  let takenSig = -1;
  let camX = g.x;
  let camZ = g.z;
  let lastNow = performance.now() / 1000;
  // Animation clock: advances with real time except during hit-stop.
  let clock = lastNow;
  let hitStop = 0;
  let shakeAmp = 0;
  let scale = [1, 0.65, 0.9, 1.2, 1.7][quality] || 1;
  let pendingResize = false;
  const windClockBuf = new Float64Array(15);
  const windScratch: WindSample = { x: 0, z: 0, strength: 0 };
  let windClockAt = Number.NaN;

  function clearLayer() {
    world.clear();
    actors.clear();
    for (const geo of ctx.geos) geo.dispose();
    for (const mat of ctx.mats) mat.dispose();
    ctx.geos.clear();
    ctx.mats.clear();
    ctx.inst = [];
    ctx.ticks = [];
    ctx.markers = [];
    enemyViews = [];
    houseGroup = null;
    houseSmoke = [];
    houseStageBuilt = -1;
  }

  function dropEnemyView(ev: EnemyView) {
    ev.rig.root.removeFromParent();
    ev.ring.removeFromParent();
    ev.flash.removeFromParent();
    ctx.geos.delete(ev.ring.geometry);
    ctx.mats.delete(ev.ringMat);
    ctx.geos.delete(ev.flash.geometry);
    ctx.mats.delete(ev.flashMat);
    ev.ring.geometry.dispose();
    ev.ringMat.dispose();
    ev.flash.geometry.dispose();
    ev.flashMat.dispose();
    const at = enemyViews.indexOf(ev);
    if (at >= 0) enemyViews.splice(at, 1);
  }

  /** Foes can be appended (regional wanderers) or trimmed (respawn) after a layer
   *  was built, so keep one view per live foe on the active layer. */
  function syncEnemyViews() {
    const layer = g.layer;
    let hasGuardian = false;
    for (let i = enemyViews.length - 1; i >= 0; i--) {
      const ev = enemyViews[i];
      if (ev.index < 0) {
        if (layer === "surface") hasGuardian = true;
        else dropEnemyView(ev);
        continue;
      }
      const f = g.foes[ev.index];
      if (!f || f.layer !== layer || f.kind !== ev.kind) dropEnemyView(ev);
    }
    for (let i = 0; i < g.foes.length; i++) {
      const f = g.foes[i];
      if (f.layer !== layer) continue;
      let seen = false;
      for (const ev of enemyViews) {
        if (ev.index === i) {
          seen = true;
          break;
        }
      }
      if (!seen) addEnemyView(f.kind, i, f.x, f.z, f.hp);
    }
    if (layer === "surface" && !hasGuardian)
      addEnemyView("guardian", -1, g.foe.x, g.foe.z, g.foe.hp);
  }
  function addEnemyView(kind: FoeKind, index: number, x: number, z: number, hp: number) {
    const rig = createEnemy(kit, kind);
    rig.root.position.set(x, height(g, x, z), z);
    actors.add(rig.root);
    const ringGeo = new T.RingGeometry(0.62, 0.82, 18, 1, 0, Math.PI * 1.7).rotateX(-Math.PI / 2);
    const flashGeo = new T.OctahedronGeometry(0.5, 1);
    ctx.geos.add(ringGeo);
    ctx.geos.add(flashGeo);
    const ringMat = new T.MeshBasicMaterial({
      color: "#ff6a5a",
      transparent: true,
      opacity: 0,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const flashMat = new T.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    ctx.mats.add(ringMat);
    ctx.mats.add(flashMat);
    const ring = new T.Mesh(ringGeo, ringMat);
    ring.visible = false;
    actors.add(ring);
    const flash = new T.Mesh(flashGeo, flashMat);
    flash.visible = false;
    actors.add(flash);
    enemyViews.push({
      kind,
      index,
      rig,
      lx: x,
      lz: z,
      prevHp: hp,
      yaw: Math.atan2(g.x - x, g.z - z),
      phase: enemyViews.length * 1.2,
      phase0: enemyViews.length * 1.73,
      hitAt: -10,
      deadAt: -10,
      ring,
      ringMat,
      flash,
      flashMat,
    });
  }

  function buildLayer() {
    clearLayer();
    const layer = g.layer;
    builtLayer = layer;
    const env = ENV[layer];
    activeEnv = env;
    baseSky.set(env.sky);
    sky.set(env.sky);
    scene.background = sky;
    scene.fog = new T.FogExp2(env.sky, env.fog);
    sun.color.set(env.sun);
    sun.intensity = env.sunI;
    sun.position.set(env.sunPos[0], env.sunPos[1], env.sunPos[2]);
    hemi.color.set(env.hemiSky);
    hemi.groundColor.set(env.hemiGround);
    hemi.intensity = env.hemiI;
    if (layer === "surface") buildSurface(ctx);
    else if (layer === "cave") buildCave(ctx);
    else if (layer === "rift") buildRift(ctx);
    else if (layer === "swamp") buildSwamp(ctx);
    else if (layer === "peaks") buildPeaks(ctx);
    else buildTowerFloor(ctx, layer);
    addSites(ctx, layerSites(g, layer), SHADOW[layer]);
    if (layer === "cave") addMotes(ctx, "#7ff5e3", 56, 0.8, 3.2);
    else if (layer === "tower1") addMotes(ctx, "#ffd27a", 34, 0.7, 3.4);
    else if (layer === "tower2") addMotes(ctx, "#d0a8ff", 34, 0.7, 3.4);
    else if (layer === "rift") addMotes(ctx, "#f09bff", 60, 0.8, 3.6);
    else if (layer === "swamp") addMotes(ctx, "#c8ff7a", 52, 0.7, 3.0);
    else if (layer === "peaks") addMotes(ctx, "#dff5ff", 62, 0.9, 4.2);
    houseStageBuilt = houseStage(g);
    if (layer === "surface" && houseStageBuilt > 0)
      houseGroup = buildHouseVisual(ctx, houseStageBuilt, houseSmoke);
    g.foes.forEach((f, i) => {
      if (f.layer === layer) addEnemyView(f.kind, i, f.x, f.z, f.hp);
    });
    if (layer === "surface")
      addEnemyView("guardian", -1, g.foe.x, g.foe.z, g.foe.hp);
    refreshActive();
    lastNow = performance.now() / 1000;
    camX = g.x;
    camZ = g.z;
    housePop = 0;
    heroAnim.teleportReset();
  }

  function refreshActive() {
    const removed = new Set<number>();
    const startKey = takenKey(g.layer, 0);
    for (const k of g.taken)
      if (k >= startKey && k < startKey + 1000) removed.add(k - startKey);
    const d = ctx.dummy;
    for (const L of ctx.inst) {
      L.active = [];
      for (let i = 0; i < L.base.length; i++) {
        const id = L.ids[i];
        if (id === -1 || !removed.has(id)) L.active.push(i);
      }
      L.mesh.count = L.active.length;
      let k = 0;
      for (const i of L.active) {
        const b = L.base[i];
        d.position.set(b.x, b.y, b.z);
        d.rotation.set(b.rx, b.ry, b.rz);
        d.scale.set(b.sx, b.sy, b.sz);
        d.updateMatrix();
        L.mesh.setMatrixAt(k++, d.matrix);
      }
      L.mesh.instanceMatrix.needsUpdate = true;
    }
    takenSig = g.taken.length;
    animateInst(clock);
  }

  function writeYawRoll(
    L: (typeof ctx.inst)[number],
    k: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    b: (typeof ctx.inst)[number]["base"][number],
    i: number,
    rz: number,
  ) {
    const c2 = L.cosRy ? L.cosRy[i] : Math.cos(b.ry);
    const s2 = L.sinRy ? L.sinRy[i] : Math.sin(b.ry);
    const c3 = Math.cos(rz);
    const s3 = Math.sin(rz);
    const m = L.mesh.instanceMatrix.array as Float32Array;
    const o = k * 16;
    m[o] = c2 * c3 * sx;
    m[o + 1] = s3 * sx;
    m[o + 2] = -s2 * c3 * sx;
    m[o + 3] = 0;
    m[o + 4] = -c2 * s3 * sy;
    m[o + 5] = c3 * sy;
    m[o + 6] = s2 * s3 * sy;
    m[o + 7] = 0;
    m[o + 8] = s2 * sz;
    m[o + 9] = 0;
    m[o + 10] = c2 * sz;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
  }

  function animateInst(t: number) {
    if (t !== windClockAt) {
      windClock(t, windClockBuf);
      windClockAt = t;
    }
    const d = ctx.dummy;
    for (const L of ctx.inst) {
      if (!L.anim) continue;
      let k = 0;
      for (const i of L.active) {
        const b = L.base[i];
        if (L.anim === "sway" || L.anim === "grass") {
          const w = L.wind
            ? windPrepared(windClockBuf, L.wind, i * WIND_BASIS_SIZE, windScratch)
            : windAtInto(t, b.x, b.z, windScratch);
          if (L.anim === "sway") {
            const wv =
              (Math.sin(t * 1.25 + b.phase) * 0.05 +
                Math.sin(t * 2.6 + b.phase * 1.7) * 0.025) *
              w.strength;
            writeYawRoll(
              L,
              k,
              b.x + w.x * 0.16 + wv * 0.9,
              b.y,
              b.z + w.z * 0.16,
              b.sx,
              b.sy,
              b.sz,
              b,
              i,
              -w.x * 0.4 + wv + Math.sin(t * 1.1 + b.phase * 0.7) * 0.035 * w.strength,
            );
          } else {
            const ripple =
              (Math.sin(t * 1.9 + b.phase + b.x * 0.25) * 0.24 +
                Math.sin(t * 3.4 + b.phase * 1.3) * 0.09) *
              w.strength;
            writeYawRoll(
              L,
              k,
              b.x + w.x * 0.05,
              b.y,
              b.z + w.z * 0.05,
              b.sx,
              b.sy,
              b.sz,
              b,
              i,
              -w.x * (0.65 + ripple) * 0.75,
            );
          }
        } else if (L.anim === "float") {
          const a = L.amp ?? 0.35;
          d.position.set(
            b.x + Math.sin(t * 0.45 + b.phase) * a,
            b.y + Math.sin(t * 0.9 + b.phase * 1.4) * a,
            b.z + Math.cos(t * 0.37 + b.phase * 0.8) * a,
          );
          d.rotation.set(b.rx, b.ry + t * 0.12, b.rz);
          d.scale.set(b.sx, b.sy, b.sz);
          d.updateMatrix();
          L.mesh.setMatrixAt(k, d.matrix);
        } else {
          const ang = t * (L.orbit?.speed ?? 1) + b.phase;
          const R = L.amp ?? 1;
          d.position.set(
            b.x + Math.cos(ang) * R,
            b.y + Math.sin(t * 1.7 + b.phase) * 0.18,
            b.z + Math.sin(ang) * R,
          );
          d.rotation.set(0, -ang, 0);
          d.scale.set(b.sx, b.sy, b.sz);
          d.updateMatrix();
          L.mesh.setMatrixAt(k, d.matrix);
        }
        k++;
      }
      L.mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function rebuildHouse(stage: number) {
    if (houseGroup) {
      world.remove(houseGroup);
      houseGroup = null;
    }
    houseSmoke = [];
    houseGroup = stage > 0 ? buildHouseVisual(ctx, stage, houseSmoke) : null;
  }

  function updateEnemies(now: number, dt: number) {
    for (const ev of enemyViews) {
      const rig = ev.rig;
      let x: number, z: number, hp: number;
      if (ev.index < 0) {
        if (g.layer !== "surface") {
          rig.root.visible = false;
          continue;
        }
        x = g.foe.x;
        z = g.foe.z;
        hp = g.foe.hp;
      } else {
        const f = g.foes[ev.index];
        x = f.x;
        z = f.z;
        hp = f.hp;
      }
      const dx = x - ev.lx;
      const dz = z - ev.lz;
      const moved = Math.hypot(dx, dz);
      if (moved > 0.0005)
        ev.yaw += angDiff(Math.atan2(dx, dz), ev.yaw) * (1 - Math.exp(-8 * dt));
      ev.lx = x;
      ev.lz = z;
      const speedNow = moved / Math.max(dt, 0.0001);
      if (hp < ev.prevHp - 0.5) {
        ev.hitAt = now;
        if (hp <= 0) ev.deadAt = now;
      }
      ev.prevHp = hp;
      if (hp <= 0 && ev.deadAt < 0) {
        rig.root.visible = false;
        continue;
      }
      const dead = ev.deadAt >= 0 ? Math.min(1, (now - ev.deadAt) / 0.75) : 0;
      rig.root.visible = dead < 1;
      const info = FOE_INFO[ev.kind];
      const distHero = Math.hypot(g.x - x, g.z - z);
      const lunge =
        hp > 0 && distHero < info.range + 0.5
          ? Math.max(0, Math.sin(now * 6.5 + ev.phase0)) * 0.13
          : 0;
      rig.root.position.set(
        x + Math.sin(ev.yaw) * lunge,
        height(g, x, z) - dead * 0.8,
        z + Math.cos(ev.yaw) * lunge,
      );
      rig.root.rotation.y = ev.yaw;
      ev.phase += speedNow * dt * 2.6;
      const foe = ev.index < 0 ? null : g.foes[ev.index];
      const tell = foe ? telegraph(foe) : null;
      const guardianTell =
        !foe && hp > 0 && distHero < 3.2
          ? (Math.sin(now * 5.2 + ev.phase0) + 1) / 2
          : 0;
      if (dead === 0 && (tell || guardianTell > 0.45)) {
        const p = tell ? tell.p : guardianTell;
        const rr = rig.radius * (0.8 + p * 0.7);
        ev.ring.visible = true;
        ev.ring.position.set(x, height(g, x, z) + 0.09, z);
        ev.ring.scale.set(rr, 1, rr);
        ev.ring.rotation.y = now * 1.8;
        ev.ringMat.opacity = 0.2 + p * 0.62;
        ev.ringMat.color.set(
          tell && tell.boss
            ? tell.phase === 3
              ? "#ff3d6e"
              : "#ffb14a"
            : "#ff6a5a",
        );
      } else ev.ring.visible = false;
      const fw = ev.hitAt > 0 ? Math.max(0, 1 - (now - ev.hitAt) / 0.3) : 0;
      const staggered = !!foe && foe.state === "stagger" && foe.hp > 0;
      if (dead === 0 && (fw > 0 || staggered)) {
        ev.flash.visible = true;
        ev.flash.position.set(x, height(g, x, z) + rig.hover + 1.1, z);
        const fs = rig.radius * (fw > 0 ? 1.15 - fw * 0.35 : 0.85);
        ev.flash.scale.set(fs, fs, fs);
        ev.flashMat.opacity = fw > 0 ? fw * 0.42 : 0.14;
        ev.flashMat.color.set(staggered ? "#9fdcff" : "#fff2c0");
      } else ev.flash.visible = false;
      const hitW = ev.hitAt > 0 ? Math.max(0, 1 - (now - ev.hitAt) / 0.22) : 0;
      const squash = Math.sin(hitW * Math.PI) * 0.3;
      const hoverBob =
        rig.hover > 0 ? Math.sin(now * 2.4 + ev.phase0) * rig.bob : 0;
      rig.body.position.y =
        rig.hover + hoverBob + Math.sin(now * 2.1 + ev.phase0) * rig.bob * 0.5;
      rig.body.scale.set(
        (1 + squash * 0.3) * (1 - dead),
        Math.max(0.001, (1 - squash) * (1 - dead)),
        (1 + squash * 0.3) * (1 - dead),
      );
      rig.body.rotation.z = dead * dead * 1.3;
      rig.body.rotation.x = Math.min(speedNow / 4, 1) * 0.1;
      const legAmp = Math.min(1.3, speedNow / 2.0);
      const isArm = ev.kind === "golem" || ev.kind === "sentinel";
      rig.legs.forEach((leg, i) => {
        leg.rotation.x = isArm
          ? Math.sin(ev.phase + i * 2.1) * 0.38 * legAmp +
            (lunge > 0 ? Math.sin(now * 6.5 + 1) * 0.3 : 0)
          : Math.sin(ev.phase + i * Math.PI) * 0.72 * Math.min(1, legAmp);
      });
      rig.wings.forEach((w, i) => {
        w.rotation.z =
          (i === 0 ? 1 : -1) * (0.2 + Math.sin(now * 11 + ev.phase0) * 0.7);
      });
      if (rig.tail) rig.tail.rotation.z = Math.sin(now * 5 + ev.phase0) * 0.35;
      const phase = foe ? bossPhase(foe) : 0;
      const orbR = (ev.kind === "warden" ? 1.95 : 1.2) * (phase === 3 ? 1.25 : 1);
      const orbY = ev.kind === "warden" ? 1.75 : 1.5;
      const orbSpeed = phase >= 2 ? 2.6 : 1.6;
      rig.orbits.forEach((o, i) => {
        const a = now * orbSpeed + i * ((Math.PI * 2) / rig.orbits.length) + ev.phase0;
        o.position.set(
          Math.cos(a) * orbR,
          orbY + Math.sin(now * 2 + i) * 0.25,
          Math.sin(a) * orbR,
        );
        o.rotation.y = now * 2.2;
      });
    }
  }

  function draw() {
    if (pendingResize) {
      resize();
      pendingResize = false;
    }
    const realNow = performance.now() / 1000;
    const realDt = Math.min(0.05, Math.max(0.001, realNow - lastNow));
    lastNow = realNow;
    if (hitStop > 0) hitStop = Math.max(0, hitStop - realDt);
    const dt = hitStop > 0 ? 0 : realDt;
    clock += dt;
    const now = clock;
    if (builtLayer !== g.layer) {
      buildLayer();
      heroAnim.trigger("arrive");
    }
    if (g.taken.length !== takenSig) refreshActive();
    braziers.update(g, now);
    npcs.update(g, now);
    wilds.update(g, now);
    life.update(g, now);
    paths.update(g);
    caveViews.update(g);
    // The shadow box travels with the hero.
    sun.target.position.set(g.x, 0, g.z);
    const offset = activeEnv.sunPos;
    sun.position.set(g.x + offset[0], offset[1], g.z + offset[2]);
    builds.update(g);
    if (g.layer === "surface") {
      const hs = houseStage(g);
      if (hs !== houseStageBuilt) {
        const prev = houseStageBuilt;
        houseStageBuilt = hs;
        rebuildHouse(hs);
        if (prev >= 0 && hs > prev) {
          housePop = now;
          heroAnim.trigger("build", g.house ?? undefined);
        }
      }
    }
    for (const fn of ctx.ticks) fn(now, dt);
    animateInst(now);
    for (const m of ctx.markers) {
      m.mesh.position.y = m.baseY + Math.sin(now * 2.2 + m.phase) * 0.14;
      m.mesh.rotation.y = now * m.speed + m.phase;
    }
    if (houseGroup && g.house) {
      let s = 1;
      if (housePop > 0) {
        const p = Math.min(1, (now - housePop) / 0.75);
        s = 0.55 + 0.45 * easeOutBack(p);
        if (p >= 1) housePop = 0;
      }
      houseGroup.scale.set(1, Math.max(0.05, s), 1);
      houseSmoke.forEach((m, i) => {
        const u = (now * 0.3 + i * 0.2) % 1;
        m.position.set(
          0.85 + Math.sin(now * 1.3 + i * 2) * 0.3 * u,
          4.42 + u * 2.0,
          -0.55 + Math.cos(now + i * 1.7) * 0.22 * u,
        );
        const sc = 0.18 + u * 0.5;
        m.scale.set(sc, sc, sc);
      });
    }
    heroAnim.tick(now, dt);
    syncEnemyViews();
    updateEnemies(now, dt);
    const cfg = CAM[g.layer];
    if (Math.abs(cam.fov - cfg.fov) > 0.01) {
      cam.fov = cfg.fov;
      cam.updateProjectionMatrix();
    }
    const k = 1 - Math.exp(-6.5 * dt);
    camX += (g.x - camX) * k;
    camZ += (g.z - camZ) * k;
    cam.position.set(camX, cfg.y, camZ + cfg.z);
    cam.lookAt(camX, cfg.lookY, camZ + cfg.lookZ);
    if (g.layer === "surface") cam.position.y += Math.max(0, height(g, camX, camZ) - 0.5);
    if (shakeAmp > 0.001) {
      cam.position.x += Math.sin(realNow * 97) * shakeAmp;
      cam.position.y += Math.cos(realNow * 83) * shakeAmp * 0.7;
      cam.position.z += Math.sin(realNow * 71 + 1) * shakeAmp;
      shakeAmp *= Math.exp(-11 * realDt);
    } else shakeAmp = 0;

    // Day/night and weather are a light-and-fog pass, not a layer rebuild.
    const cond = conditions(g);
    const dim =
      (cond.night ? 0.42 : 1) *
      (cond.weather === "rain" ? 0.78 : cond.weather === "fog" ? 0.86 : 1);
    sky.copy(baseSky).multiplyScalar(dim);
    const fog = scene.fog as T.FogExp2 | null;
    if (fog) {
      fog.color.copy(sky);
      const target =
        activeEnv.fog *
        (cond.weather === "fog" ? 1.8 : cond.weather === "rain" ? 1.3 : 1) *
        (cond.night ? 1.15 : 1);
      fog.density += (target - fog.density) * Math.min(1, realDt * 2);
    }
    const smooth = Math.min(1, realDt * 2);
    const lightDim = (cond.night ? 0.25 : 1) * (cond.weather === "rain" ? 0.7 : 1);
    sun.intensity +=
      (activeEnv.sunI * lightDim - sun.intensity) * smooth;
    hemi.intensity +=
      (activeEnv.hemiI * (cond.night ? 0.45 : 1) * (ddgi && g.layer === "surface" ? 0.45 : 1) -
        hemi.intensity) * smooth;
    ddgi?.update(g, sun, hemi);
    if (postfx) postfx.render();
    else r.render(scene, cam);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight || 1;
    r.setPixelRatio(Math.min(devicePixelRatio, scale));
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  progress(80);
  buildLayer();
  progress(90);

  return {
    preview: builds.preview,
    pick(nx: number, ny: number) {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(nx, ny), cam);
      const ground = new T.Plane(new T.Vector3(0, 1, 0), -0.5);
      const hit = ray.ray.intersectPlane(ground, new T.Vector3());
      return hit ? { x: hit.x, z: hit.z } : null;
    },
    draw,
    trigger(type: string, data?: { x?: number; z?: number }) {
      heroAnim.trigger(type, data);
    },
    layerName: () => LAYER_INFO[g.layer].name,
    /** Short freeze of the animation clock plus a decaying camera shake. */
    impact(power = 1) {
      hitStop = Math.max(hitStop, 0.045 + Math.min(1, power) * 0.035);
      shakeAmp = Math.min(0.32, shakeAmp + Math.min(1, power) * 0.1);
    },
    stats: () =>
      `${"isWebGPUBackend" in r.backend ? "WebGPU" : "WebGL2"} • ${r.info.render.drawCalls} calls • ${r.info.render.triangles} tris • ${scale.toFixed(2)}×`,
    reduce() {
      if (!quality && scale > 0.61) {
        scale = Math.max(0.6, scale - 0.2);
        pendingResize = true;
      }
    },
    dispose() {
      window.removeEventListener("resize", resize);
      postfx?.dispose();
      ddgi?.dispose();
      clearLayer();
      wilds.dispose();
      life.dispose();
      paths.dispose();
      hero.root.removeFromParent();
      slashMat.dispose();
      slash.geometry.dispose();
      pulseMat.dispose();
      pulse.geometry.dispose();
      kit.dispose();
      r.dispose();
    },
  };
}

export type View = Awaited<ReturnType<typeof createView>>;
