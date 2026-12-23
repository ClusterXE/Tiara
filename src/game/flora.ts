import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Vertex-colour a geometry. Colors are converted to linear working space. */
function paint(
  geo: T.BufferGeometry,
  low: string,
  high = low,
  y0 = 0,
  y1 = 1,
) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute("uv");
  const pos = g.attributes.position;
  const a = new T.Color(low);
  const b = new T.Color(high);
  const arr = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t =
      high === low
        ? 0
        : Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0 || 1)));
    arr[i * 3] = a.r + (b.r - a.r) * t;
    arr[i * 3 + 1] = a.g + (b.g - a.g) * t;
    arr[i * 3 + 2] = a.b + (b.b - a.b) * t;
  }
  g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  return g;
}

function merge(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error("flora geometry merge failed");
  for (const p of parts) p.dispose();
  return g;
}

/** Tiered, branch-whorled conifer. Variant 1 is taller and narrower. */
function pine(snowy: boolean, variant: number) {
  const narrow = variant === 1;
  const sx = narrow ? 0.84 : 1;
  const sy = narrow ? 1.14 : 1;
  const parts: T.BufferGeometry[] = [];

  // Trunk and root flare.
  parts.push(
    paint(
      new T.CylinderGeometry(0.14 * sx, 0.3 * sx, 2.5 * sy, 7, 1, true).translate(0, 1.25 * sy, 0),
      "#49301f",
      "#6b4a31",
      0,
      2.5 * sy,
    ),
  );
  for (let k = 0; k < 4; k++) {
    const a = k * (Math.PI / 2) + 0.35;
    parts.push(
      paint(
        new T.ConeGeometry(0.14, 0.7, 5, 1, true)
          .rotateZ(-1.2)
          .rotateY(-a)
          .translate(Math.cos(a) * 0.3, 0.18, Math.sin(a) * 0.3),
        "#3f2c1c",
        "#5d4129",
        0,
        0.6,
      ),
    );
  }

  const greens = snowy
    ? ["#32574a", "#3c6554", "#46705d", "#517c66", "#608873"]
    : ["#2a5036", "#335f3d", "#3e6d45", "#49794c", "#568555"];
  const tips = snowy ? "#769b86" : "#79a45c";
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const y0 = (1.15 + i * 0.58) * sy;
    const r = (1.4 - i * 0.235) * sx;
    const h = (1.04 - i * 0.07) * sy;
    parts.push(
      paint(
        new T.ConeGeometry(r, h, 8, 1, true).rotateY(i * 0.55).translate(0, y0 + h / 2, 0),
        greens[i],
        tips,
        y0,
        y0 + h,
      ),
    );
    // Drooping side boughs break up the simple cone silhouette.
    for (let k = 0; k < 4; k++) {
      const a = i * 0.75 + k * (Math.PI / 2) + 0.2;
      const br = r * 0.46;
      const bh = h * 0.72;
      parts.push(
        paint(
          new T.ConeGeometry(br, bh, 6, 1, true)
            .rotateZ(-1.14)
            .rotateY(-a)
            .translate(Math.cos(a) * r * 0.52, y0 + h * 0.24, Math.sin(a) * r * 0.52),
          greens[i],
          tips,
          y0,
          y0 + h,
        ),
      );
    }
    if (snowy) {
      parts.push(
        paint(
          new T.ConeGeometry(r * 0.62, h * 0.46, 8, 1, true)
            .rotateY(i * 0.55 + 0.2)
            .translate(0, y0 + h * 0.7, 0),
          "#d3e3ee",
          "#ffffff",
          y0 + h * 0.47,
          y0 + h * 0.93,
        ),
      );
      for (let k = 0; k < 3; k++) {
        const a = i * 0.75 + k * 2.1 + 0.7;
        parts.push(
          paint(
            new T.OctahedronGeometry(r * 0.19, 0)
              .scale(1.4, 0.55, 1.1)
              .rotateY(a)
              .translate(Math.cos(a) * r * 0.62, y0 + h * 0.26, Math.sin(a) * r * 0.62),
            "#d6e6f0",
            "#ffffff",
            y0,
            y0 + h * 0.5,
          ),
        );
      }
    }
  }
  const tipY = (1.15 + tiers * 0.58) * sy;
  parts.push(
    paint(
      new T.ConeGeometry(0.3 * sx, 0.9 * sy, 7, 1, true).translate(0, tipY + 0.34 * sy, 0),
      snowy ? "#6d9580" : "#548655",
      snowy ? "#eef6fb" : "#80ac68",
      tipY,
      tipY + 0.8 * sy,
    ),
  );
  if (snowy)
    parts.push(
      paint(
        new T.ConeGeometry(0.17 * sx, 0.5 * sy, 6, 1, true).translate(0, tipY + 0.52 * sy, 0),
        "#e0edf6",
        "#ffffff",
        tipY + 0.15,
        tipY + 0.78 * sy,
      ),
    );
  return merge(parts);
}

