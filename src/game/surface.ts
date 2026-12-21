import * as T from "three/webgpu";
import { height, random } from "./model";
import {
  ownGeo,
  trackMat,
  createInst,
  base,
  addMesh,
  addMarker,
  group,
  type Ctx,
  type InstBase,
} from "./gfx";
import { addGrass, addMotes } from "./sites";

function skyDome(c: Ctx, radius: number, color: string, y: number) {
  const mat = trackMat(
    c,
    new T.MeshLambertMaterial({ color, flatShading: true }),
  );
  const m = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(radius, 28).rotateX(-Math.PI / 2)),
    mat,
  );
  m.position.y = y;
  c.world.add(m);
  return m;
}

export function buildSurface(c: Ctx) {
  const g = c.g;
  const rand = random(g.seed);
  const terrain = ownGeo(
    c,
    new T.PlaneGeometry(64, 64, 68, 68).rotateX(-Math.PI / 2),
  );
  const pos = terrain.attributes.position as T.BufferAttribute;
  const cols: number[] = [];
  const n = pos.count;
  const xs = new Float32Array(n);
  const zs = new Float32Array(n);
  const hs = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = height(g, x, z);
    xs[i] = x;
    zs[i] = z;
    hs[i] = y;
    pos.setY(i, y);
    cols.push(
      ...new T.Color(
        y < 0.3 ? "#eac486" : rand() < 0.5 ? "#8daa53" : "#88a452",
      )
        .multiplyScalar(0.84 + rand() * 0.3)
        .toArray(),
    );
  }
  terrain.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  const tMat = trackMat(
    c,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  const tMesh = new T.Mesh(terrain, tMat);
  tMesh.frustumCulled = false;
  c.world.add(tMesh);
  c.ticks.push((t) => {
    for (let i = 0; i < n; i++) {
      if (hs[i] < 0.12) continue;
      pos.setY(
        i,
        hs[i] +
          0.022 * Math.sin(t * 1.35 + xs[i] * 0.45 + zs[i] * 0.35) +
          0.01 * Math.sin(t * 2.1 + xs[i] * 0.9 - zs[i] * 0.5),
      );
    }
    pos.needsUpdate = true;
  });

  const sea = skyDome(c, 96, "#1f8299", -0.62);
  c.ticks.push((t) => {
    sea.position.y = -0.62 + 0.055 * Math.sin(t * 1.3);
    const s = 1 + 0.006 * Math.sin(t * 1.3);
    sea.scale.set(s, 1, s);
  });

  const wr = random(g.seed + ":waves");
  ["#3fb2c4", "#6fd0da", "#2a98ad"].forEach((col) => {
    const bases: InstBase[] = [];
    for (let i = 0; i < 34; i++) {
      const a = wr() * Math.PI * 2;
      const rr = g.radius + 2.5 + wr() * 24;
      bases.push(
        base(
          Math.cos(a) * rr,
          -0.45,
          Math.sin(a) * rr,
          1.5 + wr() * 1.6,
          0.09,
          0.3,
          wr() * 6.28,
          wr() * 3,
        ),
      );
    }
    createInst(c, "box", col, bases, bases.map(() => -1), "float", { amp: 0.13 });
  });

  buildCaveArch(c);
  buildTowerExterior(c);
  addGrass(c);
  addMotes(c, "#fff0a8", 70, 0.9, 3.6, true);
}

function buildCaveArch(c: Ctx) {
  const g = c.g;
  const px = -8;
  const pz = 5;
  const y = height(g, px, pz) - 0.05;
  const grp = group(c.world, px, y, pz);
  c.kit.part(grp, "ball", "#4c595e", -1.15, 1.15, 0, 1.25, 2.5, 1.3);
  c.kit.part(grp, "ball", "#566469", 1.15, 1.15, 0, 1.25, 2.5, 1.3);
  c.kit.part(grp, "ball", "#3d4a50", 0, 2.55, 0.05, 3.1, 1.45, 1.5);
  c.kit.part(grp, "ball", "#62727a", -1.95, 0.5, 0.4, 1.0, 0.9, 0.9);
  c.kit.part(grp, "ball", "#5b6a72", 1.85, 0.42, 0.35, 0.9, 0.8, 0.85);
  c.kit.part(grp, "ball", "#5f8a4c", 0, 3.28, 0.1, 1.7, 0.34, 1.2);
  const hole = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(1.02, 12)),
    c.kit.basic("#05090d"),
  );
  hole.position.set(0, 1.08, 0.72);
  grp.add(hole);
  for (const [mx, my, mc] of [
    [-0.95, 0.3, "#3fe0c0"],
    [1.0, 0.24, "#8b6bff"],
    [-1.15, 1.55, "#3fe0c0"],
    [1.12, 1.75, "#63dbe8"],
  ] as const)
    c.kit.part(grp, "ball", mc, mx, my, 0.85, 0.22, 0.16, 0.22, {
      basic: true,
    });
  addMarker(c, px, y + 3.75, pz + 0.3, "#63dbe8", 0.36);
  const glowMat = trackMat(
    c,
    new T.MeshBasicMaterial({ color: "#3fe0c0", transparent: true, opacity: 0.14 }),
  );
  const glow = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(1.12, 12)),
    glowMat,
  );
  glow.position.set(0, 1.08, 0.76);
  grp.add(glow);
  c.ticks.push((t) => {
    glowMat.opacity = 0.08 + 0.08 * Math.sin(t * 2.1);
    glow.scale.setScalar(1 + 0.05 * Math.sin(t * 2.1));
  });
}

