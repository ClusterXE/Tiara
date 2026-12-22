import * as T from "three/webgpu";
import { height, type Game } from "./model";
import { pathPoints, type PathKind } from "./paths";

const CELL = 32;

export function createPathView() {
  const group = new T.Group();
  const looks: Record<PathKind, [T.BufferGeometry, T.Material]> = {
    dirt: [
      new T.CircleGeometry(0.7, 7).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: "#a98d5c", roughness: 1 }),
    ],
    paved: [
      new T.CylinderGeometry(0.3, 0.34, 0.09, 6),
      new T.MeshStandardMaterial({ color: "#a7a9a4", flatShading: true }),
    ],
  };
  let key = "";
  const dummy = new T.Object3D();
  return {
    group,
    update(g: Game) {
      group.visible = g.layer === "surface";
      const cx = Math.floor(g.x / CELL);
      const cz = Math.floor(g.z / CELL);
      // Rebuilt only when the hero crosses into another cell.
      if (!group.visible || key === `${g.seed}:${cx},${cz}`) return;
      key = `${g.seed}:${cx},${cz}`;
      group.children.forEach((m) => (m as T.InstancedMesh).dispose());
      group.clear();
      const points = pathPoints((cx - 1) * CELL, (cz - 1) * CELL, CELL * 3).filter(
        (p) => height(g, p.x, p.z) > 0.1,
      );
      for (const kind of ["dirt", "paved"] as const) {
        const own = points.filter((p) => p.kind === kind);
        // Paving is laid as two offset rows of stones.
        const rows = kind === "paved" ? [-0.34, 0.34] : [0];
        const mesh = new T.InstancedMesh(...looks[kind], own.length * rows.length);
        mesh.frustumCulled = false;
        let n = 0;
        for (const p of own)
          for (const side of rows) {
            const x = p.x + Math.cos(p.yaw) * side;
            const z = p.z - Math.sin(p.yaw) * side + (side > 0 ? 0.22 : 0);
            dummy.position.set(x, height(g, x, z) + (kind === "paved" ? 0.05 : 0.04 + (n % 3) * 0.004), z);
            dummy.rotation.set(0, p.yaw + (n % 5) * 0.4, 0);
            dummy.updateMatrix();
            mesh.setMatrixAt(n++, dummy.matrix);
          }
        group.add(mesh);
      }
    },
  };
}