/** Slender birch with bark bands, limbs and a clustered airy crown. */
function birch(snowy: boolean, variant: number) {
  const narrow = variant === 1;
  const sx = narrow ? 0.82 : 1;
  const sy = narrow ? 1.13 : 1;
  const parts: T.BufferGeometry[] = [];

  parts.push(
    paint(
      new T.CylinderGeometry(0.085 * sx, 0.19 * sx, 3.05 * sy, 7, 1, true).translate(0, 1.525 * sy, 0),
      "#d8d1be",
      "#f2eee2",
      0,
      3.05 * sy,
    ),
  );
  for (let j = 0; j < 7; j++) {
    const y = (0.3 + j * 0.39) * sy;
    const rr = (0.195 - (y / (3.05 * sy)) * 0.1) * sx;
    parts.push(
      paint(
        new T.CylinderGeometry(rr, rr * 1.04, 0.075, 6, 1, true)
          .rotateY(j * 0.7)
          .translate(0, y, 0),
        "#37322b",
        "#514a40",
      ),
    );
    if (j % 2 === 0)
      parts.push(
        paint(
          new T.IcosahedronGeometry(0.07 * sx, 0)
            .scale(1.6, 0.6, 0.7)
            .rotateY(j * 1.3)
            .translate(rr * 0.8, y + 0.1, 0.02),
          "#332e28",
          "#484138",
        ),
      );
  }
  // Upward limbs.
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + 0.5;
    parts.push(
      paint(
        new T.CylinderGeometry(0.045, 0.08, 1.25, 5, 1, true)
          .translate(0, 0.625, 0)
          .rotateZ(-0.72)
          .rotateY(-a)
          .translate(Math.cos(a) * 0.18, (2.15 + k * 0.28) * sy, Math.sin(a) * 0.18),
        "#c8c1af",
        "#e6e0d0",
        2.1,
        3.3,
      ),
    );
  }
  const clusters: [number, number, number, number][] = [
    [0, 3.12, 0, 0.98],
    [0.62, 2.95, 0.24, 0.72],
    [-0.58, 3.0, 0.3, 0.7],
    [0.14, 3.56, 0.42, 0.64],
    [-0.22, 3.45, -0.55, 0.68],
    [0.46, 3.62, -0.36, 0.52],
    [-0.52, 3.54, -0.22, 0.5],
  ];
  const greens = snowy
    ? ["#5f8368", "#6c9074", "#799d7f", "#86a98b"]
    : ["#6f9244", "#7ea24c", "#8cb056", "#99bb60"];
  clusters.forEach(([x, y, z, r], i) => {
    parts.push(
      paint(
        new T.IcosahedronGeometry(r * sx, i < 2 ? 1 : 0)
          .scale(1, 0.86, 1)
          .rotateY(i * 0.9)
          .translate(x * sx, y * sy, z * sx),
        greens[i % greens.length],
        greens[(i + 1) % greens.length],
        (y - r) * sy,
        (y + r) * sy,
      ),
    );
  });
  if (snowy) {
    const caps: [number, number, number, number][] = [
      [0.02, 3.85, 0.08, 0.72],
      [0.58, 3.38, 0.28, 0.5],
      [-0.52, 3.42, 0.3, 0.48],
      [0.12, 4.02, -0.36, 0.46],
    ];
    for (const [x, y, z, r] of caps)
      parts.push(
        paint(
          new T.IcosahedronGeometry(r * sx, 0)
            .scale(1.25, 0.42, 1.15)
            .rotateY(x * 3)
            .translate(x * sx, y * sy, z * sx),
          "#dceaf4",
          "#ffffff",
          (y - r * 0.4) * sy,
          (y + r * 0.4) * sy,
        ),
      );
  }
  return merge(parts);
}

