export type PathKind = "dirt" | "paved";
const SPACING = 56;
const WIDTH = 0.85;

/** Where a path of one family runs, measured across it. */
const course = (along: number, lane: number) =>
  lane * SPACING +
  5.5 * Math.sin(along * 0.053 + lane * 1.7) +
  3.2 * Math.sin(along * 0.19 + lane * 0.6) +
  1.1 * Math.sin(along * 0.37 - lane * 0.8);

/** The long wave shared by every lane, evaluated at lane 0. */
const wave = (along: number) =>
  5.5 * Math.sin(along * 0.053) + 3.2 * Math.sin(along * 0.19) + 1.1 * Math.sin(along * 0.37);

/** Surface changes along the way: old paving by the settlement, trodden earth and overgrown gaps. */
const surfaceAt = (along: number, lane: number): PathKind | null => {
  const v = Math.sin(along * 0.083 + lane * 2.1) + 0.6 * Math.sin(along * 0.031 - lane);
  // Paving survives only inside the old settlement; the wilds are earth tracks.
  if (v > 0.25 && Math.hypot(along, lane * SPACING) < 27) return "paved";
  // Trails fade into grass and moss for long stretches before picking up again.
  if (v < -1.2) return null;
  return "dirt";
};

/** Deterministic 0..1 hash used for moss, rotation and size of path dressing. */
export const pathHash = (x: number, z: number, salt = 0) => {
  const v = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** How much moss has reclaimed a spot on a path (0..1). */
export const pathMoss = (x: number, z: number) =>
  Math.min(1, Math.max(0, 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17) * Math.sin(x * 0.09 - z * 0.27 + 1.3)));

/** Points of every path crossing the given square, for drawing. */
export function pathPoints(minX: number, minZ: number, size: number, step = 0.55) {
  const points: { x: number; z: number; kind: PathKind; yaw: number }[] = [];
  for (const vertical of [true, false]) {
    const [a0, c0] = vertical ? [minZ, minX] : [minX, minZ];
    const first = Math.floor((c0 - 12) / SPACING);
    const last = Math.ceil((c0 + size + 12) / SPACING);
    for (let lane = first; lane <= last; lane++) {
      const id = vertical ? lane : lane + 0.5;
      for (let along = Math.ceil(a0 / step) * step; along < a0 + size; along += step) {
        const across = course(along, id);
        if (across < c0 - 1 || across >= c0 + size + 1) continue;
        const kind = surfaceAt(along, id);
        if (!kind) continue;
        if (across < c0 || across >= c0 + size) continue;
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

/** Fast exact test for whether a world position belongs to a trail. */
export function onPath(x: number, z: number) {
  const guessV = Math.round((x - wave(z)) / SPACING);
  for (let d = -1; d <= 1; d++) {
    const lane = guessV + d;
    if (Math.abs(x - course(z, lane)) < WIDTH && surfaceAt(z, lane)) return true;
  }
  const guessH = Math.round((z - wave(x)) / SPACING - 0.5);
  for (let d = -1; d <= 1; d++) {
    const id = guessH + d + 0.5;
    if (Math.abs(z - course(x, id)) < WIDTH && surfaceAt(x, id)) return true;
  }
  return false;
}
