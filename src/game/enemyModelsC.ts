import * as T from "three/webgpu";
import { B, C, Cone, S, I, O, Tor, paint, join } from "./modelGeo";

/* Wraith: tattered floating robe, hooked sleeves, glowing eyes and soul orbs. */
export function wraithGeo(part: string): T.BufferGeometry {
  if (part.startsWith("orbit:")) {
    const hi = part.endsWith("1");
    return join([
      paint(O(0.24, 0.42, 0.24), hi ? "#7f5ab5" : "#b56bff", "#f4e3ff"),
      paint(O(0.09, 0.15, 0.09).translate(0.17, 0.08, 0.04), "#e0c4ff", "#ffffff"),
      paint(O(0.07, 0.12, 0.07).translate(-0.15, -0.1, -0.05), "#b56bff", "#e6ccff"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    // Tattered lower robe strips.
    paint(Cone(0.41, 0.95, 8).rotateX(Math.PI).translate(0, 0.36, 0), "#1a1230", "#33264f", -0.12, 0.84),
    paint(Cone(0.2, 1.5, 9, true).translate(0, 1.05, 0), "#2b1e45", "#5a4388", 0.3, 1.8),
    paint(Cone(0.56, 0.5, 9, true).translate(0, 1.55, 0), "#3a2a5c", "#6b52a0", 1.3, 1.8),
    paint(Tor(0.34, 0.045, 6, 12).rotateX(Math.PI / 2).translate(0, 1.1, 0), "#a06bff", "#e2ccff"),
    paint(O(0.2, 0.28, 0.12).translate(0, 1.36, 0.33), "#d58aff", "#f7e9ff"),
    paint(O(0.09, 0.13, 0.1).translate(0, 1.36, 0.37), "#ffffff"),
    paint(S(0.82, 0.86, 0.74, 11, 8).translate(0, 1.86, 0), "#33254f", "#5c4690", 1.43, 2.29),
    paint(Cone(0.3, 0.5, 7).rotateX(-0.6).translate(0, 2.2, -0.12), "#241840", "#4a3575", 1.98, 2.46),
    paint(S(0.52, 0.48, 0.26, 10, 6).translate(0, 1.8, 0.29), "#0f0a1c", "#241838", 1.56, 2.04),
    paint(S(0.17, 0.14, 0.09, 7, 5).translate(0.16, 1.86, 0.42), "#d58aff", "#ffffff"),
    paint(S(0.17, 0.14, 0.09, 7, 5).translate(-0.16, 1.86, 0.42), "#d58aff", "#ffffff"),
    paint(O(0.05, 0.05, 0.04).translate(0.145, 1.88, 0.465), "#ffffff"),
    paint(O(0.05, 0.05, 0.04).translate(-0.175, 1.88, 0.465), "#ffffff"),
    paint(B(0.18, 0.035, 0.05).rotateZ(-0.2).translate(0.17, 1.98, 0.4), "#20143a"),
    paint(B(0.18, 0.035, 0.05).rotateZ(0.2).translate(-0.17, 1.98, 0.4), "#20143a"),
  ];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.5;
    p.push(
      paint(Cone(0.13, 0.72, 5).rotateX(Math.PI).rotateZ(Math.cos(a) * 0.18).rotateY(a).translate(Math.cos(a) * 0.22, 0.3, Math.sin(a) * 0.2), "#161028", "#2e214c", -0.06, 0.66),
    );
  }
  for (const sd of [-1, 1]) {
    p.push(
      paint(Cone(0.17, 0.68, 6).rotateZ(sd * 0.95).translate(sd * 0.58, 1.26, 0.02), "#2b1e45", "#4b3879", 0.92, 1.6),
      paint(Cone(0.1, 0.3, 5).rotateZ(sd * 2.4).translate(sd * 0.84, 1.02, 0.04), "#3a2a5c", "#7a62a8", 0.86, 1.18),
      paint(O(0.07, 0.18, 0.07).rotateZ(sd * 2.5).translate(sd * 0.9, 0.92, 0.06), "#dcc6ff", "#ffffff"),
      paint(Cone(0.12, 0.5, 6).rotateZ(sd * 0.85).translate(sd * 0.46, 1.62, 0), "#3a2a5c", "#6b52a0", 1.36, 1.88),
      paint(Cone(0.08, 0.34, 5).rotateZ(sd * 1.45).translate(sd * 0.56, 1.9, -0.02), "#7a5ab0", "#d9c2ff", 1.72, 2.08),
      paint(O(0.1, 0.16, 0.08).rotateZ(sd * 0.4).translate(sd * 0.3, 2.18, 0.03), "#8a6ac0", "#e6d4ff"),
    );
  }
  return join(p);
}

/* Leech: segmented swamp parasite with rings, bristles and a lamprey mouth. */
export function leechGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(I(0.13, 0.12, 0.13, 0).translate(0, 0, 0), "#22331f", "#3a5233"),
      paint(C(0.045, 0.034, 0.36, 6).translate(0, -0.18, 0), "#2b3f27", "#45623d", -0.36, 0.01),
      paint(C(0.034, 0.025, 0.17, 5).rotateZ(0.35).translate(-0.03, -0.39, 0.01), "#22331f", "#3a5233"),
      paint(Cone(0.024, 0.14, 4).rotateX(Math.PI).translate(-0.04, -0.51, 0.01), "#182415", "#2c4027"),
    ]);
  }
  if (part === "body") {
    const p: T.BufferGeometry[] = [];
    const cols: [string, string][] = [
      ["#32492d", "#4b653d"],
      ["#3c5b34", "#587a46"],
      ["#45683c", "#638850"],
      ["#4f7544", "#6e955a"],
      ["#587f4b", "#78a063"],
    ];
    for (let i = 0; i < 5; i++) {
      const z = 0.56 - i * 0.34;
      const y = 0.4 - i * 0.012;
      const w = 0.82 - i * 0.07;
      const h = 0.52 - i * 0.042;
      const d = 0.78 - i * 0.06;
      p.push(
        paint(S(w, h, d, 10, 7).translate((i % 2 ? 0.03 : -0.03), y, z), cols[i][0], cols[i][1], y - h / 2, y + h / 2),
        paint(Tor(w * 0.42, 0.028, 5, 12).rotateX(Math.PI / 2).translate((i % 2 ? 0.03 : -0.03), y, z + d * 0.36), "#263a22", "#3d5733"),
        paint(I(w * 0.68, 0.17, d * 0.5, 1).translate((i % 2 ? 0.03 : -0.03), y + h * 0.38, z), "#517242", "#8cb071", y + h * 0.2, y + h * 0.52),
        paint(Cone(0.055, 0.17, 5).translate((i % 2 ? 0.03 : -0.03), y + h * 0.52, z), "#648a51", "#a3c486", y + h * 0.4, y + h * 0.72),
      );
    }
    p.push(
      paint(S(0.72, 0.5, 0.66, 10, 7).translate(0, 0.42, 0.88), "#2c4227", "#4f6e42", 0.17, 0.67),
      paint(I(0.58, 0.38, 0.26, 1).translate(0, 0.42, 1.14), "#3b5734", "#6d9160", 0.23, 0.61),
      paint(C(0.15, 0.19, 0.12, 8).rotateX(Math.PI / 2).translate(0, 0.42, 1.26), "#1e2e1b", "#365030"),
      paint(C(0.1, 0.14, 0.14, 8).rotateX(Math.PI / 2).translate(0, 0.42, 1.31), "#142011", "#2a3d25"),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.push(
        paint(Cone(0.032, 0.13, 4).rotateZ(Math.PI / 2 - a + 0.2).translate(Math.cos(a) * 0.11, 0.42 + Math.sin(a) * 0.11, 1.34), "#c9d98a", "#f4ffc8"),
      );
    }
    for (const sd of [-1, 1]) {
      p.push(
        paint(Cone(0.065, 0.44, 6).rotateX(1.2).rotateZ(-sd * 0.2).translate(sd * 0.19, 0.5, 1.24), "#c2d176", "#f2ffb8", 0.28, 0.72),
        paint(Cone(0.04, 0.24, 5).rotateX(1.4).rotateZ(sd * 0.3).translate(sd * 0.3, 0.48, 1.12), "#9aa85c", "#dce89a"),
        paint(S(0.065, 0.06, 0.045, 6, 5).translate(sd * 0.17, 0.6, 1.14), "#c8ff5a", "#f4ffd9"),
        paint(O(0.02, 0.02, 0.02).translate(sd * 0.17 - 0.02, 0.612, 1.16), "#ffffff"),
        paint(C(0.018, 0.014, 0.38, 5).rotateX(0.85).rotateZ(-sd * 0.4).translate(sd * 0.15, 0.78, 1.02), "#324a2d", "#5f814e"),
      );
    }
    return join(p);
  }
  return join([]);
}

