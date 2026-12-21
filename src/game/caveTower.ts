import * as T from "three/webgpu";
import { golemDefeated, random } from "./model";
import {
  ownGeo,
  trackMat,
  createInst,
  base,
  addMesh,
  addMarker,
  group,
  type Ctx,
} from "./gfx";

export function buildCave(c: Ctx) {
  const g = c.g;
  addMesh(c, "cyl", "#222d35", 0, 0.36, 0, 28, 0.08, 28);
  const inner = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(9.3, 26).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: "#2d3b44", flatShading: true })),
  );
  inner.position.y = 0.385;
  c.world.add(inner);
  const ring = new T.Mesh(
    ownGeo(c, new T.RingGeometry(9.3, 10.2, 26).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: "#1d2830", flatShading: true })),
  );
  ring.position.y = 0.39;
  c.world.add(ring);

  const rand = random(g.seed + ":cavewalls");
  ["#1b262e", "#22303a", "#283843"].forEach((col, ci) => {
    const bases = [];
    for (let i = 0; i < 9; i++) {
      const a = ((i * 3 + ci) / 27) * Math.PI * 2 + rand() * 0.2;
      const rr = 11.6 + rand() * 1.4;
      const h = 2.8 + rand() * 2.6;
      bases.push(
        base(Math.sin(a) * rr, h * 0.42, Math.cos(a) * rr, 2.6 + rand() * 1.4, h, 2.4 + rand() * 1.2, 0, rand() * 3, rand() * 0.3),
      );
    }
    createInst(c, "ball", col, bases, bases.map(() => -1));
  });
  const st = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const rr = 9.9 + (i % 3) * 0.35;
    const h = 1.2 + ((i * 5) % 4) * 0.5;
    st.push(base(Math.sin(a) * rr, 0.42 + h * 0.5, Math.cos(a) * rr, 0.68, h, 0.68, 0, i));
  }
  createInst(c, "cone", "#2a3a44", st, st.map(() => -1));

  ["#4fd8e8", "#8b6bff", "#58f0c8"].forEach((col, ci) => {
    const bases = [];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + ci * 0.45 + 0.2;
      const rr = 10.45;
      bases.push(
        base(Math.sin(a) * rr, 1.3 + (i % 3) * 0.6, Math.cos(a) * rr, 0.34 + (i % 2) * 0.12, 1.1 + (i % 3) * 0.35, 0.34 + (i % 2) * 0.12, i + ci * 2, a, 0, (i % 2 ? 1 : -1) * 0.35),
      );
    }
    createInst(c, "octa", col, bases, bases.map(() => -1), "float", { basic: true, amp: 0.06 });
  });

  const path = [];
  for (let i = 0; i < 7; i++)
    path.push(base(Math.sin(i * 1.3) * 0.4, 0.39, 6.2 - i * 1.1, 1.1, 0.07, 0.8, 0, i * 0.6));
  createInst(c, "cyl", "#3d4e58", path, path.map(() => -1));

  // exit ladder + light shaft at (0, 7.6)
  const grp = group(c.world, 0, 0.4, 7.6);
  c.kit.part(grp, "box", "#7a5233", -0.48, 1.35, 0, 0.13, 2.7, 0.13);
  c.kit.part(grp, "box", "#7a5233", 0.48, 1.35, 0, 0.13, 2.7, 0.13);
  for (let i = 0; i < 7; i++)
    c.kit.part(grp, "box", "#93683f", 0, 0.22 + i * 0.37, 0, 1.0, 0.09, 0.11);
  const shaftMat = trackMat(
    c,
    new T.MeshBasicMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.2, depthWrite: false }),
  );
  const shaft = new T.Mesh(
    ownGeo(c, new T.CylinderGeometry(0.9, 1.2, 4.8, 12, 1, true)),
    shaftMat,
  );
  shaft.position.set(0, 2.4, 0);
  grp.add(shaft);
  const ringMat = trackMat(c, new T.MeshBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 0.7 }));
  const ringMesh = new T.Mesh(
    ownGeo(c, new T.TorusGeometry(0.92, 0.06, 6, 20).rotateX(Math.PI / 2)),
    ringMat,
  );
  ringMesh.position.set(0, 0.12, 0);
  grp.add(ringMesh);
  addMarker(c, 0, 3.5, 7.6, "#ffd27a", 0.3);
  c.ticks.push((t) => {
    shaftMat.opacity = 0.14 + 0.09 * Math.sin(t * 1.8);
    shaft.rotation.y = t * 0.5;
    ringMesh.rotation.z = t * 0.8;
    ringMat.opacity = 0.5 + 0.25 * Math.sin(t * 2.4);
  });
}