function bush(variant: number) {
  const parts: T.BufferGeometry[] = [];
  const frosty = variant === 2;
  const berries = variant === 1;
  const stem = frosty ? "#4c5f52" : "#4a3a27";
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.4;
    parts.push(
      paint(
        new T.ConeGeometry(0.03, 0.65, 3, 1, true)
          .translate(0, 0.325, 0)
          .rotateZ(-0.42)
          .rotateY(-a),
        stem,
        frosty ? "#657a6b" : "#6b563b",
      ),
    );
  }
  const blobs: [number, number, number, number][] = [
    [0, 0.44, 0, 0.5],
    [0.36, 0.36, 0.16, 0.38],
    [-0.34, 0.38, 0.2, 0.36],
    [0.06, 0.38, -0.36, 0.34],
  ];
  const greens = frosty
    ? ["#426654", "#4e7360", "#5a806c", "#668c78"]
    : ["#3f6e3d", "#4a7c45", "#56884c", "#629455"];
  blobs.forEach(([x, y, z, r], i) => {
    parts.push(
      paint(
        new T.IcosahedronGeometry(r, 0)
          .scale(1.08, 0.88, 1.02)
          .rotateY(i * 1.1)
          .translate(x, y, z),
        greens[i % 4],
        frosty ? "#98b8a6" : "#86b06c",
        y - r * 0.7,
        y + r * 0.7,
      ),
    );
  });
  if (berries) {
    const spots: [number, number, number][] = [
      [0.18, 0.66, 0.34],
      [-0.28, 0.6, 0.3],
      [0.42, 0.5, -0.1],
      [-0.08, 0.74, -0.18],
      [0.12, 0.52, -0.42],
      [-0.42, 0.46, -0.16],
      [0.3, 0.44, 0.36],
    ];
    for (const [x, y, z] of spots)
      parts.push(
        paint(new T.OctahedronGeometry(0.075, 0).translate(x, y, z), "#b8323b", "#ee6a62"),
      );
  }
  if (frosty) {
    for (const [x, y, z, r] of [
      [0, 0.76, 0, 0.42],
      [0.34, 0.62, 0.16, 0.3],
      [-0.3, 0.64, 0.18, 0.28],
    ] as [number, number, number, number][])
      parts.push(
        paint(
          new T.IcosahedronGeometry(r, 0)
            .scale(1.2, 0.4, 1.15)
            .translate(x, y, z),
          "#d9e8f2",
          "#ffffff",
          y - r * 0.3,
          y + r * 0.3,
        ),
      );
  }
  return merge(parts);
}

function rock(variant: number) {
  const snow = variant === 2;
  const parts: T.BufferGeometry[] = [];
  const gray = snow ? "#7d858c" : variant === 1 ? "#666c6b" : "#83888a";
  const light = snow ? "#aab4bd" : variant === 1 ? "#858c89" : "#a2a7a7";
  parts.push(
    paint(
      new T.DodecahedronGeometry(0.56, 0)
        .scale(1.2, 0.82, 1.02)
        .rotateY(variant * 0.8)
        .translate(0, 0.34, 0),
      gray,
      light,
      0,
      0.85,
    ),
  );
  parts.push(
    paint(
      new T.IcosahedronGeometry(0.34, 0)
        .scale(1.1, 0.72, 0.9)
        .rotateY(variant * 1.7 + 0.5)
        .translate(0.46, 0.22, 0.12),
      gray,
      light,
      0,
      0.55,
    ),
  );
  parts.push(
    paint(
      new T.IcosahedronGeometry(0.24, 0)
        .scale(1.15, 0.7, 0.95)
        .translate(-0.4, 0.16, -0.2),
      gray,
      light,
      0,
      0.4,
    ),
  );
  // Moss / snow settling on the crown.
  parts.push(
    paint(
      new T.IcosahedronGeometry(0.36, 0)
        .scale(1.25, 0.3, 0.95)
        .rotateY(variant)
        .translate(0.05, 0.72, 0.02),
      snow ? "#dbe9f3" : "#557a3c",
      snow ? "#ffffff" : "#7c9d50",
      0.55,
      0.86,
    ),
  );
  return merge(parts);
}

