import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Shared vertex-coloured low-poly modelling helpers for the hero and foes. */
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const shade = (hex: string, k: number) =>
  "#" + new T.Color(hex).multiplyScalar(k).getHexString();

/** Bake a vertical colour ramp into a geometry and return it non-indexed. */
export function paint(geo: T.BufferGeometry, low: string, high = low, y0 = 0, y1 = 1) {
  let g = geo;
  if (geo.index) {
    g = geo.toNonIndexed();
    geo.dispose();
  }
  g.deleteAttribute("uv");
  const pos = g.attributes.position;
  const a = new T.Color(low);
  const b = new T.Color(high);
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = high === low ? 0 : clamp((pos.getY(i) - y0) / (y1 - y0 || 1), 0, 1);
    arr[i * 3] = a.r + (b.r - a.r) * t;
    arr[i * 3 + 1] = a.g + (b.g - a.g) * t;
    arr[i * 3 + 2] = a.b + (b.b - a.b) * t;
  }
  g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  g.computeVertexNormals();
  return g;
}

export function join(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error("actor geometry merge failed");
  for (const p of parts) p.dispose();
  return g;
}

export const B = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d);
export const C = (rTop: number, rBottom: number, h: number, seg = 8) =>
  new T.CylinderGeometry(rTop, rBottom, h, seg);
export const Cone = (r: number, h: number, seg = 7, open = false) =>
  new T.ConeGeometry(r, h, seg, 1, open);
export const S = (w: number, h: number, d: number, seg = 10, rings = 7) =>
  new T.SphereGeometry(0.5, seg, rings).scale(w, h, d);
export const I = (w: number, h: number, d: number, detail = 0) =>
  new T.IcosahedronGeometry(0.5, detail).scale(w, h, d);
export const O = (w: number, h: number, d: number) =>
  new T.OctahedronGeometry(0.5, 0).scale(w, h, d);
export const D = (w: number, h: number, d: number, detail = 0) =>
  new T.DodecahedronGeometry(0.5, detail).scale(w, h, d);
export const Tor = (r: number, tube: number, seg = 6, rad = 12) =>
  new T.TorusGeometry(r, tube, seg, rad);

/* ------------------------------------------------------------------ */
/* Hero: layered cloak, tunic, leather belt, bracers, hood and face.   */
/* ------------------------------------------------------------------ */

export function heroLeg() {
  return join([
    paint(C(0.108, 0.098, 0.32, 8).translate(0, -0.16, 0), "#3a2a22", "#523a2d", -0.32, 0),
    paint(C(0.106, 0.102, 0.07, 8).translate(0, -0.3, 0), "#2a1e18"),
    paint(Tor(0.104, 0.025, 5, 10).rotateX(Math.PI / 2).translate(0, -0.14, 0), "#5a3f2c"),
    paint(I(0.18, 0.16, 0.18, 0).translate(0, -0.335, 0.075), "#6d5137", "#92714a", -0.42, -0.25),
    paint(O(0.075, 0.075, 0.045).translate(0, -0.335, 0.165), "#ffd166"),
    paint(C(0.105, 0.118, 0.27, 8).translate(0, -0.475, 0), "#33231b", "#4c3527", -0.61, -0.34),
    paint(C(0.125, 0.118, 0.075, 8).translate(0, -0.36, 0), "#5b3c29"),
    paint(B(0.235, 0.135, 0.34).translate(0, -0.58, 0.07), "#38271d", "#4e3627", -0.65, -0.51),
    paint(S(0.2, 0.16, 0.22, 8, 6).translate(0, -0.58, 0.2), "#5a3e2a", "#7f5a3c", -0.66, -0.5),
    paint(B(0.25, 0.04, 0.44).translate(0, -0.655, 0.07), "#1c1511"),
    paint(B(0.19, 0.05, 0.09).rotateX(0.25).translate(0, -0.535, 0.16), "#6b4a31"),
  ]);
}

