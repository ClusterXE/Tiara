import { z } from "zod";
import { caveWall } from "./caves";
import { REGION, harvest, regionalFoes, swimming, wildNear } from "./wild";
import { nearNpc, talk } from "./quests";
import { BRAZIERS, allSolved, lightBrazier, nearBrazier, nearCache, openCache } from "./puzzles";
import { navDirection } from "./nav";

export const colors = [
  "#b12726",
  "#255b90",
  "#20806a",
  "#9255aa",
  "#b8862b",
  "#414b5c",
];
export const cloakNames = [
  "Алый",
  "Лазурный",
  "Изумрудный",
  "Аметистовый",
  "Золотой",
  "Сумрачный",
];

export const LAYER_IDS = [
  "surface",
  "cave",
  "tower1",
  "tower2",
  "rift",
  "swamp",
  "peaks",
] as const;
export type Layer = (typeof LAYER_IDS)[number];
export const LAYER_ORDER: Record<Layer, number> = {
  surface: 0,
  cave: 1,
  tower1: 2,
  tower2: 3,
  rift: 4,
  swamp: 5,
  peaks: 6,
};
export const LAYER_INFO: Record<
  Layer,
  {
    name: string;
    subtitle: string;
    radius: number;
    lore: string;
    sky: string;
  }
> = {
  surface: {
    name: "Чаща рассвета",
    subtitle: "Остров туманов",
    radius: 0,
    lore: "Покрытый лесом остров: здесь начинается путь, стоит дом и ждёт своего часа древний портал.",
    sky: "#b4e2e2",
  },
  cave: {
    name: "Пещера Эха",
    subtitle: "Подземелье · глубина 1",
    radius: 10.5,
    lore: "Своды из тёмного камня, светящиеся грибы и жилы руды. Здесь водятся гады и нетопыри.",
    sky: "#0b1622",
  },
  tower1: {
    name: "Башня Хранителей",
    subtitle: "1 этаж · Зал стражи",
    radius: 4.8,
    lore: "Каменный зал с лестницей наверх. Каменные служки охраняют древние сундуки.",
    sky: "#2a2030",
  },
  tower2: {
    name: "Башня Хранителей",
    subtitle: "2 этаж · Врата разлома",
    radius: 4.8,
    lore: "Вершина башни. Каменный страж стережёт спящий портал в иное измерение.",
    sky: "#241a3f",
  },
  rift: {
    name: "Сумеречный разлом",
    subtitle: "Иное измерение",
    radius: 11.5,
    lore: "Фиолетовое небо, парящие острова и кристаллы чистой эссенции. Здесь правит Владыка разлома.",
    sky: "#2a1445",
  },
  swamp: {
    name: "Зелёная топь",
    subtitle: "Болото · глубина 2",
    radius: 10,
    lore: "Застойные воды, смоляные лужи и ядовитые испарения. Вязкая грязь замедляет шаг, а без факела яд проникает в кровь.",
    sky: "#2f4638",
  },
  peaks: {
    name: "Хрустальные пики",
    subtitle: "Заснеженная вершина",
    radius: 9.4,
    lore: "Ледяной ветер срывается с вершин, а гладкий лёд уводит шаг вбок. В расщелинах блещут призмой и инеем.",
    sky: "#8fb7d6",
  },
};

export type Point = { x: number; z: number };
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export const SITE_KINDS = [
  "tree",
  "pine",
  "birch",
  "log",
  "bush",
  "herb",
  "reed",
  "mushroom",
  "glowcap",
  "rock",
  "ore",
  "crystal",
  "shard",
  "essence",
  "chest",
  "obelisk",
  "tar",
  "venomFlower",
  "iceCrystal",
  "prismShard",
] as const;
export type SiteKind = (typeof SITE_KINDS)[number];
export type Site = { x: number; z: number; kind: SiteKind; variant: number };
export type Sites = Site[];

export const SITE_INFO: Record<
  SiteKind,
  { label: string; color: string; action: "chop" | "mine" | "pick" | "chest" | "shrine" }
> = {
  tree: { label: "Древесина", color: "#2f9b62", action: "chop" },
  pine: { label: "Древесина", color: "#1f7a5c", action: "chop" },
  birch: { label: "Древесина", color: "#8fbf5a", action: "chop" },
  log: { label: "Древесина", color: "#9c6b45", action: "pick" },
  bush: { label: "Ягоды", color: "#e2556b", action: "pick" },
  herb: { label: "Волокно", color: "#c7dd6e", action: "pick" },
  reed: { label: "Волокно", color: "#9dc46a", action: "pick" },
  mushroom: { label: "Грибы", color: "#d9a066", action: "pick" },
  glowcap: { label: "Светогриб", color: "#5ff2d0", action: "pick" },
  rock: { label: "Камень", color: "#a9b2b8", action: "mine" },
  ore: { label: "Железная руда", color: "#e0a35c", action: "mine" },
  crystal: { label: "Кристалл", color: "#63dbe8", action: "mine" },
  shard: { label: "Осколок", color: "#d66bff", action: "mine" },
  essence: { label: "Эссенция", color: "#ff8ae2", action: "mine" },
  chest: { label: "Сундук", color: "#ffd166", action: "chest" },
  obelisk: { label: "Обелиск", color: "#9fe8ff", action: "shrine" },
  tar: { label: "Смола", color: "#6c4a2a", action: "pick" },
  venomFlower: { label: "Ядоцвет", color: "#b6e35a", action: "pick" },
  iceCrystal: { label: "Иней", color: "#bfe9ff", action: "mine" },
  prismShard: { label: "Призма", color: "#ffc2f5", action: "mine" },
};

export const FOE_KINDS = [
  "guardian",
  "boar",
  "wolf",
  "crawler",
  "bat",
  "sentinel",
  "golem",
  "wraith",
  "warden",
  "leech",
  "sprite",
] as const;
export type FoeKind = (typeof FOE_KINDS)[number];
export const FOE_INFO: Record<
  FoeKind,
  {
    name: string;
    hp: number;
    dmg: number;
    hardDmg: number;
    speed: number;
    aggro: number;
    range: number;
    behavior: "guardian" | "melee" | "charge" | "fly";
    lore: string;
  }
> = {
  guardian: {
    name: "Страж чащи",
    hp: 100,
    dmg: 10,
    hardDmg: 24,
    speed: 1.6,
    aggro: 5,
    range: 1.25,
    behavior: "guardian",
    lore: "Рогатый дух леса. Преследует чужака и не даёт пройти к сердцу острова.",
  },
  boar: {
    name: "Лесной вепрь",
    hp: 60,
    dmg: 14,
    hardDmg: 26,
    speed: 2.1,
    aggro: 6.5,
    range: 1.35,
    behavior: "charge",
    lore: "Вспыльчивый зверь. Разгоняется в атаку, если вы не успели отступить.",
  },
  wolf: {
    name: "Теневой волк",
    hp: 45,
    dmg: 9,
    hardDmg: 18,
    speed: 2.6,
    aggro: 7.5,
    range: 1.25,
    behavior: "melee",
    lore: "Быстрый хищник с ледяными глазами. Опасен в открытом поле.",
  },
  crawler: {
    name: "Пещерный гад",
    hp: 55,
    dmg: 12,
    hardDmg: 22,
    speed: 1.8,
    aggro: 6,
    range: 1.35,
    behavior: "melee",
    lore: "Многоногая тварь со светящимися глазами. Сторожит рудные жилы.",
  },
  bat: {
    name: "Пещерный нетопырь",
    hp: 30,
    dmg: 7,
    hardDmg: 13,
    speed: 2.4,
    aggro: 8,
    range: 1.3,
    behavior: "fly",
    lore: "Ночной летун. Кружится под сводами и атакует сверху.",
  },
  sentinel: {
    name: "Каменный служка",
    hp: 70,
    dmg: 12,
    hardDmg: 22,
    speed: 1.3,
    aggro: 3.8,
    range: 1.45,
    behavior: "melee",
    lore: "Оживлённый кусок стены. Просыпается, когда нарушитель подходит близко.",
  },
  golem: {
    name: "Каменный страж",
    hp: 160,
    dmg: 18,
    hardDmg: 32,
    speed: 1.15,
    aggro: 3.7,
    range: 1.7,
    behavior: "melee",
    lore: "Исполин с пылающим сердцем. Без его гибели портал в разлом спит.",
  },
  wraith: {
    name: "Сумеречная тень",
    hp: 75,
    dmg: 14,
    hardDmg: 24,
    speed: 2.0,
    aggro: 5.2,
    range: 1.35,
    behavior: "fly",
    lore: "Сгусток тьмы из разлома. Парит над землёй и не знает усталости.",
  },
  warden: {
    name: "Владыка разлома",
    hp: 260,
    dmg: 22,
    hardDmg: 38,
    speed: 1.55,
    aggro: 5.4,
    range: 1.85,
    behavior: "melee",
    lore: "Кристальный владыка иного измерения. Хранит тайну Титанов.",
  },
  leech: {
    name: "Болотная пиявка",
    hp: 65,
    dmg: 13,
    hardDmg: 24,
    speed: 1.7,
    aggro: 5.8,
    range: 1.3,
    behavior: "charge",
    lore: "Скользкий хищник топи. Отравляет укус, если рядом нет факела.",
  },
  sprite: {
    name: "Ледяной дух",
    hp: 48,
    dmg: 11,
    hardDmg: 20,
    speed: 2.2,
    aggro: 6.8,
    range: 1.3,
    behavior: "fly",
    lore: "Вихрь инея над пиками. Ветром сбивает с ног и мешает бегу.",
  },
};