function flower(petal: string, center: string, height = 0.42) {
  const parts: T.BufferGeometry[] = [];
  parts.push(
    paint(
      new T.ConeGeometry(0.02, height, 3, 1, true).translate(0, height / 2, 0),
      "#436b36",
      "#6a9548",
      0,
      height,
    ),
  );
  for (const side of [-1, 1])
    parts.push(
      paint(
        new T.CircleGeometry(0.105, 3)
          .scale(1.35, 1, 0.62)
          .rotateX(-Math.PI / 2)
          .rotateY(side * 0.65)
          .translate(side * 0.1, height * 0.42, 0.01),
        "#4d7c3c",
        "#77a450",
      ),
    );
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    parts.push(
      paint(
        new T.CircleGeometry(0.105, 3)
          .scale(1.15, 0.78, 0.78)
          .rotateX(-Math.PI / 2)
          .rotateY(a)
          .translate(Math.cos(a) * 0.095, height + 0.015, Math.sin(a) * 0.095),
        petal,
        "#ffffff",
      ),
    );
  }
  parts.push(
    paint(
      new T.CircleGeometry(0.055, 4)
        .rotateX(-Math.PI / 2)
        .translate(0, height + 0.03, 0),
      center,
      "#fff6c8",
    ),
  );
  return merge(parts);
}

/** A tuft of tapered blades; open cones keep the triangle count low. */
function grassTuft() {
  const parts: T.BufferGeometry[] = [];
  const blades: [number, number, number, number, number, number, string][] = [
    [0, 0, 0.64, 0.058, 0.05, 0, "#93b354"],
    [0.09, 0.03, 0.5, 0.048, -0.24, 1.2, "#a8c45f"],
    [-0.08, 0.04, 0.57, 0.052, 0.27, 2.5, "#87a84b"],
    [0.02, -0.08, 0.43, 0.042, -0.13, 4.1, "#b6cb6c"],
    [-0.05, -0.05, 0.37, 0.038, 0.2, 5.2, "#97b658"],
  ];
  for (const [x, z, h, r, rz, ry, c] of blades)
    parts.push(
      paint(
        new T.ConeGeometry(r, h, 3, 1, true)
          .translate(0, h / 2, 0)
          .rotateZ(rz)
          .rotateY(ry)
          .translate(x, 0, z),
        c,
        "#d2e084",
        0,
        h,
      ),
    );
  return merge(parts);
}

function reedTuft() {
  const parts: T.BufferGeometry[] = [];
  const blades: [number, number, number, number, number, string][] = [
    [0, 0, 1.35, 0.045, 0.04, "#78934f"],
    [0.12, 0.05, 1.05, 0.04, -0.18, "#88a45c"],
    [-0.1, 0.06, 1.18, 0.042, 0.21, "#6a8646"],
    [0.04, -0.1, 0.92, 0.036, -0.09, "#93ad65"],
  ];
  for (const [x, z, h, r, rz, c] of blades)
    parts.push(
      paint(
        new T.ConeGeometry(r, h, 3, 1, true)
          .translate(0, h / 2, 0)
          .rotateZ(rz)
          .translate(x, 0, z),
        c,
        "#b7c784",
        0,
        h,
      ),
    );
  // Cattail heads on two stems.
  for (const [x, h] of [
    [0.02, 1.0],
    [-0.09, 0.84],
  ] as [number, number][]) {
    parts.push(
      paint(new T.CylinderGeometry(0.012, 0.015, h, 3, 1, true).translate(x, h / 2, 0), "#5f7d45"),
    );
    parts.push(
      paint(
        new T.OctahedronGeometry(0.075, 0).scale(0.78, 1.8, 0.78).translate(x, h + 0.08, 0),
        "#5d3b25",
        "#8a5b35",
        h - 0.1,
        h + 0.25,
      ),
    );
  }
  return merge(parts);
}

