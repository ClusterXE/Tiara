import { expect, it } from "vitest";
import { act, attackDamage, discover, isDiscovered, start, type Sites } from "../src/game/model";

const make = () => start("Эйра", 0, "433215", false, true);

it("steel pick adds one unit of the mined resource", () => {
  const g = make();
  g.gear.pick = true;
  g.unlocks.push("pickSteel");
  const sites: Sites = [{ x: g.x, z: g.z, kind: "ore", variant: 0 }];
  act(g, sites, "e");
  expect(g.bag.iron).toBe(3);
});

it("map scroll widens discovery and the rune marks distant chests", () => {
  const g = make();
  const sites: Sites = [
    { x: g.x + 11, z: g.z, kind: "tree", variant: 0 },
    { x: g.x + 40, z: g.z, kind: "chest", variant: 0 },
  ];
  discover(g, sites);
  expect(isDiscovered(g, "surface", 0)).toBe(false);
  g.unlocks.push("mapScroll");
  discover(g, sites);
  expect(isDiscovered(g, "surface", 0)).toBe(true);
  expect(isDiscovered(g, "surface", 1)).toBe(false);
  g.unlocks.push("rune");
  discover(g, sites);
  expect(isDiscovered(g, "surface", 1)).toBe(true);
});

it("a dead warden grants its trophy damage", () => {
  const g = make();
  const before = attackDamage(g);
  const warden = g.foes.find((f) => f.kind === "warden");
  expect(warden).toBeDefined();
  if (warden) warden.hp = 0;
  expect(attackDamage(g)).toBe(before + 10);
});
