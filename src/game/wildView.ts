import * as T from "three/webgpu";
import { clamp, cos, fract, max, positionGeometry, positionLocal, positionWorld, screenCoordinate, sin, smoothstep, uniform, vec3 } from "three/tsl";
import { height, type Game } from "./model";
import { CHUNK, biomeAt, chunkThings, coldAt, hash01, treeLook, type Biome } from "./wild";
import { onPath } from "./paths";
import { createFlora } from "./flora";


type Item = { x: number; z: number; s: number; sy: number; ry: number; dy: number };
type Bucket = { mat: T.Material; items: Item[]; shadow: boolean };
type CoverKey = "grass" | "reed" | "shroom" | "log" | "bush" | "red" | "blue" | "white";

type Contribution = {
  pool: Pool;
  start: number;
  count: number;
};

type Pool = {
  key: string;
  geometry: T.BufferGeometry;
  mat: T.Material;
  shadow: boolean;
  mesh: T.InstancedMesh | null;
  capacity: number;
  count: number;
  entries: Contribution[];
};

type ChunkRecord = {
  terrain: T.Mesh;
  contributions: Contribution[];
};

export function createWildView() {
  const group = new T.Group();
  const flora = createFlora();
  const land = new T.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  const waterMat = new T.MeshStandardMaterial({
    color: "#2b8ca6",
    transparent: true,
    opacity: 0.72,
    roughness: 0.24,
    metalness: 0.05,
  });
  const waterGeo = new T.PlaneGeometry(240, 240).rotateX(-Math.PI / 2);
  const water = new T.Mesh(waterGeo, waterMat);
  water.position.y = -0.5;
  group.add(water);
  const pearlMat = new T.MeshStandardMaterial({
    color: "#f4e9ff",
    roughness: 0.25,
    metalness: 0.15,
    emissive: new T.Color("#7b5fa8"),
    emissiveIntensity: 0.35,
  });
  const clock = uniform(0);

  /**
   * Per-plant wind evaluated in the vertex shader from world position. Mirrors
   * wind.ts: slow weather spells, drifting spatial patches, gust fronts, calm
   * stalls and a local direction curl, so neighbouring plants do not move in
   * lockstep and still air really is still.
   */
  const swaying = (amount: number, doubleSide = false) => {
    const m = new T.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true });
    m.roughness = 0.9;
    m.metalness = 0;
    if (doubleSide) m.side = T.DoubleSide;
    const t = clock;
    const px = positionLocal.x;
    const pz = positionLocal.z;
    const wave = sin(t.mul(0.037).add(0.6))
      .mul(1.4)
      .add(sin(t.mul(0.011).add(2.1)).mul(0.35))
      .add(0.22);
    const flutter = sin(t.mul(0.73).add(1.1)).mul(sin(t.mul(0.29))).mul(0.16).add(0.84);
    const spell = clamp(clamp(wave, 0, 1).mul(flutter), 0, 1);

    const pa = sin(px.mul(0.035).add(pz.mul(0.022)).add(t.mul(0.11)));
    const pb = sin(px.mul(0.071).sub(pz.mul(0.043)).sub(t.mul(0.19)).add(1.7));
    const pc = sin(px.mul(0.019).add(pz.mul(0.031)).add(t.mul(0.067)).add(0.6));
    const patch = max(0, pa.mul(0.45).add(pb.mul(0.35)).add(pc.mul(0.2)).mul(1.05).add(0.32));
    const gust = sin(px.mul(0.11).sub(pz.mul(0.07)).sub(t.mul(0.37))).mul(0.28).add(0.72);
    const strength = clamp(spell.mul(clamp(patch.mul(gust), 0, 1)), 0, 1);

    const angle = sin(t.mul(0.041).add(px.mul(0.004)))
      .mul(0.7)
      .add(sin(t.mul(0.013).sub(pz.mul(0.005)).add(1.1)).mul(0.42))
      .add(sin(px.mul(0.017).add(pz.mul(0.013)).add(t.mul(0.027))).mul(0.35));
    const dirX = cos(angle).mul(strength);
    const dirZ = sin(angle).mul(strength);
    const ripple = sin(t.mul(2.4).add(px.mul(0.45)).add(pz.mul(0.3))).mul(0.62).add(0.38);
    // A light breeze never dies down, like on the home island.
    const bend = positionGeometry.y.max(0).mul(amount).mul(ripple).mul(strength.mul(0.75).add(0.4));
    m.positionNode = positionLocal.add(
      vec3(dirX.mul(bend), dirX.mul(bend).mul(-0.14), dirZ.mul(bend)),
    );
    return m;
  };

  const MAT = {
    solid: new T.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: 1 }),
    log: new T.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: 1 }),
    pine: swaying(0.028),
    birch: swaying(0.045),
    bush: swaying(0.055),
    grass: swaying(0.24, true),
    reed: swaying(0.16, true),
    flower: swaying(0.2, true),
    shroom: swaying(0.03),
  } as const;

  // Objects dissolve in and out before the edge of the loaded area (32 units).
  const eye = uniform(new T.Vector2());
  const dither = fract(fract(screenCoordinate.x.mul(0.0671).add(screenCoordinate.y.mul(0.00584))).mul(52.98));
  const fadeFrom = uniform(40);
  const keep = smoothstep(fadeFrom.add(4), fadeFrom, positionWorld.xz.sub(eye).length());
  for (const m of [...Object.values(MAT), pearlMat] as T.MeshStandardNodeMaterial[])
    m.maskNode = keep.greaterThan(dither);

  const chunks = new Map<string, ChunkRecord>();
  const pools = new Map<string, Pool>();
  const dummy = new T.Object3D();
  let felled = new Set<string>();
  let stamp = "";

  const C = (hex: string) => new T.Color(hex);
  const pale = {
    sand: C("#bfb27a"),
    bed: C("#9d987a"),
    meadow: C("#7f9f50"),
    pines: C("#55743f"),
    birches: C("#86a35a"),
    highland: C("#7d776e"),
    rock: C("#8b8780"),
    snow: C("#eef2f4"),
  };
  const tint = new T.Color();
  const mix = (a: T.Color, b: T.Color, k: number) => tint.copy(a).lerp(b, Math.min(1, Math.max(0, k)));

  function terrainColor(x: number, z: number, y: number) {
    if (y < 0.2) return y < -0.5 ? mix(pale.bed, pale.sand, (y + 2) * 0.3) : pale.sand;
    const biome = biomeAt(x, z);
    let base = pale.meadow;
    if (biome === "pines") base = pale.pines;
    else if (biome === "birches") base = pale.birches;
    else if (biome === "highland") base = pale.highland;
    const rocky = Math.max(0, Math.min(1, (y - 2.2) / 2.8));
    const body = mix(base, pale.rock, rocky);
    let snow = Math.max(0, Math.min(1, (y - 4.4) / 2.1));
    if (coldAt(x, z) && y > 0.25)
      snow = Math.max(snow, Math.min(1, ((y - 0.25) / 1.7) * 0.9));
    if (biome === "highland" && y > 1.3)
      snow = Math.max(snow, Math.min(1, ((y - 1.3) / 2.5) * 0.85));
    return snow > 0 ? mix(body, pale.snow, snow) : body;
  }


  function ensureCapacity(pool: Pool, needed: number) {
    if (needed <= pool.capacity) return;
    let cap = Math.max(32, pool.capacity || 0);
    while (cap < needed) cap *= 2;
    const next = new T.InstancedMesh(pool.geometry, pool.mat, cap);
    next.frustumCulled = false;
    // Tiny plants cost a full extra pass and their shadows are barely visible.
    const tiny: T.Material[] = [MAT.grass, MAT.reed, MAT.flower, MAT.shroom];
    next.castShadow = pool.shadow && !tiny.includes(pool.mat);
    // Layer 1 is left out of the AO depth pre-pass to save triangles.
    if (tiny.includes(pool.mat)) next.layers.set(1);
    next.receiveShadow = true;
    next.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const dst = next.instanceMatrix.array as Float32Array;
    if (pool.mesh && pool.count > 0) {
      const src = pool.mesh.instanceMatrix.array as Float32Array;
      dst.set(src.subarray(0, pool.count * 16));
    }
    next.count = pool.count;
    next.visible = pool.count > 0;
    next.instanceMatrix.needsUpdate = true;
    if (pool.mesh) {
      group.remove(pool.mesh);
      pool.mesh.dispose();
    }
    pool.mesh = next;
    pool.capacity = cap;
    group.add(next);
  }

  function attachContribution(
    chunk: ChunkRecord,
    g: Game,
    geometry: T.BufferGeometry,
    mat: T.Material,
    shadow: boolean,
    items: Item[],
  ) {
    if (!items.length) return;
    const key = `${geometry.uuid}|${mat.uuid}|${shadow ? 1 : 0}`;
    let pool = pools.get(key);
    if (!pool) {
      pool = { key, geometry, mat, shadow, mesh: null, capacity: 0, count: 0, entries: [] };
      pools.set(key, pool);
    }
    const matrices = new Float32Array(items.length * 16);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, height(g, it.x, it.z) + it.dy, it.z);
      dummy.rotation.set(0, it.ry, 0);
      dummy.scale.set(it.s, it.sy, it.s);
      dummy.updateMatrix();
      matrices.set(dummy.matrix.elements, i * 16);
    }
    ensureCapacity(pool, pool.count + items.length);
    const mesh = pool.mesh!;
    const target = mesh.instanceMatrix.array as Float32Array;
    target.set(matrices, pool.count * 16);
    const contribution: Contribution = { pool, start: pool.count, count: items.length };
    pool.entries.push(contribution);
    pool.count += items.length;
    mesh.count = pool.count;
    mesh.visible = true;
    mesh.instanceMatrix.needsUpdate = true;
    chunk.contributions.push(contribution);
  }

  function build(g: Game, cx: number, cz: number): ChunkRecord {
    const chunk = { terrain: null as unknown as T.Mesh, contributions: [] as Contribution[] };
    const geo = new T.PlaneGeometry(CHUNK, CHUNK, 14, 14)
      .rotateX(-Math.PI / 2)
      .translate((cx + 0.5) * CHUNK, 0, (cz + 0.5) * CHUNK);
    const pos = geo.attributes.position;
    const tintArray: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = Math.hypot(x, z) < g.radius + 4 ? -4 : height(g, x, z) + 0.02;
      pos.setY(i, y);
      const c = terrainColor(x, z, y);
      tintArray.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(tintArray, 3));
    geo.computeVertexNormals();
    const terrain = new T.Mesh(geo, land);
    terrain.receiveShadow = true;
    chunk.terrain = terrain;
    group.add(terrain);

    const buckets = new Map<T.BufferGeometry, Bucket>();
    const bucket = (
      geometry: T.BufferGeometry,
      mat: T.Material,
      shadow: boolean,
      item: Partial<Item> & { x: number; z: number },
    ) => {
      let b = buckets.get(geometry);
      if (!b) {
        b = { mat, items: [], shadow };
        buckets.set(geometry, b);
      }
      b.items.push({ s: 1, sy: 1, ry: 0, dy: 0, ...item });
    };

    // --- Trees, stumps, rocks and pearls from the chunk's deterministic list.
    const things = chunkThings(g, cx, cz);
    const stumpAt = (x: number, z: number, scale: number) =>
      bucket(flora.geo.stump, MAT.log, false, { x, z, s: scale, ry: hash01(x, z, 11) * 6.28, dy: -0.02 });
    for (const t of things) {
      const y = height(g, t.x, t.z);
      if (t.kind === "tree") {
        if (g.felled.includes(t.id)) {
          stumpAt(t.x, t.z, 0.9 + hash01(t.x, t.z, 12) * 0.2);
          continue;
        }
        const look = treeLook(t.x, t.z, y);
        const birch = biomeAt(t.x, t.z) === "birches";
        const table = birch ? flora.birches : flora.pines;
        bucket(table[look.snowy ? 1 : 0][look.variant], birch ? MAT.birch : MAT.pine, true, {
          x: t.x,
          z: t.z,
          s: look.scale,
          sy: look.scale,
          ry: look.turn,
          dy: -0.04,
        });
      } else if (t.kind === "stump") {
        stumpAt(t.x, t.z, 0.85 + hash01(t.x, t.z, 14) * 0.25);
      } else if (t.kind === "rock") {
        const snowy = coldAt(t.x, t.z) || y > 3.2;
        const variant = snowy ? 2 : hash01(t.x, t.z, 15) < 0.45 ? 1 : 0;
        bucket(flora.rocks[variant], MAT.solid, true, {
          x: t.x,
          z: t.z,
          s: 0.8 + hash01(t.x, t.z, 16) * 0.55,
          sy: 0.75 + hash01(t.x, t.z, 17) * 0.4,
          ry: hash01(t.x, t.z, 18) * 6.28,
          dy: -0.05,
        });
      } else {
        bucket(flora.geo.pearl, pearlMat, false, {
          x: t.x,
          z: t.z,
          s: 0.85 + hash01(t.x, t.z, 19) * 0.5,
          sy: 0.9,
          ry: hash01(t.x, t.z, 19) * 6.28,
          dy: -0.08,
        });
      }
    }

    // --- Ground cover: dense seeded clumps, snow-frosted variants and reeds
    // along the shoreline. Wild plants avoid the trodden paths.
    const COVER: Record<Biome, CoverKey[]> = {
      meadow: ["grass", "grass", "grass", "grass", "red", "blue", "white", "bush"],
      pines: ["grass", "grass", "shroom", "bush", "log", "grass"],
      birches: ["grass", "grass", "white", "blue", "shroom", "bush"],
      highland: ["grass", "grass", "grass", "grass", "white"],
    };
    const noise = (n: number) => {
      const v = Math.sin(n * 12.9898 + cx * 78.233 + cz * 37.719) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < 440; i++) {
      const px = (cx + noise(i)) * CHUNK;
      const pz = (cz + noise(i + 500.5)) * CHUNK;
      const y = height(g, px, pz);
      if (Math.hypot(px, pz) < g.radius + 14 || y < -0.55 || onPath(px, pz)) continue;
      const list = COVER[biomeAt(px, pz)];
      let kind: CoverKey = y < 0.15 ? "reed" : list[Math.floor(noise(i + 900) * list.length)];
      if (kind === "log" && noise(i + 1300) > 0.2) kind = "grass";
      const clump =
        kind === "grass" ? 4 : kind === "reed" ? 3 : kind === "shroom" ? 2 : kind === "bush" || kind === "log" ? 1 : 2;
      const frosty = coldAt(px, pz) || y > 2.7;
      for (let k = 0; k < clump; k++) {
        const r1 = hash01(px + k * 0.91, pz - k * 0.57, 31);
        const r2 = hash01(px - k * 0.43, pz + k * 1.17, 32);
        const x = px + (k ? (r1 - 0.5) * 0.62 + k * 0.17 : 0);
        const z = pz + (k ? (r2 - 0.5) * 0.62 - k * 0.13 : 0);
        const s = 0.78 + r2 * 0.48;
        const shorter = kind === "grass" && (i * 4 + k) % 3 === 0;
        const sy = s * (shorter ? 0.6 : 1);
        if (kind === "grass")
          bucket(flora.geo.grass, MAT.grass, false, { x, z, s: s * 0.95, sy: sy * 0.82, ry: r1 * 6.28, dy: -0.03 });
        else if (kind === "reed")
          bucket(flora.geo.reed, MAT.reed, false, { x, z, s: 0.85 + r1 * 0.35, sy: 0.8 + r2 * 0.4, ry: r1 * 6.28, dy: -0.06 });
        else if (kind === "shroom")
          bucket(flora.geo.shroom, MAT.shroom, false, { x, z, s, sy: s, ry: r1 * 6.28, dy: -0.02 });
        else if (kind === "log")
          bucket(flora.geo.log, MAT.log, false, { x, z, s: 0.85 + r1 * 0.35, sy: 0.9 + r2 * 0.2, ry: r1 * 6.28, dy: -0.03 });
        else if (kind === "bush") {
          const variant = frosty && hash01(px, pz, 33) > 0.25 ? 2 : hash01(px, pz, 34) < 0.5 ? 1 : 0;
          bucket(flora.bushes[variant], MAT.bush, false, { x, z, s: 0.85 + r1 * 0.45, sy: 0.85 + r2 * 0.4, ry: r1 * 6.28, dy: -0.04 });
        } else {
          const fg = kind === "red" ? flora.geo.red : kind === "blue" ? flora.geo.blue : flora.geo.white;
          bucket(fg, MAT.flower, false, { x, z, s: 0.9 + r1 * 0.45, sy: 0.85 + r2 * 0.45, ry: r1 * 6.28, dy: -0.02 });
        }
      }
    }

    // One shared InstancedMesh per (geometry, material) across all active chunks
    // keeps draw calls constant instead of multiplying them by the chunk count.
    for (const [geometry, b] of buckets)
      attachContribution(chunk, g, geometry, b.mat, b.shadow, b.items);
    return chunk;
  }

  const drop = (key: string) => {
    const chunk = chunks.get(key);
    if (!chunk) return;
    group.remove(chunk.terrain);
    chunk.terrain.geometry.dispose();
    for (const c of chunk.contributions) {
      const pool = c.pool;
      const mesh = pool.mesh!;
      const last = pool.entries[pool.entries.length - 1];
      if (last !== c) {
        const array = mesh.instanceMatrix.array as Float32Array;
        array.copyWithin(c.start * 16, last.start * 16, (last.start + last.count) * 16);
        last.start = c.start;
        pool.entries[pool.entries.indexOf(c)] = last;
      }
      pool.entries.pop();
      pool.count -= c.count;
      mesh.count = pool.count;
      mesh.visible = pool.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    chunks.delete(key);
  };

  return {
    group,
    update(g: Game, time: number) {
      clock.value = time;
      group.visible = g.layer === "surface";
      if (!group.visible) return;
      eye.value.set(g.x, g.z);
      water.position.x = g.x;
      water.position.z = g.z;
      const nextStamp = `${g.felled.length}:${g.felled.at(-1)}`;
      if (nextStamp !== stamp) {
        stamp = nextStamp;
        const now = new Set(g.felled);
        // Rebuild only the chunks that changed, within one frame, so nothing blinks.
        const changed = new Set(
          [...now, ...felled]
            .filter((id) => now.has(id) !== felled.has(id))
            .map((id) => id.split(",", 2).join(",")),
        );
        felled = now;
        for (const key of changed) {
          if (!chunks.has(key)) continue;
          const [x, z] = key.split(",").map(Number);
          drop(key);
          chunks.set(key, build(g, x, z));
        }
      }
      // Farthest ground the camera can show: grows with window width and hills.
      const eyeHeight = 11.5 + Math.max(0, height(g, g.x, g.z) - 0.5);
      const aspect = typeof window === "undefined" ? 2 : window.innerWidth / window.innerHeight;
      const seen = Math.min(58, eyeHeight * Math.hypot(1.07 * aspect, 1.71));
      // Objects dissolve only beyond the screen, and chunks load beyond that.
      fadeFrom.value = seen + 3;
      const load = seen + 11;
      const gap = (key: string) => {
        const [x, z] = key.split(",").map(Number);
        const dx = Math.max(x * CHUNK - g.x, 0, g.x - (x + 1) * CHUNK);
        const dz = Math.max(z * CHUNK - g.z, 0, g.z - (z + 1) * CHUNK);
        return Math.hypot(dx, dz);
      };
      const cx = Math.floor(g.x / CHUNK);
      const cz = Math.floor(g.z / CHUNK);
      const reach = Math.ceil(load / CHUNK);
      const missing: string[] = [];
      for (let i = -reach; i <= reach; i++)
        for (let j = -reach; j <= reach; j++) {
          const key = `${cx + i},${cz + j}`;
          if (!chunks.has(key) && gap(key) < load) missing.push(key);
        }
      missing.sort((p, q) => gap(p) - gap(q));
      // Anything that could be on screen is built at once, the rest one per frame.
      const urgent = missing.filter((key) => gap(key) < seen + 6).length;
      for (const key of missing.slice(0, Math.max(1, Math.min(urgent, 6)))) {
        const [x, z] = key.split(",").map(Number);
        chunks.set(key, build(g, x, z));
      }
      // A wide margin before unloading avoids rebuilding when walking back and forth.
      for (const key of [...chunks.keys()]) if (gap(key) > load + 10) drop(key);
    },
    dispose() {
      [...chunks.keys()].forEach(drop);
      for (const pool of pools.values()) {
        if (pool.mesh) {
          group.remove(pool.mesh);
          pool.mesh.dispose();
        }
      }
      pools.clear();
      group.remove(water);
      waterGeo.dispose();
      waterMat.dispose();
      land.dispose();
      pearlMat.dispose();
      for (const m of Object.values(MAT)) m.dispose();
      flora.dispose();
    },
  };
}