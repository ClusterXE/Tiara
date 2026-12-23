import * as T from "three/webgpu";
import { B, C, Cone, S, I, O, Tor, paint, join } from "./modelGeo";

/* Guardian: horned forest colossus in layered plate. */
export function guardianGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(C(0.17, 0.15, 0.32, 8).translate(0, -0.14, 0), "#2a2238", "#40345a", -0.3, 0.02),
      paint(I(0.24, 0.18, 0.26, 0).translate(0, -0.3, 0.06), "#4a3d63", "#6b5a8c", -0.39, -0.21),
      paint(B(0.42, 0.18, 0.5).translate(0, -0.26, 0.05), "#221b2e", "#3a2e4d", -0.35, -0.17),
      paint(O(0.09, 0.09, 0.05).translate(0, -0.26, 0.3), "#d49a63"),
      paint(Cone(0.05, 0.17, 5).rotateX(Math.PI / 2).translate(-0.12, -0.3, 0.32), "#c9b6ef", "#f1e8ff"),
      paint(Cone(0.05, 0.17, 5).rotateX(Math.PI / 2).translate(0.12, -0.3, 0.32), "#c9b6ef", "#f1e8ff"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(S(1.5, 1.72, 1.36, 12, 9).translate(0, 1.02, 0), "#2b2239", "#4c3f66", 0.16, 1.88),
    paint(S(1.08, 0.72, 1.0, 10, 7).translate(0, 0.5, 0.04), "#241c31", "#3c3152", 0.14, 0.86),
    paint(I(0.54, 0.36, 0.26, 1).translate(0, 1.26, 0.57), "#4d4069", "#7865a0", 1.08, 1.44),
    paint(I(0.44, 0.32, 0.24, 1).rotateZ(-0.3).translate(0.33, 1.05, 0.57), "#443760", "#6b5a8c", 0.89, 1.21),
    paint(I(0.44, 0.32, 0.24, 1).rotateZ(0.3).translate(-0.33, 1.05, 0.57), "#443760", "#6b5a8c", 0.89, 1.21),
    paint(O(0.2, 0.26, 0.1).translate(0, 1.28, 0.7), "#d49a63", "#ffe0a8"),
    paint(S(0.74, 0.62, 0.66, 10, 7).translate(0, 1.42, 0.48), "#352b4c", "#5a4a80", 1.11, 1.73),
    paint(S(0.52, 0.34, 0.42, 8, 6).translate(0, 1.2, 0.68), "#241c31", "#3e3356", 1.03, 1.37),
    paint(B(0.3, 0.1, 0.16).rotateZ(-0.25).translate(0.25, 1.39, 0.63), "#241c31", "#372d4d"),
    paint(B(0.3, 0.1, 0.16).rotateZ(0.25).translate(-0.25, 1.39, 0.63), "#241c31", "#372d4d"),
    paint(O(0.25, 0.2, 0.12).translate(0.24, 1.24, 0.66), "#ff5a1f", "#ffd27a"),
    paint(O(0.25, 0.2, 0.12).translate(-0.24, 1.24, 0.66), "#ff5a1f", "#ffd27a"),
    paint(S(0.7, 0.5, 0.5, 10, 7).translate(0, 1.03, -0.08), "#2b2239", "#463a5f", 0.78, 1.28),
    // Spine ridge and tail.
    paint(Cone(0.16, 0.46, 6).rotateX(-0.4).translate(0, 1.86, -0.36), "#4a3d63", "#8a77b4", 1.6, 2.1),
    paint(Cone(0.15, 0.42, 6).rotateX(-0.65).translate(0, 1.65, -0.64), "#4a3d63", "#8a77b4", 1.44, 1.86),
    paint(Cone(0.14, 0.38, 6).rotateX(-0.9).translate(0, 1.38, -0.86), "#443760", "#7f6da8", 1.19, 1.57),
    paint(Cone(0.2, 0.72, 7).rotateX(-1.05).translate(0, 1.16, -1.02), "#2b2239", "#5a4a80", 0.86, 1.52),
  ];
  for (const sd of [-1, 1]) {
    // Crowned horns and mane spikes.
    p.push(
      paint(Cone(0.2, 1.12, 8).rotateZ(-sd * 0.42).translate(sd * 0.45, 1.98, 0.06), "#a8743f", "#f0c68c", 1.3, 2.5),
      paint(Cone(0.13, 0.58, 6).rotateZ(-sd * 0.95).translate(sd * 0.64, 1.62, 0.04), "#8f6238", "#d9a56b", 1.34, 1.9),
      paint(Cone(0.09, 0.34, 5).rotateZ(-sd * 0.3).translate(sd * 0.24, 1.6, 0.74), "#f3ead2", "#ffffff"),
      paint(Cone(0.08, 0.3, 5).rotateZ(-sd * 0.35).translate(sd * 0.42, 1.5, 0.66), "#f3ead2", "#ffffff"),
      // Pauldrons, spikes and plated arms.
      paint(I(0.58, 0.46, 0.58, 1).translate(sd * 0.72, 0.99, 0.05), "#3d3157", "#6b5a8c", 0.76, 1.22),
      paint(Cone(0.15, 0.62, 6).rotateZ(-sd * 0.5).translate(sd * 0.88, 1.34, 0), "#6a5a96", "#d2c2f5", 1.03, 1.65),
      paint(Cone(0.1, 0.42, 6).rotateZ(-sd * 0.95).translate(sd * 1.02, 1.08, 0), "#5a4a80", "#a895d2", 0.87, 1.29),
      paint(B(0.38, 1.05, 0.46).rotateZ(sd * 0.24).translate(sd * 0.78, 0.82, 0.12), "#1f192b", "#372d4d", 0.29, 1.35),
      paint(B(0.31, 0.1, 0.49).rotateZ(sd * 0.24).translate(sd * 0.66, 1.22, 0.12), "#c9935b", "#f0cf96"),
      paint(B(0.22, 0.16, 0.24).rotateZ(sd * 0.24).translate(sd * 0.88, 1.02, 0.2), "#d49a63", "#ffe0a8"),
    );
  }
  return join(p);
}

