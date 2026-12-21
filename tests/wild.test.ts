import { expect, it } from "vitest";
import { act, height, passable, snapshot, start, step } from "../src/game/model";

it("the world is endless, water can be dived into and the state survives a save", () => {
  const g = start("Эйра", 0, "433215", false, true);
  expect(passable(g, 900, -700)).toBe(true);
  let x = 60;
  while (height(g, x, 0) > -0.6) x++;
  g.x = x;
  act(g, [], "x");
  step(g, 0.1, 0, 0);
  expect(g.dive).toBe(true);
  expect(g.air).toBeLessThan(100);
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});
