import { expect, it } from "vitest";
import * as T from "three/webgpu";
import { createFlora } from "../src/game/flora";
import {
  WIND_BASIS_SIZE,
  windAt,
  windAtInto,
  windBasis,
  windClock,
  windPrepared,
} from "../src/game/wind";

const triangles = (g: T.BufferGeometry) =>
  (g.index ? g.index.count : g.attributes.position.count) / 3;

it("prepared wind matches direct wind evaluation", () => {
  const basis = new Float64Array(WIND_BASIS_SIZE);
  const clock = new Float64Array(15);
  const out = { x: 0, z: 0, strength: 0 };
  for (let t = 0; t < 900; t += 3.17) {
    windClock(t, clock);
    for (let i = 0; i < 32; i++) {
      const x = Math.sin(i * 7.13 + t) * 125;
      const z = Math.cos(i * 3.71 - t) * 125;
      windBasis(x, z, basis);
      windPrepared(clock, basis, 0, out);
      const direct = windAt(t, x, z);
      expect(out.x).toBeCloseTo(direct.x, 12);
      expect(out.z).toBeCloseTo(direct.z, 12);
      expect(out.strength).toBeCloseTo(direct.strength, 12);
    }
    const into = windAtInto(t, 12.5, -7.25, out);
    const direct = windAt(t, 12.5, -7.25);
    expect(into).toBe(out);
    expect(into.x).toBeCloseTo(direct.x, 12);
    expect(out.z).toBeCloseTo(direct.z, 12);
    expect(out.strength).toBeCloseTo(direct.strength, 12);
  }
});

it("procedural flora stays within the optimized triangle budget", () => {
  const f = createFlora();
  const pines = f.pines.flat().map(triangles);
  const birches = f.birches.flat().map(triangles);
  expect(Math.max(...pines)).toBeLessThanOrEqual(367);
  expect(Math.max(...birches)).toBeLessThanOrEqual(548);
  expect(triangles(f.geo.grass)).toBeLessThanOrEqual(15);
  expect(triangles(f.geo.reed)).toBeLessThanOrEqual(40);
  expect(triangles(f.geo.shroom)).toBeLessThanOrEqual(147);
  expect(triangles(f.geo.log)).toBeLessThanOrEqual(92);
  expect(triangles(f.geo.stump)).toBeLessThanOrEqual(54);
  expect(triangles(f.geo.pearl)).toBeLessThanOrEqual(80);
  f.dispose();
});
