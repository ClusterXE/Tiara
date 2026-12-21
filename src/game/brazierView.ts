import * as T from "three/webgpu";
import type { Game } from "./model";
import { BRAZIERS, lit, puzzleAt } from "./puzzles";

export function createBraziers() {
  const group = new T.Group();
  const bowl = new T.CylinderGeometry(0.42, 0.24, 0.8, 8);
  const fire = new T.ConeGeometry(0.28, 0.7, 7);
  const stone = new T.MeshStandardMaterial({ color: "#77707f", roughness: 0.9 });
  const glow = new T.MeshBasicMaterial({ color: "#ffb347" });
  const flames = BRAZIERS.map((b) => {
    const base = new T.Mesh(bowl, stone);
    base.position.set(b.x, 0.8, b.z);
    const flame = new T.Mesh(fire, glow);
    flame.position.set(b.x, 1.55, b.z);
    group.add(base, flame);
    return flame;
  });
  return {
    group,
    update(g: Game, time: number) {
      group.visible = !!puzzleAt(g.layer);
      flames.forEach((f, i) => {
        f.visible = group.visible && lit(g, i);
        f.scale.y = 1 + 0.18 * Math.sin(time * 9 + i * 2);
      });
    },
  };
}