function buildTowerExterior(c: Ctx) {
  const g = c.g;
  const px = 8;
  const pz = -8;
  const y = height(g, px, pz) - 0.15;
  const grp = group(c.world, px, y, pz);
  c.kit.part(grp, "cyl", "#6d675d", 0, 0.3, 0, 5.0, 0.6, 5.0);
  c.kit.part(grp, "cyl", "#7b7468", 0, 1.6, 0, 4.2, 2.2, 4.2);
  c.kit.part(grp, "cyl", "#8a8173", 0, 3.6, 0, 3.5, 2.0, 3.5);
  c.kit.part(grp, "cyl", "#766d60", 0, 5.3, 0, 2.9, 1.6, 2.9);
  c.kit.part(grp, "cone", "#4a3340", 0, 6.7, 0, 4.1, 2.0, 4.1);
  c.kit.part(grp, "cone", "#3c2a36", 0, 7.9, 0, 1.9, 1.4, 1.9);
  c.kit.part(grp, "box", "#1d1410", 0, 1.1, 2.16, 1.0, 1.9, 0.25);
  c.kit.part(grp, "ball", "#1d1410", 0, 2.0, 2.16, 1.0, 0.7, 0.25);
  c.kit.part(grp, "box", "#8b6a45", -0.66, 1.15, 2.2, 0.2, 2.1, 0.36);
  c.kit.part(grp, "box", "#8b6a45", 0.66, 1.15, 2.2, 0.2, 2.1, 0.36);
  c.kit.part(grp, "box", "#8b6a45", 0, 2.3, 2.2, 1.7, 0.24, 0.4);
  for (const [wx, wy, wz, ww] of [
    [0, 2.55, 2.12, 0.4],
    [1.02, 3.8, 1.42, 0.34],
    [-1.05, 3.7, 1.4, 0.34],
    [-0.8, 5.3, 1.28, 0.3],
    [0.9, 5.4, 1.24, 0.3],
    [0.15, 6.1, 0.92, 0.26],
  ] as const)
    c.kit.part(grp, "box", "#ffd27a", wx, wy, wz, ww, ww * 1.7, 0.14, {
      basic: true,
    });
  c.kit.part(grp, "box", "#8d3b6b", 1.45, 3.0, 1.45, 0.16, 1.25, 0.6, {
    rz: 0.1,
  });
  c.kit.part(grp, "box", "#3f5f9e", -1.5, 2.9, 1.4, 0.16, 1.2, 0.56, {
    rz: -0.1,
  });
  const doorMat = trackMat(
    c,
    new T.MeshBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 0.4 }),
  );
  const doorGlow = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(0.6, 12)),
    doorMat,
  );
  doorGlow.position.set(0, 1.1, 2.3);
  grp.add(doorGlow);
  addMarker(c, px, y + 3.05, pz + 1.95, "#ffd27a", 0.36);
  c.ticks.push((t) => {
    doorMat.opacity = 0.26 + 0.16 * Math.sin(t * 2.4);
    doorGlow.scale.setScalar(1 + 0.08 * Math.sin(t * 2.4));
  });
}

