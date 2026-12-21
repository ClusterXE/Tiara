import { expect, it } from "vitest";
import { act, step, start, island, snapshot, goal } from "../src/game/model";
const make = () => start("Эйра", 0, "8724", false, true);
it("same seed, same sites", () => {
  const g = make();
  expect(island(g)).toEqual(island(make()));
  g.seed = "new";
  expect(island(g)).not.toEqual(island(make()));
});
it("budget: 100 large islands under 1500ms", () => {
  const t = performance.now();
  for (let i = 0; i < 100; i++) island({ ...make(), seed: String(i) });
  const elapsed = performance.now() - t;
  console.log("100 islands, ms:", elapsed);
  expect(elapsed).toBeLessThan(1500);
});
it("inventory and progression survive round trip", () => {
  const g = make(),
    s = island(g);
  act(g, s, "c");
  expect(g.axe).toBe(false);
  for (const key of "eeeccbb") act(g, s, key);
  expect([g.axe, g.wood, g.stone, g.house]).toEqual([
    true,
    0,
    0,
    { x: 0, z: -2 },
  ]);
  act(g, s, " ");
  expect(g.foe.hp).toBe(100);
  for (let i = 0; i < 60; i++) step(g, 0.02, 1, -1);
  for (let i = 0; i < 3; i++) act(g, s, " ");
  expect(goal(g)).toContain("освоен");
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});
it("damage, stamina and format validation", () => {
  const g = make();
  g.foe.x = g.foe.z = 0;
  step(g, 0.1, 0, 0);
  expect(g.hp).toBe(99);
  g.energy = 0;
  act(g, island(g), " ");
  expect(g.foe.hp).toBe(100);
  expect(snapshot.safeParse({ ...g, version: 2 }).success).toBe(false);
});