/* Boar: bristled back, tusks, cloven hooves. */
export function boarGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(C(0.12, 0.105, 0.32, 8).translate(0, -0.14, 0), "#593c28", "#7d563d", -0.3, 0.02),
      paint(I(0.17, 0.14, 0.18, 0).translate(0, -0.3, 0.03), "#4b3121", "#664530", -0.37, -0.23),
      paint(C(0.09, 0.1, 0.24, 8).translate(0, -0.44, 0), "#3e291c", "#583a29", -0.56, -0.32),
      paint(Cone(0.075, 0.16, 5).rotateX(Math.PI).translate(0, -0.52, -0.04), "#2a1c14", "#4d3526"),
      paint(B(0.2, 0.12, 0.28).translate(0, -0.58, 0.03), "#1a130f", "#2f221a", -0.64, -0.52),
      paint(B(0.026, 0.13, 0.3).translate(0, -0.58, 0.03), "#0d0907"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(S(1.24, 0.96, 1.52, 12, 8).translate(0, 0.86, 0), "#5c3c28", "#8f6041", 0.38, 1.34),
    paint(S(0.98, 0.62, 1.28, 10, 6).translate(0, 0.66, 0), "#452d1f", "#6b4830", 0.35, 0.97),
    paint(I(0.74, 0.52, 0.72, 1).translate(0, 1.12, 0.32), "#573926", "#7f563a", 0.86, 1.38),
    paint(S(0.84, 0.78, 0.9, 12, 8).translate(0, 0.88, 0.78), "#74503a", "#9c6c4c", 0.49, 1.27),
    paint(S(0.5, 0.38, 0.42, 10, 6).translate(0, 0.74, 1.2), "#96704e", "#bd8a62", 0.55, 0.93),
    paint(C(0.16, 0.18, 0.09, 8).rotateX(Math.PI / 2).translate(0, 0.75, 1.4), "#3a261c", "#5e4332"),
    paint(S(0.06, 0.05, 0.05, 6, 4).translate(0.07, 0.76, 1.45), "#1c120d"),
    paint(S(0.06, 0.05, 0.05, 6, 4).translate(-0.07, 0.76, 1.45), "#1c120d"),
    paint(I(0.3, 0.13, 0.2, 0).translate(0, 0.62, 1.26), "#a67e5a", "#cfa17a"),
  ];
  for (let i = 0; i < 8; i++) {
    const z = 0.5 - i * 0.2;
    const y = 1.3 - i * 0.035;
    p.push(
      paint(Cone(0.13 - i * 0.006, 0.36 - i * 0.015, 5).rotateX(-0.25).translate((i % 2 ? 0.06 : -0.06), y, z), "#3a2519", "#6a4630", y - 0.1, y + 0.28),
    );
  }
  for (const sd of [-1, 1]) {
    p.push(
      paint(S(0.1, 0.09, 0.06, 7, 5).translate(sd * 0.3, 1.0, 0.99), "#ffd25e", "#fff2b8"),
      paint(I(0.2, 0.1, 0.13, 0).rotateZ(sd * 0.2).translate(sd * 0.3, 1.11, 0.93), "#573926", "#86603f"),
      paint(Cone(0.09, 0.5, 6).rotateX(1.15).rotateZ(-sd * 0.12).translate(sd * 0.24, 0.68, 1.24), "#f3ead2", "#ffffff", 0.6, 0.98),
      paint(Cone(0.055, 0.3, 5).rotateX(1.3).translate(sd * 0.1, 0.66, 1.3), "#e6dcc3", "#fffdf5"),
      paint(Cone(0.15, 0.32, 6).rotateZ(-sd * 0.3).translate(sd * 0.31, 1.27, 0.56), "#4f3423", "#7f583c", 1.08, 1.44),
      paint(Cone(0.085, 0.22, 5).rotateZ(-sd * 0.3).translate(sd * 0.3, 1.32, 0.65), "#a07858", "#d4a985", 1.2, 1.44),
      paint(Cone(0.07, 0.24, 5).rotateZ(-sd * 1.4).translate(sd * 0.6, 0.74, 0.56), "#4b3121", "#775138"),
    );
  }
  return join(p);
}

