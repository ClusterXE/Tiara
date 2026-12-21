import type { Game, Layer } from "./model";

type ResReward = "iron" | "venom" | "frost" | "prism" | "elixir";
export const PUZZLES: {
  layer: Layer;
  name: string;
  reward: Partial<Record<ResReward, number>>;
  text: string;
}[] = [
  { layer: "cave", name: "Жаровни Эха", reward: { iron: 4, elixir: 2 }, text: "+4 руды, +2 эликсира" },
  { layer: "swamp", name: "Болотные огни", reward: { venom: 4, elixir: 2 }, text: "+4 яда, +2 эликсира" },
  { layer: "peaks", name: "Маяки вершин", reward: { frost: 3, prism: 2 }, text: "+3 инея, +2 призмы" },
];
export const BRAZIERS = [
  { x: -3.5, z: -1 },
  { x: 0, z: -4 },
  { x: 3.5, z: -1 },
];
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];

export const puzzleAt = (layer: Layer) => PUZZLES.find((p) => p.layer === layer);
export const solved = (g: Game, layer: Layer) => g.unlocks.includes(`puzzle:${layer}`);
export const lit = (g: Game, i: number) =>
  solved(g, g.layer) || g.unlocks.includes(`lit:${g.layer}:${i}`);
export const allSolved = (g: Game) => PUZZLES.every((p) => solved(g, p.layer));

export function solution(g: Game, layer: Layer) {
  let h = 7;
  for (const c of g.seed + layer) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return ORDERS[h % ORDERS.length];
}

/** Index of the brazier within reach on the current layer, or -1. */
export function nearBrazier(g: Game) {
  if (!puzzleAt(g.layer)) return -1;
  return BRAZIERS.findIndex((b) => Math.hypot(b.x - g.x, b.z - g.z) < 1.6);
}

export function lightBrazier(g: Game, i: number): string {
  const puzzle = puzzleAt(g.layer);
  if (!puzzle) return "";
  if (solved(g, g.layer)) return `${puzzle.name}: тайна уже раскрыта`;
  if (lit(g, i)) return "Эта жаровня уже горит";
  const prefix = `lit:${g.layer}:`;
  const count = g.unlocks.filter((u) => u.startsWith(prefix)).length;
  const reset = () => {
    g.unlocks = g.unlocks.filter((u) => !u.startsWith(prefix));
  };
  if (solution(g, g.layer)[count] !== i) {
    reset();
    return "Неверный порядок • пламя погасло";
  }
  if (count < BRAZIERS.length - 1) {
    g.unlocks.push(prefix + i);
    return `Пламя занялось • ${count + 1} из ${BRAZIERS.length}`;
  }
  reset();
  g.unlocks.push(`puzzle:${g.layer}`);
  for (const [k, n] of Object.entries(puzzle.reward))
    g.bag[k as ResReward] += n;
  const all = allSolved(g) ? " • Огонь Титанов: удар +5" : "";
  return `${puzzle.name} раскрыты: ${puzzle.text}${all}`;
}

/** Three invisible caches on the surface, placed by the seed. */
export function caches(g: Game) {
  let h = 11;
  for (const c of g.seed) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return [0, 1, 2].map((i) => {
    const a = (h % 628) / 100 + (i * Math.PI * 2) / 3;
    const r = g.radius * 0.55;
    return { i, x: Math.cos(a) * r, z: Math.sin(a) * r };
  });
}
export const cacheOpened = (g: Game, i: number) => g.unlocks.includes(`cache:${i}`);
export function nearCache(g: Game) {
  if (g.layer !== "surface") return -1;
  const found = caches(g).find(
    (c) => !cacheOpened(g, c.i) && Math.hypot(c.x - g.x, c.z - g.z) < 1.6,
  );
  return found ? found.i : -1;
}
export function openCache(g: Game, i: number) {
  g.unlocks.push(`cache:${i}`);
  g.bag.iron += 2;
  g.bag.crystal += 1;
  g.bag.elixir += 1;
  return "Тайник найден: +2 руды, +1 кристалл, +1 эликсир";
}
