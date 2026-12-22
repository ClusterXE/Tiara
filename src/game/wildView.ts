import * as T from "three/webgpu";
import { positionGeometry, positionLocal, sin, uniform, vec3 } from "three/tsl";
import { height, type Game } from "./model";
import { CHUNK, biomeAt, chunkThings, type Biome } from "./wild";
import { windAt } from "./wind";
import { onPath } from "./paths";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const RANGE = 2;
const cold = (x: number, z: number) => Math.sin(x * 0.013) * Math.cos(z * 0.011) > 0.45;

export function createWildView() {
  const group = new T.Group();
  const land = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true });
  const paint = (color: string) => new T.MeshStandardMaterial({ color, flatShading: true });
  const wind = uniform(new T.Vector2());
  const clock = uniform(0);
  /** Vertices bend further the higher they sit above the plant's root. */
  const swaying = (color: string) => {
    const m = new T.MeshStandardNodeMaterial({ color, flatShading: true });
    const wave = sin(clock.mul(2.4).add(positionLocal.x.mul(0.45)).add(positionLocal.z.mul(0.3)));
    const bend = positionGeometry.y.max(0).mul(wave.mul(0.12).add(0.14));
    m.positionNode = positionLocal.add(vec3(wind.x.mul(bend), 0, wind.y.mul(bend)));
    return m;
  };
  // Layered crowns instead of one cone.
  const tiers = (r: number, lift: number, h: number) =>
    mergeGeometries([0, 1, 2, 3].map((i) =>
      new T.ConeGeometry(r - i * r * 0.19, h, 9).rotateY(i).translate(0, lift + i * 0.62, 0)));
  const blade = (h: number) => new T.ConeGeometry(0.08, h, 3).translate(0, h / 2, 0);
  const parts = {
    bark: [new T.CylinderGeometry(0.16, 0.28, 1.3, 7).translate(0, 0.65, 0), paint("#6b4a32")],
    snow: [tiers(0.72, 1.82, 0.5), swaying("#f2f7fb")],
    birch: [mergeGeometries([[0, 2.4, 0, 0.85], [0.5, 2.95, 0.2, 0.55], [-0.45, 2.85, -0.2, 0.6]].map(
      ([x, y, z, s]) => new T.IcosahedronGeometry(s, 1).translate(x, y, z))), swaying("#a9c65a")],
    trunk: [new T.CylinderGeometry(0.14, 0.2, 2, 6).translate(0, 1, 0), paint("#e4e0d2")],
    tall: [blade(0.85), swaying("#8fae48")],
    dry: [blade(0.5), swaying("#cdbb6a")],
    reed: [blade(1.3), swaying("#6f8f4e")],
    bush: [new T.DodecahedronGeometry(0.45).translate(0, 0.3, 0), swaying("#4f7f45")],
    red: [new T.OctahedronGeometry(0.11).translate(0, 0.42, 0), swaying("#e8605a")],
    blue: [new T.OctahedronGeometry(0.1).translate(0, 0.36, 0), swaying("#7fa6ff")],
    white: [new T.OctahedronGeometry(0.09).translate(0, 0.3, 0), swaying("#fff3c4")],
    shroom: [new T.ConeGeometry(0.2, 0.18, 8).translate(0, 0.26, 0), paint("#c4533f")],
    log: [new T.CylinderGeometry(0.22, 0.26, 1.7, 7).rotateZ(Math.PI / 2).translate(0, 0.22, 0), paint("#6d4c33")],
    tree: [tiers(1.15, 1.35, 1.15), swaying("#3f6b4c")],
    stump: [new T.CylinderGeometry(0.3, 0.38, 0.4, 7).translate(0, 0.2, 0), paint("#80593a")],
    rock: [new T.DodecahedronGeometry(0.6).translate(0, 0.3, 0), paint("#858b8c")],
    pearl: [new T.SphereGeometry(0.22, 8, 6).translate(0, 0.25, 0), new T.MeshBasicMaterial({ color: "#f4e9ff" })],
    grass: [new T.ConeGeometry(0.09, 0.45, 3).translate(0, 0.2, 0), swaying("#b4c95c")],
  } as const;
  const water = new T.Mesh(
    new T.PlaneGeometry(240, 240).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: "#2b8ca6", transparent: true, opacity: 0.72 }),
  );
  water.position.y = -0.5;
  group.add(water);
  const chunks = new Map<string, T.Group>();
  let felled = -1;
  const colors = ["#bfb27a", "#7f9f50", "#59783f", "#7d776e", "#eef2f4"].map((c) => new T.Color(c));

  function build(g: Game, cx: number, cz: number) {
    const chunk = new T.Group();
    const geo = new T.PlaneGeometry(CHUNK, CHUNK, 14, 14)
      .rotateX(-Math.PI / 2)
      .translate((cx + 0.5) * CHUNK, 0, (cz + 0.5) * CHUNK);
    const pos = geo.attributes.position;
    const tint: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = Math.hypot(x, z) < g.radius + 4 ? -4 : height(g, x, z) + 0.02;
      pos.setY(i, y);
      const c = colors[y > 0.2 && cold(x, z) ? 4 : y < 0.2 ? 0 : y < 1.6 ? 1 : y < 3.2 ? 2 : y < 5.2 ? 3 : 4];
      tint.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    geo.computeVertexNormals();
    chunk.add(new T.Mesh(geo, land));
    const things = chunkThings(g, cx, cz);
    const dummy = new T.Object3D();
    const scatter = (kind: keyof typeof parts, at: { x: number; z: number }[]) => {
      if (!at.length) return;
      const mesh = new T.InstancedMesh(parts[kind][0], parts[kind][1], at.length);
      at.forEach((p, i) => {
        dummy.position.set(p.x, height(g, p.x, p.z), p.z);
        dummy.scale.setScalar(0.8 + ((i * 7) % 5) / 10);
        // A third of the grass blades grow shorter.
        if (kind === "grass" && i % 3 === 0) dummy.scale.y *= 0.6;
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      chunk.add(mesh);
    };
    // Ground cover: dense, seeded by position, and different in every biome.
    const COVER: Record<Biome, (keyof typeof parts)[]> = {
      meadow: ["grass", "grass", "grass", "grass", "red", "blue", "white", "bush"],
      pines: ["grass", "grass", "shroom", "bush", "log", "grass"],
      birches: ["grass", "grass", "white", "blue", "shroom", "bush"],
      highland: ["grass", "grass", "grass", "grass", "white"],
    };
    const cover = new Map<keyof typeof parts, { x: number; z: number }[]>();
    const noise = (n: number) => {
      const v = Math.sin(n * 12.9898 + cx * 78.233 + cz * 37.719) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < 260; i++) {
      const px = (cx + noise(i)) * CHUNK;
      const pz = (cz + noise(i + 500.5)) * CHUNK;
      const y = height(g, px, pz);
      if (Math.hypot(px, pz) < g.radius + 14 || y < -0.55 || onPath(px, pz)) continue;
      const list = COVER[biomeAt(px, pz)];
      let kind = y < 0.15 ? "reed" : list[Math.floor(noise(i + 900) * list.length)];
      if (kind === "log" && noise(i + 1300) > 0.2) kind = "grass";
      // Plants grow in small clumps, single objects stand alone.
      const clump = kind === "log" || kind === "bush" ? 1 : 3;
      const at = cover.get(kind) ?? [];
      for (let k = 0; k < clump; k++) at.push({ x: px + k * 0.27, z: pz + ((k * 7) % 3) * 0.23 });
      cover.set(kind, at);
    }
    cover.forEach((at, kind) => scatter(kind, at));
    const left = things.filter((t) => !g.felled.includes(t.id));
    const trees = left.filter((t) => t.kind === "tree");
    const birches = trees.filter((t) => biomeAt(t.x, t.z) === "birches");
    scatter("birch", birches);
    scatter("trunk", birches);
    const pines = trees.filter((t) => !birches.includes(t));
    scatter("tree", pines);
    scatter("bark", pines);
    scatter("snow", pines.filter((t) => cold(t.x, t.z) || height(g, t.x, t.z) > 3.2));
    for (const kind of ["rock", "pearl"] as const)
      scatter(kind, left.filter((t) => t.kind === kind));
    scatter("stump", [
      ...left.filter((t) => t.kind === "stump"),
      ...things.filter((t) => t.kind === "tree" && g.felled.includes(t.id)),
    ]);
    chunk.traverse((m) => {
      m.castShadow = m !== chunk.children[0];
      m.receiveShadow = true;
    });
    return chunk;
  }
  const drop = (key: string) => {
    const chunk = chunks.get(key);
    if (!chunk) return;
    group.remove(chunk);
    chunk.children.forEach((m) => {
      if (m instanceof T.InstancedMesh) m.dispose();
      else if (m instanceof T.Mesh) m.geometry.dispose();
    });
    chunks.delete(key);
  };
  return {
    group,
    update(g: Game, time: number) {
      const w = windAt(time, g.x, g.z);
      wind.value.set(w.x, w.z);
      clock.value = time;
      group.visible = g.layer === "surface";
      if (!group.visible) return;
      water.position.x = g.x;
      water.position.z = g.z;
      if (felled !== g.felled.length) {
        felled = g.felled.length;
        [...chunks.keys()].forEach(drop);
      }
      const cx = Math.floor(g.x / CHUNK);
      const cz = Math.floor(g.z / CHUNK);
      const wanted = new Set<string>();
      for (let i = -RANGE; i <= RANGE; i++)
        for (let j = -RANGE; j <= RANGE; j++) wanted.add(`${cx + i},${cz + j}`);
      [...chunks.keys()].filter((k) => !wanted.has(k)).forEach(drop);
      // At most two new chunks per frame, so walking never stalls.
      let budget = 2;
      for (const key of wanted) {
        if (chunks.has(key) || !budget) continue;
        budget--;
        const [x, z] = key.split(",").map(Number);
        const chunk = build(g, x, z);
        chunks.set(key, chunk);
        group.add(chunk);
      }
    },
  };
}