export function heroTorso(cloak: string) {
  const dk = (k: number) => shade(cloak, k);
  return join([
    paint(S(0.8, 0.78, 0.62, 10, 7).translate(0, 0.3, 0), dk(0.72), dk(0.9), -0.09, 0.69),
    paint(C(0.36, 0.43, 0.27, 10).translate(0, 0.01, 0), dk(0.7), dk(0.92), -0.13, 0.15),
    paint(C(0.395, 0.41, 0.12, 10).translate(0, 0.155, 0), "#2e2119"),
    paint(C(0.4, 0.405, 0.03, 10).translate(0, 0.105, 0), "#5a3f2c"),
    paint(C(0.39, 0.395, 0.03, 10).translate(0, 0.205, 0), "#5a3f2c"),
    paint(B(0.18, 0.16, 0.06).translate(0, 0.155, 0.392), "#e8b762"),
    paint(B(0.1, 0.085, 0.07).translate(0, 0.155, 0.4), "#7a5624"),
    paint(O(0.07, 0.07, 0.05).translate(0, 0.155, 0.43), "#fff2c8"),
    paint(B(0.16, 0.19, 0.11).rotateY(0.55).translate(0.3, 0.06, 0.26), "#5b3e2a", "#7d573a", -0.04, 0.16),
    paint(O(0.055, 0.055, 0.03).rotateY(0.55).translate(0.335, 0.16, 0.32), "#e8b762"),
    paint(B(0.13, 0.15, 0.09).rotateY(-0.65).translate(-0.31, 0.07, 0.2), "#523826", "#6b4a30", -0.01, 0.15),
    paint(O(0.05, 0.05, 0.03).rotateY(-0.65).translate(-0.33, 0.15, 0.25), "#e8b762"),
    paint(S(0.84, 0.88, 0.64, 12, 8).translate(0, 0.51, 0), dk(0.78), dk(1.08), 0.07, 0.95),
    paint(S(0.66, 0.62, 0.58, 10, 7).translate(0, 0.44, 0.075), "#573d2c", "#7a573d", 0.13, 0.75),
    paint(B(0.095, 0.82, 0.05).rotateZ(0.62).translate(0, 0.47, 0.335), "#3a281c"),
    paint(B(0.12, 0.09, 0.065).rotateZ(0.62).translate(0.155, 0.6, 0.345), "#e8b762"),
    paint(O(0.18, 0.17, 0.09).translate(0, 0.74, 0.29), "#ffd27a"),
    paint(S(0.09, 0.09, 0.06, 7, 5).translate(0, 0.74, 0.34), "#fff6d6"),
    paint(I(0.34, 0.22, 0.42, 1).translate(0.36, 0.75, 0), dk(0.88), dk(1.1), 0.64, 0.86),
    paint(I(0.34, 0.22, 0.42, 1).translate(-0.36, 0.75, 0), dk(0.88), dk(1.1), 0.64, 0.86),
    paint(C(0.27, 0.35, 0.14, 10).translate(0, 0.87, 0), "#3a2c25", "#635043", 0.8, 0.94),
    paint(Tor(0.265, 0.045, 6, 12).rotateX(Math.PI / 2).translate(0, 0.91, 0), "#7a6250"),
    paint(O(0.15, 0.2, 0.06).translate(0, 0.52, -0.325), "#e8b762"),
  ]);
}

export function heroCape(cloak: string) {
  const dk = (k: number) => shade(cloak, k);
  return join([
    paint(
      new T.ConeGeometry(0.57, 1.34, 12, 4, true).scale(1.04, 1, 0.44).translate(0, -0.47, -0.1),
      dk(0.66),
      dk(1.04),
      -1.12,
      0.18,
    ),
    paint(
      new T.ConeGeometry(0.5, 1.2, 10, 3, true).scale(1, 0.98, 0.36).translate(0, -0.43, -0.07),
      "#27201c",
      "#42362d",
      -0.98,
      0.16,
    ),
    paint(S(0.92, 0.34, 0.5, 10, 6).translate(0, 0.01, -0.14), dk(0.9), dk(1.12), -0.16, 0.18),
    paint(new T.CylinderGeometry(0.54, 0.56, 0.075, 12, 1, true).scale(1, 1, 0.44).translate(0, -1.02, -0.1), "#d9b06a"),
    paint(B(0.055, 0.98, 0.05).rotateZ(0.08).translate(0.17, -0.45, -0.3), dk(0.6)),
    paint(B(0.055, 0.98, 0.05).rotateZ(-0.08).translate(-0.17, -0.45, -0.3), dk(0.6)),
    paint(O(0.13, 0.13, 0.08).translate(0.3, 0.03, 0.07), "#e8b762"),
    paint(O(0.13, 0.13, 0.08).translate(-0.3, 0.03, 0.07), "#e8b762"),
    paint(O(0.16, 0.22, 0.07).translate(0, 0.2, -0.36), "#e8b762"),
  ]);
}