/* Wolf: rangy pack hunter with ruff, stripes, claws and a bushy tail. */
export function wolfGeo(part: string): T.BufferGeometry {
  if (part === "tail") {
    return join([
      paint(S(0.24, 0.44, 0.24, 8, 6).translate(0, 0.2, 0), "#343a4a", "#465066", 0, 0.42),
      paint(S(0.21, 0.4, 0.21, 8, 6).translate(0, 0.54, 0.02), "#343a4a", "#4f5a70", 0.34, 0.74),
      paint(Cone(0.11, 0.3, 7).translate(0, 0.86, 0.02), "#3a4152", "#93a4bd", 0.71, 1.01),
    ]);
  }
  if (part === "leg") {
    return join([
      paint(C(0.085, 0.075, 0.32, 8).translate(0, -0.14, 0), "#2e3442", "#454f63", -0.3, 0.02),
      paint(I(0.13, 0.11, 0.14, 0).translate(0, -0.29, 0.03), "#3b4254", "#5b677d", -0.36, -0.22),
      paint(C(0.06, 0.07, 0.3, 8).translate(0, -0.44, -0.01), "#282d39", "#3e4759", -0.59, -0.29),
      paint(S(0.15, 0.1, 0.22, 7, 5).translate(0, -0.62, 0.05), "#222733", "#363f50", -0.67, -0.57),
      paint(Cone(0.026, 0.09, 5).rotateX(Math.PI / 2).translate(-0.045, -0.64, 0.17), "#d8e2ee"),
      paint(Cone(0.026, 0.09, 5).rotateX(Math.PI / 2).translate(0, -0.64, 0.185), "#d8e2ee"),
      paint(Cone(0.026, 0.09, 5).rotateX(Math.PI / 2).translate(0.045, -0.64, 0.17), "#d8e2ee"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(S(1.0, 0.72, 1.5, 12, 8).translate(0, 0.84, 0), "#343b4b", "#5c687f", 0.48, 1.2),
    paint(I(0.74, 0.64, 0.82, 1).translate(0, 0.86, -0.42), "#2f3543", "#515c72", 0.54, 1.18),
    paint(S(0.84, 0.72, 0.72, 10, 7).translate(0, 0.9, 0.4), "#434c60", "#6b7a92", 0.54, 1.26),
    paint(S(0.6, 0.56, 0.66, 10, 7).translate(0, 1.06, 0.78), "#30374a", "#55617a", 0.78, 1.34),
    paint(B(0.3, 0.24, 0.44).translate(0, 0.98, 1.16), "#30374a", "#4c566c", 0.86, 1.1),
    paint(S(0.26, 0.13, 0.34, 8, 5).translate(0, 0.86, 1.12), "#252a36", "#3b4354", 0.8, 0.93),
    paint(S(0.12, 0.1, 0.1, 6, 5).translate(0, 0.99, 1.39), "#101218", "#232733"),
    // Snarl line and fangs.
    paint(B(0.22, 0.03, 0.06).translate(0, 0.9, 1.34), "#14161c"),
    paint(Cone(0.03, 0.11, 5).rotateX(Math.PI).translate(0.08, 0.88, 1.33), "#f4f7fb"),
    paint(Cone(0.03, 0.11, 5).rotateX(Math.PI).translate(-0.08, 0.88, 1.33), "#f4f7fb"),
    paint(Cone(0.04, 0.13, 5).translate(0.075, 0.92, 1.33), "#f4f7fb"),
    paint(Cone(0.04, 0.13, 5).translate(-0.075, 0.92, 1.33), "#f4f7fb"),
    // Dark saddle stripes.
    paint(I(0.6, 0.14, 0.3, 1).translate(0, 1.17, 0.16), "#232835", "#333b4c"),
    paint(I(0.54, 0.14, 0.28, 1).translate(0, 1.15, -0.24), "#232835", "#333b4c"),
    paint(I(0.44, 0.12, 0.26, 1).translate(0, 1.11, -0.62), "#232835", "#333b4c"),
  ];
  for (const sd of [-1, 1]) {
    p.push(
      paint(Cone(0.1, 0.28, 6).rotateZ(-sd * 0.16).translate(sd * 0.19, 1.44, 0.68), "#272c39", "#4a5469", 1.3, 1.58),
      paint(Cone(0.055, 0.18, 5).rotateZ(-sd * 0.16).translate(sd * 0.185, 1.45, 0.73), "#6c7891", "#b8c4d6", 1.36, 1.54),
      paint(S(0.075, 0.065, 0.045, 7, 5).translate(sd * 0.15, 1.1, 1.08), "#8ff5ff", "#f2ffff"),
      paint(O(0.028, 0.028, 0.02).translate(sd * 0.15 - 0.02, 1.12, 1.105), "#ffffff"),
      paint(B(0.16, 0.035, 0.06).rotateZ(-sd * 0.28).translate(sd * 0.16, 1.19, 1.04), "#1f232e"),
      paint(Cone(0.12, 0.4, 6).rotateZ(-sd * 1.15).rotateX(-0.4).translate(sd * 0.44, 1.02, 0.44), "#465066", "#7d8ca6", 0.82, 1.22),
      paint(Cone(0.11, 0.38, 6).rotateZ(-sd * 1.3).rotateX(-0.7).translate(sd * 0.42, 0.96, 0.18), "#3c4559", "#6b7a92", 0.76, 1.14),
      paint(I(0.28, 0.18, 0.34, 0).rotateZ(sd * 0.25).translate(sd * 0.34, 0.9, 0.56), "#3a4356", "#617089", 0.81, 0.99),
    );
  }
  return join(p);
}

/* Crawler: armoured, many-segmented cave insect with hooked mandibles. */
export function crawlerGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(I(0.13, 0.12, 0.13, 0).translate(0, 0, 0), "#263324", "#3b4f38"),
      paint(C(0.055, 0.045, 0.36, 7).translate(0.07, -0.17, 0), "#2c3a2a", "#445a40", -0.35, 0.01),
      paint(C(0.045, 0.035, 0.3, 7).rotateZ(-0.35).translate(0.13, -0.4, 0.02), "#263324", "#3d5239", -0.55, -0.25),
      paint(Cone(0.035, 0.14, 5).rotateZ(-0.65).translate(0.19, -0.54, 0.02), "#1c261a", "#324530"),
    ]);
  }
  const p: T.BufferGeometry[] = [];
  const cols = ["#34462f", "#3d5239", "#496444", "#58774c", "#678958", "#7a9c65"];
  for (let i = 0; i < 6; i++) {
    const z = 0.62 - i * 0.34;
    const y = 0.58 - i * 0.022;
    const w = 0.96 - i * 0.075;
    const h = 0.68 - i * 0.045;
    const d = 0.62 - i * 0.035;
    p.push(
      paint(S(w, h, d, 9, 6).translate((i % 2 ? 0.04 : -0.04), y, z), cols[i] === "#34462f" ? "#2d3d2a" : cols[i], cols[Math.min(5, i + 1)], y - h / 2, y + h / 2),
      paint(I(w * 0.72, 0.2, d * 0.56, 1).translate(0, y + h * 0.36, z), "#4f6a45", "#86a66a", y + h * 0.2, y + h * 0.5),
      paint(Cone(0.09 - i * 0.008, 0.24 - i * 0.02, 5).rotateX(-0.2).translate(0, y + h * 0.46, z), "#6b8a57", "#a8c486", y + h * 0.34, y + h * 0.68),
      paint(Cone(0.05, 0.16, 5).rotateZ(Math.PI / 2).translate(w * 0.46, y, z), "#3d5239", "#678958"),
      paint(Cone(0.05, 0.16, 5).rotateZ(-Math.PI / 2).translate(-w * 0.46, y, z), "#3d5239", "#678958"),
    );
  }
  p.push(
    paint(S(0.9, 0.66, 0.76, 10, 7).translate(0, 0.64, 0.95), "#33452f", "#597650", 0.3, 0.97),
    paint(I(0.64, 0.46, 0.32, 1).translate(0, 0.62, 1.3), "#425c3b", "#6d8d5a", 0.39, 0.85),
    paint(S(0.3, 0.2, 0.2, 7, 5).translate(0, 0.56, 1.42), "#2a3a28", "#48633f"),
  );
  for (const sd of [-1, 1]) {
    p.push(
      paint(Cone(0.085, 0.5, 6).rotateX(1.25).rotateZ(-sd * 0.25).translate(sd * 0.2, 0.52, 1.42), "#c2ad4f", "#f7eaa6", 0.3, 0.72),
      paint(Cone(0.05, 0.28, 5).rotateX(1.5).rotateZ(sd * 0.3).translate(sd * 0.31, 0.46, 1.28), "#a8933f", "#e6d685"),
      paint(S(0.075, 0.07, 0.05, 6, 5).translate(sd * 0.19, 0.79, 1.3), "#b6ff5a", "#f2ffd6"),
      paint(O(0.022, 0.022, 0.02).translate(sd * 0.19 - 0.02, 0.805, 1.325), "#ffffff"),
      paint(C(0.022, 0.018, 0.42, 5).rotateX(0.9).rotateZ(-sd * 0.35).translate(sd * 0.16, 0.98, 1.16), "#3d5239", "#6b8a57"),
      paint(S(0.08, 0.08, 0.08, 5, 4).translate(sd * 0.16 + sd * 0.12, 1.16, 1.33), "#58774c", "#86a66a"),
      paint(O(0.07, 0.05, 0.05).translate(sd * 0.36, 0.8, 1.22), "#b6ff5a"),
    );
  }
  return join(p);
}
