import type { SiteKind } from "./model";

export type PartDef = {
  geo: "box" | "ball" | "cone" | "cyl" | "octa" | "shadow";
  color: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h?: number;
  d?: number;
  rx?: number;
  rz?: number;
  basic?: boolean;
  anim?: "sway" | "orbit";
  amp?: number;
  orbitSpeed?: number;
  phase?: number;
};

const P = (
  geo: PartDef["geo"],
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h?: number,
  d?: number,
  extra: Partial<PartDef> = {},
): PartDef => ({ geo, color, x, y, z, w, h, d, ...extra });

export function kindParts(kind: SiteKind, shadow: string): PartDef[] {
  const sh = (w: number) => P("shadow", shadow, 0, 0.055, 0, w);
  switch (kind) {
    case "tree":
      return [
        P("box", "#633f2b", 0, 0.8, 0, 0.34, 1.65, 0.34),
        P("cone", "#17584a", 0, 1.75, 0, 1.9, 2.0, 1.9, { anim: "sway" }),
        P("cone", "#227562", 0, 2.5, 0, 1.55, 1.9, 1.55, { anim: "sway", phase: 0.6 }),
        P("cone", "#479369", 0, 3.2, 0, 1.2, 1.8, 1.2, { anim: "sway", phase: 1.2 }),
        sh(1.75),
      ];
    case "pine":
      return [
        P("box", "#5a3a28", 0, 0.85, 0, 0.3, 1.75, 0.3),
        P("cone", "#123f38", 0, 1.5, 0, 1.5, 1.9, 1.5, { anim: "sway" }),
        P("cone", "#1a5a4a", 0, 2.35, 0, 1.25, 1.8, 1.25, { anim: "sway", phase: 0.5 }),
        P("cone", "#23705a", 0, 3.15, 0, 0.95, 1.7, 0.95, { anim: "sway", phase: 1.0 }),
        P("cone", "#2f8468", 0, 3.85, 0, 0.62, 1.3, 0.62, { anim: "sway", phase: 1.5 }),
        sh(1.5),
      ];
    case "birch":
      return [
        P("box", "#e4dfd0", 0, 0.85, 0, 0.26, 1.75, 0.26),
        P("box", "#4a3d36", 0, 0.95, 0.14, 0.2, 0.08, 0.04),
        P("box", "#4a3d36", 0, 1.35, -0.14, 0.18, 0.07, 0.04),
        P("ball", "#9fbf58", 0, 2.1, 0, 1.5, 1.35, 1.5, { anim: "sway" }),
        P("ball", "#b6d16b", 0.35, 2.55, -0.15, 1.05, 1.0, 1.05, { anim: "sway", phase: 0.8 }),
        sh(1.4),
      ];
    case "log":
      return [
        P("box", "#6b452c", 0, 0.24, 0, 1.5, 0.42, 0.46),
        P("ball", "#5f8a4c", 0.25, 0.44, 0, 0.75, 0.2, 0.5),
        P("ball", "#7d5538", -0.68, 0.26, 0.04, 0.36, 0.38, 0.4),
        P("ball", "#c99b6c", -0.8, 0.26, 0.04, 0.2, 0.3, 0.3),
        sh(1.4),
      ];
    case "bush":
      return [
        P("ball", "#387345", 0, 0.42, 0, 1.05, 0.85, 1.0, { anim: "sway" }),
        P("ball", "#447f4c", 0.36, 0.5, 0.12, 0.75, 0.7, 0.72, { anim: "sway", phase: 0.7 }),
        P("ball", "#2f6640", -0.36, 0.46, -0.08, 0.72, 0.68, 0.7, { anim: "sway", phase: 1.4 }),
        P("ball", "#e2556b", 0.2, 0.72, 0.44, 0.14, 0.14, 0.14, { anim: "sway", phase: 0.7 }),
        P("ball", "#e2556b", -0.28, 0.66, 0.4, 0.14, 0.14, 0.14, { anim: "sway" }),
        P("ball", "#ff7b6b", 0.48, 0.56, 0.3, 0.13, 0.13, 0.13, { anim: "sway", phase: 1.4 }),
        sh(1.2),
      ];
    case "herb":
      return [
        P("cone", "#6f9b4d", -0.14, 0.28, 0, 0.16, 0.56, 0.16, { anim: "sway" }),
        P("cone", "#7fae55", 0.1, 0.36, 0.08, 0.16, 0.7, 0.16, { anim: "sway", phase: 0.6 }),
        P("cone", "#669047", 0.02, 0.24, -0.14, 0.14, 0.48, 0.14, { anim: "sway", phase: 1.1 }),
        P("ball", "#fff3c4", 0.1, 0.78, 0.08, 0.2, 0.18, 0.2, { anim: "sway", phase: 0.6 }),
        P("ball", "#ffd166", -0.22, 0.62, 0.02, 0.17, 0.16, 0.17, { anim: "sway" }),
        P("ball", "#f29ad8", 0.02, 0.54, -0.18, 0.16, 0.15, 0.16, { anim: "sway", phase: 1.1 }),
        sh(0.75),
      ];
    case "reed":
      return [
        P("cone", "#7aa85a", -0.15, 0.75, 0, 0.12, 1.5, 0.12, { anim: "sway" }),
        P("cone", "#8dba68", 0.08, 0.9, 0.06, 0.12, 1.8, 0.12, { anim: "sway", phase: 0.6 }),
        P("cone", "#6d9a52", 0.24, 0.65, -0.06, 0.12, 1.3, 0.12, { anim: "sway", phase: 1.1 }),
        P("cyl", "#6b452c", -0.15, 1.42, 0, 0.11, 0.34, 0.11, { anim: "sway" }),
        P("cyl", "#6b452c", 0.08, 1.72, 0.06, 0.11, 0.36, 0.11, { anim: "sway", phase: 0.6 }),
        P("cyl", "#6b452c", 0.24, 1.22, -0.06, 0.11, 0.3, 0.11, { anim: "sway", phase: 1.1 }),
        sh(0.8),
      ];
    case "mushroom":
      return [
        P("box", "#e8dcc4", 0, 0.2, 0, 0.18, 0.4, 0.18),
        P("ball", "#c9533d", 0, 0.46, 0, 0.62, 0.38, 0.62),
        P("box", "#e8dcc4", 0.28, 0.16, 0.12, 0.12, 0.32, 0.12),
        P("ball", "#b8452f", 0.28, 0.34, 0.12, 0.4, 0.26, 0.4),
        P("ball", "#fff0d6", 0.12, 0.62, 0.18, 0.1, 0.08, 0.1),
        P("ball", "#fff0d6", -0.16, 0.6, 0.12, 0.09, 0.08, 0.09),
        sh(0.7),
      ];
    case "glowcap":
      return [
        P("box", "#9adbd0", 0, 0.26, 0, 0.16, 0.52, 0.16),
        P("ball", "#3fe0c0", 0, 0.62, 0, 0.7, 0.42, 0.7, { basic: true }),
        P("box", "#86cfc4", 0.32, 0.2, 0.1, 0.12, 0.4, 0.12),
        P("ball", "#8b6bff", 0.32, 0.44, 0.1, 0.46, 0.32, 0.46, { basic: true }),
        P("ball", "#eafff9", 0, 0.82, 0, 0.22, 0.14, 0.22, { basic: true }),
        sh(0.8),
      ];
    case "rock":
      return [
        P("ball", "#8e979c", 0, 0.5, 0, 1.45, 1.15, 1.35),
        P("ball", "#a3adb2", 0.48, 0.36, 0.28, 0.72, 0.62, 0.68),
        P("ball", "#77818a", -0.45, 0.3, -0.22, 0.6, 0.55, 0.6),
        sh(1.55),
      ];
    case "ore":
      return [
        P("ball", "#727b83", 0, 0.5, 0, 1.45, 1.1, 1.35),
        P("octa", "#e0a35c", 0.3, 0.84, 0.32, 0.36, 0.36, 0.36),
        P("octa", "#ffd08a", -0.32, 0.68, 0.38, 0.32, 0.32, 0.32, { basic: true }),
        P("octa", "#d18f47", 0.1, 0.44, -0.55, 0.34, 0.34, 0.34),
        sh(1.5),
      ];
    case "crystal":
      return [
        P("ball", "#5f6a72", 0, 0.28, 0, 1.1, 0.56, 1.0),
        P("octa", "#63dbe8", 0, 0.98, 0, 0.36, 1.35, 0.36, { basic: true }),
        P("octa", "#8ff3ff", 0.36, 0.74, 0.12, 0.26, 0.95, 0.26, { rz: -0.35, basic: true }),
        P("octa", "#4ab7d8", -0.32, 0.68, -0.1, 0.24, 0.85, 0.24, { rz: 0.32, basic: true }),
        sh(1.1),
      ];
    case "shard":
      return [
        P("ball", "#3d2a5c", 0, 0.25, 0, 1.0, 0.5, 0.95),
        P("octa", "#d66bff", 0, 1.08, 0, 0.38, 1.6, 0.38, { basic: true }),
        P("octa", "#ff9af0", 0.38, 0.8, 0.1, 0.26, 1.0, 0.26, { rz: -0.42, basic: true }),
        P("octa", "#9a6bff", -0.34, 0.74, -0.12, 0.24, 0.9, 0.24, { rz: 0.36, basic: true }),
        sh(1.05),
      ];
    case "essence":
      return [
        P("ball", "#33214f", 0, 0.22, 0, 1.0, 0.45, 0.95),
        P("octa", "#ff8ae2", 0, 1.12, 0, 0.42, 1.7, 0.42, { basic: true }),
        P("octa", "#ffe3ff", 0, 1.18, 0.1, 0.18, 0.9, 0.18, { basic: true }),
        P("octa", "#b06bff", 0.42, 0.84, 0, 0.24, 1.0, 0.24, { rz: -0.5, basic: true }),
        P("octa", "#7fe9ff", -0.38, 0.78, 0.1, 0.22, 0.86, 0.22, { rz: 0.45, basic: true }),
        sh(1.05),
      ];
    case "chest":
      return [
        P("box", "#7b4a2d", 0, 0.42, 0, 1.1, 0.7, 0.78),
        P("box", "#8e5a38", 0, 0.88, -0.02, 1.18, 0.26, 0.84),
        P("box", "#d9a441", 0, 0.42, 0.4, 0.12, 0.68, 0.05),
        P("box", "#d9a441", -0.5, 0.42, 0.4, 0.1, 0.66, 0.05),
        P("box", "#d9a441", 0.5, 0.42, 0.4, 0.1, 0.66, 0.05),
        P("box", "#ffd166", 0, 0.62, 0.43, 0.2, 0.2, 0.06, { basic: true }),
        P("box", "#d9a441", 0, 0.98, -0.02, 1.2, 0.07, 0.86),
        sh(1.25),
      ];
    case "obelisk":
      return [
        P("box", "#6b7680", 0, 0.18, 0, 1.0, 0.36, 0.9),
        P("box", "#7c8792", 0, 1.35, 0, 0.56, 2.0, 0.5),
        P("octa", "#9aa6b2", 0, 2.55, 0, 0.5, 0.7, 0.5),
        P("box", "#8ff3ff", 0, 1.55, 0.27, 0.14, 0.78, 0.05, { basic: true }),
        P("box", "#8ff3ff", 0, 1.1, 0.27, 0.3, 0.1, 0.05, { basic: true }),
        P("box", "#8ff3ff", 0, 2.0, 0.27, 0.3, 0.1, 0.05, { basic: true }),
        P("octa", "#8ff3ff", 0, 1.8, 0, 0.2, 0.36, 0.2, {
          basic: true,
          anim: "orbit",
          amp: 0.95,
          orbitSpeed: 1.5,
        }),
        P("octa", "#bff6ff", 0, 2.3, 0, 0.14, 0.26, 0.14, {
          basic: true,
          anim: "orbit",
          amp: 0.8,
          orbitSpeed: 1.1,
          phase: Math.PI,
        }),
        sh(1.1),
      ];
    case "tar":
      return [
        P("ball", "#243327", 0, 0.14, 0, 1.7, 0.28, 1.5),
        P("ball", "#6c4a2a", 0.18, 0.28, 0.1, 1.05, 0.16, 0.9, { basic: true }),
        P("octa", "#a47840", -0.34, 0.38, -0.2, 0.22, 0.3, 0.22, { basic: true }),
        P("octa", "#c79a52", 0.46, 0.36, 0.34, 0.18, 0.26, 0.18, { basic: true }),
        sh(1.5),
      ];
    case "venomFlower":
      return [
        P("cone", "#3e6a3d", 0, 0.34, 0, 0.16, 0.68, 0.16, { anim: "sway" }),
        P("ball", "#b6e35a", 0, 0.78, 0, 0.68, 0.28, 0.68, { basic: true, anim: "sway" }),
        P("ball", "#e6ff9a", 0, 0.86, 0, 0.26, 0.18, 0.26, { basic: true, anim: "sway", phase: 0.8 }),
        P("cone", "#8fbe4c", -0.34, 0.5, 0.14, 0.4, 0.5, 0.4, { anim: "sway", phase: 1.2 }),
        P("cone", "#8fbe4c", 0.34, 0.46, -0.1, 0.38, 0.46, 0.38, { anim: "sway", phase: 1.8 }),
        sh(0.9),
      ];
    case "iceCrystal":
      return [
        P("ball", "#5d7a8c", 0, 0.24, 0, 1.1, 0.5, 1.0),
        P("octa", "#bfe9ff", 0, 1.0, 0, 0.36, 1.5, 0.36, { basic: true }),
        P("octa", "#ffffff", 0.34, 0.76, 0.14, 0.24, 0.9, 0.24, { rz: -0.4, basic: true }),
        P("octa", "#8fc9ee", -0.32, 0.7, -0.12, 0.22, 0.82, 0.22, { rz: 0.35, basic: true }),
        sh(1.1),
      ];
    case "prismShard":
      return [
        P("ball", "#4a3a62", 0, 0.22, 0, 1.0, 0.46, 0.94),
        P("octa", "#ffc2f5", 0, 1.06, 0, 0.4, 1.55, 0.4, { basic: true }),
        P("octa", "#b9f0ff", 0.36, 0.78, 0.1, 0.26, 0.96, 0.26, { rz: -0.42, basic: true }),
        P("octa", "#e3a6ff", -0.34, 0.72, -0.1, 0.24, 0.88, 0.24, { rz: 0.38, basic: true }),
        sh(1.05),
      ];
  }
}
