import * as T from "three/webgpu";
import { Kit, group } from "./gfx";
import type { FoeKind } from "./model";

export type ToolKind = "axe" | "pick" | "blade" | "torch";

export type HeroRig = {
  root: T.Group;
  tilt: T.Group;
  model: T.Group;
  legL: T.Group;
  legR: T.Group;
  torso: T.Group;
  armL: T.Group;
  armR: T.Group;
  head: T.Group;
  cape: T.Group;
  tool: T.Group;
  tools: Record<ToolKind, T.Group>;
};

function buildTool(kit: Kit, kind: ToolKind) {
  const t = new T.Group();
  if (kind === "axe") {
    kit.part(t, "box", "#573721", 0, 0.28, 0, 0.08, 0.95, 0.08);
    kit.part(t, "box", "#cfd8dc", 0, 0.66, 0.1, 0.12, 0.32, 0.46);
    kit.part(t, "box", "#f2f7f9", 0, 0.66, 0.35, 0.1, 0.36, 0.09, {
      basic: true,
    });
    kit.part(t, "box", "#8d999e", 0, 0.66, -0.12, 0.14, 0.22, 0.12);
  } else if (kind === "pick") {
    kit.part(t, "box", "#573721", 0, 0.28, 0, 0.08, 0.95, 0.08);
    kit.part(t, "cone", "#93a5b3", 0.27, 0.64, 0, 0.2, 0.54, 0.16, {
      rz: -Math.PI / 2,
    });
    kit.part(t, "cone", "#93a5b3", -0.27, 0.64, 0, 0.2, 0.54, 0.16, {
      rz: Math.PI / 2,
    });
  } else if (kind === "blade") {
    kit.part(t, "box", "#4b3020", 0, 0.12, 0, 0.07, 0.5, 0.07);
    kit.part(t, "box", "#ffd166", 0, 0.36, 0, 0.42, 0.08, 0.12, {
      basic: true,
    });
    kit.part(t, "box", "#e3edf5", 0, 0.88, 0, 0.1, 0.98, 0.05);
    kit.part(t, "cone", "#e3edf5", 0, 1.45, 0, 0.1, 0.28, 0.05);
  } else {
    kit.part(t, "box", "#573721", 0, 0.18, 0, 0.08, 0.62, 0.08);
    kit.part(t, "box", "#3a2a22", 0, 0.47, 0, 0.13, 0.12, 0.13);
    kit.part(t, "ball", "#ff9f3c", 0, 0.66, 0, 0.3, 0.42, 0.3, {
      basic: true,
    });
    kit.part(t, "ball", "#fff2a8", 0, 0.62, 0, 0.16, 0.24, 0.16, {
      basic: true,
    });
  }
  return t;
}

