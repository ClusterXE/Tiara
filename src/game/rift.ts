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
  type InstBase,
} from "./gfx";

export function buildRift(c: Ctx) {
  const g = c.g;
  const rand = random(g.seed + ":rift");
  addMesh(c, "cyl", "#1c1136", 0, 0.3, 0, 34, 0.16, 34);
  const inner = new T.Mesh(
    ownGeo(c, new T.CircleGeometry(10.3, 30).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: "#33215a", flatShading: true })),
  );
  inner.position.y = 0.39;
  c.world.add(inner);
  const outer = new T.Mesh(
    ownGeo(c, new T.RingGeometry(10.3, 11.5, 30).rotateX(-Math.PI / 2)),
    trackMat(c, new T.MeshLambertMaterial({ color: "#241640", flatShading: true })),
  );
  outer.position.y = 0.392;
  c.world.add(outer);

  const runeA = new T.Mesh(
    ownGeo(c, new T.RingGeometry(3.5, 3.82, 28).rotateX(-Math.PI / 2)),
    c.kit.basic("#b56bff"),
  );
  runeA.position.set(0, 0.402, -2.6);
  c.world.add(runeA);
  const runeB = new T.Mesh(
    ownGeo(c, new T.RingGeometry(1.4, 1.56, 20).rotateX(-Math.PI / 2)),
    c.kit.basic("#ff8ae2"),
  );
  runeB.position.set(0, 0.402, 0);
  c.world.add(runeB);
  const runeC = new T.Mesh(
    ownGeo(c, new T.RingGeometry(0.95, 1.06, 16).rotateX(-Math.PI / 2)),
    c.kit.basic("#7fe9ff"),
  );
  runeC.position.set(0, 0.402, 3.4);
  c.world.add(runeC);
  c.ticks.push((t) => {
    runeA.rotation.z = t * 0.18;
    runeB.rotation.z = -t * 0.3;
    const s = 1 + 0.04 * Math.sin(t * 2.4);
    runeB.scale.setScalar(s);
    c.kit.basic("#ff8ae2");
  });

  const islands: InstBase[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rand() * 0.25;
    const rr = 13.6 + rand() * 4;
    const yy = 0.9 + rand() * 3.2;
    islands.push(
      base(Math.sin(a) * rr, yy, Math.cos(a) * rr, 2.4 + rand() * 2.4, 1.1 + rand() * 1.0, 2.4 + rand() * 2.2, rand() * 6.28, rand() * 3),
    );
  }
  createInst(c, "ball", "#2c1c4a", islands, islands.map(() => -1), "float", { amp: 0.28 });
  ["#d66bff", "#7fe9ff", "#ff8ae2"].forEach((col, ci) => {
    const b: InstBase[] = [];
    for (let i = 0; i < 8; i++) {
      const src = islands[(i * 2 + ci) % 16];
      b.push(
        base(src.x * 0.96, src.y + 1.3 + (i % 2) * 0.5, src.z * 0.96, 0.38, 1.5 + (i % 3) * 0.4, 0.38, src.phase, src.ry, 0, (i % 2 ? 1 : -1) * 0.35),
      );
    }
    createInst(c, "octa", col, b, b.map(() => -1), "float", { basic: true, amp: 0.28 });
  });

  const spikes: InstBase[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2;
    const rr = 11.3 + (i % 2) * 0.7;
    const h = 3.2 + ((i * 3) % 4) * 1.1;
    spikes.push(base(Math.sin(a) * rr, 0.3 + h * 0.42, Math.cos(a) * rr, 0.95, h, 0.95, 0, i, 0, (i % 2 ? 1 : -1) * 0.16));
  }
  createInst(c, "cone", "#1a1030", spikes, spikes.map(() => -1));

  // big edge crystals (static)
  ["#7a3bd6", "#c15cff"].forEach((col, ci) => {
    const b: InstBase[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + ci * 0.45 + 0.5;
      const rr = 10.9;
      const h = 1.6 + ((i * 3) % 3) * 0.5;
      b.push(base(Math.sin(a) * rr, 0.4 + h * 0.45, Math.cos(a) * rr, 0.44, h, 0.44, i, a, 0, (i % 2 ? 1 : -1) * 0.25));
    }
    createInst(c, "octa", col, b, b.map(() => -1), "float", { basic: true, amp: 0.04 });
  });

  buildRiftExit(c);
}

function buildRiftExit(c: Ctx) {
  const gz = 7.55;
  const exMat = trackMat(c, new T.MeshBasicMaterial({ color: "#7fe9ff" }));
  const ring = new T.Mesh(ownGeo(c, new T.TorusGeometry(1.08, 0.15, 8, 18)), exMat);
  ring.position.set(0, 1.82, gz);
  c.world.add(ring);
  const exDisc = trackMat(c, new T.MeshBasicMaterial({ color: "#3a2466" }));
  const disc = new T.Mesh(ownGeo(c, new T.CircleGeometry(0.94, 18)), exDisc);
  disc.position.set(0, 1.82, gz + 0.03);
  c.world.add(disc);
  const swirlMat = trackMat(c, new T.MeshBasicMaterial({ color: "#ffd6ff" }));
  const swirl = new T.Mesh(ownGeo(c, new T.TorusGeometry(0.55, 0.06, 6, 14)), swirlMat);
  swirl.position.set(0, 1.82, gz + 0.1);
  c.world.add(swirl);
  for (const s of [-1, 1]) {
    c.kit.part(c.world, "octa", "#9a6bff", s * 1.52, 1.75, gz, 0.5, 3.3, 0.5, { rz: -s * 0.15, basic: true });
    c.kit.part(c.world, "ball", "#2c1c4a", s * 1.52, 0.42, gz, 1.0, 0.6, 1.0);
  }
  c.kit.part(c.world, "box", "#3a2a6b", 0, 3.55, gz, 3.4, 0.34, 0.5);
  addMarker(c, 0, 3.45, gz, "#ff8ae2", 0.3);
  c.ticks.push((t) => {
    exMat.color.setHSL(0.52 + 0.07 * Math.sin(t * 1.6), 0.85, 0.64);
    exDisc.color.setHSL(0.76 + 0.05 * Math.sin(t * 2.1), 0.55, 0.3 + 0.04 * Math.sin(t * 3));
    ring.rotation.z = Math.sin(t * 0.8) * 0.12;
    swirl.rotation.z = -t * 2.8;
    swirl.scale.setScalar(1 + 0.14 * Math.sin(t * 3.2));
    disc.rotation.z = t * 0.5;
  });
}
