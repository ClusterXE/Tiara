import { height, type Game } from "./model";

const CELL = 56;
export const CAVE_RADIUS = 4.2;

/** One walk-in grotto per land cell around the home island. */
export function cavesNear(g: Game, x = g.x, z = g.z) {
  const found: { x: number; z: number; id: string }[] = [];
  const home = { ...g, layer: "surface" as const };
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const cx = Math.floor(x / CELL) + i;
      const cz = Math.floor(z / CELL) + j;
      for (let n = 0; n < 8; n++) {
        const px = (cx + 0.2 + ((n * 0.37) % 0.6)) * CELL;
        const pz = (cz + 0.2 + ((n * 0.53) % 0.6)) * CELL;
        if (Math.hypot(px, pz) < g.radius + 16 || height(home, px, pz) < 0.4) continue;
        found.push({ x: px, z: pz, id: `c${cx},${cz}` });
        break;
      }
    }
  return found;
}

/** The rock ring is solid except for the mouth facing south (+z). */
export function caveWall(g: Game, x: number, z: number) {
  return cavesNear(g, x, z).some((c) => {
    const d = Math.hypot(x - c.x, z - c.z);
    return Math.abs(d - CAVE_RADIUS) < 0.55 && !(z > c.z && Math.abs(x - c.x) < 1.5);
  });
}