export function createHero(kit: Kit, cloak: string): HeroRig {
  const root = new T.Group();
  kit.part(root, "shadow", "#2f3a24", 0, 0.06, 0, 1.25, 1, 1.25);
  const tilt = group(root);
  const model = group(tilt);

  const leg = (x: number) => {
    const g = group(model, x, 0.66, 0);
    kit.part(g, "box", "#462f24", 0, -0.33, 0, 0.24, 0.66, 0.3);
    kit.part(g, "box", "#33231b", 0, -0.64, 0.06, 0.28, 0.14, 0.38);
    return g;
  };
  const legL = leg(-0.19);
  const legR = leg(0.19);

  const torso = group(model, 0, 0.62, 0);
  kit.part(torso, "ball", cloak, 0, 0.42, 0, 0.86, 1.0, 0.68);
  kit.part(torso, "box", "#33241c", 0, 0.1, 0, 0.8, 0.1, 0.62);
  kit.part(torso, "ball", "#ffc367", 0, 0.5, 0.32, 0.26, 0.26, 0.14, {
    basic: true,
  });

  const cape = group(torso, 0, 0.86, -0.24);
  cape.rotation.x = -0.15;
  kit.part(cape, "cone", cloak, 0, -0.5, -0.06, 1.05, 1.15, 0.4);

  const arm = (side: number) => {
    const g = group(torso, side * 0.5, 0.76, 0);
    g.rotation.z = side * 0.1;
    kit.part(g, "box", "#3a2b2f", 0, -0.27, 0, 0.19, 0.58, 0.2);
    kit.part(g, "ball", "#e5aa81", 0, -0.6, 0, 0.22, 0.22, 0.22);
    return g;
  };
  const armL = arm(-1);
  const armR = arm(1);

  const tool = group(armR, 0, -0.58, 0.06);
  const tools = {
    axe: buildTool(kit, "axe"),
    pick: buildTool(kit, "pick"),
    blade: buildTool(kit, "blade"),
    torch: buildTool(kit, "torch"),
  };
  for (const t of Object.values(tools)) tool.add(t);

  const head = group(torso, 0, 0.93, 0);
  kit.part(head, "ball", cloak, 0, 0.1, -0.14, 0.8, 0.68, 0.62);
  kit.part(head, "ball", "#e5aa81", 0, 0.03, 0, 0.58, 0.64, 0.56);
  kit.part(head, "ball", "#572e26", 0, 0.12, -0.08, 0.72, 0.58, 0.68);
  kit.part(head, "box", "#22150f", -0.13, 0.04, 0.265, 0.07, 0.1, 0.05);
  kit.part(head, "box", "#22150f", 0.13, 0.04, 0.265, 0.07, 0.1, 0.05);

  return {
    root,
    tilt,
    model,
    legL,
    legR,
    torso,
    armL,
    armR,
    head,
    cape,
    tool,
    tools,
  };
}

export type EnemyRig = {
  root: T.Group;
  body: T.Group;
  legs: T.Group[];
  wings: T.Group[];
  orbits: T.Group[];
  tail: T.Group | null;
  hover: number;
  bob: number;
  radius: number;
};

function enemyBase(kit: Kit, radius: number) {
  const root = new T.Group();
  kit.part(root, "shadow", "#101418", 0, 0.06, 0, radius, 1, radius);
  const body = group(root);
  return { root, body, legs: [] as T.Group[], wings: [] as T.Group[], orbits: [] as T.Group[], tail: null as T.Group | null };
}

function fourLegs(
  kit: Kit,
  body: T.Group,
  xs: number[],
  zs: number[],
  hipY: number,
  color: string,
  w: number,
  h: number,
  d: number,
) {
  const legs: T.Group[] = [];
  for (const z of zs)
    for (const x of xs) {
      const g = group(body, x, hipY, z);
      kit.part(g, "box", color, 0, -h / 2, 0, w, h, d);
      kit.part(g, "box", "#1c1714", 0, -h + 0.04, 0.02, w + 0.03, 0.1, d + 0.05);
      legs.push(g);
    }
  return legs;
}