export type FoeState = "approach" | "windup" | "strike" | "recover" | "stagger";
export type Foe = {
  kind: FoeKind;
  layer: Layer;
  x: number;
  z: number;
  hp: number;
  max: number;
  /** Current link of the attack chain: approach → windup → strike → recover. */
  state: FoeState;
  /** Seconds left in the current state. */
  timer: number;
};

export const FOE_SPAWNS: { kind: FoeKind; layer: Layer; x: number; z: number }[] = [
  { kind: "boar", layer: "surface", x: -5.5, z: -6.5 },
  { kind: "wolf", layer: "surface", x: 9.5, z: 2.5 },
  { kind: "boar", layer: "surface", x: 2.5, z: 10.5 },
  { kind: "crawler", layer: "cave", x: 4.3, z: -2.5 },
  { kind: "crawler", layer: "cave", x: -4.5, z: -3.2 },
  { kind: "bat", layer: "cave", x: 0.5, z: -6.8 },
  { kind: "bat", layer: "cave", x: -5.5, z: 1.5 },
  { kind: "sentinel", layer: "tower1", x: -2.0, z: -1.6 },
  { kind: "sentinel", layer: "tower1", x: 2.0, z: -1.6 },
  { kind: "golem", layer: "tower2", x: 0, z: -1.8 },
  { kind: "wraith", layer: "rift", x: 4.2, z: 0.6 },
  { kind: "wraith", layer: "rift", x: -4.2, z: -1.2 },
  { kind: "wraith", layer: "rift", x: 1.8, z: -4.4 },
  { kind: "warden", layer: "rift", x: 0, z: -6.8 },
  { kind: "leech", layer: "swamp", x: 4.2, z: -2.6 },
  { kind: "leech", layer: "swamp", x: -4.4, z: 1.8 },
  { kind: "sprite", layer: "peaks", x: 3.6, z: -2.8 },
  { kind: "sprite", layer: "peaks", x: -3.8, z: 2.4 },
];
export function makeFoes(): Foe[] {
  return FOE_SPAWNS.map((f) => ({
    ...f,
    hp: FOE_INFO[f.kind].hp,
    max: FOE_INFO[f.kind].hp,
    state: "approach" as FoeState,
    timer: 0,
  }));
}

export function isBoss(kind: FoeKind) {
  return kind === "golem" || kind === "warden";
}
/** 1 → 2 → 3 as a boss loses health; drives both its pattern and its visual. */
export function bossPhase(f: Pick<Foe, "kind" | "hp" | "max">) {
  if (!isBoss(f.kind)) return 0;
  const ratio = f.hp / f.max;
  return ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
}
export function foePattern(f: Pick<Foe, "kind" | "hp" | "max">) {
  const phase = bossPhase(f);
  const info = FOE_INFO[f.kind];
  return {
    phase,
    windup: phase === 3 ? 0.38 : phase === 2 ? 0.52 : isBoss(f.kind) ? 0.7 : 0.42,
    strike: 0.16,
    recover: phase >= 2 ? 0.42 : 0.58,
    speed: info.speed * (phase === 3 ? 1.3 : phase === 2 ? 1.15 : 1),
    damage: phase === 3 ? 1.5 : phase === 2 ? 1.25 : 1,
  };
}

export type Portal = {
  id: string;
  layer: Layer;
  x: number;
  z: number;
  to: Layer;
  arrive: Point;
  label: string;
  kind:
    | "cave"
    | "towerDoor"
    | "exit"
    | "stairsUp"
    | "stairsDown"
    | "riftGate"
    | "riftExit"
    | "swampGate"
    | "swampExit"
    | "peaksGate"
    | "peaksExit";
  needs?: "golem";
};
export const PORTALS: Portal[] = [
  {
    id: "cave-in",
    layer: "surface",
    x: -8,
    z: 5,
    to: "cave",
    arrive: { x: 0, z: 5.2 },
    label: "Войти в пещеру",
    kind: "cave",
  },
  {
    id: "tower-in",
    layer: "surface",
    x: 8,
    z: -8,
    to: "tower1",
    arrive: { x: 0, z: 2.1 },
    label: "Войти в башню",
    kind: "towerDoor",
  },
  {
    id: "cave-out",
    layer: "cave",
    x: 0,
    z: 7.6,
    to: "surface",
    arrive: { x: -8, z: 8.3 },
    label: "Выйти на поверхность",
    kind: "exit",
  },
  {
    id: "tower1-out",
    layer: "tower1",
    x: 0,
    z: 3.5,
    to: "surface",
    arrive: { x: 8, z: -4.9 },
    label: "Выйти из башни",
    kind: "exit",
  },
  {
    id: "tower1-up",
    layer: "tower1",
    x: 0,
    z: -3.4,
    to: "tower2",
    arrive: { x: 0, z: 2.4 },
    label: "Подняться на 2 этаж",
    kind: "stairsUp",
  },
  {
    id: "tower2-down",
    layer: "tower2",
    x: 0,
    z: 3.5,
    to: "tower1",
    arrive: { x: 0, z: -1.6 },
    label: "Спуститься на 1 этаж",
    kind: "stairsDown",
  },
  {
    id: "rift-gate",
    layer: "tower2",
    x: 0,
    z: -3.4,
    to: "rift",
    arrive: { x: 0, z: 5.6 },
    label: "Войти в разлом",
    kind: "riftGate",
    needs: "golem",
  },
  {
    id: "rift-out",
    layer: "rift",
    x: 0,
    z: 7.8,
    to: "tower2",
    arrive: { x: 0, z: 0.8 },
    label: "Покинуть разлом",
    kind: "riftExit",
  },
  {
    id: "swamp-in",
    layer: "surface",
    x: -12,
    z: 6,
    to: "swamp",
    arrive: { x: 0, z: 5.4 },
    label: "Войти в болото",
    kind: "swampGate",
  },
  {
    id: "swamp-out",
    layer: "swamp",
    x: 0,
    z: 8.2,
    to: "surface",
    arrive: { x: -12, z: 7.2 },
    label: "Выйти из болота",
    kind: "swampExit",
  },
  {
    id: "peaks-in",
    layer: "surface",
    x: 12,
    z: 6,
    to: "peaks",
    arrive: { x: 0, z: 5.1 },
    label: "Подняться на пики",
    kind: "peaksGate",
  },
  {
    id: "peaks-out",
    layer: "peaks",
    x: 0,
    z: 8,
    to: "surface",
    arrive: { x: 12, z: 7.1 },
    label: "Спуститься с пиков",
    kind: "peaksExit",
  },
];

export type ResKey =
  | "wood"
  | "stone"
  | "fiber"
  | "berry"
  | "mushroom"
  | "crystal"
  | "iron"
  | "essence"
  | "elixir"
  | "resin"
  | "venom"
  | "prism"
  | "frost";
export const RES_INFO: Record<ResKey, { name: string; color: string }> = {
  wood: { name: "Древесина", color: "#b07a45" },
  stone: { name: "Камень", color: "#a9b2b8" },
  fiber: { name: "Волокно", color: "#b9cf6a" },
  berry: { name: "Ягоды", color: "#e2556b" },
  mushroom: { name: "Грибы", color: "#d9a066" },
  crystal: { name: "Кристалл", color: "#63dbe8" },
  iron: { name: "Железо", color: "#9fb2c4" },
  essence: { name: "Эссенция", color: "#e27dff" },
  elixir: { name: "Эликсир", color: "#7ef0a0" },
  resin: { name: "Смола", color: "#7d5330" },
  venom: { name: "Яд", color: "#b6e35a" },
  prism: { name: "Призма", color: "#ffc2f5" },
  frost: { name: "Иней", color: "#bfe9ff" },
};

export type GearKey = "pick" | "blade" | "torch";
export type RecipeId =
  | "axe"
  | "pick"
  | "blade"
  | "torch"
  | "elixir"
  | "plank"
  | "rope"
  | "brick"
  | "workbench"
  | "furnace"
  | "alchemy"
  | "axeIron"
  | "pickSteel"
  | "bladeCrystal"
  | "leatherCoat"
  | "plateArmor"
  | "amulet"
  | "ring"
  | "soup"
  | "stew"
  | "bread"
  | "antidote"
  | "tonic"
  | "elixirStrong"
  | "torchResin"
  | "boots"
  | "cloakFrost"
  | "lantern"
  | "rune"
  | "mapScroll";
