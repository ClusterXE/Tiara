import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { height, type Game } from "./model";
import { pathHash, pathMoss, pathPoints, type PathKind } from "./paths";

const CELL = 32;

/** Give a geometry a baked vertex colour ramp and drop its UVs. */
function tint(
  geo: T.BufferGeometry,
  color: (x: number, y: number, z: number, i: number) => T.Color,
) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const pos = g.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const c = color(pos.getX(i), pos.getY(i), pos.getZ(i), i);
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}

function join(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error("path geometry merge failed");
  for (const p of parts) p.dispose();
  return g;
}

/** A wobbly patch of bare, trodden earth with moss creeping in at the rim. */
function dirtPatch(seed: number, radius: number) {
  const g = new T.CircleGeometry(radius, 9).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const a = Math.atan2(z, x);
    const k = 1 + 0.13 * Math.sin(a * 3 + seed) + 0.07 * Math.sin(a * 5 - seed * 1.7);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
    pos.setY(i, 0.012 * (1 - Math.min(1, r / radius)));
  }
  g.computeVertexNormals();
  const earth = new T.Color(seed % 2 ? "#9c8256" : "#a98d5c");
  const dark = new T.Color("#7e6b49");
  const moss = new T.Color(seed % 3 ? "#788a50" : "#878c58");
  const c = new T.Color();
  return tint(g, (x, _y, z, i) => {
    const r = Math.min(1, Math.hypot(x, z) / radius);
    const wob = 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 2.3 + seed + i);
    c.copy(earth).lerp(dark, wob * 0.45);
    // Worn centre, mossier outside.
    const m = Math.max(0, r - 0.45) * (0.7 + 0.5 * wob);
    return c.lerp(moss, Math.min(0.75, m));
  });
}

function dirtGeometry(variant: number) {
  const parts: T.BufferGeometry[] = [];
  parts.push(dirtPatch(variant + 1, 0.72));
  const a = dirtPatch(variant + 4, 0.44).translate(0.26, 0.004, 0.16);
  const b = dirtPatch(variant + 7, 0.4).translate(-0.24, 0.008, -0.14);
  parts.push(a, b);
  return join(parts);
}

/** A hand-cut, slightly sunken flagstone with worn top and darker sides. */
function pavingStone(variant: number) {
  const g = new T.CylinderGeometry(0.27, 0.32, 0.08, 7);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) < 1e-4) continue;
    const a = Math.atan2(z, x);
    const k = 1 + 0.11 * Math.sin(a * 3 + variant * 2.1);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  g.computeVertexNormals();
  const mossy = variant === 1;
  const top = new T.Color(mossy ? "#9ca58f" : "#b3b1a5");
  const topWarm = new T.Color(mossy ? "#a9ac91" : "#c4bca6");
  const side = new T.Color(mossy ? "#6f7f5d" : "#85857d");
  const moss = new T.Color("#6f8a4c");
  const c = new T.Color();
  const stone = tint(g, (x, y, z, i) => {
    if (y > 0.02) {
      const v = 0.5 + 0.5 * Math.sin(x * 31 + z * 27 + variant * 3.3 + i * 0.7);
      c.copy(top).lerp(topWarm, v * 0.6);
      if (mossy) c.lerp(moss, 0.18 + 0.25 * Math.max(0, Math.sin(x * 19 - z * 23 + variant)));
      return c;
    }
    return c.copy(side);
  });
  if (!mossy) return stone;
  // A little moss cushion hugging one edge of reclaimed stones.
  const tuft = new T.IcosahedronGeometry(0.13, 0)
    .scale(1.5, 0.35, 0.9)
    .rotateY(1.1 + variant)
    .translate(0.24, 0.055, 0.12);
  const m = tint(tuft, () => new T.Color("#678447"));
  return join([stone, m]);
}

type Look = { geo: T.BufferGeometry; mat: T.Material; kind: PathKind; variant: number };

export function createPathView() {
  const group = new T.Group();
  const dirtMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  const pavedMat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    flatShading: true,
  });
  const looks: Look[] = [
    { geo: dirtGeometry(0), mat: dirtMat, kind: "dirt", variant: 0 },
    { geo: dirtGeometry(1), mat: dirtMat, kind: "dirt", variant: 1 },
    { geo: pavingStone(0), mat: pavedMat, kind: "paved", variant: 0 },
    { geo: pavingStone(1), mat: pavedMat, kind: "paved", variant: 1 },
  ];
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
      for (const look of looks) {
        const own = points.filter((p) => {
          if (p.kind !== look.kind) return false;
          const h = pathHash(p.x, p.z, look.kind === "paved" ? 5 : 2);
          if (look.kind === "paved") {
            const mossy = pathHash(p.x, p.z, 9) * 0.55 + pathMoss(p.x, p.z) * 0.45 > 0.56;
            return (look.variant === 1) === mossy;
          }
          // A third of the patches are the mossier, darker variant.
          return (look.variant === 1) === (h < 0.36);
        });
        if (!own.length) continue;
        // Paving is laid as two offset rows of stones; earth is a single snaking strip.
        const rows = look.kind === "paved" ? [-0.34, 0.34] : [0];
        const mesh = new T.InstancedMesh(look.geo, look.mat, own.length * rows.length);
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        let n = 0;
        for (const p of own) {
          const h1 = pathHash(p.x, p.z, 21);
          const h2 = pathHash(p.x, p.z, 22);
          const h3 = pathHash(p.x, p.z, 23);
          for (const side of rows) {
            let x = p.x;
            let z = p.z;
            let s = 1;
            let sy = 1;
            let rot = p.yaw;
            let lift = 0.04;
            if (look.kind === "paved") {
              const off = side * (0.9 + h2 * 0.2);
              x += Math.cos(p.yaw) * off + (h1 - 0.5) * 0.06;
              z -= Math.sin(p.yaw) * off + (side > 0 ? 0.22 + (h2 - 0.5) * 0.1 : 0);
              // Alternate stones run crosswise like the courses of an old lane.
              rot += (Math.floor(n / 2) % 2 ? Math.PI / 2 : 0) + (h3 - 0.5) * 0.32;
              s = 0.86 + h1 * 0.28;
              sy = 0.82 + h2 * 0.4;
              lift = 0.035 + h3 * 0.028;
            } else {
              rot += (h1 - 0.5) * 0.5;
              s = 0.86 + h2 * 0.32;
              sy = 1;
              lift = 0.025 + h3 * 0.022;
            }
            dummy.position.set(x, height(g, x, z) + lift, z);
            dummy.rotation.set(0, rot, 0);
            dummy.scale.set(s, sy, s);
            dummy.updateMatrix();
            mesh.setMatrixAt(n++, dummy.matrix);
          }
        }
        mesh.instanceMatrix.needsUpdate = true;
        group.add(mesh);
      }
    },
    dispose() {
      group.children.forEach((m) => (m as T.InstancedMesh).dispose());
      group.clear();
      for (const l of looks) l.geo.dispose();
      dirtMat.dispose();
      pavedMat.dispose();
    },
  };
}
