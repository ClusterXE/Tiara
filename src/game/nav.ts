import { type Game, type Point, dist, walkable } from "./model";

type NavCache = { target: Point; path: Point[]; at: number };
const paths = new WeakMap<object, NavCache>();
const cell = (x: number) => Math.round(x);
const key = (x: number, z: number) => `${x},${z}`;

function clearLine(g: Game, from: Point, to: Point) {
  const d = dist(from, to);
  const samples = Math.min(32, Math.max(2, Math.ceil(d * 2)));
  for (let i = 1; i < samples; i++) {
    const t = i / samples;
    const x = from.x + (to.x - from.x) * t;
    const z = from.z + (to.z - from.z) * t;
    if (!walkable(g, x, z)) return false;
  }
  return true;
}

function nearestFree(g: Game, p: Point): Point {
  if (walkable(g, cell(p.x), cell(p.z))) return { x: cell(p.x), z: cell(p.z) };
  for (let r = 1; r <= 4; r++) {
    for (let dx = -r; dx <= r; dx++)
      for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = cell(p.x) + dx;
        const z = cell(p.z) + dz;
        if (walkable(g, x, z)) return { x, z };
      }
  }
  return { x: cell(p.x), z: cell(p.z) };
}

/** Grid A* over walkable cells. Buildings are obstacles via `walkable`. */
export function findPath(g: Game, from: Point, to: Point): Point[] {
  const start = nearestFree(g, from);
  const goal = nearestFree(g, to);
  const startKey = key(start.x, start.z);
  const goalKey = key(goal.x, goal.z);
  const open: { p: Point; g: number; f: number }[] = [
    { p: start, g: 0, f: dist(start, goal) },
  ];
  const came = new Map<string, string>();
  const best = new Map<string, number>([[startKey, 0]]);
  const closed = new Set<string>();
  let guard = 0;
  while (open.length && guard++ < 900) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    const ck = key(cur.p.x, cur.p.z);
    if (ck === goalKey) {
      const path: Point[] = [cur.p];
      let k = ck;
      while (came.has(k)) {
        k = came.get(k)!;
        const [x, z] = k.split(",").map(Number);
        path.push({ x, z });
      }
      return path.reverse();
    }
    if (closed.has(ck)) continue;
    closed.add(ck);
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cur.p.x + dx;
      const nz = cur.p.z + dz;
      if (!walkable(g, nx, nz)) continue;
      const nk = key(nx, nz);
      const ng = cur.g + 1;
      if ((best.get(nk) ?? Infinity) <= ng) continue;
      best.set(nk, ng);
      came.set(nk, ck);
      open.push({ p: { x: nx, z: nz }, g: ng, f: ng + dist({ x: nx, z: nz }, goal) });
    }
  }
  return [goal];
}

/** Steering direction: straight when possible, A* around obstacles. */
export function navDirection(g: Game, from: Point, to: Point, owner?: object) {
  if (clearLine(g, from, to)) {
    if (owner) paths.delete(owner);
    const d = dist(from, to) || 1;
    return { x: (to.x - from.x) / d, z: (to.z - from.z) / d };
  }
  const cached = owner ? paths.get(owner) : undefined;
  const stale =
    !cached ||
    (g.time - cached.at > 0.6) ||
    dist(cached.target, to) > 1.2;
  let path = cached?.path ?? [];
  if (stale) {
    path = findPath(g, from, to);
    if (owner) paths.set(owner, { target: { ...to }, path, at: g.time });
  }
  while (path.length > 1 && dist(path[0], from) < 0.6) path.shift();
  const target = path[0] ?? to;
  const d = dist(from, target) || 1;
  return { x: (target.x - from.x) / d, z: (target.z - from.z) / d };
}
