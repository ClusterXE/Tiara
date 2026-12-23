import * as T from "three/webgpu";
import type { Game } from "./model";
import { WIND_BASIS_SIZE, windBasis } from "./wind";

export type PartOpts = {
  basic?: boolean;
  rx?: number;
  ry?: number;
  rz?: number;
};

export class Kit {
  geos = new Map<string, T.BufferGeometry>();
  mats = new Map<string, T.Material>();

  geo(key: string, make: () => T.BufferGeometry) {
    let g = this.geos.get(key);
    if (!g) {
      g = make();
      this.geos.set(key, g);
    }
    return g;
  }
  lambert(color: string) {
    const key = "l:" + color;
    let m = this.mats.get(key) as T.MeshLambertMaterial | undefined;
    if (!m) {
      m = new T.MeshLambertMaterial({ color, flatShading: true });
      this.mats.set(key, m);
    }
    return m;
  }
  basic(color: string) {
    const key = "b:" + color;
    let m = this.mats.get(key) as T.MeshBasicMaterial | undefined;
    if (!m) {
      m = new T.MeshBasicMaterial({ color });
      this.mats.set(key, m);
    }
    return m;
  }
  part(
    parent: T.Object3D,
    geoKey: string,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    opts: PartOpts = {},
  ) {
    const m = new T.Mesh(
      this.geos.get(geoKey)!,
      opts.basic ? this.basic(color) : this.lambert(color),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rz) m.rotation.z = opts.rz;
    parent.add(m);
    return m;
  }
  dispose() {
    for (const g of this.geos.values()) g.dispose();
    for (const m of this.mats.values()) m.dispose();
    this.geos.clear();
    this.mats.clear();
  }
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export type InstAnim = "sway" | "grass" | "float" | "orbit";
export type InstBase = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  phase: number;
};
export type InstLayer = {
  mesh: T.InstancedMesh;
  ids: number[];
  base: InstBase[];
  anim: InstAnim | null;
  active: number[];
  amp?: number;
  orbit?: { speed: number };
  wind?: Float64Array;
  cosRy?: Float64Array;
  sinRy?: Float64Array;
};

export type Ctx = {
  kit: Kit;
  g: Game;
  world: T.Group;
  quality: number;
  inst: InstLayer[];
  ticks: ((t: number, dt: number) => void)[];
  markers: { mesh: T.Mesh; baseY: number; phase: number; speed: number }[];
  geos: Set<T.BufferGeometry>;
  mats: Set<T.Material>;
  dummy: T.Object3D;
};

export function ownGeo<T extends T.BufferGeometry>(c: Ctx, g: T): T {
  c.geos.add(g);
  return g;
}
export function trackMat<T extends T.Material>(c: Ctx, m: T): T {
  c.mats.add(m);
  return m;
}
export function addMesh(
  c: Ctx,
  geoKey: string,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  opts: PartOpts = {},
) {
  return c.kit.part(c.world, geoKey, color, x, y, z, w, h, d, opts);
}
export function addMarker(
  c: Ctx,
  x: number,
  y: number,
  z: number,
  color: string,
  size = 0.34,
  speed = 1.8,
) {
  const m = c.kit.part(c.world, "octa", color, x, y, z, size, size * 1.6, size, {
    basic: true,
  });
  c.markers.push({ mesh: m, baseY: y, phase: x * 1.3 + z * 0.7, speed });
  return m;
}

export function createInst(
  c: Ctx,
  geoKey: string,
  color: string,
  base: InstBase[],
  ids: number[],
  anim: InstAnim | null = null,
  opts: { basic?: boolean; amp?: number; orbit?: { speed: number } } = {},
) {
  if (!base.length) return;
  const material = opts.basic ? c.kit.basic(color) : c.kit.lambert(color);
  const mesh = new T.InstancedMesh(c.kit.geos.get(geoKey)!, material, base.length);
  mesh.frustumCulled = false;
  if (anim) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  c.world.add(mesh);
  const winded = anim === "sway" || anim === "grass";
  const wind = winded ? new Float64Array(base.length * WIND_BASIS_SIZE) : undefined;
  const cosRy = winded ? new Float64Array(base.length) : undefined;
  const sinRy = winded ? new Float64Array(base.length) : undefined;
  if (winded && wind && cosRy && sinRy) {
    for (let i = 0; i < base.length; i++) {
      const b = base[i];
      windBasis(b.x, b.z, wind, i * WIND_BASIS_SIZE);
      cosRy[i] = Math.cos(b.ry);
      sinRy[i] = Math.sin(b.ry);
    }
  }
  c.inst.push({
    mesh,
    ids,
    base,
    anim,
    active: [],
    amp: opts.amp,
    orbit: opts.orbit,
    wind,
    cosRy,
    sinRy,
  });
}

export function base(
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  phase = 0,
  ry = 0,
  rx = 0,
  rz = 0,
): InstBase {
  return { x, y, z, rx, ry, rz, sx, sy, sz, phase };
}

export function easeOutBack(p: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
}
