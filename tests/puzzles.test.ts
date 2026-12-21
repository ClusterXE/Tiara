import { expect, it } from "vitest";
import { act, snapshot, start } from "../src/game/model";
import { BRAZIERS, caches, solution, solved } from "../src/game/puzzles";

it("braziers reset on a wrong order and reward the right one once", () => {
  const g = start("Эйра", 0, "433215", false, true);
  g.layer = "cave";
  const light = (i: number) => {
    Object.assign(g, BRAZIERS[i]);
    return act(g, [], "e");
  };
  const order = solution(g, "cave");
  light(order[0]);
  expect(light(order[2])).toContain("погасло");
  expect(g.unlocks).toEqual([]);
  order.forEach(light);
  expect(solved(g, "cave")).toBe(true);
  expect(g.bag.iron).toBe(4);
  light(order[0]);
  expect(g.bag.iron).toBe(4);
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});

it("a hidden cache opens only once", () => {
  const g = start("Эйра", 0, "433215", false, true);
  const [c] = caches(g);
  g.x = c.x;
  g.z = c.z;
  expect(act(g, [], "e")).toContain("Тайник найден");
  expect(act(g, [], "e")).not.toContain("Тайник");
  expect(g.bag.iron).toBe(2);
});