export type Station = "workbench" | "furnace" | "alchemy";
export type Recipe = {
  id: RecipeId;
  name: string;
  desc: string;
  cost: Partial<Record<ResKey, number>>;
  once: boolean;
  /** Display group in the bag; availability itself is driven by `need`. */
  station?: Station;
  /** Unlock id, or `layer:<id>` for biome-only knowledge. */
  need?: string;
};
export const RECIPES: Recipe[] = [
  {
    id: "axe",
    name: "Кремнёвый топор",
    desc: "Рубит чащу и открывает стройку. Урон в бою: 34.",
    cost: { wood: 2, stone: 2 },
    once: true,
  },
  {
    id: "pick",
    name: "Кирка",
    desc: "Добывает руду, кристаллы и эссенцию разлома.",
    cost: { wood: 3, stone: 3 },
    once: true,
  },
  {
    id: "blade",
    name: "Клинок стража",
    desc: "Кованый клинок из железа. Урон в бою: 52.",
    cost: { wood: 1, iron: 2 },
    once: true,
  },
  {
    id: "torch",
    name: "Факел",
    desc: "Освещает пещеры и залы башни. Придаёт уверенности.",
    cost: { wood: 1, fiber: 1 },
    once: true,
  },
  {
    id: "elixir",
    name: "Эликсир",
    desc: "Восстанавливает 45 здоровья. Расходуется по Q.",
    cost: { berry: 2, mushroom: 1 },
    once: false,
  },
  {
    id: "plank",
    name: "Обтёсанные брёвна",
    desc: "Заготовка для верстака и снаряжения.",
    cost: { wood: 4 },
    once: true,
    need: "axe",
  },
  {
    id: "rope",
    name: "Веревка",
    desc: "Крепкая плетёная верёвка для амулетов и плащей.",
    cost: { fiber: 5 },
    once: true,
    need: "axe",
  },
  {
    id: "brick",
    name: "Обожжённый кирпич",
    desc: "Материал для печи и лампы.",
    cost: { stone: 4, wood: 1 },
    once: true,
    need: "axe",
  },
  {
    id: "workbench",
    name: "Верстак",
    desc: "Размещается на базе и открывает ремесло 2 уровня.",
    cost: { wood: 6, stone: 2 },
    once: true,
    need: "plank",
  },
  {
    id: "furnace",
    name: "Печь",
    desc: "Размещается на базе: плавит металл и готовит еду.",
    cost: { stone: 10, wood: 3 },
    once: true,
    need: "brick",
    station: "workbench",
  },
  {
    id: "alchemy",
    name: "Алхимический стол",
    desc: "Размещается на базе и открывает зелья и руны.",
    cost: { wood: 6, crystal: 2, mushroom: 2 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "axeIron",
    name: "Железный топор",
    desc: "Топор 2 уровня. Урон в бою: 46.",
    cost: { wood: 2, iron: 4 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "pickSteel",
    name: "Стальная кирка",
    desc: "Кирка 2 уровня: +1 к руде, кристаллам, эссенции, инею и призмам.",
    cost: { wood: 2, iron: 5 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "bladeCrystal",
    name: "Кристальный клинок",
    desc: "Клинок 3 уровня. Урон в бою: 68.",
    cost: { iron: 3, crystal: 3 },
    once: true,
    need: "furnace",
    station: "furnace",
  },
  {
    id: "leatherCoat",
    name: "Смоляная куртка",
    desc: "Броня: получаемый урон снижен на 12%.",
    cost: { fiber: 6, resin: 2 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "plateArmor",
    name: "Латный панцирь",
    desc: "Тяжёлая броня: получаемый урон снижен на 24%.",
    cost: { iron: 8, stone: 4 },
    once: true,
    need: "furnace",
    station: "furnace",
  },
  {
    id: "amulet",
    name: "Амулет равновесия",
    desc: "Аксессуар: выносливость восстанавливается быстрее.",
    cost: { crystal: 3, essence: 2 },
    once: true,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "ring",
    name: "Призменное кольцо",
    desc: "Аксессуар разлома: удар наносит +8 урона.",
    cost: { prism: 2, iron: 2 },
    once: true,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "soup",
    name: "Грибной суп",
    desc: "Восстанавливает 18 здоровья.",
    cost: { berry: 2, mushroom: 1, fiber: 1 },
    once: false,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "stew",
    name: "Тушёное рагу",
    desc: "Восстанавливает 30 здоровья и 20 выносливости.",
    cost: { berry: 2, mushroom: 2, resin: 1 },
    once: false,
    need: "furnace",
    station: "furnace",
  },
  {
    id: "bread",
    name: "Хлеб из тростника",
    desc: "Сытость 3 минуты: выносливость восстанавливается вдвое быстрее.",
    cost: { fiber: 3, berry: 1 },
    once: false,
    need: "furnace",
    station: "furnace",
  },
  {
    id: "antidote",
    name: "Противоядие",
    desc: "Снимает отравление и даёт иммунитет на 2 минуты.",
    cost: { venom: 1, mushroom: 2 },
    once: false,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "tonic",
    name: "Ледяной тоник",
    desc: "Скорость движения +15% на 2 минуты.",
    cost: { berry: 2, frost: 1 },
    once: false,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "elixirStrong",
    name: "Сильный эликсир",
    desc: "Мгновенно восстанавливает 70 здоровья.",
    cost: { essence: 2, crystal: 2, mushroom: 2 },
    once: false,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "torchResin",
    name: "Смоляной факел",
    desc: "Факел 2 уровня: защищает от болотного яда.",
    cost: { resin: 3, fiber: 2 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
  {
    id: "boots",
    name: "Болотные сапоги",
    desc: "Снимает замедление в топи.",
    cost: { resin: 2, fiber: 4 },
    once: true,
    need: "plank",
  },
  {
    id: "cloakFrost",
    name: "Плащ из инея",
    desc: "Защищает от ветра пиков.",
    cost: { frost: 4, prism: 1 },
    once: true,
    need: "rope",
  },
  {
    id: "lantern",
    name: "Рудный фонарь",
    desc: "Держит свет ночью и в пещерах.",
    cost: { crystal: 2, iron: 2, resin: 1 },
    once: true,
    need: "furnace",
    station: "furnace",
  },
  {
    id: "rune",
    name: "Руна Титанов",
    desc: "Древняя руна: отмечает на карте все сундуки и обелиски слоя.",
    cost: { prism: 2, essence: 2 },
    once: true,
    need: "alchemy",
    station: "alchemy",
  },
  {
    id: "mapScroll",
    name: "Карта следопыта",
    desc: "Объекты открываются на карте с большего расстояния.",
    cost: { fiber: 4, crystal: 1 },
    once: true,
    need: "workbench",
    station: "workbench",
  },
];
export type BuildStage = {
  name: string;
  desc: string;
  wood: number;
  stone: number;
  fiber: number;
};
export const BUILD_STAGES: BuildStage[] = [
  {
    name: "Фундамент",
    desc: "Каменное основание, столбы и разметка будущего дома.",
    wood: 4,
    stone: 0,
    fiber: 0,
  },
  {
    name: "Стены и дверь",
    desc: "Сруб, оконные проёмы и крепкая входная дверь.",
    wood: 6,
    stone: 3,
    fiber: 0,
  },
  {
    name: "Кровля и очаг",
    desc: "Двускатная крыша, труба с дымом и тёплый очаг для отдыха.",
    wood: 5,
    stone: 4,
    fiber: 2,
  },
];

const point = {
  x: z.number().min(-1e6).max(1e6),
  z: z.number().min(-1e6).max(1e6),
};
const foeSchema = z.object({
  kind: z.enum(FOE_KINDS),
  layer: z.enum(LAYER_IDS),
  ...point,
  hp: z.number().min(0).max(1000),
  max: z.number().positive().max(1000),
  state: z
    .enum(["approach", "windup", "strike", "recover", "stagger"])
    .default("approach"),
  timer: z.number().nonnegative().max(10).default(0),
});

/** Transient combat timings. Stored as absolute game.time marks so that they
 * survive a save/load without needing their own migration layer. */
export type Combat = {
  dashUntil: number;
  dashX: number;
  dashZ: number;
  dashCool: number;
  guardUntil: number;
  parryUntil: number;
  guardCool: number;
  hurtAt: number;
  hurtDmg: number;
  hitAt: number;
  hitDmg: number;
};
export const emptyCombat = (): Combat => ({
  dashUntil: 0,
  dashX: 0,
  dashZ: 1,
  dashCool: 0,
  guardUntil: 0,
  parryUntil: 0,
  guardCool: 0,
  hurtAt: -10,
  hurtDmg: 0,
  hitAt: -10,
  hitDmg: 0,
});
const combatSchema = z.object({
  dashUntil: z.number().default(0),
  dashX: z.number().default(0),
  dashZ: z.number().default(1),
  dashCool: z.number().default(0),
  guardUntil: z.number().default(0),
  parryUntil: z.number().default(0),
  guardCool: z.number().default(0),
  hurtAt: z.number().default(-10),
  hurtDmg: z.number().default(0),
  hitAt: z.number().default(-10),
  hitDmg: z.number().default(0),
});

export const STRUCTURE_KINDS = [
  "campfire",
  "chest",
  "workbench",
  "furnace",
  "bed",
  "torch",
  "wall",
  "floor",
  "door",
  "roof",
] as const;
export type StructureKind = (typeof STRUCTURE_KINDS)[number];
export type Structure = {
  kind: StructureKind;
  x: number;
  z: number;
  rot: number;
  open: boolean;
  hp: number;
};
const structureSchema = z.object({
  kind: z.enum(STRUCTURE_KINDS),
  rot: z.number().int().min(0).max(3).default(0),
  open: z.boolean().default(false),
  ...point,
  hp: z.number().min(0).max(200),
});

export const snapshot = z.object({
  version: z.literal(1),
  id: z.uuid(),
  name: z.string().min(1).max(22),
  cloak: z.number().int().min(0).max(5),
  seed: z.string().min(1).max(32),
  hard: z.boolean(),
  radius: z.union([z.literal(18), z.literal(28)]),
  ...point,
  vx: z.number().default(0),
  vz: z.number().default(0),
  hp: z.number().min(0).max(100),
  energy: z.number().min(0).max(100),
  wood: z.number().int().nonnegative(),
  stone: z.number().int().nonnegative(),
  axe: z.boolean(),
  bag: z
    .object({
      fiber: z.number().int().nonnegative().default(0),
      berry: z.number().int().nonnegative().default(0),
      mushroom: z.number().int().nonnegative().default(0),
      crystal: z.number().int().nonnegative().default(0),
      iron: z.number().int().nonnegative().default(0),
      essence: z.number().int().nonnegative().default(0),
      elixir: z.number().int().nonnegative().default(0),
      resin: z.number().int().nonnegative().default(0),
      venom: z.number().int().nonnegative().default(0),
      prism: z.number().int().nonnegative().default(0),
      frost: z.number().int().nonnegative().default(0),
    })
    .default({
      fiber: 0,
      berry: 0,
      mushroom: 0,
      crystal: 0,
      iron: 0,
      essence: 0,
      elixir: 0,
      resin: 0,
      venom: 0,
      prism: 0,
      frost: 0,
    }),
  gear: z
    .object({
      pick: z.boolean().default(false),
      blade: z.boolean().default(false),
      torch: z.boolean().default(false),
    })
    .default({ pick: false, blade: false, torch: false }),
  house: z.object(point).nullable(),
  buildStage: z.number().int().min(0).max(3).default(0),
  taken: z.array(z.number().int()).max(2000),
  foe: z.object({ ...point, hp: z.number().min(0).max(100) }),
  foes: z.array(foeSchema).max(40).default([]),
  combat: combatSchema.default(emptyCombat()),
  unlocks: z.array(z.string()).max(120).default([]),
  visited: z.array(z.enum(LAYER_IDS)).default(["surface"]),
  discovered: z.array(z.number().int()).max(4000).default([]),
  buff: z
    .object({
      kind: z.string().max(24).default(""),
      until: z.number().default(0),
    })
    .default({ kind: "", until: 0 }),
  felled: z.array(z.string().max(24)).max(1200).default([]),
  dive: z.boolean().default(false),
  air: z.number().min(0).max(100).default(100),
  structures: z.array(structureSchema).max(100).default([]),
  layer: z.enum(LAYER_IDS).default("surface"),
  time: z.number().nonnegative(),
  date: z.number().int().positive(),
});
export type Game = z.infer<typeof snapshot>;

export function start(
  name: string,
  cloak: number,
  seed: string,
  hard: boolean,
  big: boolean,
): Game {
  return {
    version: 1,
    id: crypto.randomUUID(),
    name,
    cloak,
    seed,
    hard,
    radius: big ? 28 : 18,
    layer: "surface",
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    hp: 100,
    energy: 100,
    wood: 0,
    stone: 0,
    axe: false,
    bag: {
      fiber: 0,
      berry: 0,
      mushroom: 0,
      crystal: 0,
      iron: 0,
      essence: 0,
      elixir: 0,
      resin: 0,
      venom: 0,
      prism: 0,
      frost: 0,
    },
    gear: { pick: false, blade: false, torch: false },
    house: null,
    buildStage: 0,
    taken: [],
    foe: { x: 5, z: -4, hp: 100 },
    foes: makeFoes(),
    combat: emptyCombat(),
    unlocks: [],
    visited: ["surface"],
    discovered: [],
    buff: { kind: "", until: 0 },
    felled: [],
    dive: false,
    air: 100,
    structures: [],
    time: 0,
    date: Date.now(),
  };
}

export const HOUSE_COMPLETE = "Укрытие построено • отдых восстанавливает здоровье";
export const HOUSE_FOUNDATION = "Фундамент заложен • B — возвести стены";
export const HOUSE_WALLS = "Стены возведены • B — завершить кровлю";
export function houseStage(g: Game): number {
  if (!g.house) return 0;
  return g.buildStage === 0 ? 3 : g.buildStage;
}

export function random(seed: string) {
  let s = 17;
  for (const c of seed) s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0;
  return () =>
    ((s = (Math.imul(1664525, s) + 1013904223) | 0) >>> 0) / 4294967296;
}

export const layerRadius = (g: Game, layer: Layer = g.layer) =>
  layer === "surface" ? g.radius + 2.5 : LAYER_INFO[layer].radius;

export function height(g: Game, x: number, z: number) {
  if (g.layer !== "surface") {
    return 0.4 + 0.012 * Math.sin(x * 0.7 + z * 0.5);
  }
  const a = g.seed.charCodeAt(0);
  const r = Math.hypot(x, z);
  const home = (
    Math.min(
      0.55,
      (g.radius -
        Math.hypot(x, z) +
        Math.sin(x * 0.6 + a) +
        Math.cos(z * 0.8 + a)) *
        0.32,
    ) +
    0.13 * Math.sin(x * 0.6 + z * 0.4)
  );
  const t = Math.min(1, Math.max(0, (r - g.radius - 4) / 8));
  if (!t) return home;
  // Endless land beyond the strait: rolling hills give way to ridged mountains
  // and jagged peaks you can actually walk up. A low valley along the home
  // latitude keeps the strait open toward the sea.
  const base =
    1.6 * Math.sin(x * 0.045 + a) * Math.cos(z * 0.038 - a) +
    0.7 * Math.sin((x + z) * 0.11 + a) + 0.35 * Math.cos((x - z) * 0.23);
  const ridge = Math.pow(
    Math.max(0, Math.sin(x * 0.052 - a) * Math.sin(z * 0.043 + a * 0.7) - 0.12),
    1.35,
  );
  const crest = Math.max(
    0,
    Math.sin((x + z) * 0.037 + a * 0.4) * Math.sin((x - z) * 0.041 - a * 0.3),
  );
  const peaks = Math.max(
    0,
    Math.sin(x * 0.09 + a * 2) * Math.sin(z * 0.08 - a) - 0.35,
  );
  const valley = 0.12 + 0.88 * Math.min(1, Math.max(0, (Math.abs(z) - 2) / 16));
  const mountain = (ridge * 14 + ridge * crest * 9 + peaks * 3.4) * valley;
  return home * (1 - t) + (base + mountain) * t;
}
/** Home-island walkability, used by enemies and placement. */
export function walkable(g: Game, x: number, z: number) {
  if (g.layer !== "surface")
    return !(Math.abs(x) > 49 || Math.abs(z) > 49) && passable(g, x, z);
  return passable(g, x, z) && Math.hypot(x, z) < g.radius + 4 && height(g, x, z) > 0.04;
}
/** Where the hero may move: the surface is endless and water is swimmable. */
export function passable(g: Game, x: number, z: number) {
  if (g.layer === "surface") {
    if (caveWall(g, x, z)) return false;
    const blocked = g.structures?.some((s) => {
      if (s.hp <= 0 || s.kind === "floor" || s.kind === "roof" || s.open) return false;
      if (s.kind !== "wall" && s.kind !== "door")
        return Math.hypot(s.x - x, s.z - z) < 0.7;
      const along = s.rot % 2 ? z - s.z : x - s.x;
      const across = s.rot % 2 ? x - s.x : z - s.z;
      return Math.abs(along) < 1.05 && Math.abs(across) < 0.38;
    });
    if (blocked) return false;
    // The quick-built house is solid; a hero already inside (old saves) may leave.
    const h = g.house;
    const inside = (px: number, pz: number) =>
      !!h && Math.abs(px - h.x) < 1.45 && Math.abs(pz - h.z) < 1.35;
    if (g.buildStage >= 2 && inside(x, z) && !inside(g.x, g.z)) return false;
  }
  return g.layer === "surface" || Math.hypot(x, z) < layerRadius(g, g.layer) - 0.25;
}

export type Weather = "clear" | "rain" | "fog" | "wind";
const WEATHERS: Weather[] = ["clear", "rain", "fog", "wind"];
function weatherFor(seed: string, day: number): Weather {
  let h = 17;
  for (const c of seed) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  h = (Math.imul(h ^ day, 2654435761) | 0) >>> 0;
  return WEATHERS[h % WEATHERS.length];
}
/** Day starts at morning (t=0) so all legacy simulations stay unchanged. */
export function conditions(g: Game) {
  const phase = (((g.time % 240) + 60) % 240) / 240;
  const night = phase < 0.12 || phase > 0.84;
  const dayIndex = Math.floor(g.time / 180);
  const weather: Weather = dayIndex === 0 ? "clear" : weatherFor(g.seed, dayIndex);
  const hasLight =
    g.gear.torch ||
    g.unlocks.includes("torchResin") ||
    g.unlocks.includes("lantern");
  const lit = night && !hasLight;
  const speed =
    weather === "rain" ? 0.92 : weather === "fog" ? 0.96 : weather === "wind" && g.layer === "peaks" ? 0.94 : 1;
  const aggro =
    (lit ? 1.2 : 1) * (weather === "fog" ? 0.8 : 1);
  const damage = lit ? 1.15 : 1;
  return {
    phase,
    night,
    weather,
    lit,
    speed,
    aggro,
    damage,
    day: Math.floor(g.time / 240) + 1,
  };
}

const enc = (layer: Layer, i: number) => LAYER_ORDER[layer] * 1000 + i;

const SURFACE_START: Site[] = [
  { x: -1.8, z: 0, kind: "tree", variant: 0 },
  { x: 1.5, z: 1, kind: "rock", variant: 0 },
  { x: 0, z: -2, kind: "tree", variant: 1 },
  { x: 3.3, z: 2.9, kind: "bush", variant: 0 },
  { x: -3.8, z: 2.6, kind: "herb", variant: 0 },
  { x: 2.7, z: -3.5, kind: "mushroom", variant: 0 },
  { x: -3.2, z: -3.6, kind: "reed", variant: 0 },
  { x: 4.6, z: -1.4, kind: "log", variant: 0 },
  { x: -4.9, z: 0.2, kind: "pine", variant: 1 },
  { x: 0.9, z: 4.7, kind: "birch", variant: 0 },
  { x: 5.2, z: 4.9, kind: "ore", variant: 0 },
  { x: -2.2, z: 5.6, kind: "crystal", variant: 0 },
];

function surfaceKind(rand: () => number, sites: Site[]): SiteKind {
  const r = rand();
  if (r < 0.24) return "tree";
  if (r < 0.34) return "rock";
  if (r < 0.42) return "bush";
  if (r < 0.51) return "herb";
  if (r < 0.61) return "pine";
  if (r < 0.68) return "birch";
  if (r < 0.73) return "reed";
  if (r < 0.77) return "log";
  if (r < 0.825) return "mushroom";
  if (r < 0.88) return "ore";
  if (r < 0.93) return "crystal";
  if (r < 0.955) return "chest";
  return sites.some((s) => s.kind === "obelisk") ? "chest" : "obelisk";
}

export function island(g: Game) {
  const rand = random(g.seed);
  const surface: Game = g.layer === "surface" ? g : { ...g, layer: "surface" };
  const sites: Site[] = SURFACE_START.map((s) => ({ ...s }));
  const blocked: Point[] = [
    { x: -8, z: 5 },
    { x: 8, z: -8 },
    { x: 5, z: -4 },
    ...FOE_SPAWNS.filter((f) => f.layer === "surface").map((f) => ({
      x: f.x,
      z: f.z,
    })),
  ];
  for (let i = 0; i < g.radius * 11; i++) {
    const p = {
      x: (rand() * 2 - 1) * g.radius,
      z: (rand() * 2 - 1) * g.radius,
    };
    const kind = surfaceKind(rand, sites);
    const variant = Math.floor(rand() * 3);
    if (
      height(surface, p.x, p.z) > 0.25 &&
      Math.hypot(p.x, p.z) > 4 &&
      !blocked.some((b) => dist(p, b) < 2.6) &&
      !sites.some((s) => dist(p, s) < 1.55)
    )
      sites.push({ ...p, kind, variant });
  }
  return sites;
}

const TOWER1_SITES: Site[] = [
  { x: -2.7, z: 1.2, kind: "chest", variant: 0 },
  { x: 2.7, z: 1.2, kind: "crystal", variant: 1 },
  { x: -2.8, z: -1.0, kind: "glowcap", variant: 0 },
  { x: 2.8, z: -1.0, kind: "ore", variant: 2 },
];
const TOWER2_SITES: Site[] = [
  { x: -2.7, z: 1.3, kind: "chest", variant: 1 },
  { x: 2.7, z: 1.3, kind: "crystal", variant: 2 },
  { x: 2.8, z: -1.2, kind: "chest", variant: 2 },
];

function scatter(
  g: Game,
  layer: Layer,
  count: number,
  radius: number,
  kinds: [number, SiteKind][],
  minR = 0,
): Site[] {
  const rand = random(g.seed + ":" + layer);
  const sites: Site[] = [];
  const blocked = [
    ...PORTALS.filter((p) => p.layer === layer).map((p) => ({
      x: p.x,
      z: p.z,
      r: 2.5,
    })),
    ...FOE_SPAWNS.filter((f) => f.layer === layer).map((f) => ({
      x: f.x,
      z: f.z,
      r: 1.25,
    })),
  ];
  for (let tries = 0; tries < count * 16 && sites.length < count; tries++) {
    const ang = rand() * Math.PI * 2;
    const rr = minR + Math.sqrt(rand()) * (radius - minR);
    const p = { x: Math.cos(ang) * rr, z: Math.sin(ang) * rr };
    const roll = rand();
    const variant = Math.floor(rand() * 3);
    if (blocked.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < b.r)) continue;
    if (sites.some((s) => dist(s, p) < 1.75)) continue;
    let acc = 0;
    let kind: SiteKind = kinds[kinds.length - 1][1];
    for (const [w, k] of kinds) {
      acc += w;
      if (roll < acc) {
        kind = k;
        break;
      }
    }
    if (kind === "chest" && sites.filter((s) => s.kind === "chest").length >= 3)
      kind = "crystal";
    sites.push({ ...p, kind, variant });
  }
  return sites;
}

export function layerSites(g: Game, layer: Layer = g.layer): Sites {
  if (layer === "surface") return island(g);
  if (layer === "cave")
    return scatter(
      g,
      "cave",
      34,
      9.0,
      [
        [0.26, "crystal"],
        [0.3, "ore"],
        [0.17, "glowcap"],
        [0.1, "mushroom"],
        [0.11, "rock"],
        [0.06, "chest"],
      ],
      1.5,
    );
  if (layer === "tower1") return TOWER1_SITES.map((s) => ({ ...s }));
  if (layer === "tower2") return TOWER2_SITES.map((s) => ({ ...s }));
  if (layer === "rift")
    return scatter(
      g,
      "rift",
      36,
      9.8,
      [
        [0.32, "essence"],
        [0.36, "shard"],
        [0.14, "crystal"],
        [0.09, "glowcap"],
        [0.09, "chest"],
      ],
      1.8,
    );
  if (layer === "swamp")
    return scatter(
      g,
      "swamp",
      32,
      8.6,
      [
        [0.25, "tar"],
        [0.24, "venomFlower"],
        [0.17, "reed"],
        [0.13, "glowcap"],
        [0.11, "mushroom"],
        [0.1, "chest"],
      ],
      1.6,
    );
  return scatter(
    g,
    "peaks",
    30,
    8.1,
    [
      [0.28, "iceCrystal"],
      [0.27, "prismShard"],
      [0.19, "crystal"],
      [0.14, "rock"],
      [0.12, "chest"],
    ],
    1.5,
  );
}

export function takenKey(layer: Layer, i: number) {
  return enc(layer, i);
}
export function isTaken(g: Game, layer: Layer, i: number) {
  return g.taken.includes(enc(layer, i));
}

export function near(g: Game, s: Sites) {
  return s.findIndex(
    (p, i) => !g.taken.includes(enc(g.layer, i)) && dist(p, g) < 2.65,
  );
}
/** Fog of war: sites only become visible once the hero has walked near them. */
export function discover(g: Game, sites: Sites) {
  const range = g.unlocks.includes("mapScroll") ? 14 : 8;
  const rune = g.unlocks.includes("rune");
  for (let i = 0; i < sites.length; i++) {
    const { kind } = sites[i];
    const revealed = rune && (kind === "chest" || kind === "obelisk");
    if (!revealed && dist(g, sites[i]) > range) continue;
    const key = takenKey(g.layer, i);
    if (!g.discovered.includes(key)) g.discovered.push(key);
  }
  if (g.discovered.length > 4000)
    g.discovered.splice(0, g.discovered.length - 4000);
}
export function isDiscovered(g: Game, layer: Layer, i: number) {
  return g.discovered.includes(takenKey(layer, i));
}

export function nearestPortal(g: Game, range = 2.7): Portal | null {
  let best: Portal | null = null;
  let bd = range;
  for (const p of PORTALS) {
    if (p.layer !== g.layer) continue;
    const d = dist(p, g);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

export function golemDefeated(g: Game) {
  const golem = g.foes.find((f) => f.kind === "golem" && f.layer === "tower2");
  return !golem || golem.hp <= 0;
}
export function portalReady(g: Game, p: Portal) {
  return !p.needs || p.needs !== "golem" || golemDefeated(g);
}

export type Threat = {
  id: string;
  index: number;
  kind: FoeKind;
  name: string;
  x: number;
  z: number;
  hp: number;
  max: number;
  guardian: boolean;
};
export function threats(g: Game): Threat[] {
  const list: Threat[] = [];
  if (g.layer === "surface" && g.foe.hp > 0)
    list.push({
      id: "guardian",
      index: -1,
      kind: "guardian",
      name: FOE_INFO.guardian.name,
      x: g.foe.x,
      z: g.foe.z,
      hp: g.foe.hp,
      max: 100,
      guardian: true,
    });
  g.foes.forEach((f, i) => {
    if (f.layer === g.layer && f.hp > 0)
      list.push({
        id: "f" + i,
        index: i,
        kind: f.kind,
        name: FOE_INFO[f.kind].name,
        x: f.x,
        z: f.z,
        hp: f.hp,
        max: f.max,
        guardian: false,
      });
  });
  return list;
}

export function amount(g: Game, k: ResKey) {
  if (k === "wood") return g.wood;
  if (k === "stone") return g.stone;
  return g.bag[k];
}
function add(g: Game, k: ResKey, n: number) {
  if (k === "wood") g.wood += n;
  else if (k === "stone") g.stone += n;
  else g.bag[k] += n;
}
export function hasGear(g: Game, id: RecipeId) {
  if (id === "axe") return g.axe;
  if (id === "elixir") return false;
  if (id in g.gear) return g.gear[id as GearKey];
  return g.unlocks.includes(id);
}
/** Recipes unlock through progression: a prior item or a visited biome. */
export function recipeKnown(g: Game, r: Recipe) {
  if (!r.need) return true;
  if (r.need.startsWith("layer:"))
    return g.visited.includes(r.need.slice(6) as Layer);
  if (r.need === "axe" || r.need === "pick" || r.need === "blade" || r.need === "torch")
    return hasGear(g, r.need);
  return g.unlocks.includes(r.need);
}
export function canCraft(g: Game, id: RecipeId | string) {
  const r = RECIPES.find((x) => x.id === id);
  if (!r) return false;
  if (!recipeKnown(g, r)) return false;
  if (r.once && hasGear(g, r.id)) return false;
  return Object.entries(r.cost).every(
    ([k, n]) => amount(g, k as ResKey) >= (n || 0),
  );
}

const RECIPE_DONE: Record<RecipeId, string> = {
  axe: "Кремнёвый топор создан",
  pick: "Кирка создана",
  blade: "Клинок стража выкован",
  torch: "Факел зажжён",
  elixir: "Эликсир сварен • +1",
  plank: "Брёвна обтёсаны",
  rope: "Верёвка сплетена",
  brick: "Кирпич обожжён",
  workbench: "Верстак установлен на базе",
  furnace: "Печь установлена на базе",
  alchemy: "Алхимический стол установлен на базе",
  axeIron: "Железный топор создан",
  pickSteel: "Стальная кирка создана",
  bladeCrystal: "Кристальный клинок выкован",
  leatherCoat: "Смоляная куртка сшита",
  plateArmor: "Латный панцирь скован",
  amulet: "Амулет равновесия создан",
  ring: "Призменное кольцо создано",
  soup: "Грибной суп съеден • +18 HP",
  stew: "Рагу съедено • +30 HP, +20 сил",
  bread: "Хлеб съеден • сытость на 3 минуты",
  antidote: "Противоядие выпито • иммунитет на 2 минуты",
  tonic: "Тоник выпит • скорость +15% на 2 минуты",
  elixirStrong: "Сильный эликсир выпит • +70 HP",
  torchResin: "Смоляной факел зажжён",
  boots: "Болотные сапоги готовы",
  cloakFrost: "Плащ из инея готов",
  lantern: "Рудный фонарь зажжён",
  rune: "Руна Титанов расшифрована",
  mapScroll: "Карта следопыта составлена",
};

export function craft(g: Game, id: RecipeId | string): string {
  const r = RECIPES.find((x) => x.id === id);
  if (!r) return "Неизвестный рецепт";
  if (!recipeKnown(g, r)) return "Рецепт ещё не открыт";
  if (r.once && hasGear(g, r.id)) return `${r.name}: уже готово`;
  if (!canCraft(g, r.id)) return `Не хватает ресурсов для «${r.name}»`;
  for (const [k, n] of Object.entries(r.cost)) add(g, k as ResKey, -(n || 0));
  if (r.id === "axe") g.axe = true;
  else if (r.id === "elixir") g.bag.elixir += 1;
  else if (r.id in g.gear) g.gear[r.id as GearKey] = true;
  else if (r.once) g.unlocks.push(r.id);
  else if (r.id === "soup") g.hp = Math.min(100, g.hp + 18);
  else if (r.id === "stew") {
    g.hp = Math.min(100, g.hp + 30);
    g.energy = Math.min(100, g.energy + 20);
  } else if (r.id === "bread") g.buff = { kind: "satiety", until: g.time + 180 };
  else if (r.id === "antidote") g.buff = { kind: "immune", until: g.time + 120 };
  else if (r.id === "tonic") g.buff = { kind: "swift", until: g.time + 120 };
  else if (r.id === "elixirStrong") g.hp = Math.min(100, g.hp + 70);
  return RECIPE_DONE[r.id];
}
export function drinkElixir(g: Game): string {
  if (!g.hp) return "Нужно возродиться";
  if (g.bag.elixir <= 0) return "Нет эликсира • сварите его в сумке (I)";
  if (g.hp >= 99.5) return "Здоровье уже полное";
  g.bag.elixir -= 1;
  g.hp = Math.min(100, g.hp + 45);
  return "Эликсир выпит • +45 HP";
}

function costText(s: { wood: number; stone: number; fiber: number }) {
  const p: string[] = [];
  if (s.wood) p.push(`${s.wood} древесины`);
  if (s.stone) p.push(`${s.stone} камня`);
  if (s.fiber) p.push(`${s.fiber} волокна`);
  return p.join(", ");
}

function houseSpot(g: Game): Point {
  return { x: Math.round(g.x), z: Math.round(g.z) - 2 };
}
function canPlaceHouse(g: Game, p: Point) {
  if (height(g, p.x, p.z) < 0.25) return false;
  if (dist(p, { x: -8, z: 5 }) < 2.4 || dist(p, { x: 8, z: -8 }) < 3.2)
    return false;
  if (dist(p, { x: 5, z: -4 }) < 1.8) return false;
  return !FOE_SPAWNS.some(
    (f) => f.layer === "surface" && Math.hypot(f.x - p.x, f.z - p.z) < 1.8,
  );
}
export type BuildStatus = {
  stage: number;
  complete: boolean;
  next: BuildStage | null;
  ok: boolean;
  reason: string;
  near: boolean;
};
export function buildStatus(g: Game): BuildStatus {
  const stage = houseStage(g);
  if (stage >= 3)
    return {
      stage,
      complete: true,
      next: null,
      ok: false,
      reason: "Укрытие уже построено",
      near: true,
    };
  const next = BUILD_STAGES[stage];
  const near = stage === 0 || (!!g.house && dist(g, g.house) <= 4.5);
  let ok = true;
  let reason = "";
  if (!g.axe) {
    ok = false;
    reason = "Нужен топор";
  } else if (g.layer !== "surface") {
    ok = false;
    reason = "Строить можно только на острове";
  } else if (!near) {
    ok = false;
    reason = "Подойдите к дому";
  } else if (stage === 0 && !canPlaceHouse(g, houseSpot(g))) {
    ok = false;
    reason = "Здесь нельзя строить • найдите ровное место";
  } else if (
    g.wood < next.wood ||
    g.stone < next.stone ||
    g.bag.fiber < next.fiber
  ) {
    ok = false;
    reason = "Нужно " + costText(next);
  }
  return { stage, complete: false, next, ok, reason, near };
}
function build(g: Game): string {
  if (g.layer !== "surface") return "Строить можно только на острове";
  const stage = houseStage(g);
  if (stage >= 3) return "Укрытие уже построено";
  if (!g.axe) return "Нужен топор и 4 древесины";
  if (stage === 0) {
    const p = houseSpot(g);
    if (height(g, p.x, p.z) < 0.25) return "Стройте на суше";
    if (!canPlaceHouse(g, p)) return "Здесь нельзя строить";
    if (g.wood < 4) return "Нужен топор и 4 древесины";
    g.wood -= 4;
    g.house = p;
    g.buildStage = 1;
    return HOUSE_FOUNDATION;
  }
  const next = BUILD_STAGES[stage];
  if (g.house && dist(g, g.house) > 4.5) return "Подойдите к дому";
  if (
    g.wood < next.wood ||
    g.stone < next.stone ||
    g.bag.fiber < next.fiber
  )
    return "Нужно " + costText(next);
  g.wood -= next.wood;
  g.stone -= next.stone;
  g.bag.fiber -= next.fiber;
  g.buildStage = stage + 1;
  return g.buildStage >= 3 ? HOUSE_COMPLETE : HOUSE_WALLS;
}

function chestLoot(g: Game, idx: number): [string, Partial<Record<ResKey, number>>] {
  const roll =
    (idx * 7 + g.seed.split("").reduce((a, c) => a + c.charCodeAt(0), 0)) % 3;
  if (roll === 0) {
    add(g, "iron", 2);
    add(g, "berry", 2);
    return ["Сундук: +2 железной руды, +2 ягоды", {}];
  }
  if (roll === 1) {
    add(g, "crystal", 2);
    g.bag.elixir += 1;
    return ["Сундук: +2 кристалла, +1 эликсир", {}];
  }
  add(g, "fiber", 3);
  add(g, "mushroom", 2);
  add(g, "iron", 1);
  return ["Сундук: +3 волокна, +2 гриба, +1 железо", {}];
}

const PICK_BONUS: Partial<Record<SiteKind, ResKey>> = {
  ore: "iron",
  crystal: "crystal",
  shard: "crystal",
  essence: "essence",
  iceCrystal: "frost",
  prismShard: "prism",
};

function gather(g: Game, sites: Sites, idx: number): string {
  const site = sites[idx];
  const needsPick =
    site.kind === "ore" ||
    site.kind === "crystal" ||
    site.kind === "shard" ||
    site.kind === "essence" ||
    site.kind === "iceCrystal" ||
    site.kind === "prismShard";
  if (needsPick && !g.gear.pick)
    return "Нужна кирка • создайте её в сумке (I)";
  g.taken.push(enc(g.layer, idx));
  const found = loot(g, site, idx);
  const bonus = g.unlocks.includes("pickSteel")
    ? PICK_BONUS[site.kind]
    : undefined;
  if (!bonus) return found;
  add(g, bonus, 1);
  return `${found} • стальная кирка: ещё +1 (${RES_INFO[bonus].name.toLowerCase()})`;
}

function loot(g: Game, site: Site, idx: number): string {
  switch (site.kind) {
    case "tree":
    case "pine":
      add(g, "wood", 3);
      return "+3 древесины";
    case "birch":
      add(g, "wood", 2);
      add(g, "fiber", 1);
      return "+2 древесины, +1 волокно";
    case "log":
      add(g, "wood", 2);
      return "+2 древесины";
    case "rock":
      add(g, "stone", 2);
      return "+2 камня";
    case "ore":
      add(g, "iron", 2);
      return "+2 железной руды";
    case "crystal":
      add(g, "crystal", 2);
      return "+2 кристалла";
    case "shard":
      add(g, "crystal", 3);
      return "+3 кристалла";
    case "essence":
      add(g, "essence", 2);
      add(g, "crystal", 1);
      return "+2 эссенции, +1 кристалл";
    case "bush":
      add(g, "berry", 2);
      add(g, "fiber", 1);
      return "+2 ягоды, +1 волокно";
    case "herb":
    case "reed":
      add(g, "fiber", 2);
      return "+2 волокна";
    case "mushroom":
      add(g, "mushroom", 2);
      return "+2 гриба";
    case "glowcap":
      add(g, "mushroom", 3);
      return "+3 гриба";
    case "chest":
      return chestLoot(g, idx)[0];
    case "obelisk":
      g.hp = 100;
      g.energy = 100;
      add(g, "crystal", 1);
      return "Обелиск дарует силы • +1 кристалл";
    case "tar":
      add(g, "resin", 2);
      return "+2 смолы";
    case "venomFlower":
      add(g, "venom", 2);
      add(g, "fiber", 1);
      return "+2 яда, +1 волокно";
    case "iceCrystal":
      add(g, "frost", 2);
      return "+2 инея";
    case "prismShard":
      add(g, "prism", 2);
      add(g, "crystal", 1);
      return "+2 призмы, +1 кристалл";
  }
}

/** Boss rewards are derived from dead bosses, so old saves get them too. */
export const TROPHIES = [
  { boss: "golem", name: "Сердце стража", desc: "получаемый урон −10%" },
  { boss: "warden", name: "Печать Владыки", desc: "удар +10 урона" },
] as const;
export function hasTrophy(g: Game, boss: (typeof TROPHIES)[number]["boss"]) {
  return g.foes.some((f) => f.kind === boss && f.hp <= 0);
}

export function attackDamage(g: Game) {
  let base = g.unlocks.includes("bladeCrystal")
    ? 68
    : g.gear.blade
      ? 52
      : g.unlocks.includes("axeIron")
        ? 46
        : g.axe
          ? 34
          : 8;
  if (g.unlocks.includes("ring")) base += 8;
  if (hasTrophy(g, "warden")) base += 10;
  if (allSolved(g)) base += 5;
  return base;
}

type AttackTarget = { guardian: boolean; index: number; d: number };
function nearestFoe(g: Game, range = 2.9): AttackTarget | null {
  let target: AttackTarget | null = null;
  if (g.layer === "surface" && g.foe.hp > 0) {
    const d = dist(g, g.foe);
    if (d <= range) target = { guardian: true, index: -1, d };
  }
  g.foes.forEach((f, i) => {
    if (f.layer !== g.layer || f.hp <= 0) return;
    const d = dist(g, f);
    if (d <= range && (!target || d < target.d))
      target = { guardian: false, index: i, d };
  });
  return target;
}

function shove(g: Game, target: AttackTarget, force: number) {
  const foe = target.guardian ? g.foe : g.foes[target.index];
  const dx = foe.x - g.x;
  const dz = foe.z - g.z;
  const d = Math.hypot(dx, dz) || 1;
  const nx = foe.x + (dx / d) * force;
  const nz = foe.z + (dz / d) * force;
  if (g.layer === "surface" && target.guardian) {
    if (walkable(g, nx, nz)) {
      g.foe.x = nx;
      g.foe.z = nz;
    }
    return;
  }
  if (walkable(g, nx, nz)) {
    foe.x = nx;
    foe.z = nz;
  }
}

function landed(g: Game, target: AttackTarget, dmg: number, stagger: number, knock: number) {
  g.combat.hitAt = g.time;
  g.combat.hitDmg = Math.round(dmg);
  shove(g, target, knock);
  if (target.guardian) {
    g.foe.hp = Math.max(0, g.foe.hp - dmg);
    return g.foe.hp ? `Страж чащи • ${g.foe.hp} HP` : "Страж повержен";
  }
  const f = g.foes[target.index];
  f.hp = Math.max(0, f.hp - dmg);
  if (f.hp > 0) {
    f.state = "stagger";
    f.timer = stagger;
    return `${FOE_INFO[f.kind].name} • ${f.hp} HP`;
  }
  f.state = "stagger";
  f.timer = stagger;
  const name = FOE_INFO[f.kind].name;
  if (f.kind === "warden") return "Владыка разлома пал! Награда: Печать Владыки (удар +10)";
  if (f.kind === "golem") return "Каменный страж повержен • портал пробуждён";
  return `${name} повержен!`;
}

function finishNoTarget(g: Game) {
  if (g.layer === "surface" && g.foe.hp <= 0 && !threats(g).length)
    return "Страж повержен";
  return "Рядом нет врага";
}

function attack(g: Game): string {
  if (!g.hp) return "Нужно возродиться";
  const target = nearestFoe(g);
  if (!target) return finishNoTarget(g);
  if (g.energy < 12) return "Отдохните";
  g.energy -= 12;
  return landed(g, target, attackDamage(g), 0.28, 0.3);
}

/** Сумрачный рывок: короткий неуязвимый бросок, расходующий выносливость. */
export function dash(g: Game, x = 0, z = 0): string {
  if (!g.hp) return "Нужно возродиться";
  if (g.time < g.combat.dashCool) return "Рывок ещё восстанавливается";
  if (g.energy < 18) return "Не хватает сил для рывка";
  let dx = x;
  let dz = z;
  if (!dx && !dz) {
    dx = g.vx;
    dz = g.vz;
  }
  const len = Math.hypot(dx, dz);
  if (len < 0.001) {
    dx = 0;
    dz = 1;
  } else {
    dx /= len;
    dz /= len;
  }
  g.energy -= 18;
  g.combat.dashX = dx;
  g.combat.dashZ = dz;
  g.combat.dashUntil = g.time + 0.22;
  g.combat.dashCool = g.time + 1.05;
  g.vx = dx * 16;
  g.vz = dz * 16;
  return "Рывок!";
}

/** Блок на 0.55 с; первые 0.22 с — идеальный парир с контратакой. */
export function guard(g: Game): string {
  if (!g.hp) return "Нужно возродиться";
  if (g.time < g.combat.guardCool) return "Блок ещё восстанавливается";
  if (g.energy < 8) return "Не хватает сил для блока";
  g.energy -= 8;
  g.combat.guardUntil = g.time + 0.55;
  g.combat.parryUntil = g.time + 0.22;
  g.combat.guardCool = g.time + 0.9;
  return "Блок поднят";
}

/** Тяжёлый удар: длиннее замах, сильнее урон и отбрасывание. */
export function heavyAttack(g: Game): string {
  if (!g.hp) return "Нужно возродиться";
  const target = nearestFoe(g, 3.1);
  if (!target) return finishNoTarget(g);
  if (g.energy < 30) return "Не хватает сил для тяжёлого удара";
  g.energy -= 30;
  return landed(g, target, Math.round(attackDamage(g) * 2.1), 0.8, 1.1);
}

/** Насколько близко враг к удару: 0…1 для телеграфа в рендере. */
export function telegraph(f: Foe) {
  if (f.hp <= 0 || f.state !== "windup") return null;
  const pat = foePattern(f);
  return {
    p: 1 - Math.max(0, f.timer) / pat.windup,
    phase: pat.phase,
    boss: isBoss(f.kind),
  };
}

function hurtPlayer(g: Game, raw: number, source?: number): number {
  if (g.time < g.combat.dashUntil) return 0;
  if (g.time < g.combat.parryUntil) {
    g.energy = Math.min(100, g.energy + 12);
    if (source !== undefined && source >= 0) {
      const f = g.foes[source];
      if (f) {
        f.state = "stagger";
        f.timer = 0.75;
        shove(g, { guardian: false, index: source, d: 0 }, 0.9);
      }
    }
    g.combat.hurtAt = g.time;
    g.combat.hurtDmg = -1;
    return -1;
  }
  const blocked = g.time < g.combat.guardUntil;
  const armor = g.unlocks.includes("plateArmor")
    ? 0.76
    : g.unlocks.includes("leatherCoat")
      ? 0.88
      : 1;
  const heart = hasTrophy(g, "golem") ? 0.9 : 1;
  const dmg = (blocked ? raw * 0.25 : raw) * armor * heart;
  g.hp = Math.max(0, g.hp - dmg);
  if (blocked) g.energy = Math.max(0, g.energy - 4);
  g.combat.hurtAt = g.time;
  g.combat.hurtDmg = dmg;
  return dmg;
}

export function interact(g: Game): string {
  if (!g.hp) return "Нужно возродиться";
  const door = g.layer === "surface"
    ? g.structures.find((s) => s.kind === "door" && dist(g, s) < 1.6)
    : undefined;
  if (door) {
    door.open = !door.open;
    return door.open ? "Дверь открыта" : "Дверь закрыта";
  }
  const npc = nearNpc(g);
  if (npc >= 0) return talk(g, npc);
  const p = nearestPortal(g);
  if (!p) return "Рядом нет перехода";
  if (p.needs === "golem" && !golemDefeated(g))
    return "Портал спит • одолейте Каменного стража";
  g.layer = p.to;
  if (!g.visited.includes(p.to)) g.visited.push(p.to);
  g.x = p.arrive.x;
  g.z = p.arrive.z;
  g.vx = 0;
  g.vz = 0;
  g.combat.dashUntil = 0;
  g.combat.guardUntil = 0;
  g.combat.parryUntil = 0;
  return `Вы вошли: ${LAYER_INFO[p.to].name} • ${LAYER_INFO[p.to].subtitle}`;
}

/** A brazier takes the E key only when no resource is closer to the hero. */
export function brazierTarget(g: Game, sites: Sites) {
  const b = nearBrazier(g);
  const i = near(g, sites);
  return b >= 0 && i >= 0 && dist(g, sites[i]) < dist(g, BRAZIERS[b]) ? -1 : b;
}

export function act(g: Game, s: Sites, key: string) {
  if (key === "e") {
    if (!g.hp) return "Нужно возродиться";
    const sites = g.layer === "surface" ? s : layerSites(g, g.layer);
    const brazier = brazierTarget(g, sites);
    if (brazier >= 0) return lightBrazier(g, brazier);
    const wild = near(g, sites) < 0 ? wildNear(g) : null;
    if (wild) return harvest(g, wild);
    const cache = nearCache(g);
    if (cache >= 0 && near(g, sites) < 0) return openCache(g, cache);
    const i = near(g, sites);
    if (i < 0) return "Подойдите к дереву, камню или иному объекту";
    return gather(g, sites, i);
  }
  if (key === "c") return craft(g, "axe");
  if (key === "b") return build(g);
  if (key === " ") return attack(g);
  if (key === "f") return interact(g);
  if (key === "x") {
    if (!swimming(g)) return "Нырять можно только в воде";
    g.dive = !g.dive;
    return g.dive ? "Вы нырнули • следите за воздухом" : "Вы всплыли";
  }
  if (key === "q") return drinkElixir(g);
  if (key === "v") return dash(g);
  if (key === "g") return guard(g);
  if (key === "r") return heavyAttack(g);
  return "";
}

export function step(g: Game, dt: number, x: number, z: number, sprint = false) {
  if (!g.hp) {
    g.vx = 0;
    g.vz = 0;
    return;
  }
  const inputLen = Math.hypot(x, z);
  const cond = conditions(g);
  const buffActive = g.buff.kind !== "" && g.time < g.buff.until;
  const terrainSpeed =
    g.layer === "swamp" && !g.unlocks.includes("boots") ? 0.72 : 1;
  const maxSpeed =
    (sprint && g.energy > 1 ? 6.6 : 4.9) *
    cond.speed *
    terrainSpeed *
    (swimming(g) ? 0.6 : 1) *
    (buffActive && g.buff.kind === "swift" ? 1.15 : 1);
  if (g.time < g.combat.dashUntil) {
    g.vx = g.combat.dashX * 16;
    g.vz = g.combat.dashZ * 16;
  } else {
    const targetX = inputLen > 0 ? (x / inputLen) * maxSpeed : 0;
    const targetZ = inputLen > 0 ? (z / inputLen) * maxSpeed : 0;
    const rate = inputLen > 0 ? 7.5 : 5.2;
    const k = 1 - Math.exp(-rate * dt);
    g.vx += (targetX - g.vx) * k;
    g.vz += (targetZ - g.vz) * k;
    if (Math.abs(g.vx) < 0.004) g.vx = 0;
    if (Math.abs(g.vz) < 0.004) g.vz = 0;
  }
  const nx = g.x + g.vx * dt;
  const nz = g.z + g.vz * dt;
  if (passable(g, nx, nz)) {
    g.x = nx;
    g.z = nz;
  } else if (passable(g, nx, g.z)) {
    g.x = nx;
    g.vz = 0;
  } else if (passable(g, g.x, nz)) {
    g.z = nz;
    g.vx = 0;
  } else {
    g.vx = 0;
    g.vz = 0;
  }
  g.time += dt;
  if (!swimming(g)) g.dive = false;
  g.air = Math.min(100, Math.max(0, g.air + dt * (g.dive ? -6 : 30)));
  if (!g.air) g.hp = Math.max(0, g.hp - 8 * dt);
  if (g.buff.kind && g.time >= g.buff.until) g.buff = { kind: "", until: 0 };
  const regen =
    11 *
    (buffActive && g.buff.kind === "satiety" ? 2 : 1) *
    (g.unlocks.includes("amulet") ? 1.5 : 1);
  if (sprint && inputLen > 0) g.energy = Math.max(0, g.energy - dt * 9);
  else g.energy = Math.min(100, g.energy + dt * regen);

  if (g.layer === "swamp") {
    const safe =
      g.unlocks.includes("torchResin") ||
      g.gear.torch ||
      g.unlocks.includes("lantern") ||
      (buffActive && g.buff.kind === "immune");
    if (!safe) g.hp = Math.max(0, g.hp - dt * 3);
  }
  if (g.layer === "peaks" && !g.unlocks.includes("cloakFrost")) {
    g.vx += Math.sin(g.time * 1.7) * dt * 0.9;
  }

  if (g.layer === "surface" && g.hp > 0) spawnRegionalFoes(g);
  if (g.layer === "surface" && g.foe.hp && g.hp > 0) {
    const d = dist(g, g.foe);
    if (d < 5) {
      if (d > 1.25) {
        const fstep = dt * 1.6;
        const fx = g.foe.x + ((g.x - g.foe.x) * fstep) / d;
        const fz = g.foe.z + ((g.z - g.foe.z) * fstep) / d;
        if (height(g, fx, fz) > 0.04) {
          g.foe.x = fx;
          g.foe.z = fz;
        }
      } else hurtPlayer(g, dt * (g.hard ? 24 : 10) * cond.damage);
    }
  }

  g.foes.forEach((f, i) => {
    if (f.layer !== g.layer || f.hp <= 0 || g.hp <= 0) return;
    const info = FOE_INFO[f.kind];
    const pat = foePattern(f);
    const d = dist(g, f);
    if (d >= info.aggro * cond.aggro) {
      f.state = "approach";
      f.timer = 0;
      return;
    }
    f.timer = Math.max(0, f.timer - dt);
    if (f.state === "stagger") {
      if (f.timer <= 0) {
        f.state = "approach";
        f.timer = 0;
      }
      return;
    }
    if (f.timer <= 0) {
      if (f.state === "approach") {
        if (d <= info.range * 0.92) {
          f.state = "windup";
          f.timer = pat.windup;
        }
      } else if (f.state === "windup") {
        f.state = "strike";
        f.timer = pat.strike;
        if (d <= info.range + 0.25)
          hurtPlayer(
            g,
            (g.hard ? info.hardDmg : info.dmg) * pat.damage * cond.damage,
            i,
          );
      } else if (f.state === "strike") {
        f.state = "recover";
        f.timer = pat.recover;
      } else {
        f.state = "approach";
        f.timer = 0;
      }
    }
    // Windup, strike and recovery are rooted: the tell gives the player time
    // to dash, parry or step away.
    if (f.state !== "approach") return;
    if (d > info.range * 0.92) {
      const charging = info.behavior === "charge" && d > 1.7 && d < 5;
      const sp = pat.speed * (charging ? 1.75 : 1);
      const fx = f.x + ((g.x - f.x) * sp * dt) / (d || 1);
      const fz = f.z + ((g.z - f.z) * sp * dt) / (d || 1);
      const canWalk = walkable(g, fx, fz) ||
        (i >= FOE_SPAWNS.length && passable(g, fx, fz) && height(g, fx, fz) > -0.15);
      if (canWalk) {
        f.x = fx;
        f.z = fz;
      }
    }
  });

  if (g.layer === "surface" && g.house && dist(g.house, g) < 3) {
    const hs = houseStage(g);
    const rate = hs >= 3 ? 16 : hs === 2 ? 8 : 3;
    g.hp = Math.min(100, g.hp + dt * rate);
  }
}

const REGION_FOE_CAP = 6;
function spawnRegionalFoes(g: Game) {
  if (g.layer !== "surface" || g.hp <= 0) return;
  if (Math.hypot(g.x, g.z) <= g.radius + 16) return;
  const extra = g.foes.length - FOE_SPAWNS.length;
  if (extra < 0 || extra >= REGION_FOE_CAP) return;
  const cx = Math.floor(g.x / REGION);
  const cz = Math.floor(g.z / REGION);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      if (g.foes.length >= FOE_SPAWNS.length + REGION_FOE_CAP) return;
      for (const c of regionalFoes(g, cx + i, cz + j)) {
        if (g.foes.length >= FOE_SPAWNS.length + REGION_FOE_CAP) return;
        if (Math.hypot(c.x - g.x, c.z - g.z) < 9) continue;
        if (
          g.foes.some(
            (f) => f.layer === "surface" && Math.hypot(f.x - c.x, f.z - c.z) < 2.5,
          )
        )
          continue;
        const max = FOE_INFO[c.kind].hp;
        g.foes.push({
          kind: c.kind,
          layer: "surface",
          x: c.x,
          z: c.z,
          hp: max,
          max,
          state: "approach",
          timer: 0,
        });
      }
    }
}

export function respawn(g: Game) {
  g.layer = "surface";
  g.x = g.house?.x ?? 0;
  g.z = g.house?.z ?? 0;
  g.vx = 0;
  g.vz = 0;
  g.hp = 100;
  g.energy = 100;
  g.combat = emptyCombat();
  if (g.foes.length > FOE_SPAWNS.length) g.foes.length = FOE_SPAWNS.length;
  if (g.foe.hp > 0) {
    g.foe.x = 5;
    g.foe.z = -4;
  }
  for (const f of g.foes) {
    if (f.layer !== "surface" || f.hp <= 0) continue;
    const sp = FOE_SPAWNS.find((s) => s.layer === "surface" && s.kind === f.kind);
    if (sp) {
      f.x = sp.x;
      f.z = sp.z;
    }
  }
}

export function goal(g: Game) {
  if (!g.axe)
    return g.wood < 2 || g.stone < 2
      ? "Соберите 2 древесины и 2 камня"
      : "Создайте топор • C";
  if (!g.house)
    return g.wood < 4
      ? "Соберите 4 древесины"
      : "Постройте укрытие • B";
  if (g.foe.hp) return "Победите стража чащи • Пробел";
  const warden = g.foes.find((f) => f.kind === "warden");
  if (warden && warden.hp > 0)
    return "Остров освоен • Тайны ждут в пещере, башне и разломе";
  return "Остров освоен • Владыка разлома пал";
}