export function heroArm(cloak: string, sd: number) {
  const dk = (k: number) => shade(cloak, k);
  return join([
    paint(I(0.3, 0.27, 0.33, 1).translate(sd * 0.03, -0.01, 0), dk(0.94), dk(1.14), -0.14, 0.13),
    paint(C(0.098, 0.09, 0.28, 8).translate(sd * 0.01, -0.17, 0), dk(0.8), dk(1.0), -0.31, -0.03),
    paint(C(0.102, 0.098, 0.065, 8).translate(sd * 0.012, -0.31, 0), "#3a2a1f"),
    paint(C(0.082, 0.106, 0.27, 8).translate(sd * 0.02, -0.455, 0), "#4f3526", "#7d583c", -0.59, -0.32),
    paint(C(0.103, 0.109, 0.035, 8).translate(sd * 0.018, -0.395, 0), "#2a1c15"),
    paint(C(0.107, 0.112, 0.035, 8).translate(sd * 0.02, -0.5, 0), "#2a1c15"),
    paint(O(0.05, 0.05, 0.04).translate(sd * 0.02, -0.45, 0.105), "#e8b762"),
    paint(S(0.2, 0.21, 0.2, 8, 6).translate(sd * 0.02, -0.65, 0.015), "#e5aa81", "#c9936e", -0.76, -0.545),
    paint(I(0.08, 0.1, 0.09, 0).rotateZ(sd * 0.4).translate(-sd * 0.07, -0.62, 0.09), "#dca37c"),
    paint(B(0.045, 0.085, 0.06).rotateX(0.25).translate(sd * 0.02 - 0.045, -0.74, 0.055), "#d39a72"),
    paint(B(0.045, 0.085, 0.06).rotateX(0.25).translate(sd * 0.02 + 0.045, -0.74, 0.055), "#d39a72"),
    paint(B(0.04, 0.075, 0.055).rotateX(0.25).translate(sd * 0.02, -0.735, 0.095), "#e0a780"),
  ]);
}