export function buildTowerFloor(c: Ctx, which: "tower1" | "tower2") {
  const t2 = which === "tower2";
  const floor = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(5.4, 26).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: t2 ? "#585170" : "#6b6252", flatShading: true })),
  );
  floor.position.y = 0.38;
  c.world.add(floor);
  const rug = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(2.25, 18).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: t2 ? "#3c3980" : "#7a3535", flatShading: true })),
  );
  rug.position.y = 0.4;
  c.world.add(rug);
  const rugRing = new T.Mesh(
    ownGeo(c, new T.RingGeometry(2.25, 2.52, 18).rotateX(-Math.PI / 2)),
    c.kit.basic("#d9b36a"),
  );
  rugRing.position.y = 0.402;
  c.world.add(rugRing);

  const wallCols = t2 ? ["#443f63", "#3c3759"] : ["#5d564c", "#544d45"];
  wallCols.forEach((col, ci) => {
    const bases = [];
    for (let i = ci; i < 16; i += 2) {
      const a = (i / 16) * Math.PI * 2;
      bases.push(base(Math.sin(a) * 5.7, 2.5, Math.cos(a) * 5.7, 2.12, 4.2, 0.5, 0, a));
    }
    createInst(c, "box", col, bases, bases.map(() => -1));
  });
  const pb = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    pb.push(base(Math.sin(a) * 4.95, 2.35, Math.cos(a) * 4.95, 0.58, 3.9, 0.58, 0, a));
  }
  createInst(c, "cyl", t2 ? "#6a648c" : "#837a6c", pb, pb.map(() => -1));
  createInst(
    c,
    "box",
    t2 ? "#7a739e" : "#958b7a",
    pb.map((b) => ({ ...b, y: 4.28, sx: 0.84, sy: 0.24, sz: 0.84 })),
    pb.map(() => -1),
  );
  const wb = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    wb.push(base(Math.sin(a) * 5.43, 2.7, Math.cos(a) * 5.43, 0.62, 1.5, 0.14, i, a));
  }
  createInst(c, "box", t2 ? "#b78cff" : "#ffd27a", wb, wb.map(() => -1), null, { basic: true });

  // banners on walls
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const grp = group(c.world, Math.sin(a) * 5.3, 2.9, Math.cos(a) * 5.3);
    grp.rotation.y = a;
    c.kit.part(grp, "box", i % 2 ? "#8d3b6b" : "#3f5f9e", 0, 0, -0.1, 0.78, 1.5, 0.08);
    c.kit.part(grp, "box", "#ffd166", 0, 0.55, -0.06, 0.82, 0.1, 0.08, { basic: true });
  }
  c.ticks.push((t) => {
    rugRing.rotation.z = Math.sin(t * 0.8) * 0.04;
  });
  buildTowerStructures(c, which);
}

function exitDoor(c: Ctx) {
  const grp = group(c.world, 0, 0.4, 3.5);
  c.kit.part(grp, "box", "#2b1d15", 0, 1.2, 0.12, 1.45, 2.4, 0.22);
  c.kit.part(grp, "box", "#6b452c", -0.84, 1.25, 0.2, 0.22, 2.5, 0.34);
  c.kit.part(grp, "box", "#6b452c", 0.84, 1.25, 0.2, 0.22, 2.5, 0.34);
  c.kit.part(grp, "box", "#6b452c", 0, 2.55, 0.2, 1.95, 0.24, 0.38);
  c.kit.part(grp, "box", "#ffd166", 0.52, 1.15, 0.26, 0.12, 0.12, 0.08, { basic: true });
  addMarker(c, 0, 3.15, 3.25, "#ffd27a", 0.28);
}

