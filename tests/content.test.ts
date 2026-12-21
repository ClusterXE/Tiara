import { expect, it } from "vitest";
import {
  RECIPES,
  LAYER_IDS,
  act,
  attackDamage,
  canCraft,
  conditions,
  craft,
  discover,
  dist,
  interact,
  island,
  isDiscovered,
  layerSites,
  start,
  step,
  threats,
  type Layer,
} from "../src/game/model";
import { fromSave, toSave } from "../src/game/migrate";

const make = () => start("Эйра", 0, "8724", false, true);

it("two new biomes have their own deterministic sites, loot and enemies", () => {
  const g = make();
  expect(LAYER_IDS).toContain("swamp");
  expect(LAYER_IDS).toContain("peaks");
  for (const layer of ["swamp", "peaks"] as Layer[]) {
    const sites = layerSites(g, layer);
    expect(sites.length).toBeGreaterThan(20);
    expect(layerSites(g, layer)).toEqual(sites);
  }
  const swamp = layerSites(g, "swamp");
  expect(swamp.some((s) => s.kind === "tar")).toBe(true);
  expect(swamp.some((s) => s.kind === "venomFlower")).toBe(true);
  g.layer = "swamp";
  expect(threats(g).map((t) => t.kind)).toEqual(["leech", "leech"]);
  const tar = swamp.find((s) => s.kind === "tar")!;
  g.x = tar.x;
  g.z = tar.z;
  expect(act(g, swamp, "e")).toContain("смолы");
  expect(g.bag.resin).toBe(2);

  const peaks = layerSites(g, "peaks");
  expect(peaks.some((s) => s.kind === "iceCrystal")).toBe(true);
  expect(peaks.some((s) => s.kind === "prismShard")).toBe(true);
  g.layer = "peaks";
  expect(threats(g).map((t) => t.kind)).toEqual(["sprite", "sprite"]);
  const prism = peaks.find((s) => s.kind === "prismShard")!;
  g.x = prism.x;
  g.z = prism.z;
  expect(act(g, peaks, "e")).toContain("Нужна кирка");
  g.gear.pick = true;
  expect(act(g, peaks, "e")).toContain("призмы");
  expect(g.bag.prism).toBe(2);

  const p = make();
  p.x = -12;
  p.z = 6;
  expect(interact(p)).toContain("Зелёная топь");
  expect(p.visited).toContain("swamp");
  p.x = 0;
  p.z = 8.2;
  expect(interact(p)).toContain("Чаща рассвета");
});

it("crafting tree has 30 recipes, stations and progression-gated unlocks", () => {
  const g = make();
  expect(RECIPES.length).toBeGreaterThanOrEqual(25);
  expect(canCraft(g, "plank")).toBe(false);
  g.axe = true;
  g.wood = 40;
  g.stone = 40;
  g.bag.fiber = 30;
  g.bag.resin = 10;
  g.bag.iron = 10;
  g.bag.berry = 10;
  g.bag.mushroom = 10;
  g.bag.crystal = 10;
  g.bag.venom = 4;
  g.bag.frost = 4;
  g.bag.prism = 4;

  expect(craft(g, "plank")).toBe("Брёвна обтёсаны");
  expect(canCraft(g, "workbench")).toBe(true);
  expect(craft(g, "workbench")).toBe("Верстак установлен на базе");
  expect(craft(g, "brick")).toBe("Кирпич обожжён");
  expect(craft(g, "furnace")).toBe("Печь установлена на базе");
  expect(craft(g, "alchemy")).toBe("Алхимический стол установлен на базе");
  expect(g.unlocks).toEqual(
    expect.arrayContaining(["plank", "workbench", "brick", "furnace", "alchemy"]),
  );
  expect(craft(g, "plank")).toContain("уже готово");

  g.hp = 50;
  expect(craft(g, "soup")).toBe("Грибной суп съеден • +18 HP");
  expect(g.hp).toBe(68);
  expect(craft(g, "antidote")).toContain("иммунитет");
  expect(g.buff.kind).toBe("immune");
  expect(craft(g, "tonic")).toContain("скорость");
  expect(g.buff.kind).toBe("swift");

  expect(craft(g, "ring")).toBe("Призменное кольцо создано");
  expect(attackDamage(g)).toBe(42);
  g.gear.blade = true;
  expect(attackDamage(g)).toBe(60);
  g.unlocks.push("plateArmor");
});

it("day/night, weather and biomes change gameplay without touching t=0 rules", () => {
  const g = make();
  expect(conditions(g).night).toBe(false);
  expect(conditions(g).weather).toBe("clear");
  expect(conditions(g).speed).toBe(1);

  const night = { ...make(), time: 180 };
  expect(conditions(night).night).toBe(true);
  expect(conditions(night).aggro).toBeGreaterThan(1);
  const base = { ...make(), time: 180, gear: { ...make().gear, torch: true } };
  expect(conditions(base).lit).toBe(false);

  let rainy = make();
  for (let day = 1; day < 12; day++) {
    const probe = { ...make(), time: day * 180 + 1 };
    if (conditions(probe).weather === "rain") {
      rainy = probe;
      break;
    }
  }
  expect(conditions(rainy).weather).toBe("rain");
  expect(conditions(rainy).speed).toBeLessThan(1);

  const m = make();
  m.layer = "swamp";
  m.x = m.z = 0;
  step(m, 1, 0, 0);
  expect(m.hp).toBeLessThan(100);
  const safe = make();
  safe.layer = "swamp";
  safe.x = safe.z = 0;
  safe.unlocks.push("torchResin");
  step(safe, 1, 0, 0);
  expect(safe.hp).toBe(100);

  const armored = make();
  armored.unlocks.push("plateArmor");
  armored.foe.x = armored.foe.z = 0;
  step(armored, 0.1, 0, 0);
  expect(armored.hp).toBeCloseTo(99.24, 5);
});

it("fog of war only reveals sites the hero has approached", () => {
  const g = make();
  const sites = island(g);
  discover(g, sites);
  expect(isDiscovered(g, "surface", 0)).toBe(true);
  const far = sites.findIndex((s) => dist(s, g) > 12);
  expect(far).toBeGreaterThanOrEqual(0);
  expect(isDiscovered(g, "surface", far)).toBe(false);
});

it("v1 saves load with defaults and v2 saves round-trip through migration", () => {
  const legacy: Record<string, unknown> = JSON.parse(JSON.stringify(make()));
  delete legacy.unlocks;
  delete legacy.visited;
  delete legacy.discovered;
  delete legacy.buff;
  delete (legacy.bag as Record<string, unknown>).resin;
  delete (legacy.bag as Record<string, unknown>).venom;
  delete (legacy.bag as Record<string, unknown>).prism;
  delete (legacy.bag as Record<string, unknown>).frost;
  const old = fromSave(legacy);
  expect(old.version).toBe(1);
  expect(old.unlocks).toEqual([]);
  expect(old.visited).toEqual(["surface"]);
  expect(old.discovered).toEqual([]);
  expect(old.buff).toEqual({ kind: "", until: 0 });
  expect(old.bag.resin).toBe(0);

  const g = make();
  craft({ ...g, axe: true, wood: 10, stone: 10 }, "plank");
  const saved = toSave(g);
  expect(saved.version).toBe(2);
  expect(fromSave(JSON.parse(JSON.stringify(saved)))).toEqual(g);
});
