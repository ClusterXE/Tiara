import * as T from "three/webgpu";
import { height, type Game } from "./model";
import { CAVE_RADIUS, cavesNear } from "./caves";

export function createCaveView() {
  const group = new T.Group();
  const rock = new T.DodecahedronGeometry(1);
  const stone = new T.MeshStandardMaterial({ color: "#6f6a66", flatShading: true });
  const gem = new T.MeshBasicMaterial({ color: "#7ff0ff" });
  let key = "";
  const add = (to: T.Group, mat: T.Material, x: number, y: number, z: number, s: number) => {
    const m = new T.Mesh(rock, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.rotation.set(x, z, s);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
  };
  return {
    group,
    update(g: Game) {
      group.visible = g.layer === "surface";
      if (!group.visible) return;
      const caves = cavesNear(g);
      const next = g.seed + caves.map((c) => c.id).join();
      if (next !== key) {
        key = next;
        group.clear();
        for (const c of caves) {
          const cave = new T.Group();
          const roof = new T.Group();
          const y = height(g, c.x, c.z);
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            const x = c.x + Math.cos(a) * CAVE_RADIUS;
            const z = c.z + Math.sin(a) * CAVE_RADIUS;
            const front = Math.sin(a) > 0.3;
            if (z > c.z && Math.abs(x - c.x) < 1.5) continue;
            add(cave, stone, x, y + 0.5, z, front ? 0.8 : 1.3);
            if (!front) add(roof, stone, c.x + Math.cos(a) * 2.6, y + 2.6, c.z + Math.sin(a) * 2.6, 1.7);
          }
          add(roof, stone, c.x, y + 3.2, c.z - 0.6, 2.4);
          for (let i = 0; i < 5; i++) add(cave, gem, c.x - 2 + i, y + 0.25, c.z - 2.6 + (i % 2), 0.22);
          roof.userData = c;
          cave.add(roof);
          group.add(cave);
        }
      }
      // The vault opens up while the hero is inside.
      for (const cave of group.children) {
        const roof = cave.children[cave.children.length - 1];
        const c = roof.userData as { x: number; z: number };
        roof.visible = Math.hypot(g.x - c.x, g.z - c.z) > CAVE_RADIUS + 1.5;
      }
    },
  };
}