export function buildTowerStructures(c: Ctx, which: "tower1" | "tower2") {
  exitDoor(c);
  if (which === "tower1") {
    for (let i = 0; i < 6; i++)
      addMesh(c, "box", "#8a8173", 0, 0.46 + i * 0.25, -2.2 - i * 0.24, 1.5, 0.26, 0.38);
    addMesh(c, "box", "#4b443c", -0.98, 1.6, -3.6, 0.3, 2.7, 0.42);
    addMesh(c, "box", "#4b443c", 0.98, 1.6, -3.6, 0.3, 2.7, 0.42);
    addMesh(c, "box", "#4b443c", 0, 3.02, -3.6, 2.35, 0.34, 0.46);
    addMarker(c, 0, 2.6, -3.2, "#7fe9ff", 0.3);
    return;
  }
  // tower2: stairs down hole with railings at (0, 3.5)
  addMesh(c, "box", "#0b0a14", 0, 0.415, 3.35, 1.7, 0.05, 1.55);
  for (let i = 0; i < 4; i++)
    addMesh(c, "box", "#6f6790", 0, 0.36 - i * 0.13, 2.75 + i * 0.26, 1.5, 0.16, 0.3);
  for (const sx of [-0.88, 0.88]) {
    addMesh(c, "box", "#7c5a3f", sx, 0.95, 2.72, 0.13, 1.0, 0.13);
    addMesh(c, "box", "#7c5a3f", sx, 0.95, 3.62, 0.13, 1.0, 0.13);
    addMesh(c, "box", "#7c5a3f", sx, 1.42, 3.17, 0.15, 0.12, 1.05);
  }
  addMarker(c, 0, 2.2, 3.35, "#7fe9ff", 0.26);
  buildRiftGate(c);
}

function buildRiftGate(c: Ctx) {
  const gz = -3.2;
  const ringMat = trackMat(c, new T.MeshLambertMaterial({ color: "#48435c", flatShading: true }));
  const ring = new T.Mesh(ownGeo(c, new T.TorusGeometry(1.18, 0.17, 8, 20)), ringMat);
  ring.position.set(0, 1.95, gz);
  c.world.add(ring);
  const discMat = trackMat(c, new T.MeshBasicMaterial({ color: "#1d1930" }));
  const disc = new T.Mesh(ownGeo(c, new T.CircleGeometry(1.02, 20)), discMat);
  disc.position.set(0, 1.95, gz + 0.03);
  c.world.add(disc);
  const swirlMat = trackMat(c, new T.MeshBasicMaterial({ color: "#2c2545" }));
  const swirl = new T.Mesh(ownGeo(c, new T.TorusGeometry(0.62, 0.07, 6, 16)), swirlMat);
  swirl.position.set(0, 1.95, gz + 0.1);
  c.world.add(swirl);
  addMesh(c, "box", "#5a5378", -1.62, 2.05, gz - 0.15, 0.55, 3.3, 0.6);
  addMesh(c, "box", "#5a5378", 1.62, 2.05, gz - 0.15, 0.55, 3.3, 0.6);
  addMesh(c, "box", "#6f6790", 0, 3.85, gz - 0.15, 3.9, 0.5, 0.68);
  addMesh(c, "box", "#4a4468", 0, 0.5, gz - 0.1, 3.4, 0.24, 1.0);
  const runeGroup = group(c.world);
  const runes: T.Mesh[] = [];
  for (let i = 0; i < 5; i++)
    runes.push(c.kit.part(runeGroup, "octa", "#ff8ae2", 0, 0, gz + 0.2, 0.2, 0.34, 0.2, { basic: true }));
  let wasActive: boolean | null = null;
  c.ticks.push((t) => {
    const active = golemDefeated(c.g);
    if (active !== wasActive) {
      wasActive = active;
      ringMat.color.set(active ? "#c15cff" : "#48435c");
      discMat.color.set(active ? "#7a2bb8" : "#1d1930");
      swirlMat.color.set(active ? "#ffd6ff" : "#2c2545");
      runeGroup.visible = active;
    }
    if (active) {
      discMat.color.setHSL(0.78 + 0.05 * Math.sin(t * 2.2), 0.75, 0.42 + 0.1 * Math.sin(t * 3));
      ring.rotation.z = t * 0.6;
      swirl.rotation.z = -t * 2.4;
      swirl.scale.setScalar(1 + 0.12 * Math.sin(t * 4));
      runes.forEach((r, i) => {
        const a = t * 1.4 + i * 1.2566;
        r.position.set(Math.cos(a) * 1.78, 1.95 + Math.sin(a) * 1.5, gz + 0.2);
        r.rotation.y = t * 2 + i;
      });
    } else {
      swirl.rotation.z = t * 0.3;
      swirl.scale.setScalar(1);
      ring.rotation.z = Math.sin(t * 0.6) * 0.1;
    }
  });
  void c.g;
}
