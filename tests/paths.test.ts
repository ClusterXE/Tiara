import { expect, it } from "vitest";
import { onPath, pathPoints } from "../src/game/paths";

it("paths have trodden, paved and missing stretches", () => {
  const points = pathPoints(-200, -200, 400, 1);
  expect(new Set(points.map((p) => p.kind))).toEqual(new Set(["dirt", "paved"]));
  expect(onPath(points[0].x, points[0].z)).toBe(true);
  expect(pathPoints(-4, -200, 8, 1).length).toBeGreaterThan(0);
  expect(onPath(28, 28)).toBe(false);
});