function shroomCluster() {
  const parts: T.BufferGeometry[] = [];
  const caps: [number, number, number, number, string][] = [
    [0, 0, 0.32, 0.19, "#c94f3f"],
    [0.22, 0.1, 0.22, 0.13, "#d47c45"],
    [-0.18, 0.12, 0.18, 0.11, "#b8493c"],
  ];
  for (const [x, z, h, r, c] of caps) {
    parts.push(
      paint(
        new T.CylinderGeometry(r * 0.28, r * 0.36, h, 5, 1, true).translate(x, h / 2, z),
        "#e2d5b8",
        "#f4ead2",
        0,
        h,
      ),
    );
    parts.push(
      paint(
        new T.SphereGeometry(r, 5, 2, 0, Math.PI * 2, 0, Math.PI / 2)
          .scale(1, 0.72, 1)
          .translate(x, h, z),
        c,
        "#ffbfa0",
        h,
        h + r * 0.7,
      ),
    );
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + x * 5;
      parts.push(
        paint(
          new T.OctahedronGeometry(r * 0.18, 0).translate(
            x + Math.cos(a) * r * 0.45,
            h + r * 0.52,
            z + Math.sin(a) * r * 0.45,
          ),
          "#fff6e4",
        ),
      );
    }
  }
  return merge(parts);
}

function logGeo() {
  const parts: T.BufferGeometry[] = [];
  parts.push(
    paint(
      new T.CylinderGeometry(0.23, 0.26, 1.75, 7, 1, true)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.25, 0),
      "#5e412b",
      "#8a6645",
      -0.2,
      0.5,
    ),
  );
  // Exposed pale end grain.
  for (const side of [-1, 1])
    parts.push(
      paint(
        new T.CircleGeometry(0.19, 7)
          .rotateY(side * Math.PI / 2)
          .translate(side * 0.88, 0.25, 0),
        "#c7a777",
        "#e3c998",
      ),
    );
  parts.push(
    paint(
      new T.IcosahedronGeometry(0.36, 0)
        .scale(1.9, 0.26, 0.72)
        .translate(0.16, 0.47, -0.04),
      "#4d723a",
      "#80a054",
    ),
  );
  parts.push(
    paint(
      new T.IcosahedronGeometry(0.2, 0)
        .scale(1.5, 0.3, 0.7)
        .translate(-0.42, 0.4, 0.06),
      "#527a3d",
      "#86a75a",
    ),
  );
  parts.push(
    paint(
      new T.CylinderGeometry(0.07, 0.08, 0.12, 6).translate(-0.25, 0.3, -0.31),
      "#49301f",
      "#6f4c30",
    ),
  );
  return merge(parts);
}

function stumpGeo() {
  const parts: T.BufferGeometry[] = [];
  parts.push(
    paint(
      new T.CylinderGeometry(0.29, 0.4, 0.42, 8, 1, true).translate(0, 0.21, 0),
      "#5a3d27",
      "#805b3b",
      0,
      0.42,
    ),
  );
  parts.push(
    paint(
      new T.CircleGeometry(0.24, 8).rotateX(-Math.PI / 2).translate(0, 0.46, 0),
      "#c3a273",
      "#e1c796",
    ),
  );
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + 0.4;
    parts.push(
      paint(
        new T.ConeGeometry(0.12, 0.55, 5)
          .rotateZ(-1.25)
          .rotateY(-a)
          .translate(Math.cos(a) * 0.38, 0.1, Math.sin(a) * 0.38),
        "#4e3422",
        "#715033",
      ),
    );
  }
  return merge(parts);
}

export type Flora = ReturnType<typeof createFlora>;
export function createFlora() {
  const pines = [
    [pine(false, 0), pine(false, 1)],
    [pine(true, 0), pine(true, 1)],
  ];
  const birches = [
    [birch(false, 0), birch(false, 1)],
    [birch(true, 0), birch(true, 1)],
  ];
  const bushes = [bush(0), bush(1), bush(2)];
  const rocks = [rock(0), rock(1), rock(2)];
  const geo = {
    red: flower("#e45f5f", "#ffd166", 0.44),
    blue: flower("#7f9eff", "#ffe38a", 0.38),
    white: flower("#f7f4e6", "#ffd166", 0.34),
    grass: grassTuft(),
    reed: reedTuft(),
    shroom: shroomCluster(),
    log: logGeo(),
    stump: stumpGeo(),
    pearl: new T.IcosahedronGeometry(0.22, 1).translate(0, 0.25, 0),
  };
  const all: T.BufferGeometry[] = [
    ...pines.flat(),
    ...birches.flat(),
    ...bushes,
    ...rocks,
    ...Object.values(geo),
  ];
  return {
    pines,
    birches,
    bushes,
    rocks,
    geo,
    dispose() {
      for (const g of all) g.dispose();
    },
  };
}
