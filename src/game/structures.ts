import {
  FOE_SPAWNS,
  PORTALS,
  dist,
  height,
  walkable,
  type Game,
  type ResKey,
  type Structure,
  type StructureKind,
} from "./model";

export type BuildCost = Partial<Record<ResKey, number>>;
export const STRUCTURE_INFO: Record<
  StructureKind,
  { name: string; desc: string; cost: BuildCost; hp: number; radius: number }
> = {
  campfire: {
    name: "Костёр",
    desc: "Отдых рядом восстанавливает силы",
    cost: { wood: 3, stone: 2 },
    hp: 60,
    radius: 0.9,
  },
  chest: {
    name: "Сундук-хранилище",
    desc: "Защищённое место для припасов",
    cost: { wood: 5, stone: 1 },
    hp: 90,
    radius: 0.9,
  },
  workbench: {
    name: "Верстак",
    desc: "Станция ремесла 2 уровня",
    cost: { wood: 6, stone: 2 },
    hp: 80,
    radius: 1.0,
  },
  furnace: {
    name: "Печь",
    desc: "Плавит металл и готовит еду",
    cost: { stone: 10, wood: 3 },
    hp: 120,
    radius: 1.1,
  },
  bed: {
    name: "Кровать",
    desc: "Сон безопасно восстанавливает здоровье",
    cost: { wood: 4, fiber: 3 },
    hp: 50,
    radius: 1.0,
  },
  torch: {
    name: "Факел",
    desc: "Держит свет у лагеря",
    cost: { wood: 1, fiber: 1 },
    hp: 30,
    radius: 0.5,
  },
  floor: { name: "Пол", desc: "Настил 2×2", cost: { wood: 2 }, hp: 100, radius: 1 },
  door: { name: "Дверь", desc: "Открывается клавишей F", cost: { wood: 4 }, hp: 90, radius: 1 },
  roof: { name: "Крыша", desc: "Кровля 2×2", cost: { wood: 2, fiber: 1 }, hp: 80, radius: 1 },
  wall: {
    name: "Стена",
    desc: "Преграда для врагов и ветра",
    cost: { stone: 3, wood: 1 },
    hp: 140,
    radius: 0.7,
  },
};

function stock(g: Game, cost: BuildCost) {
  return Object.entries(cost).every(([k, n]) => {
    const key = k as ResKey;
    if (key === "wood") return g.wood >= (n ?? 0);
    if (key === "stone") return g.stone >= (n ?? 0);
    return g.bag[key] >= (n ?? 0);
  });
}
function spend(g: Game, cost: BuildCost, factor = 1) {
  for (const [k, n] of Object.entries(cost)) {
    const key = k as ResKey;
    const amount = Math.max(1, Math.round((n ?? 0) * factor));
    if (key === "wood") g.wood -= amount;
    else if (key === "stone") g.stone -= amount;
    else g.bag[key] -= amount;
  }
}
export const snap = (v: number) => Math.round(v * 2) / 2;

const FLAT = ["floor", "roof"];
const EDGE = ["wall", "door"];
/** Valheim-style snapping: floors and roofs fill 2×2 cells, walls sit on their edges. */
export function pieceAt(kind: StructureKind, x: number, z: number, rot = 0): Structure {
  const piece = { kind, rot, open: false, hp: STRUCTURE_INFO[kind].hp };
  if (!FLAT.includes(kind) && !EDGE.includes(kind)) return { ...piece, x: snap(x), z: snap(z) };
  const cx = Math.round(x / 2) * 2;
  const cz = Math.round(z / 2) * 2;
  if (FLAT.includes(kind)) return { ...piece, x: cx, z: cz };
  const [dx, dz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][rot % 4];
  return { ...piece, x: cx + dx, z: cz + dz };
}

export function canPlace(
  g: Game,
  kind: StructureKind,
  x: number,
  z: number,
  rot = 0,
): string | null {
  const at = pieceAt(kind, x, z, rot);
  ({ x, z } = at);
  const part = FLAT.includes(kind) || EDGE.includes(kind);
  if (g.layer !== "surface") return "Строить можно только на острове";
  if (height(g, x, z) < 0.25) return "Нужна сухая ровная земля";
  if (dist(g, { x, z }) > 7) return "Подойдите ближе";
  if (!part && !walkable(g, x, z)) return "Здесь уже что-то стоит";
  const group = (k: StructureKind) => (EDGE.includes(k) ? "edge" : FLAT.includes(k) ? k : "item");
  if (g.structures.some((s) => group(s.kind) === group(kind) && dist(s, at) < 0.9))
    return "Это место занято";
  if (EDGE.includes(kind) && dist(g, at) < 0.6) return "Отойдите от места стены";
  if (g.house && dist(g.house, { x, z }) < 1.8) return "Нельзя строить в доме";
  if (PORTALS.some((p) => p.layer === "surface" && dist(p, { x, z }) < 2.2))
    return "Переход должен остаться свободным";
  if (
    FOE_SPAWNS.some(
      (f) => f.layer === "surface" && dist(f, { x, z }) < 1.6,
    )
  )
    return "Здесь водятся враги";
  if (!stock(g, STRUCTURE_INFO[kind].cost)) return "Не хватает материалов";
  return null;
}

export function placeStructure(
  g: Game,
  kind: StructureKind,
  x?: number,
  z?: number,
  rot = 0,
): string {
  const px = snap(x ?? g.x + Math.sin(g.time) * 1.5);
  const pz = snap(z ?? g.z + Math.cos(g.time) * 1.5);
  const reason = canPlace(g, kind, px, pz, rot);
  if (reason) return reason;
  spend(g, STRUCTURE_INFO[kind].cost);
  g.structures.push(pieceAt(kind, px, pz, rot));
  return `${STRUCTURE_INFO[kind].name} установлен `;
}

export function nearestStructure(g: Game, range = 2.5): number {
  let best = -1;
  let bd = range;
  g.structures.forEach((s, i) => {
    const d = dist(g, s);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

export function repairStructure(g: Game, index: number): string {
  const s: Structure | undefined = g.structures[index];
  if (!s) return "Постройка не найдена";
  if (s.hp >= STRUCTURE_INFO[s.kind].hp) return "Постройка цела";
  spend(g, STRUCTURE_INFO[s.kind].cost, 0.5);
  s.hp = STRUCTURE_INFO[s.kind].hp;
  return `${STRUCTURE_INFO[s.kind].name} отремонтирован`;
}

export function demolishStructure(g: Game, index: number): string {
  const s: Structure | undefined = g.structures[index];
  if (!s) return "Постройка не найдена";
  const cost = STRUCTURE_INFO[s.kind].cost;
  for (const [k, n] of Object.entries(cost)) {
    const key = k as ResKey;
    const refund = Math.max(1, Math.floor((n ?? 0) / 2));
    if (key === "wood") g.wood += refund;
    else if (key === "stone") g.stone += refund;
    else g.bag[key] += refund;
  }
  g.structures.splice(index, 1);
  return `${STRUCTURE_INFO[s.kind].name} разобран • часть материалов возвращена`;
}
