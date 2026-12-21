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

export function canPlace(
  g: Game,
  kind: StructureKind,
  x: number,
  z: number,
): string | null {
  if (g.layer !== "surface") return "Строить можно только на острове";
  if (height(g, x, z) < 0.25) return "Нужна сухая ровная земля";
  if (dist(g, { x, z }) > 4.5) return "Подойдите ближе";
  if (!walkable(g, x, z)) return "Здесь уже что-то стоит";
  if (g.structures.some((s) => dist(s, { x, z }) < 1.2))
    return "Слишком близко к другой постройке";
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
): string {
  const px = snap(x ?? g.x + Math.sin(g.time) * 1.5);
  const pz = snap(z ?? g.z + Math.cos(g.time) * 1.5);
  const reason = canPlace(g, kind, px, pz);
  if (reason) return reason;
  spend(g, STRUCTURE_INFO[kind].cost);
  g.structures.push({ kind, x: px, z: pz, hp: STRUCTURE_INFO[kind].hp });
  return `${STRUCTURE_INFO[kind].name} установлен • ${px}, ${pz}`;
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
