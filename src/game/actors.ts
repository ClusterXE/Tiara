import * as T from "three/webgpu";
import { Kit, group } from "./gfx";
import type { FoeKind } from "./model";
import { vertexMat, heroLeg, heroTorso, heroCape, heroArm, heroHead, toolGeo } from "./modelGeo";
import { guardianGeo, boarGeo, wolfGeo, crawlerGeo } from "./enemyModelsA";
import { batGeo, sentinelGeo, golemGeo } from "./enemyModelsB";
import { wraithGeo, leechGeo, spriteGeo, wardenGeo } from "./enemyModelsC";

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

/** Hero built from layered, vertex-coloured merged meshes: one draw call
 * per animated body group, far more sculpted detail than loose primitives. */
export function createHero(kit: Kit, cloak: string): HeroRig {
  const mat = vertexMat(kit, "vc:hero");
  const root = new T.Group();
  kit.part(root, "shadow", "#2f3a24", 0, 0.06, 0, 1.25, 1, 1.25);
  const tilt = group(root);
  const model = group(tilt);
  const attach = (parent: T.Group, key: string, make: () => T.BufferGeometry) => {
    const mesh = new T.Mesh(kit.geo(key, make), mat);
    parent.add(mesh);
    return mesh;
  };

  const legL = group(model, -0.19, 0.66, 0);
  const legR = group(model, 0.19, 0.66, 0);
  attach(legL, `hero:${cloak}:leg`, () => heroLeg());
  attach(legR, `hero:${cloak}:leg`, () => heroLeg());

  const torso = group(model, 0, 0.62, 0);
  attach(torso, `hero:${cloak}:torso`, () => heroTorso(cloak));

  const cape = group(torso, 0, 0.86, -0.24);
  cape.rotation.x = -0.15;
  attach(cape, `hero:${cloak}:cape`, () => heroCape(cloak));

  const armL = group(torso, -0.5, 0.76, 0);
  armL.rotation.z = -0.1;
  const armR = group(torso, 0.5, 0.76, 0);
  armR.rotation.z = 0.1;
  attach(armL, `hero:${cloak}:arm:-1`, () => heroArm(cloak, -1));
  attach(armR, `hero:${cloak}:arm:1`, () => heroArm(cloak, 1));

  const tool = group(armR, 0, -0.58, 0.06);
  const mkTool = (kind: ToolKind) => {
    const g = group(tool);
    const mesh = new T.Mesh(kit.geo(`tool:${kind}`, () => toolGeo(kind)), mat);
    g.add(mesh);
    return g;
  };
  const tools: Record<ToolKind, T.Group> = {
    axe: mkTool("axe"),
    pick: mkTool("pick"),
    blade: mkTool("blade"),
    torch: mkTool("torch"),
  };

  const head = group(torso, 0, 0.93, 0);
  attach(head, `hero:${cloak}:head`, () => heroHead(cloak));

  return { root, tilt, model, legL, legR, torso, armL, armR, head, cape, tool, tools };
}

function enemyGeo(kind: FoeKind, part: string): T.BufferGeometry {
  switch (kind) {
    case "guardian":
      return guardianGeo(part);
    case "boar":
      return boarGeo(part);
    case "wolf":
      return wolfGeo(part);
    case "crawler":
      return crawlerGeo(part);
    case "bat":
      return batGeo(part);
    case "sentinel":
      return sentinelGeo(part);
    case "golem":
      return golemGeo(part);
    case "wraith":
      return wraithGeo(part);
    case "leech":
      return leechGeo(part);
    case "sprite":
      return spriteGeo(part);
    default:
      return wardenGeo(part);
  }
}

type FoeSpec = {
  radius: number;
  hover: number;
  bob: number;
  legs?: [number, number, number, string?, number?][];
  wings?: [number, number, number, number][];
  orbits?: number;
  tail?: [number, number, number, number];
};