/* Sprite: radiant meadow spirit with petal skirt, crystal core and split wings. */
export function spriteGeo(part: string): T.BufferGeometry {
  if (part === "wing:-1" || part === "wing:1") {
    const sd = part.endsWith("-1") ? -1 : 1;
    return join([
      paint(Cone(0.17, 0.74, 7).rotateZ(-sd * Math.PI / 2).translate(sd * 0.4, 0.08, 0), "#cdeeff", "#ffffff", -0.02, 0.2),
      paint(Cone(0.12, 0.48, 6).rotateZ(-sd * Math.PI / 2).rotateX(0.2).translate(sd * 0.29, -0.12, -0.02), "#a9dcf5", "#eefaff", -0.2, 0.05),
      paint(Cone(0.09, 0.38, 5).rotateZ(-sd * Math.PI / 2).rotateX(-0.25).translate(sd * 0.26, 0.22, 0.02), "#bfe9ff", "#f5fdff", 0.05, 0.38),
      paint(B(0.36, 0.028, 0.035).translate(sd * 0.21, 0.06, 0), "#7cc4e8", "#b7e6fa"),
      paint(B(0.24, 0.024, 0.03).rotateZ(sd * 0.25).translate(sd * 0.17, -0.08, -0.01), "#7cc4e8"),
      paint(O(0.06, 0.09, 0.04).translate(sd * 0.76, 0.1, 0), "#ffffff"),
    ]);
  }
  if (part.startsWith("orbit:")) {
    const hi = part.endsWith("1");
    return join([
      paint(O(0.16, 0.3, 0.16), hi ? "#ffffff" : "#8fd8ff", "#f2fcff"),
      paint(O(0.06, 0.1, 0.06).translate(0.1, 0.07, 0.02), "#ffffff"),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(O(0.68, 1.0, 0.68).translate(0, 0.34, 0), "#7fd0f5", "#e6fbff", 0, 0.84),
    paint(O(0.34, 0.5, 0.34).translate(0, 0.46, 0), "#ffffff", "#e6fbff", 0.21, 0.71),
    paint(Tor(0.24, 0.035, 6, 10).rotateX(Math.PI / 2).translate(0, 0.72, 0), "#ffd166", "#fff2c0"),
    paint(O(0.14, 0.2, 0.14).translate(0, 0.72, 0.22), "#fff2c0", "#ffffff"),
    paint(S(0.58, 0.5, 0.58, 10, 7).translate(0, 0.96, 0), "#a9e6ff", "#f2fcff", 0.71, 1.21),
    paint(S(0.42, 0.34, 0.36, 8, 6).translate(0, 0.9, 0.14), "#e8f8ff", "#ffffff", 0.73, 1.07),
    paint(S(0.085, 0.095, 0.05, 7, 5).translate(0.16, 0.97, 0.26), "#255f92", "#4d9bd6", 0.93, 1.01),
    paint(S(0.085, 0.095, 0.05, 7, 5).translate(-0.16, 0.97, 0.26), "#255f92", "#4d9bd6", 0.93, 1.01),
    paint(O(0.03, 0.03, 0.02).translate(0.14, 0.985, 0.288), "#ffffff"),
    paint(O(0.03, 0.03, 0.02).translate(-0.18, 0.985, 0.288), "#ffffff"),
    paint(O(0.05, 0.03, 0.03).translate(0.24, 0.87, 0.23), "#ffc6ef"),
    paint(O(0.05, 0.03, 0.03).translate(-0.24, 0.87, 0.23), "#ffc6ef"),
    paint(Cone(0.085, 0.24, 6).rotateZ(0.55).translate(0.13, 1.26, 0), "#7fd0f5", "#d8f5ff", 1.14, 1.38),
    paint(Cone(0.085, 0.3, 6).translate(0, 1.3, 0), "#8fd8ff", "#e6fbff", 1.15, 1.45),
    paint(Cone(0.075, 0.22, 5).rotateZ(-0.65).translate(-0.13, 1.25, 0), "#7fd0f5", "#d8f5ff", 1.14, 1.36),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    p.push(
      paint(Cone(0.14, 0.46, 5).rotateX(Math.PI).rotateZ(Math.cos(a) * 0.25).rotateY(a).translate(Math.cos(a) * 0.16, 0.14, Math.sin(a) * 0.16), i % 2 ? "#6fbbe6" : "#8fd8ff", "#d8f5ff", -0.09, 0.37),
    );
  }
  p.push(
    paint(Cone(0.13, 0.66, 6).rotateX(2.35).translate(0, 0.12, -0.36), "#8fd8ff", "#e2f8ff", -0.3, 0.3),
    paint(O(0.12, 0.12, 0.12).translate(0, 0.12, -0.58), "#ffffff", "#ffc6ef"),
  );
  for (const sd of [-1, 1]) {
    p.push(
      paint(Cone(0.08, 0.4, 5).rotateZ(sd * 1.2).translate(sd * 0.36, 0.58, 0.08), "#8fd8ff", "#e6fbff", 0.44, 0.78),
      paint(O(0.09, 0.11, 0.07).translate(sd * 0.53, 0.5, 0.1), "#fff2c0", "#ffffff"),
    );
  }
  return join(p);
}

/* Warden: crystal lord of the rift — regal, armoured and crowned in shards. */
export function wardenGeo(part: string): T.BufferGeometry {
  if (part === "leg") {
    return join([
      paint(B(0.5, 0.42, 0.6).translate(0, -0.16, 0), "#221538", "#3d2a5c", -0.36, 0.04),
      paint(I(0.5, 0.34, 0.58, 1).translate(0, -0.36, 0.08), "#3a2757", "#64479c", -0.53, -0.19),
      paint(B(0.46, 0.34, 0.56).translate(0, -0.5, 0.02), "#1b1130", "#34224f", -0.67, -0.33),
      paint(B(0.56, 0.16, 0.7).translate(0, -0.58, 0.12), "#140e25", "#2c1b46", -0.66, -0.5),
      paint(Cone(0.07, 0.24, 5).rotateX(Math.PI / 2).translate(-0.18, -0.59, 0.5), "#c15cff", "#f0d2ff"),
      paint(Cone(0.07, 0.24, 5).rotateX(Math.PI / 2).translate(0, -0.59, 0.52), "#d66bff", "#ffe3ff"),
      paint(Cone(0.07, 0.24, 5).rotateX(Math.PI / 2).translate(0.18, -0.59, 0.5), "#c15cff", "#f0d2ff"),
      paint(O(0.13, 0.17, 0.08).translate(0, -0.36, 0.34), "#ffd98a", "#fff3cf"),
    ]);
  }
  if (part.startsWith("orbit:")) {
    const i = Number(part.slice(6)) || 0;
    const c1 = i % 2 ? "#7fe9ff" : "#ff8ae2";
    const c2 = i % 2 ? "#e6fcff" : "#ffe3ff";
    return join([
      paint(O(0.34, 0.62, 0.34), c1, c2),
      paint(O(0.12, 0.2, 0.12).translate(0.2, 0.1, 0.05), c2, "#ffffff"),
      paint(O(0.09, 0.16, 0.09).translate(-0.18, -0.12, -0.04), c1, c2),
    ]);
  }
  const p: T.BufferGeometry[] = [
    paint(S(2.1, 2.2, 1.85, 14, 10).translate(0, 1.66, 0), "#28193f", "#4c356f", 0.56, 2.76),
    paint(S(2.0, 1.2, 1.9, 12, 8).translate(0, 1.25, 0), "#211435", "#3a2757", 0.65, 1.85),
    paint(I(1.5, 0.9, 1.2, 1).translate(0, 2.42, 0.45), "#3c2760", "#614597", 1.97, 2.87),
    paint(Tor(1.18, 0.075, 6, 16).rotateX(Math.PI / 2).translate(0, 2.62, 0), "#b8923f", "#f2d690"),
    paint(Tor(1.02, 0.09, 6, 14).rotateX(Math.PI / 2).translate(0, 0.92, 0), "#1c1130", "#33214f"),
    paint(O(0.72, 0.95, 0.36).translate(0, 1.85, 0.86), "#ff5ad6", "#ffe3ff"),
    paint(O(0.3, 0.42, 0.2).translate(0, 1.85, 1.04), "#ffffff", "#ffe3ff"),
    paint(O(0.3, 0.46, 0.22).rotateZ(0.3).translate(0.52, 1.72, 0.82), "#d66bff", "#f7ddff"),
    paint(O(0.3, 0.46, 0.22).rotateZ(-0.3).translate(-0.52, 1.72, 0.82), "#d66bff", "#f7ddff"),
    paint(O(0.2, 0.3, 0.14).translate(0.34, 1.3, 0.9), "#7fe9ff", "#e6fcff"),
    paint(O(0.2, 0.3, 0.14).translate(-0.34, 1.3, 0.9), "#7fe9ff", "#e6fcff"),
    paint(O(0.26, 0.36, 0.16).translate(0, 1.05, 0.92), "#ff8ae2", "#ffe3ff"),
    // Head, cowl, crown and face.
    paint(S(1.05, 1.0, 0.98, 12, 8).translate(0, 2.98, 0), "#38245a", "#6a4ca8", 2.48, 3.48),
    paint(Cone(0.62, 0.9, 9).rotateX(-0.35).translate(0, 3.2, -0.18), "#28193f", "#503a7e", 2.76, 3.66),
    paint(S(0.72, 0.62, 0.36, 10, 6).translate(0, 2.94, 0.4), "#160e24", "#2d1d48", 2.63, 3.25),
    paint(Tor(0.56, 0.055, 6, 14).rotateX(0.15).translate(0, 3.14, 0.16), "#b8923f", "#f2d690"),
    paint(O(0.16, 0.24, 0.1).translate(0, 3.16, 0.38), "#7fe9ff", "#e6fcff"),
    paint(O(0.2, 0.13, 0.08).translate(0.22, 3.04, 0.55), "#ffe3ff", "#ffffff"),
    paint(O(0.2, 0.13, 0.08).translate(-0.22, 3.04, 0.55), "#ffe3ff", "#ffffff"),
    paint(B(0.22, 0.035, 0.06).rotateZ(-0.3).translate(0.24, 3.14, 0.53), "#4a3575"),
    paint(B(0.22, 0.035, 0.06).rotateZ(0.3).translate(-0.24, 3.14, 0.53), "#4a3575"),
    paint(Cone(0.2, 1.25, 6).translate(0, 3.84, -0.05), "#b24df0", "#f4dcff", 3.2, 4.45),
    paint(Cone(0.16, 0.95, 6).rotateZ(-0.28).translate(0.4, 3.66, -0.18), "#4fb9e6", "#e6fcff", 3.18, 4.14),
    paint(Cone(0.16, 0.95, 6).rotateZ(0.28).translate(-0.4, 3.66, -0.18), "#4fb9e6", "#e6fcff", 3.18, 4.14),
    paint(Cone(0.14, 0.72, 6).rotateZ(-0.75).translate(0.64, 3.36, 0.02), "#b56bff", "#f4d0ff", 3.0, 3.72),
    paint(Cone(0.14, 0.72, 6).rotateZ(0.75).translate(-0.64, 3.36, 0.02), "#b56bff", "#f4d0ff", 3.0, 3.72),
    // Back spires and trailing robes.
    paint(Cone(0.34, 1.7, 7).rotateX(-0.75).translate(0, 2.9, -0.82), "#6a4a9e", "#dcc2ff", 2.2, 3.75),
    paint(Cone(0.24, 1.25, 6).rotateX(-0.95).translate(0.52, 2.42, -0.86), "#5a3c8a", "#c2a2f0", 1.85, 3.02),
    paint(Cone(0.24, 1.25, 6).rotateX(-0.95).translate(-0.52, 2.42, -0.86), "#5a3c8a", "#c2a2f0", 1.85, 3.02),
    paint(Cone(0.26, 1.0, 6).rotateX(-1.25).translate(0.2, 1.7, -0.84), "#3c2760", "#8f72c2", 1.25, 2.2),
    paint(Cone(0.26, 1.0, 6).rotateX(-1.25).translate(-0.2, 1.7, -0.84), "#3c2760", "#8f72c2", 1.25, 2.2),
  ];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.5;
    p.push(
      paint(Cone(0.34 - (i % 2) * 0.06, 0.72, 6).rotateX(Math.PI - 0.25).rotateY(a).translate(Math.cos(a) * 0.78, 0.42, Math.sin(a) * 0.62), "#1a1030", "#3a2757", 0.06, 0.78),
    );
  }
  for (const sd of [-1, 1]) {
    p.push(
      paint(S(1.05, 1.0, 1.05, 10, 7).translate(sd * 1.2, 2.56, 0), "#28193f", "#513a80", 2.04, 3.08),
      paint(Tor(0.44, 0.06, 6, 12).rotateZ(sd * 0.3).translate(sd * 1.12, 2.78, 0), "#b8923f", "#f2d690"),
      paint(Cone(0.26, 1.6, 7).rotateZ(-sd * 0.55).translate(sd * 1.04, 2.56, -0.1), "#a44ce0", "#f0d2ff", 1.8, 3.4),
      paint(Cone(0.15, 1.0, 6).rotateZ(-sd * 0.9).translate(sd * 1.32, 2.82, -0.14), "#4fb9e6", "#e6fcff", 2.3, 3.32),
      paint(Cone(0.13, 0.8, 6).rotateZ(-sd * 0.2).rotateX(-0.5).translate(sd * 1.08, 2.86, -0.36), "#7fe9ff", "#e6fcff", 2.3, 3.25),
      paint(S(0.72, 1.35, 0.72, 10, 7).rotateZ(sd * 0.2).translate(sd * 1.2, 1.72, 0.1), "#211435", "#3f2b63", 1.05, 2.4),
      paint(C(0.24, 0.3, 0.62, 8).rotateZ(sd * 0.2).translate(sd * 1.36, 1.02, 0.14), "#1a1030", "#3a2757", 0.71, 1.33),
      paint(Tor(0.27, 0.05, 5, 10).rotateX(Math.PI / 2).translate(sd * 1.42, 0.74, 0.14), "#b8923f", "#f2d690"),
      paint(S(0.5, 0.42, 0.5, 8, 6).translate(sd * 1.48, 0.54, 0.18), "#24163c", "#4a3575", 0.33, 0.75),
      paint(Cone(0.07, 0.3, 5).rotateX(Math.PI - 0.3).translate(sd * 1.36, 0.34, 0.36), "#b56bff", "#f4d0ff"),
      paint(Cone(0.07, 0.34, 5).rotateX(Math.PI - 0.15).translate(sd * 1.48, 0.3, 0.38), "#d66bff", "#ffe3ff"),
      paint(Cone(0.07, 0.3, 5).rotateX(Math.PI + 0.1).translate(sd * 1.6, 0.34, 0.34), "#b56bff", "#f4d0ff"),
      paint(Cone(0.09, 0.5, 5).rotateZ(-sd * 1.1).translate(sd * 1.62, 1.34, 0.16), "#7fe9ff", "#e6fcff", 1.05, 1.6),
      paint(O(0.13, 0.18, 0.08).translate(sd * 1.34, 1.32, 0.4), "#7fe9ff", "#e6fcff"),
      paint(O(0.15, 0.2, 0.09).translate(sd * 0.32, 1.48, 0.9), "#ffd98a", "#fff3cf"),
    );
  }
  return join(p);
}
