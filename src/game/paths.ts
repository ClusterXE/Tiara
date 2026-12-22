export type PathKind = "dirt" | "paved";
const SPACING = 56;
const WIDTH = 0.85;

/** Where a path of one family runs, measured across it. */
const course = (along: number, lane: number) =>
  lane * SPACING + 5 * Math.sin(along * 0.07 + lane) + 2.5 * Math.sin(along * 0.19);

/** Surface changes along the way: paved stretches, trodden earth and overgrown gaps. */
const surfaceAt = (along: number, lane: number): PathKind | null => {
  const v = Math.sin(along * 0.083 + lane * 2.1) + 0.6 * Math.sin(along * 0.031 - lane);
  // Paving survives only by the old settlement; the wilds have earth tracks.
  return v > 0.7 && Math.hypot(along, lane * SPACING) < 40 ? "paved" : v > -0.55 ? "dirt" : null;
};

/** Points of every path crossing the given square, for drawing. */
export function pathPoints(minX: number, minZ: number, size: number, step = 0.55) {
  const points: { x: number; z: number; kind: PathKind; yaw: number }[] = [];
  for (const vertical of [true, false]) {
    const [a0, c0] = vertical ? [minZ, minX] : [minX, minZ];
    const first = Math.floor((c0 - 8) / SPACING);
    const last = Math.ceil((c0 + size + 8) / SPACING);
    for (let lane = first; lane <= last; lane++) {
      const id = vertical ? lane : lane + 0.5;
      for (let along = Math.ceil(a0 / step) * step; along < a0 + size; along += step) {
        const across = course(along, id);
        const kind = surfaceAt(along, id);
        if (!kind || across < c0 || across >= c0 + size) continue;
        const turn = Math.atan(course(along + 1, id) - across);
        points.push(
          vertical
            ? { x: across, z: along, kind, yaw: turn }
            : { x: along, z: across, kind, yaw: Math.PI / 2 - turn },
        );
      }
    }
  }
  return points;
}

export function onPath(x: number, z: number) {
  return pathPoints(x - WIDTH, z - WIDTH, WIDTH * 2, 0.55).length > 0;
}