export function heroHead(cloak: string) {
  const dk = (k: number) => shade(cloak, k);
  return join([
    paint(S(0.86, 0.74, 0.66, 12, 8).translate(0, 0.11, -0.1), dk(0.68), dk(0.98), -0.26, 0.48),
    paint(S(0.22, 0.44, 0.36, 8, 5).translate(0.3, 0.06, 0), dk(0.82), dk(1.02), -0.16, 0.28),
    paint(S(0.22, 0.44, 0.36, 8, 5).translate(-0.3, 0.06, 0), dk(0.82), dk(1.02), -0.16, 0.28),
    paint(Cone(0.22, 0.44, 7).rotateX(-0.85).translate(0, 0.4, -0.19), dk(0.76), dk(1.04), 0.2, 0.55),
    paint(Tor(0.275, 0.05, 6, 14).scale(1.02, 1, 1).translate(0, 0.08, 0.115), "#7a5e40"),
    paint(S(0.54, 0.6, 0.5, 12, 9).translate(0, 0.02, 0.07), "#e5aa81", "#f2c09a", -0.28, 0.32),
    paint(S(0.085, 0.13, 0.08, 6, 5).translate(0.27, 0.02, 0.07), "#d9a07a"),
    paint(S(0.085, 0.13, 0.08, 6, 5).translate(-0.27, 0.02, 0.07), "#d9a07a"),
    paint(Cone(0.055, 0.1, 5).rotateX(Math.PI / 2).translate(0, -0.02, 0.33), "#d39a72"),
    paint(B(0.115, 0.028, 0.04).rotateZ(-0.14).translate(0.115, 0.105, 0.295), "#3f2a22"),
    paint(B(0.115, 0.028, 0.04).rotateZ(0.14).translate(-0.115, 0.105, 0.295), "#3f2a22"),
    paint(S(0.072, 0.09, 0.04, 8, 6).translate(0.115, 0.04, 0.297), "#1a1210", "#33231c", 0, 0.08),
    paint(S(0.072, 0.09, 0.04, 8, 6).translate(-0.115, 0.04, 0.297), "#1a1210", "#33231c", 0, 0.08),
    paint(O(0.026, 0.03, 0.02).translate(0.1, 0.056, 0.318), "#fff3d6"),
    paint(O(0.026, 0.03, 0.02).translate(-0.13, 0.056, 0.318), "#fff3d6"),
    paint(B(0.075, 0.02, 0.03).translate(0, -0.12, 0.295), "#9a6553"),
    paint(S(0.6, 0.42, 0.56, 12, 7).translate(0, 0.19, 0.02), "#422a23", "#6b4636", 0, 0.4),
    paint(I(0.17, 0.15, 0.13, 0).rotateZ(-0.4).translate(0.16, 0.21, 0.22), "#422a23", "#6b4636", 0.14, 0.28),
    paint(I(0.17, 0.15, 0.13, 0).rotateZ(0.4).translate(-0.16, 0.21, 0.22), "#422a23", "#6b4636", 0.14, 0.28),
    paint(I(0.14, 0.15, 0.12, 0).translate(0, 0.24, 0.23), "#5c3b30"),
    paint(B(0.06, 0.2, 0.09).translate(0.275, 0.09, 0.11), "#422a23"),
    paint(B(0.06, 0.2, 0.09).translate(-0.275, 0.09, 0.11), "#422a23"),
    paint(Tor(0.035, 0.012, 5, 8).rotateY(Math.PI / 2).translate(0.3, -0.08, 0.07), "#e8b762"),
  ]);
}

