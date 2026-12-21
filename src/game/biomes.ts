import * as T from "three/webgpu";
import { random } from "./model";
import {
  ownGeo,
  trackMat,
  createInst,
  base,
  addMesh,
  addMarker,
  type Ctx,
} from "./gfx";

function floor(c: Ctx, radius: number, color: string, y: number) {
  addMesh(c, "cyl", color, 0, y - 0.04, 0, radius * 2.1, 0.1, radius * 2.1);
  const disc = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(radius, 26).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color, flatShading: true })),
  );
  disc.position.y = y;
  c.world.add(disc);
}

export function buildSwamp(c: Ctx) {
  const g = c.g;
  floor(c, 10.2, "#27382d", 0.38);
  const rand = random(g.seed + ":swamp");

  // Still pools between the roots.
  const pools = [];
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2;
    const r = 2 + Math.sqrt(rand()) * 7;
    const s = 1.1 + rand() * 1.6;
    pools.push(
      base(Math.cos(a) * r, 0.4, Math.sin(a) * r, s, 0.05, s * 0.75, rand() * 6),
    );
  }
  createInst(c, "cyl", "#3c5d4a", pools, pools.map(() => -1));

  // Crooked trunks and hanging moss.
  for (const [color, count, scale] of [
    ["#3b3a2c", 16, 1],
    ["#4c5635", 12, 0.8],
  ] as const) {
    const trunks = [];
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 5 + Math.sqrt(rand()) * 4.4;
      const h = (2.4 + rand() * 2.2) * scale;
      trunks.push(
        base(
          Math.cos(a) * r,
          0.38 + h * 0.5,
          Math.sin(a) * r,
          0.28 * scale,
          h,
          0.28 * scale,
          rand() * 6,
          rand() * 0.3,
          (rand() - 0.5) * 0.32,
        ),
      );
    }
    createInst(c, "cyl", color, trunks, trunks.map(() => -1), "sway");
  }
  const moss = [];
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const r = 4 + Math.sqrt(rand()) * 5;
    moss.push(
      base(
        Math.cos(a) * r,
        1.8 + rand() * 1.6,
        Math.sin(a) * r,
        0.16,
        0.9 + rand(),
        0.16,
        rand() * 6,
      ),
    );
  }
  createInst(c, "cone", "#74a15a", moss, moss.map(() => -1), "sway");

  // Boardwalk toward the exit.
  const path = [];
  for (let i = 0; i < 7; i++)
    path.push(base(Math.sin(i * 0.5) * 0.3, 0.42, 7.4 - i * 1.1, 1.1, 0.06, 0.75, 0, i * 0.3));
  createInst(c, "cyl", "#5a4630", path, path.map(() => -1));
  addMarker(c, 0, 2.6, 8.2, "#ffd27a", 0.3);
}

export function buildPeaks(c: Ctx) {
  const g = c.g;
  floor(c, 9.6, "#8aa9c4", 0.4);
  const rand = random(g.seed + ":peaks");

  for (const [color, count, minH] of [
    ["#a9cfe6", 18, 1.4],
    ["#d5eefb", 14, 0.9],
    ["#7ea9cc", 10, 2.0],
  ] as const) {
    const spires = [];
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 4 + Math.sqrt(rand()) * 4.6;
      const h = minH + rand() * 2.4;
      spires.push(
        base(
          Math.cos(a) * r,
          0.4 + h * 0.5,
          Math.sin(a) * r,
          0.55 + rand() * 0.5,
          h,
          0.55 + rand() * 0.5,
          rand() * 6,
          rand() * 0.4,
        ),
      );
    }
    createInst(c, "cone", color, spires, spires.map(() => -1));
  }

  const shards = [];
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const r = 2.5 + Math.sqrt(rand()) * 5.5;
    const y = 1.4 + rand() * 2.2;
    shards.push(base(Math.cos(a) * r, y, Math.sin(a) * r, 0.22, 0.62, 0.22, rand() * 6));
  }
  createInst(c, "octa", "#d9f4ff", shards, shards.map(() => -1), "float", {
    basic: true,
    amp: 0.3,
  });

  const steps = [];
  for (let i = 0; i < 6; i++)
    steps.push(base(Math.sin(i * 0.4) * 0.3, 0.43, 7.2 - i * 1.1, 1.0, 0.06, 0.7, 0, i * 0.25));
  createInst(c, "cyl", "#b8d6ea", steps, steps.map(() => -1));
  addMarker(c, 0, 2.6, 8, "#bfe9ff", 0.3);
}