const FOE_SPEC: Record<FoeKind, FoeSpec> = {
  guardian: {
    radius: 1.7,
    hover: 0,
    bob: 0.09,
    legs: [
      [-0.36, 0.32, 0],
      [0.36, 0.32, 0],
    ],
  },
  boar: {
    radius: 1.5,
    hover: 0,
    bob: 0.04,
    legs: [
      [-0.4, 0.62, -0.5],
      [0.4, 0.62, -0.5],
      [-0.4, 0.62, 0.5],
      [0.4, 0.62, 0.5],
    ],
  },
  wolf: {
    radius: 1.4,
    hover: 0,
    bob: 0.03,
    legs: [
      [-0.32, 0.68, -0.52],
      [0.32, 0.68, -0.52],
      [-0.32, 0.68, 0.52],
      [0.32, 0.68, 0.52],
    ],
    tail: [0, 1.02, -0.78, -0.85],
  },
  crawler: {
    radius: 1.5,
    hover: 0,
    bob: 0.04,
    legs: [
      [-0.42, 0.42, 0.3, "leg", -0.55],
      [0.42, 0.42, 0.3, "leg", 0.55],
      [-0.42, 0.42, -0.12, "leg", -0.55],
      [0.42, 0.42, -0.12, "leg", 0.55],
      [-0.42, 0.42, -0.54, "leg", -0.55],
      [0.42, 0.42, -0.54, "leg", 0.55],
    ],
  },
  bat: {
    radius: 0.9,
    hover: 1.6,
    bob: 0.24,
    wings: [
      [-0.24, 0.12, 0, -1],
      [0.24, 0.12, 0, 1],
    ],
  },
  sentinel: {
    radius: 1.3,
    hover: 0,
    bob: 0.03,
    legs: [
      [-0.26, 0.56, 0],
      [0.26, 0.56, 0],
      [-0.7, 1.5, 0, "arm"],
      [0.7, 1.5, 0, "arm"],
    ],
  },
  golem: {
    radius: 2.3,
    hover: 0,
    bob: 0.035,
    legs: [
      [-0.44, 0.9, 0],
      [0.44, 0.9, 0],
      [-1.14, 2.34, 0, "arm"],
      [1.14, 2.34, 0, "arm"],
    ],
  },
  wraith: { radius: 1.2, hover: 0.42, bob: 0.16, orbits: 2 },
  leech: {
    radius: 1.15,
    hover: 0,
    bob: 0.03,
    legs: [
      [-0.34, 0.32, 0.32, "leg", -0.7],
      [0.34, 0.32, 0.32, "leg", 0.7],
      [-0.34, 0.32, -0.08, "leg", -0.7],
      [0.34, 0.32, -0.08, "leg", 0.7],
      [-0.34, 0.32, -0.48, "leg", -0.7],
      [0.34, 0.32, -0.48, "leg", 0.7],
    ],
  },
  sprite: {
    radius: 1.05,
    hover: 1.15,
    bob: 0.28,
    wings: [
      [-0.3, 0.62, -0.1, -1],
      [0.3, 0.62, -0.1, 1],
    ],
    orbits: 2,
  },
  warden: {
    radius: 2.8,
    hover: 0.18,
    bob: 0.12,
    legs: [
      [-0.52, 0.62, 0],
      [0.52, 0.62, 0],
    ],
    orbits: 3,
  },
};

export function createEnemy(kit: Kit, kind: FoeKind): EnemyRig {
  const spec = FOE_SPEC[kind];
  const mat = vertexMat(kit, "vc:foe");
  const root = new T.Group();
  kit.part(root, "shadow", "#101418", 0, 0.06, 0, spec.radius, 1, spec.radius);
  const body = group(root);
  const legs: T.Group[] = [];
  const wings: T.Group[] = [];
  const orbits: T.Group[] = [];
  let tail: T.Group | null = null;
  const geo = (part: string) =>
    kit.geo(`foe:${kind}:${part}`, () => enemyGeo(kind, part));
  const attach = (parent: T.Object3D, part: string) => {
    const mesh = new T.Mesh(geo(part), mat);
    parent.add(mesh);
    return mesh;
  };
  attach(body, "body");
  for (const [x, y, z, part = "leg", rz = 0] of spec.legs ?? []) {
    const g = group(body, x, y, z);
    if (rz) g.rotation.z = rz;
    attach(g, part);
    legs.push(g);
  }
  for (const [x, y, z, sd] of spec.wings ?? []) {
    const g = group(body, x, y, z);
    attach(g, `wing:${sd}`);
    wings.push(g);
  }
  for (let i = 0; i < (spec.orbits ?? 0); i++) {
    const g = group(body);
    attach(g, `orbit:${i}`);
    orbits.push(g);
  }
  if (spec.tail) {
    const [x, y, z, rx] = spec.tail;
    tail = group(body, x, y, z);
    tail.rotation.x = rx;
    attach(tail, "tail");
  }
  return {
    root,
    body,
    legs,
    wings,
    orbits,
    tail,
    hover: spec.hover,
    bob: spec.bob,
    radius: spec.radius,
  };
}
