import * as T from "three/webgpu";
import { B, C, Cone, S, I, O, paint, join } from "./modelGeo";

/* Bat: leathery wings with finger ridges, fangs and large ears. */
export function batGeo(part: string): T.BufferGeometry {
  if (part === "wing:-1" || part === "wing:1") {
    const sd = part.endsWith("-1") ? -1 : 1;
    return join([
      paint(C(0.035, 0.03, 0.5, 5).rotateZ(-sd * Math.PI / 2).translate(sd * 0.25, 0.02, 0), "#2a2039", "#46355f", -0.03, 0.06),
      paint(B(0.48, 0.05, 0.46).rotateY(sd * 0.25).translate(sd * 0.4, -0.03, 0.21), "#3a2d50", "#63507e", -0.04, 0.0),
      paint(B(0.42, 0.045, 0.36).rotateY(-sd * 0.35).translate(sd * 0.68, -0.03, 0.08), "#33274a", "#57426f", -0.04, 0.0),
      paint(B(0.3, 0.04, 0.28).rotateY(-sd * 0.7).translate(sd * 0.78, -0.03, -0.14), "#2d2341", "#4b3965", -0.04, 0.0),
      paint(Cone(0.16, 0.52, 5).rotateZ(-sd * Math.PI / 2).translate(sd * 0.95, -0.02, 0.02), "#2f2445", "#6a548c", -0.1, 0.1),
      // Finger bones fanning out across the membrane.
      paint(B(0.5, 0.055, 0.045).rotateY(sd * 0.22).translate(sd * 0.42, 0.0, 0.22), "#241b33", "#3f2f58"),
      paint(B(0.46, 0.05, 0.04).rotateY(-sd * 0.32).translate(sd * 0.68, 0.0, 0.09), "#241b33", "#3f2f58"),
      paint(Cone(0.04, 0.15, 5).translate(sd * 0.48, 0.09, 0.02), "#e2d2ff", "#ffffff", 0.01, 0.17),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(S(0.58, 0.54, 0.62, 10, 7).translate(0, 0, 0), "#332843", "#5a4575", -0.27, 0.27),
    paint(I(0.44, 0.42, 0.44, 1).translate(0, -0.04, 0.07), "#4b3965", "#7d68a0", -0.25, 0.17),
    paint(S(0.45, 0.43, 0.43, 10, 7).translate(0, 0.4, 0.12), "#403153", "#6c568c", 0.18, 0.62),
    paint(S(0.24, 0.14, 0.22, 8, 5).translate(0, 0.31, 0.3), "#342947", "#5a4575", 0.24, 0.38),
    paint(I(0.11, 0.08, 0.08, 0).translate(0, 0.36, 0.34), "#21182e", "#3a2d50"),
    paint(Cone(0.026, 0.1, 5).rotateX(Math.PI).translate(0.055, 0.28, 0.3), "#fff6e0"),
    paint(Cone(0.026, 0.1, 5).rotateX(Math.PI).translate(-0.055, 0.28, 0.3), "#fff6e0"),
    paint(I(0.3, 0.2, 0.26, 1).translate(0, -0.06, -0.24), "#2a2039", "#4b3965", -0.16, 0.04),
    paint(Cone(0.07, 0.2, 5).rotateX(-2.4).translate(0, -0.24, -0.32), "#2a2039", "#57426f"),
  ];
  for (const sd of [-1, 1]) {
    p.push(
      paint(Cone(0.075, 0.34, 6).rotateZ(-sd * 0.25).translate(sd * 0.15, 0.71, 0.1), "#2a2039", "#51406c", 0.54, 0.88),
      paint(Cone(0.04, 0.22, 5).rotateZ(-sd * 0.25).translate(sd * 0.15, 0.69, 0.145), "#7d6a9a", "#c2b3d8", 0.58, 0.8),
      paint(S(0.075, 0.07, 0.05, 7, 5).translate(sd * 0.1, 0.44, 0.32), "#ffde59", "#fff6c0"),
      paint(O(0.024, 0.024, 0.02).translate(sd * 0.1 - 0.02, 0.455, 0.345), "#ffffff"),
      paint(Cone(0.035, 0.12, 5).rotateZ(-sd * 0.6).translate(sd * 0.25, 0.6, 0.06), "#3a2d50", "#6a548c"),
    );
  }
  return join(p);
}

/* Sentinel: weathered stone automaton with a glowing visor and beacon. */
export function sentinelGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(B(0.32, 0.3, 0.4).translate(0, -0.13, 0), "#585e64", "#7d8489", -0.28, 0.02),
      paint(I(0.27, 0.19, 0.31, 0).translate(0, -0.29, 0.05), "#737a80", "#9aa2a7", -0.38, -0.2),
      paint(B(0.28, 0.3, 0.36).translate(0, -0.44, 0.01), "#4d5258", "#6b7177", -0.59, -0.29),
      paint(B(0.36, 0.14, 0.5).translate(0, -0.5, 0.09), "#40454b", "#5d646a", -0.57, -0.43),
      paint(B(0.3, 0.07, 0.14).translate(0, -0.49, 0.31), "#7b8288", "#a4acb2"),
      paint(O(0.08, 0.07, 0.04).translate(0, -0.29, 0.21), "#ffb347", "#ffe6b0"),
    ]);
  }
  if (part === "arm") {
    return join([
      paint(I(0.46, 0.42, 0.46, 1).translate(0, 0, 0), "#5f6468", "#8a9196", -0.23, 0.23),
      paint(B(0.28, 0.46, 0.32).translate(0, -0.26, 0), "#62676d", "#858c92", -0.49, -0.03),
      paint(I(0.27, 0.22, 0.27, 0).translate(0, -0.51, 0.02), "#555a60", "#7a8187", -0.6, -0.42),
      paint(B(0.32, 0.42, 0.36).translate(0, -0.75, 0.02), "#6f767c", "#979ea4", -0.96, -0.54),
      paint(S(0.44, 0.42, 0.44, 9, 6).translate(0, -1.02, 0.03), "#757c82", "#a2a9ae", -1.23, -0.81),
      paint(O(0.09, 0.08, 0.06).translate(-0.12, -1.19, 0.18), "#b9c1c6"),
      paint(O(0.09, 0.08, 0.06).translate(0.12, -1.19, 0.18), "#b9c1c6"),
      paint(O(0.09, 0.08, 0.06).translate(0, -1.2, 0.24), "#d2d9dd"),
      paint(I(0.3, 0.13, 0.32, 1).translate(0, 0.18, -0.02), "#5c7a4a", "#8caf6c", 0.11, 0.25),
      paint(B(0.06, 0.26, 0.38).translate(0.13, -0.75, 0.02), "#9aa2a8"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(B(0.98, 0.92, 0.74).translate(0, 1.22, 0), "#6a7076", "#9ba3a8", 0.78, 1.68),
    paint(B(0.78, 0.5, 0.12).translate(0, 1.3, 0.4), "#868c92", "#b8c0c5", 1.06, 1.55),
    paint(O(0.19, 0.27, 0.11).translate(0, 1.3, 0.48), "#ffb347", "#fff0c0"),
    paint(O(0.09, 0.14, 0.1).translate(0, 1.3, 0.52), "#fff6dc"),
    paint(C(0.38, 0.42, 0.16, 8).translate(0, 0.74, 0), "#4f545a", "#777e84", 0.66, 0.82),
    paint(B(0.34, 0.36, 0.09).rotateX(0.12).translate(0, 0.55, 0.36), "#5c6268", "#838b91", 0.37, 0.73),
    paint(B(0.11, 0.3, 0.05).translate(0.2, 1.15, 0.47), "#3f4347"),
    paint(B(0.06, 0.16, 0.05).translate(-0.24, 1.4, 0.47), "#3f4347"),
    paint(C(0.08, 0.12, 0.16, 8).translate(0, 2.27, 0), "#4f545a", "#7b8288", 2.19, 2.35),
    paint(I(0.3, 0.34, 0.3, 1).translate(0, 2.46, 0), "#ff8a2a", "#ffd166", 2.29, 2.62),
    paint(I(0.16, 0.2, 0.16, 1).translate(0, 2.46, 0), "#fff2a8", "#ffffff", 2.36, 2.55),
    paint(S(0.56, 0.52, 0.56, 8, 6).translate(0, 1.92, 0), "#7b8288", "#aeb6bb", 1.66, 2.18),
    paint(B(0.64, 0.09, 0.64).translate(0, 2.16, 0), "#5b6066", "#858c92", 2.12, 2.2),
    paint(B(0.38, 0.12, 0.08).translate(0, 1.95, 0.29), "#ffb347", "#ffe6b0"),
    paint(B(0.22, 0.09, 0.06).translate(0, 1.82, 0.3), "#4b5055"),
    paint(I(0.3, 0.15, 0.32, 1).translate(0, 2.2, -0.04), "#5c7a4a", "#86a865", 2.12, 2.28),
  ];
  for (const sd of [-1, 1]) {
    p.push(
      paint(I(0.64, 0.52, 0.6, 1).translate(sd * 0.66, 1.54, 0), "#60656a", "#8d9499", 1.28, 1.8),
      paint(B(0.34, 0.09, 0.42).rotateZ(sd * 0.25).translate(sd * 0.84, 1.74, 0), "#7e858b", "#aab2b7"),
      paint(B(0.1, 0.12, 0.06).translate(sd * 0.22, 1.6, 0.43), "#5c7a4a"),
      paint(B(0.34, 0.36, 0.09).rotateY(sd * 0.55).translate(sd * 0.4, 0.55, 0.14), "#555b61", "#7b8288", 0.37, 0.73),
      paint(I(0.3, 0.14, 0.32, 1).translate(sd * 0.35, 1.67, 0.05), "#5c7a4a", "#8caf6c", 1.6, 1.74),
      paint(O(0.05, 0.05, 0.04).translate(sd * 0.24, 1.95, 0.33), "#ffe6b0"),
    );
  }
  return join(p);
}

/* Golem: boss of boulders, glowing rune core and crystal growths. */
export function golemGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(B(0.48, 0.42, 0.56).translate(0, -0.19, 0), "#52575e", "#767d85", -0.4, 0.02),
      paint(I(0.48, 0.32, 0.54, 1).translate(0, -0.42, 0.06), "#666d75", "#959da5", -0.58, -0.26),
      paint(B(0.46, 0.4, 0.52).translate(0, -0.65, 0.02), "#494e55", "#696f78", -0.85, -0.45),
      paint(B(0.54, 0.18, 0.68).translate(0, -0.82, 0.08), "#40454c", "#5f666e", -0.91, -0.73),
      paint(B(0.44, 0.09, 0.2).translate(0, -0.8, 0.36), "#7c848c", "#a9b1b9"),
      paint(O(0.1, 0.12, 0.06).translate(0, -0.42, 0.3), "#ff9a3d", "#ffe6b0"),
      paint(I(0.26, 0.12, 0.3, 1).translate(0.08, -0.68, 0.2), "#5c7a4a", "#86a865"),
    ]);
  }
  if (part === "arm") {
    return join([
      paint(I(0.8, 0.76, 0.78, 1).translate(0, 0, 0), "#5f666f", "#9098a1", -0.4, 0.4),
      paint(B(0.46, 0.64, 0.5).translate(0, -0.36, 0), "#626972", "#868d96", -0.68, -0.04),
      paint(C(0.29, 0.33, 0.15, 8).translate(0, -0.7, 0), "#474c53", "#6b727a", -0.78, -0.62),
      paint(B(0.5, 0.56, 0.56).translate(0, -0.9, 0.02), "#717881", "#979fa8", -1.18, -0.62),
      paint(I(0.74, 0.68, 0.72, 1).translate(0, -1.34, 0.05), "#747c85", "#a4acb4", -1.68, -1.0),
      paint(I(0.25, 0.21, 0.25, 0).translate(-0.2, -1.39, 0.36), "#8c949d", "#b9c1c8"),
      paint(I(0.25, 0.21, 0.25, 0).translate(0, -1.41, 0.4), "#8c949d", "#b9c1c8"),
      paint(I(0.25, 0.21, 0.25, 0).translate(0.2, -1.39, 0.36), "#8c949d", "#b9c1c8"),
      paint(O(0.15, 0.26, 0.09).translate(0, -0.98, 0.31), "#ff9a3d", "#ffe0a8"),
      paint(B(0.07, 0.32, 0.06).translate(0.18, -0.5, 0.26), "#3d4145"),
      paint(I(0.42, 0.17, 0.44, 1).translate(-0.04, 0.33, -0.04), "#5c7a4a", "#8caf6c", 0.24, 0.42),
      paint(Cone(0.12, 0.42, 5).rotateZ(0.55).translate(0.36, 0.36, 0), "#9aa3ad", "#e2ebf3", 0.2, 0.55),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(B(1.36, 0.44, 0.88).translate(0, 1.06, 0), "#4f545c", "#737a83", 0.84, 1.28),
    paint(O(0.36, 0.36, 0.14).translate(0, 1.06, 0.47), "#ff9a3d", "#ffe0a8"),
    paint(O(0.16, 0.16, 0.15).translate(0, 1.06, 0.51), "#fff2cc"),
    paint(S(1.9, 1.82, 1.42, 14, 10).translate(0, 1.96, 0), "#5d646d", "#8f97a0", 1.05, 2.87),
    paint(I(1.12, 0.94, 0.62, 1).translate(0, 2.15, 0.54), "#6f7780", "#a2aab2", 1.68, 2.62),
    paint(O(0.52, 0.52, 0.18).translate(0, 2.08, 0.72), "#ff8a2a", "#ffce7a"),
    paint(O(0.25, 0.25, 0.14).translate(0, 2.08, 0.79), "#ffd98a", "#fff8e2"),
    paint(O(0.18, 0.24, 0.1).translate(0, 1.62, 0.68), "#ff9a3d", "#ffe0a8"),
    paint(B(0.11, 0.42, 0.07).rotateZ(0.32).translate(0.42, 2.32, 0.68), "#3d4145"),
    paint(B(0.09, 0.34, 0.07).rotateZ(-0.4).translate(-0.5, 2.08, 0.66), "#3d4145"),
    paint(B(0.08, 0.26, 0.07).rotateZ(0.5).translate(0.56, 1.8, 0.58), "#3d4145"),
    paint(B(0.72, 0.56, 0.68).translate(0, 3.02, 0.02), "#6d747d", "#9ea6ae", 2.74, 3.3),
    paint(B(0.82, 0.12, 0.78).translate(0, 3.31, 0.02), "#5a5f66", "#8d949b", 3.25, 3.37),
    paint(O(0.17, 0.12, 0.09).translate(0.18, 3.06, 0.4), "#ffcf5c", "#fff3c4"),
    paint(O(0.17, 0.12, 0.09).translate(-0.18, 3.06, 0.4), "#ffcf5c", "#fff3c4"),
    paint(B(0.5, 0.14, 0.22).translate(0, 2.82, 0.36), "#545961", "#7d848c", 2.75, 2.89),
    paint(O(0.15, 0.21, 0.09).translate(0, 3.14, 0.38), "#ff9a3d", "#ffe0a8"),
    paint(I(0.56, 0.22, 0.58, 1).translate(-0.42, 2.76, 0.16), "#5c7a4a", "#8caf6c", 2.65, 2.87),
    paint(I(0.5, 0.2, 0.54, 1).translate(0.52, 1.62, 0.52), "#4f6a40", "#7c9d5c", 1.52, 1.72),
    // Crystal spines on the back.
    paint(Cone(0.22, 0.95, 6).rotateX(-0.7).translate(0.34, 2.86, -0.6), "#8a939c", "#e2ebf3", 2.3, 3.2),
    paint(Cone(0.2, 0.9, 6).rotateX(-0.85).translate(-0.32, 2.5, -0.72), "#8a939c", "#e2ebf3", 1.95, 2.85),
    paint(Cone(0.18, 0.85, 6).rotateX(-0.55).translate(0, 3.12, -0.52), "#9aa3ad", "#eef4f9", 2.6, 3.45),
    paint(Cone(0.16, 0.7, 6).rotateX(-1.1).translate(0, 1.86, -0.86), "#7f8892", "#c9d3dc", 1.45, 2.25),
  ];
  for (const sd of [-1, 1]) {
    p.push(
      paint(I(1.02, 0.96, 0.98, 1).translate(sd * 1.06, 2.42, 0), "#555b63", "#8d959e", 1.92, 2.92),
      paint(Cone(0.19, 0.9, 6).rotateZ(-sd * 0.5).translate(sd * 1.2, 2.98, 0), "#8a939c", "#e2ebf3", 2.5, 3.45),
      paint(Cone(0.15, 0.62, 6).rotateZ(-sd * 0.95).translate(sd * 1.42, 2.68, -0.04), "#7f8892", "#d3dde5", 2.35, 2.98),
      paint(Cone(0.12, 0.5, 6).rotateZ(-sd * 0.25).rotateX(-0.5).translate(sd * 1.0, 2.82, -0.32), "#9aa3ad", "#eef4f9", 2.55, 3.08),
      paint(I(0.62, 0.24, 0.64, 1).translate(sd * 0.66, 2.88, 0.04), "#5c7a4a", "#8caf6c", 2.74, 2.98),
      paint(I(0.46, 0.5, 0.72, 1).translate(sd * 0.72, 0.92, 0), "#545a62", "#7f8790", 0.67, 1.17),
      paint(O(0.11, 0.12, 0.06).translate(sd * 0.72, 0.92, 0.37), "#ff9a3d", "#ffe0a8"),
      paint(B(0.34, 0.1, 0.6).rotateZ(sd * 0.08).translate(sd * 0.94, 1.56, 0.06), "#8a919a", "#c2cad1"),
      paint(I(0.34, 0.14, 0.36, 1).translate(sd * 0.3, 2.94, 0.4), "#5c7a4a", "#86a865"),
    );
  }
  return join(p);
}