/** Tool heads are single merged meshes in the tool group's local space. */
export function toolGeo(kind: string) {
  const parts: T.BufferGeometry[] = [];
  const push = (g: T.BufferGeometry, low: string, high = low, y0 = 0, y1 = 1) =>
    parts.push(paint(g, low, high, y0, y1));
  if (kind === "axe") {
    push(C(0.045, 0.052, 1.0, 7).translate(0, 0.32, 0), "#573721", "#7b5232", -0.18, 0.82);
    push(C(0.058, 0.06, 0.24, 7).translate(0, 0.1, 0), "#33231b", "#4c3424");
    for (let i = 0; i < 3; i++) push(Tor(0.058, 0.012, 5, 9).rotateX(Math.PI / 2).translate(0, 0.02 + i * 0.075, 0), "#221610");
    push(B(0.12, 0.36, 0.46).translate(0, 0.66, 0.12), "#8d999e", "#cfd8dc", 0.48, 0.84);
    push(B(0.13, 0.4, 0.1).rotateX(-0.04).translate(0, 0.66, 0.36), "#e8f0f3", "#ffffff", 0.46, 0.86);
    push(B(0.14, 0.26, 0.16).translate(0, 0.66, -0.14), "#5f6a70", "#8d999e", 0.53, 0.79);
    push(O(0.06, 0.06, 0.06).translate(0.07, 0.66, 0), "#ffd166");
    push(O(0.06, 0.06, 0.06).translate(-0.07, 0.66, 0), "#ffd166");
    push(Cone(0.05, 0.18, 5).translate(0, 0.9, 0), "#b9c6cc", "#eef6fa", 0.81, 0.99);
  } else if (kind === "pick") {
    push(C(0.045, 0.052, 1.0, 7).translate(0, 0.32, 0), "#573721", "#7b5232", -0.18, 0.82);
    push(C(0.058, 0.06, 0.24, 7).translate(0, 0.1, 0), "#33231b", "#4c3424");
    for (let i = 0; i < 3; i++) push(Tor(0.058, 0.012, 5, 9).rotateX(Math.PI / 2).translate(0, 0.02 + i * 0.075, 0), "#221610");
    push(B(0.2, 0.2, 0.2).translate(0, 0.64, 0), "#5f6a70", "#8d999e", 0.54, 0.74);
    push(Cone(0.105, 0.64, 6).rotateZ(-Math.PI / 2).translate(0.3, 0.645, 0), "#7f8c94", "#e3edf2", 0, 1);
    push(Cone(0.105, 0.64, 6).rotateZ(Math.PI / 2).translate(-0.3, 0.645, 0), "#7f8c94", "#e3edf2", 0, 1);
    push(Cone(0.05, 0.18, 5).translate(0, 0.86, 0), "#b9c6cc", "#eef6fa", 0.77, 0.95);
    push(O(0.06, 0.06, 0.07).translate(0, 0.64, 0.05), "#ffd166");
  } else if (kind === "blade") {
    push(C(0.04, 0.046, 0.38, 7).translate(0, 0.1, 0), "#4b3020", "#6d4a2f", -0.09, 0.29);
    push(S(0.1, 0.09, 0.1, 7, 5).translate(0, -0.11, 0), "#e8b762", "#c79a5b", -0.16, -0.06);
    push(B(0.38, 0.075, 0.11).translate(0, 0.33, 0), "#c79a5b", "#ffd98a", 0.29, 0.37);
    push(O(0.09, 0.09, 0.09).translate(0.22, 0.33, 0), "#ffd166");
    push(O(0.09, 0.09, 0.09).translate(-0.22, 0.33, 0), "#ffd166");
    push(B(0.12, 0.96, 0.05).translate(0, 0.82, 0), "#b9c9d4", "#f5fbff", 0.34, 1.3);
    push(B(0.035, 1.0, 0.065).translate(0, 0.82, 0), "#8fa3b0", "#c7d8e2", 0.32, 1.32);
    push(Cone(0.085, 0.26, 4).rotateY(Math.PI / 4).translate(0, 1.43, 0), "#e3edf5", "#ffffff", 1.3, 1.56);
    push(O(0.07, 0.09, 0.07).translate(0, 0.33, 0.0), "#9ff5d0");
  } else {
    push(C(0.045, 0.055, 0.7, 7).translate(0, 0.22, 0), "#4b3020", "#6d4a2f", -0.13, 0.57);
    push(C(0.06, 0.062, 0.18, 7).translate(0, 0.06, 0), "#33231b", "#4c3424");
    for (let i = 0; i < 2; i++) push(Tor(0.06, 0.013, 5, 9).rotateX(Math.PI / 2).translate(0, 0.02 + i * 0.075, 0), "#221610");
    push(C(0.06, 0.11, 0.18, 8).translate(0, 0.6, 0), "#4b4f55", "#7b8288", 0.51, 0.69);
    push(Tor(0.105, 0.02, 5, 10).rotateX(Math.PI / 2).translate(0, 0.68, 0), "#8d959c");
    push(I(0.3, 0.46, 0.3, 1).translate(0, 0.86, 0), "#ff8a2a", "#ffd166", 0.63, 1.08);
    push(I(0.16, 0.27, 0.16, 1).translate(0, 0.87, 0), "#fff2a8", "#ffffff", 0.73, 1.0);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6;
      push(
        O(0.06, 0.08, 0.06).translate(Math.cos(a) * 0.16, 1.06 + (i % 2) * 0.12, Math.sin(a) * 0.16),
        "#ffb347",
        "#fff2c8",
      );
    }
  }
  return join(parts);
}

/** Material + mesh caches stored on the kit, so `kit.dispose()` frees them. */
export function vertexMat(kit: { mats: Map<string, T.Material> }, key: string) {
  let m = kit.mats.get(key) as T.MeshLambertMaterial | undefined;
  if (!m) {
    m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    kit.mats.set(key, m);
  }
  return m;
}
