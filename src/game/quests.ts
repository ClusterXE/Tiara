import type { Game, Layer } from "./model";

type Need = "wood" | "stone" | "iron" | "crystal";
export const QUESTS: {
  npc: string;
  layer: Layer;
  x: number;
  z: number;
  color: string;
  title: string;
  ask: string;
  thanks: string;
  cost: Partial<Record<Need, number>>;
}[] = [
  {
    npc: "Хранитель леса", layer: "surface", x: -3, z: 2, color: "#6fbf73",
    title: "Огонь для путников",
    ask: "Принеси дерево и камень для сторожевого костра.",
    thanks: "Костёр горит. Иди в Пещеру Эха, там ждёт кузнец. Держи два эликсира.",
    cost: { wood: 6, stone: 4 },
  },
  {
    npc: "Кузнец Брон", layer: "cave", x: 2, z: 3, color: "#d98a4b",
    title: "Ключ Титанов",
    ask: "Мне нужны руда и кристаллы, чтобы отлить ключ.",
    thanks: "Ключ готов. На пиках тебя ждёт дух Лира. Держи два эликсира.",
    cost: { iron: 4, crystal: 3 },
  },
  {
    npc: "Дух Лира", layer: "peaks", x: -2, z: 2, color: "#a9d8ff",
    title: "Покой архипелага",
    ask: "Одолей Владыку разлома и возвращайся ко мне.",
    thanks: "Владыка пал, и память Титанов свободна. Архипелаг спасён.",
    cost: {},
  },
];
export const ENDING = "Финал";

export const questDone = (g: Game, i: number) => g.unlocks.includes(`quest:${i}`);

/** Index of the quest giver within reach, or -1. */
export function nearNpc(g: Game) {
  return QUESTS.findIndex(
    (q) => q.layer === g.layer && Math.hypot(q.x - g.x, q.z - g.z) < 1.8,
  );
}

export function talk(g: Game, i: number): string {
  const q = QUESTS[i];
  const say = (text: string) => `${q.npc}: ${text}`;
  if (questDone(g, i)) return say("Спасибо тебе, странник.");
  if (i > 0 && !questDone(g, i - 1))
    return say(`Сначала помоги: ${QUESTS[i - 1].npc}.`);
  const have = (k: Need) => (k === "wood" ? g.wood : k === "stone" ? g.stone : g.bag[k]);
  const needs = Object.entries(q.cost) as [Need, number][];
  const last = i === QUESTS.length - 1;
  const ready = last
    ? g.foes.some((f) => f.kind === "warden" && f.hp <= 0)
    : needs.every(([k, n]) => have(k) >= n);
  if (!ready) return say(q.ask);
  for (const [k, n] of needs) {
    if (k === "wood") g.wood -= n;
    else if (k === "stone") g.stone -= n;
    else g.bag[k] -= n;
  }
  g.unlocks.push(`quest:${i}`);
  if (last) return `${ENDING}. ${say(q.thanks)}`;
  g.bag.elixir += 2;
  return say(q.thanks);
}
