import * as T from "three/webgpu";
import { height, type Game } from "./model";
import { CHUNK, chunkThings } from "./wild";

const RANGE = 2;

export function createWildView() {
  const group = new T.Group();
  const land = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true });
  const paint = (color: string) => new T.MeshStandardMaterial({ color, flatShading: true });
  const parts = {
    tree: [new T.ConeGeometry(1, 2.8, 6).translate(0, 2, 0), paint("#3f6b4c")],
    stump: [new T.CylinderGeometry(0.3, 0.38, 0.4, 7).translate(0, 0.2, 0), paint("#80593a")],
    rock: [new T.DodecahedronGeometry(0.6).translate(0, 0.3, 0), paint("#858b8c")],
    pearl: [new T.SphereGeometry(0.22, 8, 6).translate(0, 0.25, 0), new T.MeshBasicMaterial({ color: "#f4e9ff" })],
    grass: [new T.ConeGeometry(0.09, 0.45, 3).translate(0, 0.2, 0), paint("#b4c95c")],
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
      const c = colors[y < 0.2 ? 0 : y < 1.6 ? 1 : y < 3.2 ? 2 : y < 5.2 ? 3 : 4];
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
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      chunk.add(mesh);
    };
    const left = things.filter((t) => !g.felled.includes(t.id));
    for (const kind of ["tree", "rock", "pearl"] as const)
      scatter(kind, left.filter((t) => t.kind === kind));
    scatter("stump", [
      ...left.filter((t) => t.kind === "stump"),
      ...things.filter((t) => t.kind === "tree" && g.felled.includes(t.id)),
    ]);
    scatter(
      "grass",
      things.flatMap((t) =>
        t.kind === "tree" ? [{ x: t.x + 1.3, z: t.z + 0.6 }, { x: t.x - 0.9, z: t.z + 1.4 }] : [],
      ),
    );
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
    update(g: Game) {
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
