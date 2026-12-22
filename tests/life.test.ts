import { expect, it } from "vitest";
import { biomeAt } from "../src/game/wild";
import { windAt } from "../src/game/wind";

it("the wild has several biomes and a bounded wind", () => {
  const biomes = new Set<string>();
  for (let x = -600; x <= 600; x += 25)
    for (let z = -600; z <= 600; z += 25) biomes.add(biomeAt(x, z));
  expect(biomes.size).toBe(4);
  for (let t = 0; t < 500; t += 3) {
    const w = windAt(t);
    expect(Math.hypot(w.x, w.z)).toBeLessThanOrEqual(1.0001);
    expect(w.strength).toBeGreaterThanOrEqual(0);
  }
});
