import { expect, it } from "vitest";
import {
  act,
  buildStatus,
  canCraft,
  craft,
  drinkElixir,
  goal,
  houseStage,
  interact,
  isTaken,
  island,
  layerSites,
  LAYER_IDS,
  PORTALS,
  portalReady,
  respawn,
  snapshot,
  start,
  step,
  threats,
  walkable,
  HOUSE_COMPLETE,
  HOUSE_FOUNDATION,
  HOUSE_WALLS,
} from "../src/game/model";

const make = () => start("Эйра", 0, "8724", false, true);

it("legacy v1 saves get defaults and a finished house stays finished", () => {
  const raw: Record<string, unknown> = JSON.parse(JSON.stringify(make()));
  delete raw.buildStage;
  delete raw.layer;
  delete raw.foes;
  delete raw.gear;
  delete raw.vx;
  delete raw.vz;
  raw.house = { x: 0, z: -2 };
  delete (raw.bag as Record<string, unknown>).elixir;
  const old = snapshot.parse(raw);
  expect(old.layer).toBe("surface");
  expect(old.buildStage).toBe(0);
  expect(old.foes).toEqual([]);
  expect(old.gear).toEqual({ pick: false, blade: false, torch: false });
  expect(old.bag.elixir).toBe(0);
  expect(houseStage(old)).toBe(3);
  expect(snapshot.safeParse({ ...raw, version: 2 }).success).toBe(false);
});

it("every layer generates deterministic, separate sites", () => {
  const g = make();
  for (const layer of LAYER_IDS) {
    const sites = layerSites(g, layer);
    expect(sites.length).toBeGreaterThan(0);
    expect(layerSites(g, layer)).toEqual(sites);
  }
  expect(layerSites(g, "cave").length).toBe(34);
  expect(layerSites(g, "rift").length).toBe(36);
  expect(layerSites(g, "tower1").length).toBe(4);
  expect(layerSites(g, "tower2").length).toBe(3);
});

it("crafting, gear, elixirs and layer-keyed gathering", () => {
  const g = make();
  expect(craft(g, "axe")).toContain("Не хватает");
  g.wood = 2;
  g.stone = 2;
  expect(craft(g, "axe")).toBe("Кремнёвый топор создан");
  expect(g.axe).toBe(true);
  expect(canCraft(g, "axe")).toBe(false);

  g.wood = 30;
  g.stone = 30;
  g.bag.fiber = 5;
  g.bag.iron = 2;
  g.bag.berry = 2;
  g.bag.mushroom = 1;
  expect(craft(g, "pick")).toBe("Кирка создана");
  expect(craft(g, "blade")).toBe("Клинок стража выкован");
  expect(craft(g, "torch")).toBe("Факел зажжён");
  expect(craft(g, "pick")).toContain("уже готово");
  expect(craft(g, "elixir")).toBe("Эликсир сварен • +1");
  expect(craft(g, "elixir")).toContain("Не хватает");
  expect(g.gear).toEqual({ pick: true, blade: true, torch: true });
  expect(g.bag.elixir).toBe(1);

  g.hp = 30;
  expect(drinkElixir(g)).toBe("Эликсир выпит • +45 HP");
  expect([g.hp, g.bag.elixir]).toEqual([75, 0]);
  expect(drinkElixir(g)).toContain("Нет эликсира");
  g.bag.elixir = 2;
  g.hp = 100;
  expect(drinkElixir(g)).toContain("уже полное");
  expect(g.bag.elixir).toBe(2);

  const sites = island(g);
  expect(act(g, sites, "e")).toBe("+3 древесины");
  expect(isTaken(g, "surface", 0)).toBe(true);
  g.layer = "cave";
  const cave = layerSites(g, "cave");
  g.x = cave[0].x;
  g.z = cave[0].z;
  expect(act(g, sites, "e")).not.toContain("Подойдите");
  expect(isTaken(g, "cave", 0)).toBe(true);
  expect(isTaken(g, "surface", 0)).toBe(true);
});

it("staged house construction heals only when finished nearby", () => {
  const g = make();
  g.wood = 40;
  g.stone = 30;
  g.bag.fiber = 5;
  expect(craft(g, "axe")).toBe("Кремнёвый топор создан");
  expect(buildStatus(g).ok).toBe(true);
  expect(act(g, island(g), "b")).toBe(HOUSE_FOUNDATION);
  expect([g.house, g.buildStage, g.wood]).toEqual([{ x: 0, z: -2 }, 1, 34]);
  expect(buildStatus(g).stage).toBe(1);
  expect(act(g, island(g), "b")).toBe(HOUSE_WALLS);
  expect([g.buildStage, g.wood, g.stone]).toEqual([2, 28, 25]);
  expect(act(g, island(g), "b")).toBe(HOUSE_COMPLETE);
  expect(g.buildStage).toBe(3);
  expect(buildStatus(g).complete).toBe(true);
  expect(act(g, island(g), "b")).toBe("Укрытие уже построено");

  g.hp = 40;
  g.x = 0;
  g.z = -2;
  step(g, 1, 0, 0);
  expect(g.hp).toBeCloseTo(56, 5);
});

