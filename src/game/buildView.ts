import * as T from "three/webgpu";
import { height, type Game, type Structure } from "./model";

const SIZE: Partial<Record<Structure["kind"], [number, number, number, number, string]>> = {
  floor: [2, 0.16, 2, 0.08, "#9a7048"],
  wall: [2, 1.8, 0.24, 0.9, "#8a5a36"],
  door: [1.1, 1.7, 0.2, 0.85, "#4d2f1e"],
  roof: [2.2, 0.18, 2.2, 2.0, "#7a3b34"],
};

export function createBuildView() {
  const group = new T.Group();
  const box = new T.BoxGeometry(1, 1, 1);
  const mats = new Map<string, T.MeshStandardMaterial>();
  const mat = (color: string) => {
    let m = mats.get(color);
    if (!m) mats.set(color, (m = new T.MeshStandardMaterial({ color, roughness: 0.9 })));
    return m;
  };
  const pieces = new T.Group();
  const ghost = new T.Mesh(box, new T.MeshBasicMaterial({ transparent: true, opacity: 0.45 }));
  ghost.visible = false;
  group.add(pieces, ghost);
  let signature = "";
  const place = (mesh: T.Mesh, g: Game, s: Structure) => {
    const [w, h, d, y] = SIZE[s.kind] ?? [0.8, 0.8, 0.8, 0.4];
    mesh.scale.set(w, h, d);
    mesh.position.set(s.x, height(g, s.x, s.z) + y, s.z);
    mesh.rotation.y = s.rot % 2 ? Math.PI / 2 : 0;
  };
  return {
    group,
    preview(g: Game, s: Structure | null, ok: boolean) {
      ghost.visible = !!s;
      if (!s) return;
      place(ghost, g, s);
      ghost.material.color.set(ok ? "#6dff8a" : "#ff5b5b");
    },
    update(g: Game) {
      group.visible = g.layer === "surface";
      const next = JSON.stringify(g.structures);
      if (next !== signature) {
        signature = next;
        pieces.clear();
        for (const s of g.structures) {
          const mesh = new T.Mesh(box, mat(SIZE[s.kind]?.[4] ?? "#b08d57"));
          place(mesh, g, s);
          // An open door swings aside.
          if (s.open) mesh.rotation.y += Math.PI / 2.3;
          mesh.userData = s;
          pieces.add(mesh);
        }
      }
      // Lift the roof out of the way while the hero stands under it.
      for (const m of pieces.children) {
        const s = m.userData as Structure;
        m.visible = s.kind !== "roof" || Math.hypot(s.x - g.x, s.z - g.z) > 2.2;
      }
    },
  };
}
