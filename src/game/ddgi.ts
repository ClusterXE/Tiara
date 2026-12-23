import * as T from "three/webgpu";
import { float, normalWorld, positionWorld, smoothstep, texture3D, uniform, vec3, vec4 } from "three/tsl";
import { height, island, type Game } from "./model";
import { CHUNK, chunkThings } from "./wild";

// Dynamic diffuse GI: a probe grid around the hero, traced on the CPU against
// a proxy scene (terrain, tree crowns, rocks) and stored as L1 spherical harmonics.
const N = 16;
const LAYERS = 4;
const STEP = 2.5;
const RISE = 1.6;
const BASE = -0.3;
const RAYS = 32;
// CPU time allowed per frame: slow machines refresh fewer probes, not fewer frames.
const BUDGET_MS = 2.5;

const DIRS = Array.from({ length: RAYS }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / RAYS;
  const r = Math.sqrt(1 - y * y);
  return new T.Vector3(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r);
});

type Ball = { x: number; y: number; z: number; r: number; albedo: T.Color };

export function createDDGI(renderer: T.WebGPURenderer, scene: T.Scene) {
  const size = N * LAYERS * N;
  const sh = new Float32Array(size * 12);
  const owner: string[] = new Array(size).fill("");
  const maps = [0, 1, 2].map(() => {
    const map = new T.Data3DTexture(new Uint16Array(size * 4), N, LAYERS, N);
    map.type = T.HalfFloatType;
    map.minFilter = map.magFilter = T.LinearFilter;
    map.wrapS = map.wrapR = T.RepeatWrapping;
    map.needsUpdate = true;
    return map;
  });
  const center = uniform(new T.Vector2());
  const power = uniform(0);
  const uvw = vec3(
    positionWorld.x.add(normalWorld.x.mul(0.7)).div(STEP).add(0.5).div(N),
    positionWorld.y.add(normalWorld.y.mul(0.6)).sub(BASE).div(RISE).add(0.5).div(LAYERS),
    positionWorld.z.add(normalWorld.z.mul(0.7)).div(STEP).add(0.5).div(N),
  );
  const basis = vec4(normalWorld, float(1));
  const channel = (i: number) => texture3D(maps[i], uvw).level(float(0)).dot(basis).max(0);
  const fade = smoothstep(19, 14, positionWorld.xz.sub(center).length());
  const irradiance = vec3(channel(0), channel(1), channel(2)).mul(fade).mul(power);

  class ProbeLight extends T.Light {}
  class ProbeLightNode extends T.AnalyticLightNode<ProbeLight> {
    setup(builder: T.NodeBuilder) {
      const context = builder.context as unknown as { irradiance: { addAssign(n: unknown): void } };
      context.irradiance.addAssign(irradiance);
      return undefined;
    }
  }
  (ProbeLight as unknown as { registerNode(n: unknown): void }).registerNode(ProbeLightNode);
  const light = new ProbeLight();
  scene.add(light);

  const grass = new T.Color("#7f9f50");
  const sand = new T.Color("#bfb27a");
  const leaf = new T.Color("#3f6b4c");
  const stone = new T.Color("#858b8c");
  const balls = new Map<string, Ball[]>();
  let ballKey = "";
  const gather = (g: Game) => {
    const cx = Math.floor(g.x / CHUNK);
    const cz = Math.floor(g.z / CHUNK);
    const key = `${g.seed}:${cx},${cz}:${g.felled.length}`;
    if (key === ballKey) return;
    ballKey = key;
    balls.clear();
    const add = (x: number, z: number, tree: boolean) => {
      const cell = `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
      const list = balls.get(cell) ?? [];
      list.push({ x, z, y: height(g, x, z) + (tree ? 2 : 0.3), r: tree ? 1.1 : 0.6, albedo: tree ? leaf : stone });
      balls.set(cell, list);
    };
    // Home-island trees and rocks occlude and bounce light too.
    for (const s of island(g))
      if (s.kind === "tree" || s.kind === "rock") add(s.x, s.z, s.kind === "tree");
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        for (const t of chunkThings(g, cx + i, cz + j)) {
          if ((t.kind !== "tree" && t.kind !== "rock") || g.felled.includes(t.id)) continue;
          add(t.x, t.z, t.kind === "tree");
        }
  };
  const p = new T.Vector3();
  /** Marches a ray; returns the surface colour it hits, or null for open sky. */
  const trace = (g: Game, o: T.Vector3, d: T.Vector3) => {
    for (let t = 0.5; t < 14; t += 0.35 + t * 0.22) {
      p.copy(d).multiplyScalar(t).add(o);
      const ground = height(g, p.x, p.z);
      if (p.y < ground) return ground < 0.15 ? sand : grass;
      const near = balls.get(`${Math.floor(p.x / 4)},${Math.floor(p.z / 4)}`);
      const hit = near?.find((b) => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 + (p.z - b.z) ** 2 < b.r * b.r);
      if (hit) return hit.albedo;
    }
    return null;
  };
  const slot = (x: number, y: number, z: number) =>
    (((z % N) + N) % N) * LAYERS * N + y * N + (((x % N) + N) % N);

  const origin = new T.Vector3();
  const hitPoint = new T.Vector3();
  const toSun = new T.Vector3();
  const radiance = new T.Color();
  const acc = new Float32Array(12);
  let cursor = 0;
  const ray = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  return {
    update(g: Game, sun: T.DirectionalLight, sky: T.HemisphereLight) {
      const active = g.layer === "surface";
      power.value = active ? Math.PI : 0;
      if (!active) return;
      center.value.set(g.x, g.z);
      gather(g);
      toSun.copy(sun.position).sub(sun.target.position).normalize();
      const half = N / 2;
      const start = performance.now();
      for (let n = 0; n < 4 || (n < 64 && performance.now() - start < BUDGET_MS); n++, cursor = (cursor + 1) % size) {
        const ix = Math.round(g.x / STEP) - half + (cursor % N);
        const iz = Math.round(g.z / STEP) - half + Math.floor(cursor / (N * LAYERS));
        const iy = Math.floor(cursor / N) % LAYERS;
        const s = slot(ix, iy, iz);
        const id = `${ix},${iz}`;
        origin.set(ix * STEP, 0, iz * STEP);
        origin.y = Math.max(BASE + iy * RISE, height(g, origin.x, origin.z) + 0.3);
        acc.fill(0);
        // Turning the ray set each visit samples many more directions over time.
        const turn = Math.random() * Math.PI * 2;
        for (const base of DIRS) {
          const d = ray.copy(base).applyAxisAngle(up, turn);
          const albedo = trace(g, origin, d);
          if (!albedo) radiance.copy(sky.color).multiplyScalar(0.2 + 0.45 * Math.max(0, d.y) ** 0.5);
          else {
            hitPoint.copy(p).addScaledVector(d, -0.3);
            const lit = trace(g, hitPoint, toSun) ? 0 : Math.max(0.2, toSun.y);
            radiance.copy(sun.color).multiplyScalar((sun.intensity * lit) / Math.PI);
            // Second and later bounces come from what the probes already know.
            const b = slot(Math.round(hitPoint.x / STEP), Math.min(LAYERS - 1, Math.max(0, Math.round((hitPoint.y - BASE) / RISE))), Math.round(hitPoint.z / STEP)) * 12;
            radiance.r = (radiance.r + sh[b + 3]) * albedo.r;
            radiance.g = (radiance.g + sh[b + 7]) * albedo.g;
            radiance.b = (radiance.b + sh[b + 11]) * albedo.b;
          }
          [radiance.r, radiance.g, radiance.b].forEach((v, c) => {
            acc[c * 4] += (2 * v * d.x) / RAYS;
            acc[c * 4 + 1] += (2 * v * d.y) / RAYS;
            acc[c * 4 + 2] += (2 * v * d.z) / RAYS;
            acc[c * 4 + 3] += v / RAYS;
          });
        }
        // A slot taken over by a new world position must not keep old light.
        // Settled light is averaged slowly; a real change (dusk, felled tree) quickly.
        const change = Math.abs(acc[3] - sh[s * 12 + 3]) / (acc[3] + sh[s * 12 + 3] + 0.05);
        const blend = owner[s] !== id ? 1 : change > 0.3 ? 0.45 : 0.12;
        owner[s] = id;
        for (let k = 0; k < 12; k++) {
          sh[s * 12 + k] += (acc[k] - sh[s * 12 + k]) * blend;
          (maps[k >> 2].image.data as Uint16Array)[s * 4 + (k & 3)] = T.DataUtils.toHalfFloat(sh[s * 12 + k]);
        }
      }
      for (const map of maps) map.needsUpdate = true;
    },
    dispose() {
      scene.remove(light);
      for (const map of maps) map.dispose();
    },
  };
}
