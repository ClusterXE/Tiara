import * as T from "three/webgpu";
import { height, type Game } from "./model";
import { windAtInto } from "./wind";
import { biomeAt } from "./wild";
import { onPath } from "./paths";

type Critter = { x: number; z: number; seed: number; reloc: number; placed: boolean; grow?: number };
type Habitat = {
  slot: number;
  rMin: number;
  rMax: number;
  biomes: string[] | null;
  x: number;
  z: number;
  reloc: number;
  placed: boolean;
  nextTry: number;
};

/** Deterministic 0..1 hash. Life never uses Math.random, so habitats and
 * activity windows replay identically for the same seed and time. */
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Small decorative life around the hero: butterflies over flower patches,
 * ant colonies in anthills, mice in burrows and streaks of moving air.
 * Every critter is tied to a seeded habitat; habitats are sparse, and the
 * animals only emerge during short, irregular activity windows. */
export function createLifeView() {
  const group = new T.Group();
  const dummy = new T.Object3D();
  const windScratch = { x: 0, z: 0, strength: 0 };
  const geos: T.BufferGeometry[] = [];
  const mats: T.Material[] = [];
  const keep = <G extends T.BufferGeometry>(g: G) => {
    geos.push(g);
    return g;
  };
  const swarm = (count: number, geo: T.BufferGeometry, color: string, opacity = 1) => {
    const mat = new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: opacity < 1, opacity });
    mats.push(mat);
    const mesh = new T.InstancedMesh(keep(geo), mat, count);
    mesh.frustumCulled = false;
    group.add(mesh);
    const list: Critter[] = Array.from({ length: count }, (_, i) => ({
      x: 0,
      z: 0,
      seed: i * 2.399 + 0.37,
      reloc: 0,
      placed: false,
    }));
    return { mesh, list };
  };
  const wing = keep(new T.CircleGeometry(0.11, 5).rotateX(-Math.PI / 2));
  const butterflies = swarm(5, wing.clone().scale(1.7, 1, 1), "#ffb84d");
  const whites = swarm(3, wing.clone().scale(1.5, 1, 1), "#e9f3ff");
  const hills = swarm(2, new T.ConeGeometry(0.45, 0.4, 9), "#8a6238");
  const burrows = swarm(3, new T.CircleGeometry(0.28, 10).rotateX(-Math.PI / 2), "#2a1c12");
  const ants = swarm(24, new T.BoxGeometry(0.09, 0.04, 0.05), "#2b1d18");
  const mice = swarm(3, new T.SphereGeometry(0.14, 7, 5).scale(1.6, 0.9, 0.9), "#9b8a7c");
  const streaks = swarm(
    36,
    new T.TorusGeometry(1.1, 0.012, 3, 14, 1.3)
      .rotateX(Math.PI / 2)
      .rotateY(Math.PI / 2 - 0.65)
      .translate(0, 0, -1.1),
    "#ffffff",
    0.22,
  );
  void wing;
  let last = 0;

  // Habitat slots: 0-1 anthills, 2-4 burrows, 5-6 flower patches.
  const hab = (slot: number, rMin: number, rMax: number, biomes: string[] | null = null): Habitat => ({
    slot,
    rMin,
    rMax,
    biomes,
    x: 0,
    z: 0,
    reloc: 0,
    placed: false,
    nextTry: 0,
  });
  const nests = [
    hab(0, 11, 28, ["meadow", "birches", "pines"]),
    hab(1, 12, 30, ["meadow", "birches", "pines"]),
  ];
  const burrowsH = [
    hab(2, 8, 24, ["meadow", "birches", "pines"]),
    hab(3, 9, 26, ["meadow", "birches", "pines"]),
    hab(4, 10, 28, ["highland", "birches", "meadow"]),
  ];
  const patches = [
    hab(5, 9, 24, ["meadow", "birches"]),
    hab(6, 10, 26, ["meadow", "birches"]),
  ];
  const colony = (i: number) => nests[i < 12 ? 0 : 1];
  const patchOf = (i: number, kind: "bf" | "white") =>
    kind === "bf" ? (i < 3 ? patches[0] : patches[1]) : patches[i % 2 === 0 ? 0 : 1];
  const mouseHome = (i: number) => burrowsH[i % burrowsH.length];

  /** Find a deterministic spot for a habitat in a ring around the hero.
   * Prefers the listed biomes first, then accepts any dry land off the paths. */
  const findSpot = (g: Game, h: Habitat, attempt: number) => {
    for (let round = 0; round < 2; round++) {
      const wantsBiome = round === 0 && h.biomes !== null;
      const tries = wantsBiome ? 16 : 10;
      for (let t = 0; t < tries; t++) {
        const k = h.slot * 17.31 + h.reloc * 31.77 + attempt * 7.19 + t * 3.17 + round * 101.3 + 4.2;
        const a = hash(k) * Math.PI * 2;
        const r = h.rMin + hash(k + 1.9) * (h.rMax - h.rMin);
        const x = g.x + Math.cos(a) * r;
        const z = g.z + Math.sin(a) * r;
        const y = height(g, x, z);
        if (y < 0.16 || onPath(x, z)) continue;
        if (wantsBiome && h.biomes && !h.biomes.includes(biomeAt(x, z))) continue;
        return { x, z };
      }
    }
    return null;
  };

  /** Keep a habitat near the hero; it only relocates once the hero has left
   * it well behind, and the new site is drawn from the deterministic hash. */
  const keepHabitat = (h: Habitat, g: Game, time: number, radius: number) => {
    const y = h.placed ? height(g, h.x, h.z) : -99;
    const far = !h.placed || Math.hypot(h.x - g.x, h.z - g.z) > radius || y < 0.14;
    if (!far) return h.placed;
    if (time < h.nextTry) return h.placed;
    h.reloc++;
    const spot = findSpot(g, h, 0);
    if (spot) {
      h.x = spot.x;
      h.z = spot.z;
      h.placed = true;
      h.nextTry = 0;
    } else {
      // No dry land in reach right now (e.g. swimming along the strait); retry shortly.
      h.placed = false;
      h.nextTry = time + 0.6;
    }
    return h.placed;
  };

  const seedCritter = (c: Critter, x: number, z: number) => {
    c.x = x;
    c.z = z;
    c.placed = true;
    c.grow = 0;
    c.reloc++;
  };

  const draw = (
    s: ReturnType<typeof swarm>,
    move: (c: Critter, i: number) => { x: number; y: number; z: number; yaw: number; flap?: number; sx?: number } | null,
  ) => {
    s.list.forEach((c, i) => {
      const p = move(c, i);
      const sc = p ? p.sx ?? 1 : 0;
      // Critters grow in and shrink away instead of blinking.
      c.grow = Math.min(1, Math.max(0, (c.grow ?? 0) + (p ? 0.025 : -0.05)));
      const k = sc * c.grow;
      dummy.scale.set(k, k, k * (p?.flap ?? 1));
      if (p) {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.yaw, 0);
      }
      dummy.updateMatrix();
      s.mesh.setMatrixAt(i, dummy.matrix);
    });
    s.mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    update(g: Game, time: number) {
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      group.visible = g.layer === "surface";
      if (!group.visible) return;
      const land = (x: number, z: number) => height(g, x, z);

      for (const n of nests) keepHabitat(n, g, time, 48);
      for (const b of burrowsH) keepHabitat(b, g, time, 42);
      for (const p of patches) keepHabitat(p, g, time, 40);

      // --- Butterflies and whites: each flutter around its own flower patch.
      const fly = (s: typeof butterflies, kind: "bf" | "white") =>
        draw(s, (c, i) => {
          const p = patchOf(i, kind);
          if (!p.placed) return null;
          // Emerge only in irregular, seeded activity windows.
          const awake = Math.sin(time * 0.14 + c.seed * 4.3 + (kind === "bf" ? 0.4 : 1.9)) > 0.12;
          if (!awake) {
            c.placed = false;
            return null;
          }
          if (!c.placed) seedCritter(c, p.x + (hash(c.seed + 1.3) - 0.5) * 2.4, p.z + (hash(c.seed + 2.7) - 0.5) * 2.4);
          const lw = windAtInto(time, c.x, c.z, windScratch);
          const dx = Math.sin(time * 0.9 + c.seed) * 0.9 + Math.cos(time * 0.31 + c.seed * 1.7) * 0.35 + lw.x * 1.1;
          const dz = Math.cos(time * 0.7 + c.seed * 2) * 0.9 + Math.sin(time * 0.43 + c.seed * 2.3) * 0.35 + lw.z * 1.1;
          c.x += dx * dt;
          c.z += dz * dt;
          // Stay with the patch: drift back when straying or over water.
          const ax = p.x - c.x;
          const az = p.z - c.z;
          const away = Math.hypot(ax, az);
          if (away > 3.4 || land(c.x, c.z) < 0.12) {
            const k = Math.max(0.01, away) > 3.4 ? 1.6 : 2.4;
            const nx = c.x + ax * k * dt;
            const nz = c.z + az * k * dt;
            if (land(nx, nz) > 0.12) {
              c.x = nx;
              c.z = nz;
            }
          }
          const y = land(c.x, c.z);
          if (y < 0.1) return null;
          const speed = Math.hypot(dx, dz);
          return {
            x: c.x,
            z: c.z,
            y: y + 0.86 + 0.34 * Math.sin(time * 2.2 + c.seed),
            yaw: speed > 0.05 ? Math.atan2(dx, dz) : c.seed + time * 0.4,
            flap: 0.25 + Math.abs(Math.sin(time * 14 + c.seed)),
          };
        });
      fly(butterflies, "bf");
      fly(whites, "white");

      // --- Ant colonies: hills stay put, workers march out from their own hill.
      draw(ants, (_, i) => {
        const n = colony(i);
        if (!n.placed) return null;
        // Colonies rest in cycles; workers stream out when the colony is busy.
        const busy = Math.sin(time * 0.11 + n.slot * 2.1 + 0.8) > -0.25;
        if (!busy) return null;
        const j = i % 12;
        const a = time * 0.35 + j * 0.16 + n.slot * 2.4;
        const reach = 0.45 + 0.85 * (0.5 + 0.5 * Math.sin(a * 0.7 + j));
        const x = n.x + Math.cos(a) * reach;
        const z = n.z + Math.sin(a * 2 + j * 0.4) * 0.5 * reach;
        const y = land(x, z);
        const yaw = -Math.atan2(Math.cos(a * 2) * 1.1, -Math.sin(a) * 1.3);
        return y < 0.1 ? null : { x, z, y: y + 0.05, yaw, sx: j % 3 === 0 ? 0.85 : 1 };
      });
      draw(hills, (_, i) => {
        const n = nests[i];
        if (!n.placed) return null;
        const y = land(n.x, n.z);
        return y < 0.1 ? null : { x: n.x, z: n.z, y: y + 0.2, yaw: 0 };
      });

      // --- Burrows and their mice: each mouse belongs to one burrow.
      draw(burrows, (_, i) => {
        const b = burrowsH[i];
        if (!b.placed) return null;
        const y = land(b.x, b.z);
        return y < 0.1 ? null : { x: b.x, z: b.z, y: y + 0.055, yaw: 0, sx: 0.9 + hash(b.slot + 7.1) * 0.25 };
      });
      draw(mice, (c, i) => {
        const home = mouseHome(i);
        if (!home.placed) return null;
        // Mice stay underground most of the time and pop out only now and then.
        const out = Math.sin(time * 0.13 + c.seed * 7.3 + 2.4) > 0.58;
        if (!out) {
          c.placed = false;
          c.x = home.x;
          c.z = home.z;
          return null;
        }
        if (!c.placed || Math.hypot(c.x - home.x, c.z - home.z) > 6) {
          c.x = home.x + (hash(c.seed + 4.1) - 0.5) * 0.6;
          c.z = home.z + (hash(c.seed + 8.3) - 0.5) * 0.6;
          c.placed = true;
        }
        const d = Math.hypot(c.x - g.x, c.z - g.z);
        const scared = d < 4.2;
        const hx = home.x - c.x;
        const hz = home.z - c.z;
        const homing = Math.hypot(hx, hz) > 4.6;
        let yaw: number;
        let speed: number;
        if (scared) {
          yaw = Math.atan2(-(c.z - g.z), c.x - g.x);
          speed = 5;
        } else if (homing) {
          yaw = Math.atan2(hz, hx);
          speed = 2.2;
        } else {
          yaw = c.seed + Math.sin(time * 0.6 + c.seed) * 2;
          speed = Math.sin(time * 1.7 + c.seed) > 0.4 ? 1.4 : 0;
        }
        const nx = c.x + Math.cos(yaw) * speed * dt;
        const nz = c.z - Math.sin(yaw) * speed * dt;
        if (land(nx, nz) > 0.12) {
          c.x = nx;
          c.z = nz;
        }
        const y = land(c.x, c.z);
        return y < 0.1 ? null : { x: c.x, z: c.z, y: y + 0.12, yaw, sx: Math.hypot(c.x - home.x, c.z - home.z) < 0.35 ? 0.7 : 1 };
      });

      // --- Wind streaks are born in gusty patches and follow the *local* wind,
      // so they drift through windy corridors and fade over calm ground.
      draw(streaks, (c, i) => {
        if (!c.placed || Math.hypot(c.x - g.x, c.z - g.z) > 26) {
          c.reloc++;
          const k = i * 5.37 + c.reloc * 13.91 + 2.3;
          const a = hash(k) * Math.PI * 2;
          const r = 2.5 + hash(k + 1.4) * 20;
          c.x = g.x + Math.cos(a) * r;
          c.z = g.z + Math.sin(a) * r;
          c.placed = true;
        }
        const here = windAtInto(time, c.x, c.z, windScratch);
        if (here.strength < 0.22) return null;
        // Fade in and out by stretching, more of them during gusts.
        const life = Math.sin(time * 1.3 + c.seed);
        if (life < 0.3) return null;
        c.x += here.x * 9 * dt;
        c.z += here.z * 9 * dt;
        return {
          x: c.x,
          z: c.z,
          y: Math.max(0, land(c.x, c.z)) + 1.2 + (c.seed % 2.5) + 0.2 * Math.sin(time * 3 + c.seed),
          yaw: -Math.atan2(here.z, here.x),
          sx: Math.min(1.4, 0.55 + here.strength * 0.9),
        };
      });
    },
    dispose() {
      for (const m of group.children) if (m instanceof T.InstancedMesh) m.dispose();
      group.clear();
      for (const geo of geos) geo.dispose();
      for (const mat of mats) mat.dispose();
    },
  };
}
