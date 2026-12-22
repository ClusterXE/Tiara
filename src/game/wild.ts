import { height, type Game } from "./model";
import { onPath } from "./paths";

export const CHUNK = 16;
export type WildKind = "tree" | "rock" | "stump" | "pearl";
export type WildThing = { id: string; kind: WildKind; x: number; z: number };

const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
};

export type Biome = "meadow" | "pines" | "birches" | "highland";
export function biomeAt(x: number, z: number): Biome {
  const v = Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.019)) + Math.cos(z * 0.027 - x * 0.012);
  return v > 0.8 ? "pines" : v > -0.1 ? "meadow" : v > -1 ? "birches" : "highland";
}
const MIX: Record<Biome, [tree: number, stump: number, rock: number]> = {
  meadow: [0.1, 0.14, 0.18],
  pines: [0.75, 0.85, 0.9],
  birches: [0.55, 0.65, 0.7],
  highland: [0.12, 0.15, 0.7],
};

/** Deterministic objects of one chunk: forests on land, pearls on the seabed. */
export function chunkThings(g: Game, cx: number, cz: number): WildThing[] {
  const things: WildThing[] = [];
  let h = hash(`${g.seed}:${cx}:${cz}`);
  const rand = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 42; i++) {
    const x = (cx + rand()) * CHUNK;
    const z = (cz + rand()) * CHUNK;
    const roll = rand();
    if (Math.hypot(x, z) < g.radius + 14 || onPath(x, z)) continue;
    const y = height({ ...g, layer: "surface" }, x, z);
    const kind: WildKind | null =
      y < -1.2 ? (roll < 0.15 ? "pearl" : null)
      : y < 0.15 ? null
      : roll < MIX[biomeAt(x, z)][0] ? "tree"
      : roll < MIX[biomeAt(x, z)][1] ? "stump"
      : roll < MIX[biomeAt(x, z)][2] ? "rock" : null;
    if (kind) things.push({ id: `${cx},${cz},${i}`, kind, x, z });
  }
  return things;
}

export const swimming = (g: Game) => g.layer === "surface" && height(g, g.x, g.z) < -0.25;
export const heroY = (g: Game) =>
  swimming(g) ? Math.max(height(g, g.x, g.z), g.dive ? -1.9 : -0.9) : height(g, g.x, g.z);

export function wildNear(g: Game) {
  if (g.layer !== "surface") return null;
  const cx = Math.floor(g.x / CHUNK);
  const cz = Math.floor(g.z / CHUNK);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const t of chunkThings(g, cx + i, cz + j))
        if (Math.hypot(t.x - g.x, t.z - g.z) < 1.8 && !g.felled.includes(t.id)) return t;
  return null;
}

/** Chopping a tree leaves a stump that can be cleared afterwards. */
export function harvest(g: Game, t: WildThing) {
  if (t.kind === "pearl" && !g.dive) return "Жемчуг на дне • нырните (X)";
  g.felled.push(t.id);
  if (g.felled.length > 1200) g.felled.shift();
  if (t.kind === "tree") {
    g.wood += 3;
    return "+3 древесины • остался пень";
  }
  if (t.kind === "stump") {
    g.wood += 1;
    return "+1 древесина";
  }
  if (t.kind === "rock") {
    g.stone += 2;
    return "+2 камня";
  }
  g.bag.crystal += 1;
  return "Жемчужина глубин • +1 кристалл";
}