export function createEnemy(kit: Kit, kind: FoeKind): EnemyRig {
  if (kind === "guardian") {
    const b = enemyBase(kit, 1.7);
    const s = b.body;
    kit.part(s, "ball", "#332a43", 0, 1.0, 0, 1.45, 1.75, 1.35);
    kit.part(s, "ball", "#2a2238", 0, 0.5, 0, 1.1, 0.6, 1.0);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#d49a63", sd * 0.45, 1.95, 0, 0.42, 1.05, 0.42, {
        rz: -sd * 0.42,
      });
      kit.part(s, "ball", "#ff5a1f", sd * 0.24, 1.22, 0.6, 0.24, 0.22, 0.16, {
        basic: true,
      });
      kit.part(s, "box", "#241d30", sd * 0.72, 0.85, 0.12, 0.34, 1.0, 0.4, {
        rz: sd * 0.24,
      });
      const leg = group(s, sd * 0.36, 0.32, 0);
      kit.part(leg, "box", "#221b2e", 0, -0.16, 0, 0.4, 0.36, 0.46);
      b.legs.push(leg);
    }
    kit.part(s, "cone", "#4a3d63", 0, 1.85, -0.5, 0.4, 0.7, 0.4, { rx: -0.5 });
    return { ...b, hover: 0, bob: 0.09, radius: 1.7, tail: null };
  }
  if (kind === "boar") {
    const b = enemyBase(kit, 1.5);
    const s = b.body;
    kit.part(s, "ball", "#6a4630", 0, 0.82, 0, 1.25, 0.98, 1.55);
    kit.part(s, "ball", "#7a5238", 0, 0.86, 0.78, 0.8, 0.74, 0.86);
    kit.part(s, "box", "#9b6b4c", 0, 0.72, 1.18, 0.46, 0.34, 0.3);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#f3ead2", sd * 0.22, 0.68, 1.12, 0.12, 0.42, 0.12, {
        rx: 1.15,
      });
      kit.part(s, "cone", "#4d3222", sd * 0.27, 1.2, 0.56, 0.2, 0.28, 0.14);
      kit.part(s, "ball", "#ffd25e", sd * 0.3, 0.98, 0.98, 0.1, 0.1, 0.08, {
        basic: true,
      });
    }
    for (let i = 0; i < 4; i++)
      kit.part(s, "cone", "#3f281b", 0, 1.33 - i * 0.04, 0.35 - i * 0.3, 0.16, 0.3, 0.2, {
        rx: -0.25,
      });
    b.legs = fourLegs(
      kit,
      s,
      [-0.4, 0.4],
      [-0.5, 0.5],
      0.62,
      "#4d3222",
      0.22,
      0.62,
      0.26,
    );
    return { ...b, hover: 0, bob: 0.04, radius: 1.5, tail: null };
  }
  if (kind === "wolf") {
    const b = enemyBase(kit, 1.4);
    const s = b.body;
    kit.part(s, "ball", "#3f4658", 0, 0.84, 0, 1.0, 0.72, 1.5);
    kit.part(s, "ball", "#343a4a", 0, 1.06, 0.78, 0.58, 0.54, 0.64);
    kit.part(s, "box", "#343a4a", 0, 0.98, 1.16, 0.3, 0.24, 0.42);
    kit.part(s, "box", "#1a1c24", 0, 0.98, 1.37, 0.12, 0.1, 0.08);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#2c3140", sd * 0.19, 1.42, 0.68, 0.18, 0.38, 0.16);
      kit.part(s, "ball", "#8ff5ff", sd * 0.15, 1.1, 1.08, 0.11, 0.08, 0.06, {
        basic: true,
      });
    }
    b.legs = fourLegs(
      kit,
      s,
      [-0.32, 0.32],
      [-0.52, 0.52],
      0.68,
      "#2b303d",
      0.17,
      0.68,
      0.2,
    );
    const tail = group(s, 0, 1.02, -0.78);
    tail.rotation.x = -0.85;
    kit.part(tail, "cone", "#343a4a", 0, 0.42, 0, 0.24, 0.95, 0.2);
    return { ...b, hover: 0, bob: 0.03, radius: 1.4, tail };
  }
  if (kind === "crawler") {
    const b = enemyBase(kit, 1.5);
    const s = b.body;
    const cols = ["#41553d", "#4c6b45", "#59794d", "#6b8a57"];
    cols.forEach((c, i) => {
      kit.part(s, "ball", c, 0, 0.58, 0.5 - i * 0.44, 0.98 - i * 0.1, 0.7 - i * 0.06, 0.85);
    });
    kit.part(s, "ball", "#3a4d37", 0, 0.64, 0.95, 0.86, 0.62, 0.72);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#d7c66a", sd * 0.2, 0.5, 1.38, 0.14, 0.46, 0.14, {
        rx: 1.25,
      });
      kit.part(s, "ball", "#b6ff5a", sd * 0.19, 0.78, 1.24, 0.15, 0.12, 0.08, {
        basic: true,
      });
      for (let i = 0; i < 3; i++) {
        const leg = group(s, sd * 0.42, 0.42, 0.3 - i * 0.42);
        leg.rotation.z = sd * 0.55;
        kit.part(leg, "box", "#2c3a2a", 0, -0.2, 0, 0.14, 0.48, 0.14);
        b.legs.push(leg);
      }
    }
    for (let i = 0; i < 3; i++)
      kit.part(s, "cone", "#8a6b3a", 0, 0.95 - i * 0.05, 0.25 - i * 0.4, 0.2, 0.34, 0.2);
    return { ...b, hover: 0, bob: 0.04, radius: 1.5, tail: null };
  }
  if (kind === "bat") {
    const b = enemyBase(kit, 0.9);
    const s = b.body;
    kit.part(s, "ball", "#3b2e4d", 0, 0, 0, 0.58, 0.54, 0.62);
    kit.part(s, "ball", "#4a3a5e", 0, 0.4, 0.12, 0.44, 0.42, 0.42);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#2f2540", sd * 0.15, 0.68, 0.1, 0.14, 0.3, 0.12);
      kit.part(s, "ball", "#ffde59", sd * 0.1, 0.42, 0.3, 0.08, 0.08, 0.06, {
        basic: true,
      });
      const w = group(s, sd * 0.24, 0.12, 0);
      kit.part(w, "box", "#2b2139", sd * 0.52, 0, 0, 1.0, 0.07, 0.66);
      kit.part(w, "cone", "#3a2d4f", sd * 1.02, 0, 0.05, 0.3, 0.55, 0.08, {
        rz: -sd * Math.PI / 2,
      });
      b.wings.push(w);
    }
    return { ...b, hover: 1.6, bob: 0.24, radius: 0.9, tail: null };
  }
  if (kind === "sentinel") {
    const b = enemyBase(kit, 1.3);
    const s = b.body;
    for (const sd of [-1, 1]) {
      const leg = group(s, sd * 0.26, 0.56, 0);
      kit.part(leg, "box", "#5f6468", 0, -0.26, 0, 0.34, 0.56, 0.42);
      b.legs.push(leg);
    }
    kit.part(s, "box", "#757b80", 0, 1.22, 0, 1.0, 0.96, 0.74);
    kit.part(s, "box", "#8b9195", 0, 1.92, 0, 0.56, 0.52, 0.56);
    kit.part(s, "box", "#ffb347", 0, 1.95, 0.29, 0.36, 0.1, 0.06, {
      basic: true,
    });
    kit.part(s, "ball", "#5c7a4a", 0.28, 1.7, 0.1, 0.34, 0.16, 0.4);
    for (const sd of [-1, 1]) {
      kit.part(s, "ball", "#666b70", sd * 0.66, 1.5, 0, 0.52, 0.48, 0.52);
      const arm = group(s, sd * 0.7, 1.5, 0);
      kit.part(arm, "box", "#6b7075", 0, -0.5, 0, 0.28, 0.86, 0.32);
      kit.part(arm, "ball", "#7d8388", 0, -0.98, 0, 0.42, 0.4, 0.42);
      b.legs.push(arm);
    }
    kit.part(s, "cone", "#ffb347", 0, 2.36, 0, 0.24, 0.38, 0.24, {
      basic: true,
    });
    return { ...b, hover: 0, bob: 0.03, radius: 1.3, tail: null };
  }
  if (kind === "golem") {
    const b = enemyBase(kit, 2.3);
    const s = b.body;
    for (const sd of [-1, 1]) {
      const leg = group(s, sd * 0.44, 0.9, 0);
      kit.part(leg, "box", "#565b63", 0, -0.42, 0, 0.48, 0.86, 0.56);
      kit.part(leg, "box", "#464b52", 0, -0.8, 0.06, 0.54, 0.16, 0.64);
      b.legs.push(leg);
    }
    kit.part(s, "box", "#535860", 0, 1.06, 0, 1.34, 0.44, 0.86);
    kit.part(s, "ball", "#656b74", 0, 1.94, 0, 1.92, 1.84, 1.42);
    kit.part(s, "ball", "#ff9a3d", 0, 2.02, 0.64, 0.56, 0.56, 0.26, {
      basic: true,
    });
    kit.part(s, "ball", "#ffd98a", 0, 2.02, 0.74, 0.24, 0.24, 0.14, {
      basic: true,
    });
    kit.part(s, "box", "#757c85", 0, 3.02, 0.06, 0.7, 0.56, 0.66);
    for (const sd of [-1, 1]) {
      kit.part(s, "ball", "#ffcf5c", sd * 0.16, 3.06, 0.4, 0.13, 0.09, 0.06, {
        basic: true,
      });
      kit.part(s, "ball", "#5b616a", sd * 1.08, 2.42, 0, 0.9, 0.86, 0.9);
      const arm = group(s, sd * 1.14, 2.34, 0);
      kit.part(arm, "box", "#666c75", 0, -0.62, 0, 0.46, 1.24, 0.5);
      kit.part(arm, "ball", "#757c85", 0, -1.34, 0.04, 0.68, 0.62, 0.68);
      b.legs.push(arm);
      kit.part(s, "cone", "#9aa3ad", sd * 0.56, 2.95, -0.42, 0.36, 0.72, 0.36, {
        rz: -sd * 0.35,
      });
    }
    kit.part(s, "ball", "#5c7a4a", -0.55, 2.7, 0.2, 0.46, 0.2, 0.5);
    return { ...b, hover: 0, bob: 0.035, radius: 2.3, tail: null };
  }
  if (kind === "wraith") {
    const b = enemyBase(kit, 1.2);
    const s = b.body;
    kit.part(s, "cone", "#1f1635", 0, 0.36, 0, 0.82, 0.95, 0.72, {
      rx: Math.PI,
    });
    kit.part(s, "cone", "#2b1e45", 0, 1.24, 0, 1.04, 1.7, 0.84);
    kit.part(s, "ball", "#3a2a5c", 0, 1.86, 0.04, 0.82, 0.86, 0.74);
    kit.part(s, "box", "#120c20", 0, 1.8, 0.3, 0.5, 0.46, 0.22);
    for (const sd of [-1, 1]) {
      kit.part(s, "ball", "#d58aff", sd * 0.16, 1.86, 0.41, 0.17, 0.13, 0.08, {
        basic: true,
      });
      kit.part(s, "cone", "#2b1e45", sd * 0.62, 1.32, 0, 0.28, 0.82, 0.28, {
        rz: sd * 0.55,
      });
    }
    for (let i = 0; i < 2; i++) {
      const o = group(s);
      kit.part(o, "octa", "#b56bff", 0, 0, 0, 0.24, 0.4, 0.24, {
        basic: true,
      });
      b.orbits.push(o);
    }
    return { ...b, hover: 0.42, bob: 0.16, radius: 1.2, tail: null };
  }
  if (kind === "leech") {
    const b = enemyBase(kit, 1.15);
    const s = b.body;
    ["#3c5b34", "#4a6c3d", "#5a7c48", "#6b8d53"].forEach((col, i) => {
      kit.part(s, "ball", col, 0, 0.38, 0.5 - i * 0.36, 0.82 - i * 0.08, 0.5 - i * 0.04, 0.78);
    });
    kit.part(s, "ball", "#324a2d", 0, 0.42, 0.86, 0.68, 0.46, 0.62);
    for (const sd of [-1, 1]) {
      kit.part(s, "cone", "#d9e88a", sd * 0.19, 0.5, 1.12, 0.1, 0.4, 0.1, { rx: 1.2 });
      kit.part(s, "ball", "#c8ff5a", sd * 0.17, 0.6, 0.98, 0.11, 0.09, 0.07, { basic: true });
      for (let i = 0; i < 3; i++) {
        const leg = group(s, sd * 0.34, 0.32, 0.32 - i * 0.4);
        leg.rotation.z = sd * 0.7;
        kit.part(leg, "box", "#2b3f27", 0, -0.16, 0, 0.1, 0.38, 0.1);
        b.legs.push(leg);
      }
    }
    return { ...b, hover: 0, bob: 0.03, radius: 1.15, tail: null };
  }
  if (kind === "sprite") {
    const b = enemyBase(kit, 1.05);
    const s = b.body;
    kit.part(s, "octa", "#9fe4ff", 0, 0.2, 0, 0.72, 1.0, 0.72, { basic: true });
    kit.part(s, "octa", "#e6fbff", 0, 0.42, 0, 0.3, 0.5, 0.3, { basic: true });
    kit.part(s, "ball", "#c9f4ff", 0, 0.94, 0, 0.6, 0.5, 0.6, { basic: true });
    for (const sd of [-1, 1]) {
      kit.part(s, "ball", "#4d9bd6", sd * 0.16, 0.96, 0.26, 0.09, 0.07, 0.06, { basic: true });
      const w = group(s, sd * 0.3, 0.62, -0.1);
      kit.part(w, "cone", "#bfe9ff", sd * 0.42, 0, 0, 0.34, 0.8, 0.16, {
        rz: -sd * Math.PI / 2,
        basic: true,
      });
      b.wings.push(w);
    }
    for (let i = 0; i < 2; i++) {
      const o = group(s);
      kit.part(o, "octa", i ? "#ffffff" : "#8fd8ff", 0, 0, 0, 0.16, 0.3, 0.16, { basic: true });
      b.orbits.push(o);
    }
    return { ...b, hover: 1.15, bob: 0.28, radius: 1.05, tail: null };
  }
  // warden — crystal lord of the rift
  const b = enemyBase(kit, 2.8);
  const s = b.body;
  kit.part(s, "ball", "#2c1b46", 0, 1.62, 0, 2.15, 2.3, 1.85);
  kit.part(s, "ball", "#3c2760", 0, 2.98, 0.04, 1.05, 1.0, 0.98);
  kit.part(s, "octa", "#ff7ae0", 0, 1.85, 0.86, 0.72, 0.95, 0.36, {
    basic: true,
  });
  kit.part(s, "octa", "#ffe3ff", 0, 1.85, 1.0, 0.32, 0.42, 0.16, {
    basic: true,
  });
  for (const sd of [-1, 1]) {
    kit.part(s, "ball", "#ffe3ff", sd * 0.22, 3.04, 0.5, 0.16, 0.1, 0.07, {
      basic: true,
    });
    kit.part(s, "cone", "#c15cff", sd * 1.02, 2.56, -0.1, 0.56, 1.6, 0.56, {
      rz: -sd * 0.55,
      basic: true,
    });
    kit.part(s, "ball", "#24163a", sd * 1.2, 1.72, 0.1, 0.72, 1.35, 0.72, {
      rz: sd * 0.2,
    });
    kit.part(s, "cone", "#7fe9ff", sd * 0.4, 3.66, -0.18, 0.32, 0.95, 0.32, {
      rz: -sd * 0.28,
      basic: true,
    });
    const leg = group(s, sd * 0.52, 0.62, 0);
    kit.part(leg, "box", "#201333", 0, -0.2, 0, 0.52, 0.62, 0.62);
    b.legs.push(leg);
  }
  kit.part(s, "cone", "#d66bff", 0, 3.86, -0.3, 0.42, 1.25, 0.42, {
    rx: -0.3,
    basic: true,
  });
  for (let i = 0; i < 3; i++) {
    const o = group(s);
    kit.part(o, "octa", i % 2 ? "#7fe9ff" : "#ff8ae2", 0, 0, 0, 0.34, 0.62, 0.34, {
      basic: true,
    });
    b.orbits.push(o);
  }
  return { ...b, hover: 0.18, bob: 0.12, radius: 2.8, tail: null };
}