it("portals connect layers and the rift gate needs the golem", () => {
  const g = make();
  g.x = -8;
  g.z = 5;
  expect(interact(g)).toContain("Пещера Эха");
  expect(g.layer).toBe("cave");
  const out = PORTALS.find((p) => p.id === "cave-out")!;
  g.x = out.x;
  g.z = out.z;
  expect(interact(g)).toContain("Чаща рассвета");
  expect([g.layer, g.x, g.z]).toEqual(["surface", -8, 8.3]);

  g.layer = "tower1";
  g.x = 0;
  g.z = -3.4;
  expect(interact(g)).toContain("2 этаж");
  expect(g.layer).toBe("tower2");

  g.x = 0;
  g.z = -3.4;
  expect(interact(g)).toContain("Портал спит");
  expect(g.layer).toBe("tower2");
  const gate = PORTALS.find((p) => p.id === "rift-gate")!;
  expect(portalReady(g, gate)).toBe(false);
  const golem = g.foes.find((f) => f.kind === "golem")!;
  golem.hp = 0;
  expect(portalReady(g, gate)).toBe(true);
  expect(interact(g)).toContain("Сумеречный разлом");
  expect(g.layer).toBe("rift");

  g.x = 0;
  g.z = 7.8;
  expect(interact(g)).toContain("2 этаж");
  expect(g.layer).toBe("tower2");
  expect(interact(g)).toBe("Рядом нет перехода");
});

it("layer boundaries and enemy rosters respect the current layer", () => {
  const g = make();
  expect(walkable(g, 0, 0)).toBe(true);
  expect(walkable(g, 40, 40)).toBe(false);
  g.layer = "cave";
  expect(walkable(g, 0, 9)).toBe(true);
  expect(walkable(g, 0, 10.4)).toBe(false);
  g.layer = "tower1";
  expect(walkable(g, 0, 4)).toBe(true);
  expect(walkable(g, 0, 4.7)).toBe(false);
  g.layer = "rift";
  expect(walkable(g, 0, 0)).toBe(true);
  expect(walkable(g, 0, 9.7)).toBe(true);
  expect(walkable(g, 0, 11.3)).toBe(false);

  g.layer = "surface";
  expect(threats(g).map((t) => t.kind)).toEqual([
    "guardian",
    "boar",
    "wolf",
    "boar",
  ]);
  g.layer = "cave";
  expect(threats(g).map((t) => t.kind).sort()).toEqual([
    "bat",
    "bat",
    "crawler",
    "crawler",
  ]);
});

it("blade damage, chase, inertia, sprint and respawn", () => {
  const g = make();
  g.layer = "surface";
  g.x = 9.5;
  g.z = 2.5;
  g.gear.blade = true;
  expect(act(g, island(g), " ")).toBe("Теневой волк повержен!");
  expect([g.energy, g.foes.find((f) => f.kind === "wolf")!.hp]).toEqual([88, 0]);

  g.layer = "cave";
  g.x = 0;
  g.z = 0;
  g.energy = 100;
  const crawler = g.foes.find((f) => f.kind === "crawler")!;
  const before = Math.hypot(crawler.x, crawler.z);
  for (let i = 0; i < 40; i++) step(g, 0.1, 0, 0);
  expect(Math.hypot(crawler.x, crawler.z)).toBeLessThan(before);
  expect(g.hp).toBeLessThan(100);

  const m = make();
  step(m, 0.016, 1, 0);
  expect(m.vx).toBeGreaterThan(0);
  expect(m.vx).toBeLessThan(4.9);
  expect(m.x).toBeGreaterThan(0);
  for (let i = 0; i < 80; i++) step(m, 0.016, 1, 0);
  expect(m.vx).toBeGreaterThan(4.7);
  expect(m.vx).toBeLessThanOrEqual(4.9);
  const e = m.energy;
  step(m, 0.5, 1, 0, true);
  expect(m.energy).toBeLessThan(e);

  m.house = { x: 0, z: -2 };
  m.hp = 0;
  m.layer = "rift";
  m.x = 3;
  m.z = 3;
  respawn(m);
  expect([m.layer, m.x, m.z, m.hp, m.energy]).toEqual([
    "surface",
    0,
    -2,
    100,
    100,
  ]);
  expect(goal(m)).toBe("Соберите 2 древесины и 2 камня");
  m.axe = true;
  m.house = { x: 0, z: -2 };
  m.foe.hp = 0;
  expect(goal(m)).toContain("Тайны ждут");
  m.foes.find((f) => f.kind === "warden")!.hp = 0;
  expect(goal(m)).toBe("Остров освоен • Владыка разлома пал");
});