export function buildHouseVisual(c: Ctx, stage: number, smoke: T.Mesh[]) {
  const g = c.g;
  if (!g.house) return null;
  const y = height(g, g.house.x, g.house.z);
  const grp = group(c.world, g.house.x, y, g.house.z);
  const p = c.kit.part.bind(c.kit);
  // foundation (all stages)
  p(grp, "box", "#8b8d8a", 0, 0.16, 0, 3.0, 0.32, 2.8);
  p(grp, "box", "#6d5a48", 0, 0.31, 0, 2.62, 0.1, 2.42);
  if (stage === 1) {
    for (const sx of [-1.35, 1.35])
      for (const sz of [-1.25, 1.25]) {
        p(grp, "box", "#6b452c", sx, 0.92, sz, 0.18, 1.3, 0.18);
        p(grp, "octa", "#ffd166", sx, 1.62, sz, 0.16, 0.22, 0.16, {
          basic: true,
        });
      }
    p(grp, "box", "#7b4f31", 0, 1.55, 1.25, 2.9, 0.1, 0.12);
    p(grp, "box", "#7b4f31", 0, 1.55, -1.25, 2.9, 0.1, 0.12);
    p(grp, "box", "#7b4f31", 1.78, 0.2, 0.55, 1.25, 0.16, 0.52, { ry: 0.15 });
    p(grp, "box", "#8b5c3a", 1.72, 0.36, 0.6, 1.05, 0.16, 0.46, { ry: -0.1 });
    p(grp, "box", "#c9a25c", 1.4, 0.5, 0.7, 0.36, 0.12, 0.3, { ry: 0.3 });
    p(grp, "box", "#6b452c", -1.1, 0.5, 0.9, 0.8, 0.2, 0.3);
    return grp;
  }
  // walls (stages 2 and 3)
  p(grp, "box", "#915334", 0, 1.08, 0, 2.65, 1.6, 2.4);
  for (const sx of [-1.3, 1.3])
    for (const sz of [-1.17, 1.17])
      p(grp, "box", "#5f3724", sx, 1.08, sz, 0.22, 1.68, 0.22);
  p(grp, "box", "#5f3724", 0, 1.9, 1.18, 2.8, 0.16, 0.2);
  p(grp, "box", "#5f3724", 0, 1.9, -1.18, 2.8, 0.16, 0.2);
  p(grp, "box", "#39241b", 0, 0.86, 1.22, 0.86, 1.42, 0.08);
  p(grp, "box", "#5f3724", -0.5, 0.9, 1.22, 0.14, 1.52, 0.12);
  p(grp, "box", "#5f3724", 0.5, 0.9, 1.22, 0.14, 1.52, 0.12);
  p(grp, "box", "#5f3724", 0, 1.62, 1.22, 1.14, 0.14, 0.12);
  p(grp, "ball", "#ffd166", 0.3, 0.86, 1.28, 0.1, 0.1, 0.08, {
    basic: true,
  });
  for (const sx of [-0.88, 0.88]) {
    p(grp, "box", "#ffc855", sx, 1.3, 1.22, 0.44, 0.48, 0.09, {
      basic: true,
    });
    p(grp, "box", "#5f3724", sx, 1.3, 1.24, 0.08, 0.52, 0.1);
    p(grp, "box", "#5f3724", sx, 1.3, 1.24, 0.5, 0.08, 0.1);
  }
  if (stage === 2) {
    p(grp, "box", "#7b4f31", 0, 2.02, 0, 2.9, 0.14, 0.2);
    p(grp, "box", "#7b4f31", -0.9, 2.2, 0, 0.16, 0.16, 2.5, { rz: 0.2 });
    p(grp, "box", "#7b4f31", 0.9, 2.2, 0, 0.16, 0.16, 2.5, { rz: -0.2 });
    p(grp, "box", "#8b5c3a", 1.05, 1.15, 1.36, 0.12, 2.1, 0.12, { rz: -0.22 });
    p(grp, "box", "#8b5c3a", 1.42, 1.15, 1.36, 0.12, 2.1, 0.12, { rz: -0.22 });
    for (let i = 0; i < 4; i++)
      p(grp, "box", "#6b452c", 1.24 + (i - 1.5) * 0.1, 0.5 + i * 0.46, 1.36, 0.4, 0.08, 0.1, {
        rz: -0.22,
      });
    return grp;
  }
  // stage 3: roof, chimney, porch, lantern, flowers
  p(grp, "box", "#8a4b3d", 0, 2.45, 0, 1.6, 0.9, 2.3);
  for (const s of [-1, 1])
    p(grp, "box", "#7a3b34", s * 0.8, 2.7, 0, 2.05, 0.22, 3.05, {
      rz: -s * 0.62,
    });
  p(grp, "box", "#5b2f2b", 0, 3.42, 0, 0.22, 0.22, 3.12);
  p(grp, "box", "#8a8178", 0.85, 3.5, -0.55, 0.5, 1.6, 0.5);
  p(grp, "box", "#6b635b", 0.85, 4.35, -0.55, 0.64, 0.2, 0.64);
  p(grp, "box", "#8b8d8a", 0, 0.09, 1.55, 1.45, 0.18, 0.6);
  p(grp, "box", "#2f241d", 0.68, 1.5, 1.32, 0.14, 0.44, 0.14);
  p(grp, "ball", "#ffcf6e", 0.68, 1.78, 1.38, 0.24, 0.3, 0.24, {
    basic: true,
  });
  p(grp, "box", "#5f3724", -0.88, 1.02, 1.3, 0.56, 0.18, 0.2);
  for (let i = 0; i < 3; i++) {
    p(grp, "ball", "#e2556b", -1.02 + i * 0.15, 1.16, 1.32, 0.12, 0.12, 0.12);
    p(grp, "cone", "#5f8a4c", -1.02 + i * 0.15, 1.1, 1.3, 0.08, 0.16, 0.08);
  }
  for (let i = 0; i < 5; i++) {
    const m = p(grp, "ball", "#d8dee5", 0.85, 4.4, -0.55, 0.2, 0.2, 0.2, {
      basic: true,
    });
    smoke.push(m);
  }
  return grp;
}
